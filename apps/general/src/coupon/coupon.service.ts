import { Injectable } from '@nestjs/common';
import {
  CreateCouponDto,
  DeleteCouponDto,
  GetAvailableCouponsDto,
  GetCouponDto,
  SearchDto,
  UpdateCouponDto,
  UpdateCouponStatusDto,
} from './dto/coupon.dto';
import { RpcException } from '@nestjs/microservices';
import {
  Coupon,
  CouponDocument,
  ErrorMessages,
  GlobalCode,
  GlobalCodeDocument,
  StatusCodeEnum,
  ILoginUserData,
  AppLogger,
  LogMessages,
  escapeRegex,
} from '@app/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

@Injectable()
export class CouponService {
  private readonly logger: AppLogger;
  constructor(
    @InjectModel(Coupon.name) private couponModel: Model<CouponDocument>,
    @InjectModel(GlobalCode.name)
    private readonly globalCodeModel: Model<GlobalCodeDocument>,
    private readonly loggerService: AppLogger,
   ) {
      this.logger = this.loggerService.withContext(CouponService.name);
    }

  /**
   * Retrieves a single coupon matching the provided attributes.
   * - Returns the first matching coupon or null if no match is found.
   * @param attributes - An object containing the fields to match
   * @returns The matched coupon document or null
   */
  async getByAttribute(attributes: object): Promise<Coupon | null> {
    return this.couponModel.findOne(attributes).exec();
  }

  /**
   * Creates a new coupon with the provided data.
   * - Validates expiration date and checks for duplicate coupon codes.
   * - Throws an error if the coupon code already exists and is not expired.
   * @param createCouponDto - DTO containing coupon details
   * @returns A boolean indicating success or failure
   */
  async create(
    createCouponDto: CreateCouponDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const {
        couponCode,
        discountType,
        usageType,
        couponCategory,
        expirationDate,
        description,
        discountValue,
      } = createCouponDto;

      const { _id: userId,langCode } = loginUser;

      const currentDate = new Date();

      //Check for Duplicate Coupon Code
      const existingCoupon = await this.couponModel.findOne({
        couponCode: couponCode?.trim()?.toUpperCase(),
        isDeleted: false,
      });

      if (existingCoupon) {
        const isExpired = new Date(existingCoupon.expirationDate) < currentDate;

        if (!isExpired) {
          this.logger.log(LogMessages.COUPON_SERVICE.COUPON_ALREDY_EXIST)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.COUPON_ALREDY_EXIST,
          });
        }

        // If expired, mark it as deleted
        await this.couponModel.findByIdAndUpdate(existingCoupon._id, {
          isDeleted: true,
        });
      }

      // Validate GlobalCode References
      const [discount, usage, category] = await Promise.all([
        this.globalCodeModel.findById(discountType),
        this.globalCodeModel.findById(usageType),
        this.globalCodeModel.findById(couponCategory),
      ]);

      if (!discount || !usage || !category) {
        this.logger.log(LogMessages.COUPON_SERVICE.INVALID_GLOBALCODE)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.INVALID_GLOBALCODE,
        });
      }

      // Check for spaces inside the coupon code
      if (/\s/.test(couponCode)) { 
           this.logger.log(LogMessages.COUPON_SERVICE.INVALID_COUPON_CODE)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.INVALID_COUPON_CODE,
          });
       } 
       const trimmedCouponCode = couponCode.trim().toUpperCase();

      // Create New Coupon
      const newCoupon = new this.couponModel({
        couponCode: trimmedCouponCode,
        discountType: new Types.ObjectId(discountType),
        usageType: new Types.ObjectId(usageType),
        couponCategory: new Types.ObjectId(couponCategory),
        expirationDate: new Date(expirationDate),
        description,
        discountValue,
        createdBy: new Types.ObjectId(userId),
      });

      // Save new coupon
      await newCoupon.save();
      return true;
    } catch (error) {
      this.logger.error(LogMessages.COUPON_SERVICE.FAILED_TO_CREATE_COUPON, error);
      throw error;
    }
  }

  /**
   * Updates an existing coupon with the provided data.
   * - Validates expiration date and checks for duplicate coupon codes.
   * @param updateCouponDto - DTO containing updated coupon details
   * @param context - Context containing user ID for tracking updates
   * @returns The updated coupon document
   */
  async update(
    updateCouponDto: UpdateCouponDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { id } = updateCouponDto;
      const { _id: userId,langCode } = loginUser;
      // Check if the couponId exists and is not deleted
      const existingCoupon = await this.couponModel.findOne({
        _id: id,
        isDeleted: false,
      });
      if (!existingCoupon) {
        this.logger.log(LogMessages.COUPON_SERVICE.COUPON_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.COUPON_NOT_FOUND,
        });
      }

      // Validate Expiration Date
      if (updateCouponDto.expirationDate) {
        const currentDate = new Date();
        if (new Date(updateCouponDto.expirationDate) <= currentDate) {
          this.logger.log(LogMessages.COUPON_SERVICE.INVALID_COUPON_EXPIRATION_DATE)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.INVALID_EXPIRATION_DATE,
          });
        }
      }

      let data: any = updateCouponDto;
      if (data.discountType) {
        data.discountType = new Types.ObjectId(data.discountType);
      }
      if (data.usageType) {
        data.usageType = new Types.ObjectId(data.usageType);
      }
      if (data.couponCategory) {
        data.couponCategory = new Types.ObjectId(data.couponCategory);
      }
      if (userId) {
        data.updatedBy = new Types.ObjectId(userId);
      }

      //Check if couponCode with same name already exist 
      const codeNameExist = await this.couponModel.findOne({
        couponCode: updateCouponDto.couponCode,
        _id: { $ne: id }, // exclude the current one
        isDeleted: false, 
      });
      if (codeNameExist) {
         this.logger.log(LogMessages?.COUPON_SERVICE?.COUPON_ALREDY_EXIST)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.COUPON_ALREDY_EXIST,
          });
      }
      await this.couponModel.findByIdAndUpdate(
        id,
        { $set: updateCouponDto },
        { new: true },
      );
      return true;
    } catch (error) {
      this.logger.error(LogMessages.COUPON_SERVICE.FAILED_TO_UPDATE_COUPON,error)
      throw error;
    }
  }

  /**
   * Soft deletes a coupon by marking it as deleted.
   * - Sets the `isDeleted` flag to true and records the deletion time.
   * @param deleteCouponDto - DTO containing the coupon ID to delete
   * @returns The updated coupon document
   */
  async delete(
    deleteCouponDto: DeleteCouponDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const {langCode} = loginUser;
      const updatedCoupon = await this.couponModel.findOneAndUpdate(
        { _id: deleteCouponDto.id, isDeleted: false },
        { $set: { isDeleted: true, deletedAt: new Date() } },
        { new: true },
      );

      if (!updatedCoupon) {
        this.logger.log(LogMessages.COUPON_SERVICE.COUPON_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.COUPON_NOT_FOUND,
        });
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.COUPON_SERVICE.FAILED_TO_DELETE_COUPON,error)
      throw error;
    }
  }

  /**
   * Lists coupons with pagination, sorting, and search functionality.
   * -lookups to get coupon data with discount type, usage type, and category details.
   * - Search on coupon code and discount name.
   * - Returns paginated results along with the total number of matching records.
   * @param searchDto - DTO containing pagination, search text, sort field, and sort order
   * @returns Paginated list of coupons and total count
   */
  async listing(searchDto: SearchDto, loginUser: ILoginUserData) {
    try {
      const {
        page = 1,
        search,
        sortField = 'updatedAt',
        sortOrder = 'desc',
        limit = 10,
      } = searchDto;

      const { _id: userId } = loginUser;

      const skip = (page - 1) * limit;
      const sort = { [sortField]: sortOrder === 'asc' ? 1 : -1 };
      const matchCondition = { isDeleted: false };

      const aggregation: any = [
        { $match: matchCondition },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'discountType',
            foreignField: '_id',
            as: 'discountDetails',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'usageType',
            foreignField: '_id',
            as: 'usageDetails',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'couponCategory',
            foreignField: '_id',
            as: 'categoryDetails',
          },
        },
        {
          $set: {
            discountName: {
              $ifNull: [{ $arrayElemAt: ['$discountDetails.name', 0] }, null],
            },
            usageTypeName: {
              $ifNull: [{ $arrayElemAt: ['$usageDetails.category', 0] }, null],
            },
            categoryName: {
              $ifNull: [
                { $arrayElemAt: ['$categoryDetails.category', 0] },
                null,
              ],
            },
          },
        },
        {
          $project: {
            discountDetails: 0,
            usageDetails: 0,
            categoryDetails: 0,
          },
        },
        // For search
        ...(search
          ? [
              {
                $match: {
                  $or: [
                    { couponCode:  new RegExp(escapeRegex(search), 'i') },
                    { discountName: new RegExp(escapeRegex(search), 'i')  },
                  ],
                },
              },
            ]
          : []),
        { $sort: sort },
        { $skip: skip },
        { $limit: limit },
      ];

      const result = await this.couponModel.aggregate(aggregation);

      // For total count
      const totalPipeline = [
        { $match: matchCondition },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'discountType',
            foreignField: '_id',
            as: 'discountDetails',
          },
        },
        {
          $set: {
            discountName: {
              $ifNull: [{ $arrayElemAt: ['$discountDetails.name', 0] }, null],
            },
          },
        },
        ...(search
          ? [
              {
                $match: {
                  $or: [
                    { couponCode: new RegExp(escapeRegex(search), 'i') },
                    { discountName: new RegExp(escapeRegex(search), 'i') },
                  ],
                },
              },
            ]
          : []),
        { $count: 'total' },
      ];

      const totalResult = await this.couponModel.aggregate(totalPipeline);
      const total = totalResult.length > 0 ? totalResult[0].total : 0;

      return { result, total, page, limit };
    } catch (error) {
      this.logger.error(LogMessages.COUPON_SERVICE.FAILED_TO_GET_COUPON_LIST,error)
      throw error;
    }
  }

  /**
   * Retrieves a single coupon by its ID, enriching the result with related discount type, usage type, and category details.
   * - Looksup additional details from the `global_codes` collection.
   * - Adds discount name, usage type name, and category name fields.   *
   * @param getCouponDto - DTO containing the coupon ID
   * @returns The coupon document enriched with additional fields
   * @throws RpcException if the coupon is not found
   */
  async getCouponById(getCouponDto: GetCouponDto,loginUser:ILoginUserData): Promise<Coupon> {
    try {
      const { id } = getCouponDto;
      const { langCode } = loginUser;
      const aggregation: any = [
        {
          $match: {
            _id: new Types.ObjectId(id),
            isDeleted: false,
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'discountType',
            foreignField: '_id',
            as: 'discountDetails',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'usageType',
            foreignField: '_id',
            as: 'usageDetails',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'couponCategory',
            foreignField: '_id',
            as: 'categoryDetails',
          },
        },
        {
          $addFields: {
            discountName: {
              $ifNull: [{ $arrayElemAt: ['$discountDetails.name', 0] }, null],
            },
            usageTypeName: {
              $ifNull: [{ $arrayElemAt: ['$usageDetails.category', 0] }, null],
            },
            categoryName: {
              $ifNull: [
                { $arrayElemAt: ['$categoryDetails.category', 0] },
                null,
              ],
            },
          },
        },
        {
          $project: {
            discountDetails: 0,
            usageDetails: 0,
            categoryDetails: 0,
          },
        },
      ];

      const [coupon] = await this.couponModel.aggregate(aggregation);

      if (!coupon) {
        this.logger.log(LogMessages.COUPON_SERVICE.COUPON_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.COUPON_NOT_FOUND,
        });
      }

      return coupon;
    } catch (error) {
      this.logger.error(LogMessages.COUPON_SERVICE.FAILED_TO_GET_COUPON,error)
      throw error;
    }
  }

/**
 * Updates the status of a coupon (active/inactive).
 * - Validates if the coupon exists and is not deleted.
 * - Ensures status is only updated if it’s different from current status.
 * - Throws appropriate errors for invalid cases.
 * @param updateCouponStatusDto - DTO containing coupon ID and new status
 * @returns A boolean indicating success or failure
 */
async updateStatus(
  updateCouponStatusDto: UpdateCouponStatusDto,
  loginUser: ILoginUserData,
): Promise<boolean> {
  try {
    const { id, isActive } = updateCouponStatusDto;
    const { _id: userId, langCode } = loginUser;

    // Validate if coupon exists and is not deleted
    const existingCoupon = await this.getByAttribute({
      _id: id,
      isDeleted: false,
    });

    if (!existingCoupon) {
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.COUPON_NOT_FOUND,
      });
    }

    // Check if status is the same (no need to update)
    if (existingCoupon.isActive === isActive) {
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.COUPON_STATUS_ALREADY_SET
      });
    }

    // Update the status and set updatedBy field
    const updateData = {
      isActive,
      updatedBy: new Types.ObjectId(userId),
    };

    const updatedCoupon = await this.couponModel.findOneAndUpdate(
      { _id: id },
      { $set: updateData },
      { new: true, runValidators: true },
    );

    if (!updatedCoupon) {
      this.logger.log(LogMessages.COUPON_SERVICE.COUPON_UPDATE_FAILED);
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.COUPON_UPDATE_FAILED,
      });
    }
    return true;
  } catch (error) {
    this.logger.error(
      LogMessages.COUPON_SERVICE.FAILED_TO_UPDATE_COUPON_STATUS,
      error,
    );
    throw error;
  }
}


  /**
   * Retrieves available coupons for a specific user.
   * - Joins with the `global_codes` collection to get additional details.
   * - Filters based on usage type and checks if the coupon is already used.
   * @param availableCouponsDto - DTO containing client ID
   * @returns List of available coupons
   */
  async getAvailableCoupons(availableCouponsDto: GetAvailableCouponsDto) {
    try {
      const { clientId } = availableCouponsDto;

      const matchCondition: any = {
        isDeleted: false,
        isActive: true,
        expirationDate: { $gte: new Date() },
      };

      const aggregation: any[] = [
        { $match: matchCondition },

        // Joins
        {
          $lookup: {
            from: 'global_codes',
            localField: 'discountType',
            foreignField: '_id',
            as: 'discountDetails',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'couponCategory',
            foreignField: '_id',
            as: 'couponCategoryDetails',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'usageType',
            foreignField: '_id',
            as: 'usageTypeDetails',
          },
        },

        // Optional: Lookup for purchased assessments
        ...(clientId
          ? [
              {
                $lookup: {
                  from: 'purchased_assessments', // Collection name as per your schema
                  let: {
                    couponId: '$_id',
                  },
                  pipeline: [
                    {
                      $match: {
                        $expr: {
                          $and: [
                            {
                              $eq: ['$userId', new Types.ObjectId(clientId)],
                            },
                            { $eq: ['$couponId', '$$couponId'] },
                          ],
                        },
                      },
                    },
                  ],
                  as: 'usedCoupons',
                },
              },
            ]
          : []),

        // Extract code names
        {
          $set: {
            discountTypeName: {
              $ifNull: [{ $arrayElemAt: ['$discountDetails.name', 0] }, null],
            },
            couponCategoryName: {
              $ifNull: [
                { $arrayElemAt: ['$couponCategoryDetails.name', 0] },
                null,
              ],
            },
            usageTypeName: {
              $ifNull: [{ $arrayElemAt: ['$usageTypeDetails.name', 0] }, null],
            },
          },
        },

        // Match after names are set
        ...(clientId
          ? [
              {
                $match: {
                  $or: [
                    { usageTypeName: { $ne: 'Used Only Once' } },
                    {
                      $and: [
                        { usageTypeName: 'Used Only Once' },
                        { usedCoupons: { $eq: [] } },
                      ],
                    },
                  ],
                },
              },
            ]
          : []),
        {
          $project: {
            discountDetails: 0,
            couponCategoryDetails: 0,
            usageTypeDetails: 0,
            usedCoupons: 0,
          },
        },
      ];

      const result = await this.couponModel.aggregate(aggregation);
      return result;
    } catch (error) {
      this.logger.error(LogMessages.COUPON_SERVICE.FAILED_TO_GET_AVAILABE_COUPON,error)
      throw error;
    }
  }

  async getByAttributes(data: object, loginUser: ILoginUserData) {
    try {
      const {langCode} = loginUser;
      const [couponDetails] = await this.couponModel.aggregate([
        {
          $match: data,
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'discountType',
            foreignField: '_id',
            as: 'discountTypeDetails',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'usageType',
            foreignField: '_id',
            as: 'usageDetails',
          },
        },
        {
          $set: {
            discountTypeName: {
              $ifNull: [
                { $arrayElemAt: ['$discountTypeDetails.name', 0] },
                null,
              ],
            },
            usageTypeName: {
              $ifNull: [{ $arrayElemAt: ['$usageDetails.name', 0] }, null],
            },
          },
        },
        { $project: { discountTypeDetails: 0, usageDetails: 0 } },
      ]);

      if (!couponDetails) {
        this.logger.log(LogMessages.COUPON_SERVICE.INVALID_COUPON_ID)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.INVALID_COUPON,
        });
      }
      return couponDetails;
    } catch (error) {
      this.logger.error(LogMessages.COUPON_SERVICE.FAILED_TO_GET_COUPON_BY_ATTREIBUTE,error)
      throw error;
    }
  }

// Retrieves the total count of active coupons for the dashboard.
// - Active coupons: where isDeleted is false and isActive is true
// - Deactive coupons: where isDeleted is false and isActive is false
async getTotalCouponCount(loginUser: ILoginUserData): Promise<{ activeCoupons: number; deactiveCoupons: number }> {
  try {
    const result = await this.couponModel.aggregate([
      {
        $facet: {
          activeCoupons: [
            {
              $match: {
                isDeleted: false,
                isActive: true,
              },
            },
            { $count: 'count' },
          ],
          deactiveCoupons: [
            {
              $match: {
                isDeleted: false,
                isActive: false,
              },
            },
            { $count: 'count' },
          ],
        },
      },
    ]);

    const active = result?.[0].activeCoupons?.[0]?.count || 0;
    const deactive = result?.[0].deactiveCoupons?.[0]?.count || 0;

    return {
      activeCoupons: active,
      deactiveCoupons: deactive,
    };
  } catch (error) {
    this.logger.error(LogMessages.COUPON_SERVICE.FAILED_TO_GET_COUPON_COUNT, error)
    throw error;
  }
}

}
