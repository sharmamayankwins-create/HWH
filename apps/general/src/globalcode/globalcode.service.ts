import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  AppLogger,
  Common,
  ErrorMessages,
  GlobalCode,
  GlobalCodeCategory,
  GlobalCodeCategoryDocument,
  GlobalCodeDocument,
  ILoginUserData,
  LogMessages,
  PaginationParams,
  StatusCodeEnum,
} from '@app/common';
import { RpcException } from '@nestjs/microservices';
import {
  CreateGlobalCodeDto,
  DeleteGlobalCodeDto,
  GetGlobalCodeCategoryDto,
  GetGlobalCodesDto,
  UpdateGlobalCodeDto,
} from './dto/globalcode.dto';

@Injectable()
export class GlobalCodeService {
  private readonly logger: AppLogger;
  constructor(
    @InjectModel(GlobalCode.name)
    private globalCodesModel: Model<GlobalCodeDocument>,
    @InjectModel(GlobalCodeCategory.name)
    private globalCodeCategoryModel: Model<GlobalCodeCategoryDocument>,
    private readonly loggerService: AppLogger,
  ) {
      this.logger = this.loggerService.withContext(GlobalCodeService.name);
    }


  /**
   * Retrieves the global code for external apis
   * @returns A promise that resolves to the found globalcode or nulld.
   */
  async getGlobalCode(value): Promise<GlobalCode | null> {
    return this.globalCodesModel.findOne({ value: value }).exec();
  }
  async getMultipleGlobalCodesByValue(
    values: string[],
  ): Promise<Record<string, GlobalCodeDocument>> {
    const globalCodes = await this.globalCodesModel
      .find({ value: { $in: values }, isDeleted: false })
      .lean<GlobalCodeDocument[]>(); // Proper typing

    const codeMap: Record<string, GlobalCodeDocument> = {};

    for (const code of globalCodes) {
      codeMap[code.value.toLowerCase()] = code;
    }

    return codeMap;
  }

  /**
   * Retrieves the global code data.
   * @returns A promise that resolves to the found globalcode or null.
   */
  async getByAttribute(attributes: object): Promise<GlobalCode | null> {
    return this.globalCodesModel.findOne(attributes).exec();
  }

  /**
   * @description Function to get user types
   * @param loginUser
   * @returns
   */
  async getUserTypes() {
    try {
      // Match condition to filter by category 'userType'
      const userTypeCategory = await this.globalCodeCategoryModel.findOne({
        value: 'userType',
        isActive: true,
        isDeleted: false,
      });
      if (!userTypeCategory) {
        this.logger.error(LogMessages.GLOBAL_CODE_SERVICE.GLOBAL_CODE_CATEGORY_NOT_FOUND);  
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG]?.GLOBAL_CODE_CATEGORY_NOT_FOUND,
        });
      }
      const matchCondition: any = {
        isActive: true,
        isDeleted: false,
        categoryId: userTypeCategory._id,
      };

      // Fetch user types
      const userTypes = await this.globalCodesModel
        .find(matchCondition, { name: 1, value: 1 })
        .sort({ name: 1 })
        .exec();

      return userTypes;
    } catch (error) {
      this.logger.error(LogMessages.GLOBAL_CODE_SERVICE.FAILED_TO_GET_USER_TYPES, error);
      throw error;
    }
  }

  /**
   * @description Function to get global categories
   * @param getGlobalCodeCategoryDto
   * @returns
   */
  async getGlobalCategories(
    getGlobalCodeCategoryDto: GetGlobalCodeCategoryDto,
    loginUser: ILoginUserData,
  ): Promise<GlobalCodeCategory[]> {
    try {
      const { companyId } = loginUser;
      const { search } = getGlobalCodeCategoryDto;
      const matchCondition: any = {
        companyId: new Types.ObjectId(companyId),
        isActive: true,
        isDeleted: false,
      };

      // Optional search on category field
      if (search && search.trim() !== '') {
        matchCondition.name = { $regex: search, $options: 'i' };
      }

      // Fetch categories from GlobalCodeCategoryModel instead of globalCodesModel
      const categories = await this.globalCodeCategoryModel
        .find(matchCondition, { name: 1, isEditable: 1 })
        .sort({ name: 1 })
        .exec();

      return categories;
    } catch (error) {
      this.logger.error(LogMessages.GLOBAL_CODE_SERVICE.FAILED_TO_GET_GLOBAL_CATEGORIES, error);
      throw error;
    }
  }

  /**
   * @description Function to get global codes list
   * @param getGlobalCodesDto
   * @returns
   */
  async getGlobalCodeList(
    getGlobalCodesDto: GetGlobalCodesDto,
    pagination: PaginationParams,
    loginUser: ILoginUserData,
  ) {
    try {
      const { companyId, langCode } = loginUser;
      const { categoryId, categoryName, search } = getGlobalCodesDto;
      let { page, limit, sortField = 'name', sortOrder = 'desc' } = pagination;

      // Match condition to filter by type (categoryId)
      const matchCondition: any = {
        isActive: true,
        isDeleted: false,
        companyId: new Types.ObjectId(companyId),
      };

      //Check either by categoryID or by categoryName
      if (categoryId && categoryId !== '') {
        matchCondition.categoryId = new Types.ObjectId(categoryId);
      } else if (categoryName && categoryName.trim() !== '') {
        //Fetch category Id from name to pass in the matchCondition
        const categoryData = await this.globalCodeCategoryModel.findOne({
          value: categoryName,
          isDeleted: false,
          isActive: true,
        });
        if (!categoryData) {
          this.logger.log(LogMessages.GLOBAL_CODE_SERVICE.GLOBAL_CODE_CATEGORY_NOT_FOUND)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.GLOBAL_CODE_CATEGORY_NOT_FOUND,
          });
        }
        matchCondition.categoryId = new Types.ObjectId(
          categoryData._id as string,
        );
      }

      if (search && search !== '') {
        matchCondition.$or = [
          { name: { $regex: search, $options: 'i' } },
          { category: { $regex: search, $options: 'i' } },
          { value: { $regex: search, $options: 'i' } },
        ];
      }

      // If pagination is not sent (page and limit are null), fetch all data without pagination
      if (page == null || limit == null) {
        // Lookup to join category details from global-code-categories
        const globalCodes = await this.globalCodesModel.aggregate([
          { $match: matchCondition },
          {
            $lookup: {
              from: 'global_code_categories',
              localField: 'categoryId',
              foreignField: '_id',
              as: 'category',
            },
          },
          { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
          {
            $project: {
              _id: 1,
              name: 1,
              value: 1,
              categoryId: 1,
              categoryName: '$category.name',
              categoryValue: '$category.value',
              description: 1,
              isEditable: 1,
              createdAt: 1,
              updatedAt: 1,
            },
          },
          { $sort: { name: 1 } },
        ]);

        return {
          result: globalCodes,
          total: globalCodes.length,
        };
      }

      const skip = (page - 1) * limit;
      // Build the aggregation pipeline for paginated results and total count
      const aggregationPipeline: any = [
        { $match: matchCondition },
        {
          $lookup: {
            from: 'global_code_categories',
            localField: 'categoryId',
            foreignField: '_id',
            as: 'category',
          },
        },
        { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            name: 1,
            value: 1,
            categoryId: 1,
            categoryName: '$category.name',
            description: 1,
            isEditable: 1,
            createdAt: 1,
            updatedAt: 1,
          },
        },
        {
          $facet: {
            result: [
              { $sort: { [sortField]: sortOrder === 'asc' ? 1 : -1 } },
              { $skip: skip },
              { $limit: limit },
            ],
            totalCount: [{ $count: 'count' }],
          },
        },
      ];

      const [facetResult] =
        await this.globalCodesModel.aggregate(aggregationPipeline);
      const globalCodes = facetResult?.result || [];
      const totalCount = facetResult?.totalCount?.[0]?.count || 0;

      return {
        result: globalCodes,
        total: totalCount,
        page,
        limit,
      };
    } catch (error) {
      this.logger.error(LogMessages.GLOBAL_CODE_SERVICE.FAILED_TO_GET_GLOBAL_CODE_LIST, error);
      throw error;
    }
  }

  /**
   * @description Function to create global code
   * @param createDto
   * @param loginUser
   * @returns
   */
  async createGlobalCode(
    createGlobalCodeDto: CreateGlobalCodeDto,
    loginUser: ILoginUserData,
  ) {
    try {
      const { _id, companyId, langCode } = loginUser;
      const { categoryId, name, value, description } = createGlobalCodeDto;

      // Check if its the valid categoryId
      const categoryExist = await this.globalCodeCategoryModel.findOne({
        _id: new Types.ObjectId(categoryId),
        isDeleted: false,
      });
      if (!categoryExist) {
        this.logger.log(LogMessages.GLOBAL_CODE_SERVICE.GLOBAL_CODE_CATEGORY_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.GLOBAL_CODE_CATEGORY_NOT_FOUND,
        });
      }

      //check if category is editable of not
      if (categoryExist.isEditable == false) {
        this.logger.log(LogMessages.GLOBAL_CODE_SERVICE.GLOBAL_CODE_CATEGORY_NOT_EDITIBLE)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.GLOBAL_CODE_CATEGORY_NOT_EDITIBLE,
        });
      }

      // Check if a global code with the same categoryId, companyId, and (name or value) already exists
      const existingCode = await this.globalCodesModel.findOne({
        categoryId: new Types.ObjectId(categoryId),
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
        $or: [{ name: name }, { value: value }],
      });

      if (existingCode) {
        this.logger.log(LogMessages.GLOBAL_CODE_SERVICE.GLOBAL_CODE_ALREADY_EXISTS);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.GLOBAL_CODE_ALREADY_EXISTS,
        });
      }

      const finalData = {
        categoryId: new Types.ObjectId(categoryId),
        name,
        value,
        description,
        companyId: new Types.ObjectId(companyId),
        createdBy: new Types.ObjectId(_id),
      };

      const newGlobalCode = new this.globalCodesModel(finalData);
      const result = await newGlobalCode.save();
      return result;
    } catch (error) {
      this.logger.error(LogMessages.GLOBAL_CODE_SERVICE.FAILED_TO_CREATE_GLOBAL_CODE, error);
      throw error;
    }
  }

  /**
   * @description Function to update global code
   * @param updateDto
   * @param loginUser
   * @returns
   */
  async updateGlobalCode(
    updateGlobalCodeDto: UpdateGlobalCodeDto,
    loginUser: ILoginUserData,
  ) {
    try {
      const { langCode, companyId } = loginUser;
      const { id, categoryId, name, value } = updateGlobalCodeDto;

      // Fetch the global code and populate categoryId to get category details
      const globalCode: any = await this.globalCodesModel
        .findOne({
          _id: new Types.ObjectId(id),
          isDeleted: false,
          companyId: new Types.ObjectId(companyId),
        })
        .populate('categoryId');

      if (!globalCode) {
        this.logger.log(LogMessages.GLOBAL_CODE_SERVICE.GLOBAL_CODE_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.GLOBAL_CODE_NOT_FOUND,
        });
      }

      const isEditable: boolean = globalCode.categoryId?.isEditbale;
      //check if exist then the isEditableMode is false
      if (isEditable == false) {
        this.logger.log(LogMessages.GLOBAL_CODE_SERVICE.CANNOT_EDIT_GLOBAL_CODE);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.CANNOT_EDIT_GLOBAL_CODE,
        });
      }

      // Check if the global code already exists for the companyId with same name and category
      // Check if a global code with the same categoryId, companyId, and (name or value) already exists (excluding current id)
      const existingCode = await this.globalCodesModel.findOne({
        categoryId: new Types.ObjectId(categoryId),
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
        _id: { $ne: new Types.ObjectId(id) }, // Exclude the current ID from the check
        $or: [{ name: name }, { value: value }],
      });
      if (existingCode) {
        this.logger.log(LogMessages.GLOBAL_CODE_SERVICE.GLOBAL_CODE_ALREADY_EXISTS);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.GLOBAL_CODE_ALREADY_EXISTS,
        });
      }

      await this.globalCodesModel.findOneAndUpdate(
        { _id: id },
        { $set: { name, value } },
        { new: true },
      );
      return true;
    } catch (error) {
      this.logger.error(LogMessages.GLOBAL_CODE_SERVICE.FAILED_TO_UPDATE_GLOBAL_CODE, error);
      throw error;
    }
  }

  /**
   * @description Function to remove global code
   * @param removeDto
   * @param loginUser
   * @returns
   */
  async deleteGlobalCode(
    deleteGlobalCodeDto: DeleteGlobalCodeDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { langCode, _id, companyId } = loginUser;
      const { id } = deleteGlobalCodeDto;

      // Fetch the global code to check its status
      // Fetch the global code and populate categoryId to get category details
      const globalCode: any = await this.globalCodesModel
        .findOne({
          _id: new Types.ObjectId(id),
          isDeleted: false,
          companyId: new Types.ObjectId(companyId),
        })
        .populate('categoryId');

      if (!globalCode) {
        this.logger.log(LogMessages.GLOBAL_CODE_SERVICE.GLOBAL_CODE_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.GLOBAL_CODE_NOT_FOUND,
        });
      }

      const isEditable: boolean = globalCode.categoryId?.isEditable;
      //check if exist then the isEditableMode is false
      if (isEditable == false) {
        this.logger.log(LogMessages.GLOBAL_CODE_SERVICE.CANNOT_EDIT_GLOBAL_CODE);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.CANNOT_EDIT_GLOBAL_CODE,
        });
      }

      await this.globalCodesModel.findOneAndUpdate(
        { _id: new Types.ObjectId(id) },
        {
          $set: {
            isDeleted: true,
            updatedBy: new Types.ObjectId(_id),
          },
        },
        { new: true },
      );

      return true;
    } catch (error) {
      this.logger.error(LogMessages.GLOBAL_CODE_SERVICE.FAILED_TO_DELETE_GLOBAL_CODE, error);
      throw error;
    }
  }
}
