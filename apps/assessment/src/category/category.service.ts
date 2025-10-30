import {
  AssessmentCategory,
  AssessmentCategoryDocument,
  GoogleTranslateService,
  StatusCodeEnum,
  ErrorMessages,
  Roles,
  ILoginUserData,
  Common,
  PaginationParams,
  LogMessages,
  AppLogger,
  S3Service,
} from '@app/common';
import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  CreateCategoryDto,
  CreateDimensionDto,
  DeleteCategoryDto,
  DeleteDimensionDto,
  GetCategoryDetailDto,
  GetCategoryListDto,
  GetDimensionDetailDto,
  GetDimensionsListDto,
  UpdateCategoryDto,
  UpdateDimensionDto,
} from './dto/category.dto';

@Injectable()
export class CategoryService {
  private readonly logger: AppLogger;
  constructor(
    @InjectModel(AssessmentCategory.name)
    private assessmentCategoryModel: Model<AssessmentCategoryDocument>,
    private readonly translationService: GoogleTranslateService,
    private readonly loggerService: AppLogger,
    private readonly s3Service: S3Service,
  ) {
      this.logger = this.loggerService.withContext(CategoryService.name);
    }

  /**
   * Retrieves a paginated and optionally filtered list of assessment categories for the logged-in user's company.
   *
   * @param getCategoryListDto - Data transfer object containing search parameters for filtering categories.
   * @param pagination - Pagination and sorting parameters including page, limit, sortField, and sortOrder.
   * @param loginUser - The currently logged-in user's data, including companyId and language code.
   * @returns A promise that resolves to an object containing:
   *   - `result`: An array of matching `AssessmentCategory` objects.
   *   - `total`: The total number of matching categories.
   *   - `page` (optional): The current page number (if pagination is applied).
   *   - `limit` (optional): The number of items per page (if pagination is applied).
   * @throws Throws an error if the operation fails.
   */
  async getCategoryList(
    getCategoryListDto: GetCategoryListDto,
    pagination: PaginationParams | null,
    loginUser: ILoginUserData,
    isExternalRequest = false,
  ): Promise<{
    page?: number;
    limit?: number;
    total: number;
    result: AssessmentCategory[];
  }> {
    try {
      const { companyId, langCode } = loginUser;
      const { search, assessmentTypeId } = getCategoryListDto;

      const matchSearch =
        search && search !== ''
          ? {
              $or: [
                { 'category.en': { $regex: search, $options: 'i' } },
                { 'category.es': { $regex: search, $options: 'i' } },
                { colorCode: { $regex: search, $options: 'i' } },
              ],
            }
          : {};
        
    
      const matchCondition: any = {
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
        ...matchSearch,
      };
      if(assessmentTypeId && assessmentTypeId!=""){
        matchCondition.assessmentTypeId = new Types.ObjectId(assessmentTypeId)
      }

      // Determine pagination parameters
      let {
        page,
        limit,
        sortField = 'sortOrder',
        sortOrder = 'asc',
      } = pagination || {};

      let sortObj;
      if (sortField === 'category') {
        sortObj = { 'category.en': sortOrder === 'asc' ? 1 : -1 };
      } else if (sortField === 'dimension' || sortField === 'dimensionCount') {
      // Sort by the computed dimensionCount field
        sortObj = { dimensionCount: sortOrder === 'asc' ? 1 : -1 };
      } else {
        sortObj = { [sortField]: sortOrder === 'asc' ? 1 : -1 };
      }
      // Build aggregation pipeline
      let pipeline: any[] = [
        { $match: matchCondition },
        { $sort: sortObj },
        {
          $addFields: {
        dimensions: {
          $filter: {
            input: '$dimensions',
            as: 'dim',
            cond: { $eq: ['$$dim.isDeleted', false] },
          },
        },
        dimensionCount: {
          $size: {
            $filter: {
          input: '$dimensions',
          as: 'dim',
          cond: { $eq: ['$$dim.isDeleted', false] },
            },
          },
        },
          },
        },
      ];

      if (isExternalRequest) {
        pipeline.push({
          $project: {
        _id: 1,
        category: 1,
        description: 1,
        colorCode: 1,
        learning: 1,
        companyId: 1,
        isEditable: 1,
        'dimensions.name': 1,
        'dimensions._id': 1,
        'dimensions.measures': 1,
        'dimensions.growthArea': 1,
        'dimensions.strengthArea': 1,
        'dimensions.indications': 1,
        'dimensions.above': 1,
        'dimensions.below': 1,
        createdAt: 1,
        dimensionCount: 1,
        imageUrl: 1,
          },
        });
      } else {
        pipeline.push({
          $project: {
        _id: 1,
        category: 1,
        description: 1,
        colorCode: 1,
        learning: 1,
        companyId: 1,
        isEditable: 1,
        'dimensions.name': 1,
        'dimensions._id': 1,
        'dimensions.measures': 1,
        'dimensions.growthArea': 1,
        'dimensions.strengthArea': 1,
        'dimensions.indications': 1,
        createdAt: 1,
        dimensionCount: 1,
          },
        });
      }

      // Count total documents
      const total =
        await this.assessmentCategoryModel.countDocuments(matchCondition);

      // Only add pagination if both page and limit are provided and not null/undefined
      let result;
      if (pagination && page != null && limit != null) {
        const skip = (page - 1) * limit;
        pipeline.push({ $skip: skip }, { $limit: limit });
        result = await this.assessmentCategoryModel.aggregate(pipeline);
        return {
          result,
          total,
          page,
          limit,
        };
      } else {
        result = await this.assessmentCategoryModel.aggregate(pipeline);
        return {
          result,
          total: result.length,
        };
      }
    } catch (error) {
      this.logger.error(LogMessages.CATEGORY_SERVICE.FAILED_TO_GET_CATEGORY_LIST, error);
      throw error;
    }
  }

  /**
   * Retrieves an assessment category by its ID.
   *
   * @param id - The ID of the assessment category to retrieve.
   * @param loginUser - The logged-in user's data, including language code and company ID.
   * @returns A promise that resolves to the found assessment category or null if not found.
   * @throws RpcException - Throws an exception if the category ID is invalid or if the retrieval fails.
   */
  async getCategoryDetailById(
    getCategoryDetailDto: GetCategoryDetailDto,
    loginUser: ILoginUserData,
  ): Promise<AssessmentCategory | null> {
    try {
      const { id } = getCategoryDetailDto;
      const { langCode, companyId } = loginUser;

      const categoryAggregation = await this.assessmentCategoryModel.aggregate([
        {
          $match: {
            _id: new Types.ObjectId(id),
            companyId: new Types.ObjectId(companyId),
            isDeleted: false,
          },
        },
        {
          $addFields: {
            dimensions: {
              $filter: {
                input: '$dimensions',
                as: 'dim',
                cond: { $eq: ['$$dim.isDeleted', false] },
              },
            },
          },
        },
      ]);
      const category = categoryAggregation?.[0];

      if (!category) {
        this.logger.log(LogMessages.CATEGORY_SERVICE.ASSESSMENT_CATEGORY_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.ASSESSMENT_CATEGORY_NOT_FOUND,
        });
      }

      if(category && category.imageUrl!=""){
        category.imageUrl =  await this.s3Service.getPresignedUrl(category.imageUrl);
      }

      return category;
    } catch (error) {
      this.logger.error(LogMessages.CATEGORY_SERVICE.FAILED_TO_GET_CATEGORY_DETAIL, error);
      throw error;
    }
  }

  /**
   * Creates a new assessment category with translated fields and saves it to the database.
   *
   * @param createCategoryDto - Data Transfer Object containing the details of the assessment category to be created.
   * @param loginUser - The logged-in user's data, including language code and company ID.
   * @returns A promise that resolves to `true` if the assessment category is successfully created.
   * @throws RpcException - If the creation of the assessment category fails.
   */

  async createCategory(
    createCategoryDto: CreateCategoryDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { category, description, learning, colorCode, imageUrl, assessmentTypeId } = createCategoryDto;
      const { langCode, companyId } = loginUser;
      const targetLang =
        langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      // Check if the category already exists
      const existingCategory = await this.assessmentCategoryModel.findOne({
        [`category.${langCode}`]: category,
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      });

      if (existingCategory) {
        this.logger.log(LogMessages.CATEGORY_SERVICE.ASSESSMENT_CATEGORY_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.CATEGORY_ALREADY_EXISTS,
        });
      }

      // Fetch the maximum sortOrder from the database
      const maxSortOrderCategory = await this.assessmentCategoryModel
        .find({ companyId: new Types.ObjectId(companyId) })
        .sort({ sortOrder: -1 })
        .limit(1);
      const nextSortOrder =
        maxSortOrderCategory.length > 0
          ? maxSortOrderCategory[0]?.sortOrder + 1
          : 1;

      // Convert the content to spanish from english
      const toTranslate: Record<string, string> = {
        category: category || '',
        description: description || '',
      };
      const translatedFields = await this.translationService.translateJson(
        toTranslate,
        targetLang,
      );

      //Translate learning array separetly
      const translatedLearning: { [key: string]: {} }[] = [];
      if (Array.isArray(learning) && learning.length > 0) {
        for (const item of learning) {
          const translated = await this.translationService.translateJson(
            { learn: item },
            targetLang,
          );
          translatedLearning.push({
            learn: {
              [langCode]: item,
              [targetLang]: translated.learn,
            },
          });
        }
      }
      const categoryData = {
        companyId: new Types.ObjectId(companyId),
        colorCode: colorCode,
        assessmentTypeId:new Types.ObjectId(assessmentTypeId),
        category: {
          [langCode]: category,
          [targetLang]: translatedFields.category,
        },
        description: {
          [langCode]: description,
          [targetLang]: translatedFields.description,
        },
        learning: translatedLearning,
        sortOrder: nextSortOrder,
      };
      if(imageUrl){
        categoryData['imageUrl'] = imageUrl
      }
      
      const newAssessmentCategory = new this.assessmentCategoryModel(
        categoryData,
      );
      let result = await newAssessmentCategory.save();
      if (!result) {
        this.logger.log(LogMessages.CATEGORY_SERVICE.FAILED_TO_CREATE_ASSESSMENT_CATEGORY);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message:
            ErrorMessages[langCode]?.FAILED_TO_CREATE_ASSESSMENT_CATEGORY,
        });
      }

      return true;
    } catch (error) {
      this.logger.error(LogMessages.CATEGORY_SERVICE.FAILED_TO_CREATE_ASSESSMENT_CATEGORY);
      throw error;
    }
  }

  /**
   * Updates an existing assessment category with the provided details.
   *
   * @param updateCategoryDto - Data transfer object containing the updated details of the assessment category.
   * @param loginUser - The logged-in user's data, including language code and company ID.
   * @returns A promise that resolves to `true` if the operation is successful.
   * @throws RpcException - Throws an exception if the category ID is invalid or if the update fails.
   */
  async updateCategory(
    updateCategoryDto: UpdateCategoryDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { id, category, description, learning, colorCode, imageUrl } =
        updateCategoryDto;
      const { langCode, companyId } = loginUser;

      const targetLang =
        langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      // Check if the category exists
      const existingCategory = await this.assessmentCategoryModel.findOne({
        _id: id,
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      });

      if (!existingCategory) {
        this.logger.log(LogMessages.CATEGORY_SERVICE.ASSESSMENT_CATEGORY_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.CATEGORY_NOT_FOUND,
        });
      }

      if (existingCategory.isEditable === false) {
        this.logger.log(LogMessages.CATEGORY_SERVICE.EDITABLE_ACTION_NOT_ALLOWED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.EDITABLE_ACTION_NOT_ALLOWED,
        });
      }

      // Check if image is provided , if provided attache the base64 initials
      // let base64Image: string = '';
      // if (files && files.length > 0) {
      //   const image = files[0];
      //   base64Image =
      //     image.buffer && image.mimetype
      //       ? `data:${image.mimetype};base64,${image.buffer}`
      //       : ''; // since image has already been converted to base64 in Gateway
      // }

      // Translate only if the field has changed, otherwise keep the existing translation
      let translatedFields: Record<string, string> = {};
      if (category && category !== existingCategory.category[langCode]) {
        translatedFields.category = (
          await this.translationService.translateJson({ category }, targetLang)
        ).category;
      } else if (
        existingCategory.category &&
        existingCategory.category[targetLang]
      ) {
        translatedFields.category = existingCategory.category[targetLang];
      }

      if (
        description &&
        description !== existingCategory.description[langCode]
      ) {
        translatedFields.description = (
          await this.translationService.translateJson(
            { description },
            targetLang,
          )
        ).description;
      } else if (
        existingCategory.description &&
        existingCategory.description[targetLang]
      ) {
        translatedFields.description = existingCategory.description[targetLang];
      }
      const toTranslate: Record<string, string> = {};
      if (category == existingCategory.category[langCode]) {
        toTranslate.category = category || '';
      }
      if (description == existingCategory.description[langCode]) {
        toTranslate.description = description || '';
      }

      if (Object.keys(toTranslate).length > 0) {
        const translated = await this.translationService.translateJson(
          toTranslate,
          targetLang,
        );
        translatedFields = { ...translatedFields, ...translated };
      }

      //Translate learning array separetly
      let learningData: { [key: string]: {} }[] = [];
      if (Array.isArray(learning) && learning.length > 0) {
        const existingLearning = Array.isArray(existingCategory.learning)
          ? existingCategory.learning
          : [];
        for (let i = 0; i < learning.length; i++) {
          const item = learning[i];
          const existingItem = existingLearning[i];
          if (existingItem) {
              if (existingItem[langCode] === item) {
                // No change → reuse existing translation
                learningData.push({
                  learn: {
                    [langCode]: item,
                    [targetLang]: existingItem[targetLang],
                  },
                });
              } else {
                // Changed → only then translate
                const translated = await this.translationService.translateJson(
                  { learn: item },
                  targetLang,
                );
                learningData.push({
                  learn: {
                    [langCode]: item,
                    [targetLang]: translated.learn,
                  },
                });
              }
          }
          else {
              // New item → translate
              const translated = await this.translationService.translateJson(
                { learn: item },
                targetLang,
              );
              learningData.push({
                learn: {
                  [langCode]: item,
                  [targetLang]: translated.learn,
                },
              })
          }
        }
      }

      const categoryData: any = {
        ...(category && {
          category: {
            [langCode]: category,
            [targetLang]: translatedFields.category,
          },
        }),
        ...(description && {
          description: {
            [langCode]: description,
            [targetLang]: translatedFields.description,
          },
        }),
        ...(typeof learningData !== 'undefined' && { learning: learningData }),
        ...(imageUrl && { imageUrl:imageUrl }),
        ...(colorCode && { colorCode }),
      };

      const result = await this.assessmentCategoryModel.findOneAndUpdate(
        { _id: id },
        { $set: categoryData },
        { new: true },
      );

      if (!result) {
        this.logger.log(LogMessages.CATEGORY_SERVICE.FAILED_TO_UPDATE_ASSESSMENT_CATEGORY);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message:
            ErrorMessages[langCode]?.FAILED_TO_UPDATE_ASSESSMENT_CATEGORY,
        });
      }

      return true;
    } catch (error) {
      this.logger.error(LogMessages.CATEGORY_SERVICE.FAILED_TO_UPDATE_ASSESSMENT_CATEGORY, error);
      throw error;
    }
  }

  /**
   * Deletes an assessment category by marking it as deleted in the database.
   *
   * @param deleteCategoryDto - Data transfer object containing the ID of the assessment category to delete.
   * @param loginUser - The logged-in user's data, including language code and company ID.
   * @returns A promise that resolves to `true` if the operation is successful.
   * @throws RpcException - Throws an exception if the category ID is invalid or if the deletion fails.
   */
  async deleteCategory(
    deleteCategoryDto: DeleteCategoryDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { id } = deleteCategoryDto;
      const { langCode, roleNames } = loginUser;

      const result = await this.assessmentCategoryModel.findOneAndUpdate(
        {
          _id: id,
          isEditable: true,
          isDeleted: false,
        },
        { $set: { isDeleted: true } },
        { new: true },
      );

      if (!result) {
        this.logger.log(LogMessages.CATEGORY_SERVICE.FAILED_TO_DELETE_ASSESSMENT_CATEGORY);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message:
            ErrorMessages[langCode]?.FAILED_TO_DELETE_ASSESSMENT_CATEGORY,
        });
      }

      return true;
    } catch (error) {
      this.logger.error(LogMessages.CATEGORY_SERVICE.FAILED_TO_DELETE_ASSESSMENT_CATEGORY, error);
      throw error;
    }
  }

  /**
   * Creates a new dimension within an assessment category.
   *
   * @param createDimensionDto - Data Transfer Object containing the details of the dimension to be created.
   * @param loginUser - The logged-in user's data, including language code and company ID.
   * @returns A promise that resolves to `true` if the operation is successful.
   * @throws RpcException - Throws an exception if the category is not found or if the creation fails.
   */
  async createDimension(
    createDimensionDto: CreateDimensionDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { categoryId, name, measures, indications, growthArea } =
        createDimensionDto;
      const { langCode, companyId } = loginUser;

      const targetLang =
        langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      const category = await this.assessmentCategoryModel.findOne({
        _id: new Types.ObjectId(categoryId),
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      });
      if (!category) {
        this.logger.log(LogMessages.CATEGORY_SERVICE.ASSESSMENT_CATEGORY_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.ASSESSMENT_CATEGORY_NOT_FOUND,
        });
      }

      const dimensions: any = category.dimensions || [];

      // Prepare fields to translate
      const toTranslate: Record<string, string> = {};
      // if (name) toTranslate.name = name;
      // if (measures) toTranslate.measures = measures;
      // if (indications) toTranslate.indications = indications;
      // if (growthArea) toTranslate.growthArea = growthArea;

      // Translate fields to target language
      // const translatedFields = Object.keys(toTranslate).length
      //   ? await this.translationService.translateJson(toTranslate, targetLang)
      //   : {};
      const translatedFields:any = {}

      // Generate a new dimension object with translations
      const newDimension = {
        name: name
          ? {
              [langCode]: name,
              [targetLang]: translatedFields?.name || name,
            }
          : {},
        measures: measures
          ? {
              [langCode]: measures,
              [targetLang]: translatedFields?.measures || measures,
            }
          : undefined,
        indications: indications
          ? {
              [langCode]: indications,
              [targetLang]: translatedFields?.indications || indications,
            }
          : undefined,
        growthArea: growthArea
          ? {
              [langCode]: growthArea,
              [targetLang]: translatedFields?.growthArea || growthArea,
            }
          : undefined,
      };

      // Add the new dimension to the dimensions array
      dimensions.push({
        name: newDimension.name || {},
        measures: newDimension.measures || {},
        indications: newDimension.indications || {},
        growthArea: newDimension.growthArea || {},
        isDeleted: false, // Ensure isDeleted is always false during creation
      });

      // Save the updated category
      category.dimensions = dimensions || [];
      await category.save();

      return true;
    } catch (error) {
      this.logger.error(LogMessages.CATEGORY_SERVICE.FAILED_TO_CREATE_DIMENSION, error);
      throw error;
    }
  }

  /**
   * Updates an existing dimension in an assessment category.
   *
   * @param updateDimensionDto - Data Transfer Object containing the updated details of the dimension.
   * @param loginUser - The logged-in user's data, including language code and company ID.
   * @returns A promise that resolves to `true` if the operation is successful.
   * @throws RpcException - Throws an exception if the category or dimension is not found or if the update fails.
   */
  async updateDimension(
    updateDimensionDto: UpdateDimensionDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const {
        categoryId,
        dimensionId,
        name,
        measures,
        indications,
        growthArea,
      } = updateDimensionDto;
      const { langCode, companyId } = loginUser;

      const targetLang =
        langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      // Find the category and dimension
      const category = await this.assessmentCategoryModel.findOne({
        _id: new Types.ObjectId(categoryId),
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
        dimensions: {
          $elemMatch: {
            _id: new Types.ObjectId(dimensionId),
            isDeleted: false,
          },
        },
      });

      if (!category) {
        this.logger.log(LogMessages.CATEGORY_SERVICE.ASSESSMENT_CATEGORY_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.INVALID_CATEGORY_OR_DIMENSION_ID,
        });
      }

      const dimension = category.dimensions.find(
        (d: any) => d._id.toString() === dimensionId,
      );
      const updateFields: any = {};

      // Helper function for translation comparison
      const getTranslatedField = async (
        fieldName: 'name' | 'measures' | 'indications' | 'growthArea',
        value: string,
      ) => {
        const existingValue = dimension?.[fieldName]?.[langCode];
        if (existingValue === value) return undefined;

        const translated = await this.translationService.translateJson(
          { [fieldName]: value },
          targetLang,
        );
        return {
          [langCode]: value,
          [targetLang]: translated?.[fieldName] || value,
        };
      };

      // Prepare updated fields
      if (name !== undefined) {
        const translated = await getTranslatedField('name', name);
        if (translated) updateFields['dimensions.$[dim].name'] = translated;
      }
      if (measures !== undefined) {
        const translated = await getTranslatedField('measures', measures);
        if (translated) updateFields['dimensions.$[dim].measures'] = translated;
      }
      if (indications !== undefined) {
        const translated = await getTranslatedField('indications', indications);
        if (translated)
          updateFields['dimensions.$[dim].indications'] = translated;
      }
      if (growthArea !== undefined) {
        const translated = await getTranslatedField('growthArea', growthArea);
        if (translated)
          updateFields['dimensions.$[dim].growthArea'] = translated;
      }

      if (Object.keys(updateFields).length > 0) {
        const updateResult = await this.assessmentCategoryModel.updateOne(
          {
            _id: new Types.ObjectId(categoryId),
            companyId: new Types.ObjectId(companyId),
            isDeleted: false,
          },
          { $set: updateFields },
          {
            arrayFilters: [
              {
                'dim._id': new Types.ObjectId(dimensionId),
                'dim.isDeleted': false,
              },
            ],
          },
        );

        if (!updateResult.modifiedCount) {
          this.logger.log(LogMessages.CATEGORY_SERVICE.DIMENSION_NOT_FOUND);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_DIMENSION,
          });
        }
      }

      return true;
    } catch (error) {
      this.logger.error(LogMessages.CATEGORY_SERVICE.FAILED_TO_UPDATE_DIMENSION, error);
      throw error;
    }
  }

  /**
   * Retrieves a list of dimensions within a specific assessment category.
   *
   * @param dimensionListhDto - Data Transfer Object containing search and pagination parameters.
   * @param loginUser - The logged-in user's data, including language code and company ID.
   * @returns A promise that resolves to an object containing pagination details and the list of dimensions.
   * @throws RpcException - Throws an exception if the user does not have permission or if the retrieval fails.
   */
  async getDimensionList(
    dimensionListhDto: GetDimensionsListDto,
    pagination: PaginationParams | null,
    loginUser: ILoginUserData,
  ): Promise<{
    page?: number;
    limit?: number;
    total: number;
    result: any[];
  }> {
    try {
      const { categoryId, search } = dimensionListhDto;
      const { companyId } = loginUser;
      const {
        page,
        limit,
        sortField = 'createdAt',
        sortOrder = 'desc',
      } = pagination || {};

      const matchStage: any = {
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      };
      if (categoryId && categoryId !== '') {
        matchStage._id = new Types.ObjectId(categoryId);
      }

      // Prepare skip/limit for pagination
      const skip = page && limit ? (page - 1) * limit : 0;

      // Always match only non-deleted dimensions
      const matchDimension: any = {
        'dimensions.isDeleted': false,
      };
      if (search) {
        matchDimension.$or = [
          { 'dimensions.name.en': { $regex: search, $options: 'i' } },
          { 'dimensions.name.es': { $regex: search, $options: 'i' } },
        ];
      }

      // Build aggregation pipeline
      const aggregation: any[] = [
        { $match: matchStage },
        { $unwind: '$dimensions' },
        { $match: matchDimension },
        {
          $sort: {
            [`dimensions.${sortField}`]: sortOrder === 'asc' ? 1 : -1,
          },
        },
        {
          $project: {
            _id: 0,
            categoryId: '$_id',
            isEditable: '$dimensions.isEditable',
            categoryName: '$category',
            dimensionId: '$dimensions._id',
            name: '$dimensions.name',
            measures: '$dimensions.measures',
            indications: '$dimensions.indications',
            growthArea: '$dimensions.growthArea',
            sortOrder: '$dimensions.sortOrder',
          },
        },
      ];

      // If pagination is requested, use $facet for paginated result and total count
      if (pagination && page != null && limit != null) {
        aggregation.push({
          $facet: {
            result: [{ $skip: skip }, { $limit: limit }],
            total: [{ $count: 'count' }],
          },
        });

        // After aggregation, extract result, total, and add page/limit
        const resultAggregation =
          await this.assessmentCategoryModel.aggregate(aggregation);
        const facetResult = resultAggregation[0] || {};
        const result = facetResult.result || [];
        const total = facetResult.total?.[0]?.count || 0;

        return {
          result,
          page: page ?? 1,
          limit: limit ?? 0,
          total,
        };
      } else {
        // If no pagination, group all results and count
        aggregation.push({
          $group: {
            _id: null,
            result: { $push: '$$ROOT' },
            total: { $sum: 1 },
          },
        });
      }
      const resultAggregation =
        await this.assessmentCategoryModel.aggregate(aggregation);
      const total = resultAggregation[0]?.total[0]?.count || 0;
      const result = resultAggregation[0]?.result || [];

      return {
        result,
        total,
      };
    } catch (error) {
      this.logger.error(LogMessages.CATEGORY_SERVICE.FAILED_TO_GET_DIMENSION_LIST, error);
      throw error;
    }
  }

  /**
   * Retrieves a specific dimension by its ID within a given category.
   *
   * @param getDimensionDto - Data Transfer Object containing the category ID and dimension ID.
   * @param loginUser - The logged-in user's data, including language code and company ID.
   * @returns A promise that resolves to the found dimension or null if not found.
   * @throws RpcException - Throws an exception if the category or dimension is not found.
   */
  async getDimensionDetail(
    getDimensionDetailDto: GetDimensionDetailDto,
    loginUser: ILoginUserData,
  ): Promise<any | null> {
    try {
      const { categoryId, dimensionId } = getDimensionDetailDto;
      const { langCode, companyId } = loginUser;

      const aggregation = [
        {
          $match: {
            _id: new Types.ObjectId(categoryId),
            companyId: new Types.ObjectId(companyId),
            isDeleted: false,
            dimensions: {
              $elemMatch: {
                _id: new Types.ObjectId(dimensionId),
                isDeleted: false,
              },
            },
          },
        },
        {
          $project: {
            _id: 1,
            category: 1,
            dimension: {
              $filter: {
                input: '$dimensions',
                as: 'dim',
                cond: {
                  $and: [
                    { $eq: ['$$dim._id', new Types.ObjectId(dimensionId)] },
                    { $eq: ['$$dim.isDeleted', false] },
                  ],
                },
              },
            },
          },
        },
        { $unwind: '$dimension' },
      ];

      const aggResult = await this.assessmentCategoryModel.aggregate(aggregation);
      const aggCategory = aggResult?.[0];
      if (!aggCategory || !aggCategory.dimension) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.DIMENSION_NOT_FOUND,
        });
      }
      return {
        categoryId: aggCategory._id,
        categoryName: aggCategory.category,
        dimension: aggCategory.dimension,
      };
    } catch (error) {
      this.logger.error(LogMessages.CATEGORY_SERVICE.FAILED_TO_GET_DIMENSION_DETAIL, error);
      throw error;
    }
  }

  /**
   * Deletes a dimension from an assessment category.
   *
   * @param categoryId - The ID of the category containing the dimension.
   * @param dimensionId - The ID of the dimension to delete.
   * @param loginUser - The logged-in user's data, including language code and company ID.
   * @returns A promise that resolves to `true` if the operation is successful.
   * @throws RpcException - Throws an exception if the category or dimension is not found or if the deletion fails.
   */
  async deleteDimension(
    deleteDimensionDto: DeleteDimensionDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    const { companyId, langCode } = loginUser;
    const { categoryId, dimensionId } = deleteDimensionDto;
 
    let tet = {
      _id: new Types.ObjectId(categoryId),
      companyId: new Types.ObjectId(companyId),
      isDeleted: false,
      'dimensions._id': new Types.ObjectId(dimensionId),
    };
    const category = await this.assessmentCategoryModel.findOne(tet);

    const dimension = category?.dimensions?.find(
      (dim: any) =>
        dim._id.toHexString() == new Types.ObjectId(dimensionId) &&
        !dim.isDeleted,
    );

    if (!dimension) {
      throw new RpcException({
        statusCode: StatusCodeEnum.NOT_FOUND,
        message: ErrorMessages[langCode]?.DIMENSION_NOT_FOUND,
      });
    }
    if (!dimension.isEditable) {
      this.logger.log(LogMessages.CATEGORY_SERVICE.DIMENSION_CANNOT_BE_EDITED);
      throw new RpcException({
        statusCode: StatusCodeEnum.NOT_FOUND,
        message: ErrorMessages[langCode]?.DIMENSION_CANNOT_BE_EDITED,
      });
    }

    const result = await this.assessmentCategoryModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(categoryId),
        companyId: new Types.ObjectId(companyId),
        'dimensions._id': new Types.ObjectId(dimensionId),
        isDeleted: false,
      },
      {
        $set: {
          'dimensions.$.isDeleted': true,
        },
      },
      { new: true }, 
    );

    if (!result) {
      this.logger.log(LogMessages.CATEGORY_SERVICE.FAILED_TO_DELETE_DIMENSION);
      throw new RpcException({
        statusCode: StatusCodeEnum.NOT_FOUND,
        message: ErrorMessages[langCode]?.DIMENSION_NOT_FOUND,
      });
    }

    return true;
  }
}
