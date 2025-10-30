import { Injectable } from '@nestjs/common';
import { CreateBundleDto, DeleteBundleDto, GetBundleDetailDto, ListBundleDto, UpdateBundleDto, UpdateBundleStatusDto } from './dto/bundle.dto';
import {
  Bundle,
  BundleDocument,
  GoogleTranslateService,
  StatusCodeEnum,
  ErrorMessages,
  ILoginUserData,
  Common,
  PaginationParams,
  AppLogger,
  S3Service,
  LogMessages,
  BundleStatus,
} from '@app/common';
import { RpcException } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';


@Injectable()
export class BundleService {
  private readonly logger: AppLogger;

  constructor(
    @InjectModel(Bundle.name)
    private bundleModel: Model<BundleDocument>,
    private readonly translationService: GoogleTranslateService,
    private readonly loggerService: AppLogger,
    private readonly s3Service: S3Service,
  ) {
    this.logger = this.loggerService.withContext(BundleService.name);
  }

  // Bundle List with Pagination & Search
  async bundleList(
    getBundleListDto: ListBundleDto,
    pagination: PaginationParams | null,
    loginUser: ILoginUserData,
  ) {
    try {
      const { companyId } = loginUser;
      const { search } = getBundleListDto;

      let { page, limit, sortField = 'createdAt', sortOrder = 'desc' } = pagination || {};
      const shouldPaginate =
        page != null && limit != null;

      const sortStage = { [sortField]: sortOrder === 'desc' ? -1 : 1 };

      const matchSearch = search ? {
        $or: [
          { 'title.en': { $regex: search, $options: 'i' } },
          { 'title.es': { $regex: search, $options: 'i' } },
          { 'status': { $regex: search, $options: 'i' } },
          {
            $expr: {
              $regexMatch: {
                input: { $toString: '$price' },
                regex: search,
                options: 'i'
              }
            }
          }
        ]
      } : {};

      const matchStage = {
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
        ...matchSearch
      };

      const pipeline: any[] = [
        { $match: matchStage },

        // Lookup courses to count total lessons(======need to add theaggregation for lessions count ======)
        {
          $lookup: {
            from: 'courses',
            localField: 'courseIds', // need to ask cliend that does the bundle is only for courses 
            foreignField: '_id',
            as: 'courses',
          },
        },
        {
          $addFields: {
            totalLessons: { $size: '$courses' },
          },
        },

        // Sort
        { $sort: sortStage },

        // Only include useful fields
        {
          $project: {
            _id: 1,
            title: 1,
            description: 1,
            price: 1,
            imageUrl: 1,
            status: 1,
            totalLessons: 1,
            createdAt: 1,
            updatedAt: 1,
          },
        }
      ];

      if (shouldPaginate) {
        pipeline.push({
          $facet: {
            data: [
              { $skip: (page - 1) * limit },
              { $limit: limit },
            ],
            totalCount: [{ $count: 'count' }],
          },
        });

        const result = await this.bundleModel.aggregate(pipeline);
        const bundles = result[0]?.data || [];
        const total = result[0]?.totalCount[0]?.count || 0;

        // Add signed URL
        const finalResult = await Promise.all(
          bundles.map(async (bundle: any) => ({
            ...bundle,
            imageUrl: bundle.imageUrl ? await this.s3Service.getPresignedUrl(bundle.imageUrl) : null,
          }))
        );

        return {
          result: finalResult,
          total,
          page,
          limit,
        };
      } else {
        const bundles = await this.bundleModel.aggregate(pipeline);

        const finalResult = await Promise.all(
          bundles.map(async (bundle: any) => ({
            ...bundle,
            imageUrl: bundle.image ? await this.s3Service.getPresignedUrl(bundle.image) : null,
          }))
        );

        return {
          result: finalResult,
          total: finalResult.length,
        };
      }
    } catch (error) {
      this.logger.error(LogMessages.BUNDLE_SERVICE.FAILED_TO_FETCHED_BUNDLE, error);
      throw error;
    }
  }

  // Create Bundle
  async createBundle(
    createBundleDto: CreateBundleDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { title, price, description, imageUrl, status } = createBundleDto;
      const { langCode, companyId, userId } = loginUser;

      const targetLang =
        langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      const existingBundle = await this.bundleModel.findOne({
        companyId: new Types.ObjectId(companyId),
        $or: [
          { 'title.en': { $regex: `^${title}$`, $options: 'i' } },
          { 'title.es': { $regex: `^${title}$`, $options: 'i' } },
        ],
        isDeleted: false,
      });

      if (existingBundle) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.BUNDLE_ALREADY_EXISTS,
        });
      }

      // Translate title & description
      const toTranslate: Record<string, string> = {
        title: title || '',
        description: description || '',
      };

      const translatedFields = await this.translationService.translateJson(
        toTranslate,
        targetLang,
      );

      const bundleData = {
        companyId: new Types.ObjectId(companyId),
        title: {
          [langCode]: title,
          [targetLang]: translatedFields.title,
        },
        description: {
          [langCode]: description,
          [targetLang]: translatedFields.description,
        },
        price,
        status,
        createdBy: new Types.ObjectId(userId),
        ...(imageUrl && { imageUrl }),
      };

      const newBundle = new this.bundleModel(bundleData);
      const result = await newBundle.save();

      if (!result) {
        this.logger.log(LogMessages.BUNDLE_SERVICE.FAILED_TO_CREATE_BUNDLE);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message:
            ErrorMessages[langCode]?.FAILED_TO_CREATE_BUNDLE
        });
      }

      return true;
    } catch (error) {
      this.logger.error(
        LogMessages.BUNDLE_SERVICE.FAILED_TO_CREATE_BUNDLE,
        error,
      );
      throw error;
    }
  }

  // Get Bundle Detail by ID
  async getBundleDetailById(
    getBundleDetailDto: GetBundleDetailDto,
    loginUser: ILoginUserData,
  ): Promise<Bundle | null> {
    try {
      const { id } = getBundleDetailDto;
      const { langCode, companyId } = loginUser;

      const existedBundle = await this.bundleModel.findOne({
        _id: new Types.ObjectId(id),
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      });

      if (!existedBundle) {
        this.logger.log(LogMessages.BUNDLE_SERVICE.BUNDLE_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.BUNDLE_NOT_FOUND,
        });
      }

      if (existedBundle && existedBundle.imageUrl !== '') {
        existedBundle.imageUrl = await this.s3Service.getPresignedUrl(existedBundle.imageUrl);
      }

      return existedBundle;
    } catch (error) {
      this.logger.error(LogMessages.BUNDLE_SERVICE.FAILED_TO_GET_BUNDLE_DETAIL, error);
      throw error;
    }
  }

  // Update Bundle
  async updateBundle(
    updateBundleDto: UpdateBundleDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { id, title, price, description, imageUrl, status } = updateBundleDto;
      const { langCode, companyId, userId } = loginUser;

      const targetLang =
        langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      // Check if bundle exists
      const existingBundle = await this.bundleModel.findOne({
        _id: id,
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      });

      if (!existingBundle) {
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.BUNDLE_NOT_FOUND,
        });
      }

      // Unique name check (Exclude current bundle)
      if (title) {
        const duplicateBundle = await this.bundleModel.findOne({
          companyId: new Types.ObjectId(companyId),
          isDeleted: false,
          _id: { $ne: id }, // Exclude current bundle
          $or: [
            { 'title.en': { $regex: `^${title}$`, $options: 'i' } },
            { 'title.es': { $regex: `^${title}$`, $options: 'i' } },
          ],
        });

        if (duplicateBundle) {
          this.logger.log(LogMessages.BUNDLE_SERVICE.BUNDLE_ALREADY_EXISTS);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.BUNDLE_ALREADY_EXISTS,
          });
        }
      }

      // Translation if Title/Description changed
      let translatedFields: Record<string, string> = {};
      const toTranslate: Record<string, string> = {};

      if (title && title !== existingBundle.title[langCode]) {
        toTranslate.title = title;
      }
      if (description && description !== existingBundle.description[langCode]) {
        toTranslate.description = description;
      }

      if (Object.keys(toTranslate).length > 0) {
        translatedFields = await this.translationService.translateJson(
          toTranslate,
          targetLang,
        );
      }

      // Prepare update data
      const bundleData: any = {
        ...(title && {
          title: {
            [langCode]: title,
            [targetLang]: translatedFields.title || existingBundle.title[targetLang],
          },
        }),
        ...(description && {
          description: {
            [langCode]: description,
            [targetLang]: translatedFields.description || existingBundle.description[targetLang],
          },
        }),
        ...(price !== undefined && { price }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(status !== undefined && { status }),
        updatedBy: new Types.ObjectId(userId),
      };

      // Update DB
      const result = await this.bundleModel.findOneAndUpdate(
        { _id: id },
        { $set: bundleData },
        { new: true },
      );

      if (!result) {
        this.logger.log(LogMessages.BUNDLE_SERVICE.FAILED_TO_UPDATE_BUNDLE);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_BUNDLE,
        });
      }

      return true;
    } catch (error) {
      this.logger.error(LogMessages.BUNDLE_SERVICE.FAILED_TO_UPDATE_BUNDLE, error);
      throw error;
    }
  }


  // Soft Delete Bundle
  async deleteBundle(
    deleteBundleDto: DeleteBundleDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { id } = deleteBundleDto;
      const { langCode, userId } = loginUser;

      const result = await this.bundleModel.findOneAndUpdate(
        {
          _id: id,
          isDeleted: false,
        },
        {
          $set: {
            isDeleted: true,
            updatedBy: new Types.ObjectId(userId),
          }
        },
        { new: true },
      );

      if (!result) {
        this.logger.error(LogMessages.BUNDLE_SERVICE.FAILED_TO_DELETE_BUNDLE);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.BUNDLE_NOT_FOUND,
        });
      }

      return true;
    } catch (error) {
      this.logger.error(LogMessages.BUNDLE_SERVICE.FAILED_TO_DELETE_BUNDLE, error);
      throw error;
    }
  }

  // Update Bundle Status
  async updateStatus(
    updateBundleStatusDto: UpdateBundleStatusDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { id, isActive, status } = updateBundleStatusDto;
      const { _id: userId, langCode } = loginUser;

      // Find bundle
      const existingBundle = await this.bundleModel.findOne({
        _id: new Types.ObjectId(id),
        isDeleted: false,
      });
      if (!existingBundle) {
        this.logger.log(LogMessages.BUNDLE_SERVICE.BUNDLE_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.BUNDLE_NOT_FOUND,
        });
      }

      const updateData: any = {};
            // Check for status and bundle status then update accordingly
            if (status) {
              if (
                status == BundleStatus.DRAFT &&
                existingBundle.status == BundleStatus.PUBLISHED
              ) {
                this.logger.log(LogMessages.BUNDLE_SERVICE.PUBLISHED_BUNDLE_CANT_BE_DRAFTED);
                throw new RpcException({
                  statusCode: StatusCodeEnum.BAD_REQUEST,
                  message:
                    ErrorMessages[langCode]?.PUBLISHED_BUNDLE_CANT_BE_DRAFTED,
                });
              } else {
                if (
                  status == BundleStatus.PUBLISHED &&
                  existingBundle.status == BundleStatus.DRAFT
                ) {
                  updateData.status = status;
                }
              }
            }
            // Check if isActive is provided and update accordingly
            if (isActive == true || isActive == false) {
              if (existingBundle.status !== BundleStatus.PUBLISHED) {
                this.logger.log(LogMessages.BUNDLE_SERVICE.CANNOT_UPDATE_STATUS_OF_DRAFT_BUNDLE);
                throw new RpcException({
                  statusCode: StatusCodeEnum.BAD_REQUEST,
                  message:
                    ErrorMessages[langCode]?.CANNOT_UPDATE_STATUS_OF_DRAFT_BUNDLE,
                });
              }
              updateData.isActive = isActive;
            }
      //  Update status
      const updatedBundle = await this.bundleModel.findOneAndUpdate(
        { _id: new Types.ObjectId(id) },
        {
          $set: {
            isActive,
            status,
            updatedBy: new Types.ObjectId(userId),
          },
        },
        { new: true, runValidators: true },
      );

      if (!updatedBundle) {
        this.logger.log(LogMessages.BUNDLE_SERVICE.FAILED_TO_UPDATE_BUNDLE);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.BUNDLE_UPDATE_FAILED,
        });
      }

      return true;
    } catch (error) {
      this.logger.error(
        LogMessages.BUNDLE_SERVICE.FAILED_TO_UPDATE_BUNDLE,
        error,
      );
      throw error;
    }
  }
}
