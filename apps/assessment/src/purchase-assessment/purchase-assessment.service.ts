import { Injectable } from '@nestjs/common';
import {
  GetTotalsDto,
  PurchaseAssessmentDto,
  SearchDto,
} from './dto/purchase-assessment.dto';
import { InjectModel } from '@nestjs/mongoose';
import {
  Assessment,
  AssessmentDocument,
  Coupon,
  CouponDocument,
  CouponType,
  EmailEnums,
  EmailTemplates,
  ErrorMessages,
  generateDummyPassword,
  getLanguageCode,
  hashPassword,
  ILoginUserData,
  Role,
  RoleDocument,
  Roles,
  StatusCodeEnum,
  User,
  UserDocument,
  EmailService,
  StripeService,
  PurchasedAssessmentDocument,
  PurchasedAssessment,
  PaymentHistoryDocument,
  PaymentHistory,
  CouponUsageType,
  NotificationType,
  IconType,
  NotificationMessageType,
  BuyAssessmentEnums,
  formatDate,
  S3Service,
  AppLogger,
  LogMessages,
} from '@app/common';
import { Model, Types } from 'mongoose';
import { RpcException } from '@nestjs/microservices';
import { CouponService } from 'apps/general/src/coupon/coupon.service';
import { CreateNotificationDto } from 'apps/general/src/notification/dto/notification.dto';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { ClientsService } from 'apps/user/src/clients/clients.service';
import { GetRevenueGraphDataDto } from 'apps/general/src/dashborad/dto/dashborad.dto';
import { UserService } from 'apps/user/src/user.service';
import { GetTotalsResponse } from './interface/purchase-assessment.interface';

@Injectable()
export class PurchaseAssessmentService {
  private readonly logger: AppLogger;
  constructor(
    private readonly couponService: CouponService,
    private readonly clientsService: ClientsService,
    private readonly emailService: EmailService,
    private readonly stripeService: StripeService,
    @InjectModel(Assessment.name)
    private assessmentModel: Model<AssessmentDocument>,
    @InjectModel(Coupon.name)
    private couponModel: Model<CouponDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
    @InjectModel(PurchasedAssessment.name)
    private purchasedAssessment: Model<PurchasedAssessmentDocument>,
    @InjectModel(PaymentHistory.name)
    private paymentHistory: Model<PaymentHistoryDocument>,
    private readonly notificationService: NotificationService,
    private readonly s3Service: S3Service,
    private readonly userService: UserService,
   private readonly loggerService: AppLogger,
    ) {
        this.logger = this.loggerService.withContext(PurchaseAssessmentService.name);
      }

  /**
   * @description Function to get totals for purchase assessment
   * @param getTotalsDto
   * @param loginUser
   * @returns
   */
  async getTotals(getTotalsDto: GetTotalsDto, loginUser: ILoginUserData):Promise<GetTotalsResponse> {
    try {
      const {langCode} = loginUser;
      const { assessmentId, couponCode, qty, userId } = getTotalsDto;
      
      const assessmentObjectId = new Types.ObjectId(assessmentId);
      const assessment = await this.assessmentModel.findOne({
        _id: assessmentObjectId,
        isActive: true,
        isDeleted: false,
      });

      if (!assessment) {
        this.logger.log(LogMessages.PURCHASE_ASSESSMENT_SERVICE.ASSESMENT_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode].ASSESMENT_NOT_FOUND,
        });
      }

      const baseAmount: number =
        typeof assessment.price === 'number' ? assessment.price : 0;
      const totalAmount = baseAmount * qty;
      let discountAmount = 0;
      let couponId: string | undefined;
      let couponDiscountTypeName: string | undefined;
      let couponDiscountValue: number | undefined;

      if (couponCode) {
        const nowUtcIso = await formatDate(new Date());
        const couponDetails = await this.couponService.getByAttributes(
          {
            couponCode,
            isDeleted: false,
            isActive: true,
            expirationDate: { $gte: new Date(nowUtcIso) },
          },
          loginUser,
        );
        if (
          userId &&
          couponDetails.usageTypeName === CouponUsageType.ONE_TIME
        ) {
          const couponUsed = await this.purchasedAssessment.findOne({
            couponId: couponDetails._id,
            userId: new Types.ObjectId(userId),
            isActive: true,
            isDeleted: false,
          });
          if (couponUsed) {
            this.logger.log(LogMessages.PURCHASE_ASSESSMENT_SERVICE.COUPON_ALREADY_USED)
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: ErrorMessages[langCode].COUPON_ALREADY_USED,
            });
          }
        }
        const { discountTypeName, discountValue } = couponDetails;
        if (discountTypeName === CouponType.PERCENTAGE) {
          discountAmount = parseFloat(
            ((totalAmount * discountValue) / 100).toFixed(2),
          );
        } else if (discountTypeName === CouponType.PRICE) {
          discountAmount = discountValue;
        }
        couponId = couponDetails._id.toString();
        couponDiscountTypeName = discountTypeName;
        couponDiscountValue = discountValue;
      }

      let payableAmount = Math.max(0, parseFloat((totalAmount - discountAmount).toFixed(2)));
      if (payableAmount < 0) {
        payableAmount = 0;
      }
      return {
        baseAmount,
        totalAmount,
        discountAmount,
        payableAmount,
        ...(couponId && { couponId }),
        ...(couponCode && { couponCode }),
        ...(couponDiscountTypeName && { couponDiscountTypeName }),
        ...(couponDiscountValue && { couponDiscountValue }),
      };
    } catch (error) {
      this.logger.error(LogMessages.PURCHASE_ASSESSMENT_SERVICE.FAILED_TO_GET_TOTALS, error);
      throw error;
    }
  }

  /**
   * Retrieves the role ID for a coach.
   * @returns A promise that resolves to the found role or null if no role is found.
   */
  async getRoleId(role: Roles) {
    return this.roleModel.findOne({ role }).exec();
  }

  /**
   * @description Function to purchase assessment
   * @param purchaseAssessmentDto
   * @param loginUser
   * @returns
   */
  async purchaseAssessment(
    purchaseAssessmentDto: PurchaseAssessmentDto,
    loginUser: ILoginUserData,
  ) {
    try {
      const { _id, companyId, roleNames , langCode} = loginUser;
      const {
        firstName,
        lastName,
        gender,
        userType,
        assessmentId,
        couponId,
        qty,
        totalAmount,
        discountAmount,
        stripeToken,
      } = purchaseAssessmentDto;

      let { payableAmount, userId, email } = purchaseAssessmentDto;
  
      if (payableAmount) {
        payableAmount = parseFloat(payableAmount.toFixed(2));
      }
      if (email && email?.trim()!="") {
        const data = await this.clientsService.getUserByEmailForAssessment({
          email,
          assessmentId,
        });

        if (data) {
          const isSameAssessment =
            data.assessmentId?.toString() === assessmentId;
          const isNotClient = !data.roleNames.includes(Roles.CLIENT);
          const isCoachAndDifferentCoach =
            roleNames.includes(Roles.COACH) && data.coachId?.toString() !== _id;

          if (isSameAssessment) {
            this.logger.log(LogMessages.PURCHASE_ASSESSMENT_SERVICE.ASSESSMENT_ALREADY_PURCHASED_BY_USER)
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message:
                ErrorMessages[langCode]?.ASSESSMENT_ALREADY_PURCHASED_BY_USER,
            });
          }

          if (isNotClient) {
            const message = `EMAIL_ASSOCIATE_WITH_${data?.roleNames?.[0].toUpperCase()}`;
            this.logger.log(LogMessages?.PURCHASE_ASSESSMENT_SERVICE?.EMAIL_ASSOCIATE_WITH_PURCHASE)
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: ErrorMessages[langCode][message],
            });
          }

          if (isCoachAndDifferentCoach) {
            this.logger.log(LogMessages?.PURCHASE_ASSESSMENT_SERVICE?.CLIENT_ASSOCIATE_WITH_OTHER_COACH)
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message:
                ErrorMessages[langCode]?.CLIENT_ASSOCIATE_WITH_OTHER_COACH,
            });
          }
        }
      }

      let password = '';
      let userName = `${firstName} ${lastName}`;
      let newUser = true;
      if (userId) {
        newUser = false;
        const clientExists = await this.userModel.findOne({
          _id: new Types.ObjectId(userId),
          isDeleted: false,
          isActive: true,
        });
        if (!clientExists) {
          this.logger.log(LogMessages.PURCHASE_ASSESSMENT_SERVICE.CLIENT_NOT_FOUND)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode].CLIENT_NOT_FOUND,
          });
        }

        if (
          roleNames.includes(Roles.COACH) &&
          clientExists.coachId &&
          clientExists?.coachId?.toString() != loginUser._id
        ) {
          this.logger.log(LogMessages.PURCHASE_ASSESSMENT_SERVICE.CLIENT_ASSOCIATE_WITH_OTHER_COACH)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode].CLIENT_ASSOCIATE_WITH_OTHER_COACH,
          });
        }
        userName = `${clientExists.firstName} ${clientExists.lastName}`;
        email = clientExists.email;
      }
      // Check assessment validity
      const assessmentData = await this.assessmentModel.aggregate([
        { 
          $match: { 
            _id: new Types.ObjectId(assessmentId),
            isActive: true,
            isDeleted: false,
          } 
        },
        {
          $lookup: {
            from: 'assessment_types',
            localField: 'assessmentTypeId',
            foreignField: '_id',              
            as: 'assessmentType'
          }
        },
        { $unwind: '$assessmentType'}
      ]);  

      const assessment = assessmentData?.[0] || null;
      
      if (!assessment) {
        this.logger.log(LogMessages.PURCHASE_ASSESSMENT_SERVICE.ASSESMENT_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode].ASSESMENT_NOT_FOUND,
        });
      }
      const assessmentName = assessment.title.en;

      if (!userId) {
        const existingUser = await this.userModel.findOne({
          email,
          isActive: true,
          isDeleted: false,
        });

        if (existingUser) {
          newUser = false;
          userId = existingUser._id as string;
          userName = `${existingUser.firstName} ${existingUser.lastName}`;

          if (
            roleNames.includes(Roles.COACH) &&
            existingUser.coachId &&
            existingUser?.coachId?.toString() != loginUser._id
          ) {
            this.logger.log(LogMessages.PURCHASE_ASSESSMENT_SERVICE.CLIENT_ASSOCIATE_WITH_OTHER_COACH)
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message:
                ErrorMessages[langCode].CLIENT_ASSOCIATE_WITH_OTHER_COACH,
            });
          }
        } else {
          const createdBy = new Types.ObjectId(_id);
          const companyObjId = new Types.ObjectId(companyId);
          const [role, generatedPassword] = await Promise.all([
            this.getRoleId(Roles.CLIENT),
            generateDummyPassword(),
          ]);
          password = generatedPassword;

          let data: any = {
            firstName,
            lastName,
            email,
            userType: new Types.ObjectId(userType),
            isActive: true,
            isEmailVerified: true,
            createdBy,
            companyId: companyObjId,
            roles: role?._id ? [role._id] : [],
            password: await hashPassword(password),
          };
          if (gender) {
            data.gender = new Types.ObjectId(gender);
          }
          if (roleNames.includes(Roles.COACH)) {
            data.coachId = new Types.ObjectId(loginUser._id);
          }
          const newUser = new this.userModel(data);
          const createdUser = await newUser.save();
          userId = createdUser._id as string;
        }
      }

      if (userId) {
        const assessmentBuy = await this.purchasedAssessment.findOne({
          userId: new Types.ObjectId(userId),
          assessmentId: new Types.ObjectId(assessmentId),
          isActive: true,
          isDeleted: false,
        });
        if (assessmentBuy) {
          this.logger.log(LogMessages.PURCHASE_ASSESSMENT_SERVICE.ASSESSMENT_ALREADY_PURCHASED_BY_USER)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message:
              ErrorMessages[langCode].ASSESSMENT_ALREADY_PURCHASED_BY_USER,
          });
        }
      }
      // If coupon provided, validate it
      if (couponId) {
        const coupon = await this.couponModel.findOne({
          _id: new Types.ObjectId(couponId),
          isDeleted: false,
          isActive: true,
        });
        if (!coupon) {
          this.logger.log(LogMessages.PURCHASE_ASSESSMENT_SERVICE.INVALID_COUPON)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode].INVALID_COUPON,
          });
        }
      }
      let charge: any = '';
      if (payableAmount) {
        // Process payment
        charge = await this.stripeService.chargeCustomer(
          loginUser,
          parseFloat((payableAmount * 100).toFixed(2)),
          'usd',
          stripeToken,
          `Assessment purchase from ${_id}`,
        );

        // Update stripe customer ID
       await this.userModel
          .findOneAndUpdate(
            { _id: new Types.ObjectId(_id) },
            { $set: { stripeCustomerId: charge.customer } },
            { new: true },
          )
          .exec();
      }
      const isSuccess = charge && charge.status === BuyAssessmentEnums.SUCCESS;
      if (userId != loginUser._id) {
        // Handle payment status and send notifications
        const notificationData: CreateNotificationDto = {
          sentBy: new Types.ObjectId(loginUser._id),
          sentTo: new Types.ObjectId(userId),
          notificationType: NotificationType.ASSESSMENT,
          title: isSuccess
            ? NotificationMessageType.ASSESSMENT_PURCHASE_SUCCESS
            : NotificationMessageType.ASSESSMENT_PURCHASE_FAILURE,
          description: isSuccess
            ? `${loginUser.firstName} ${loginUser.lastName} ${NotificationMessageType.ASSESSMENT_PURCHASE} "${assessmentName}" ${NotificationMessageType.ASSESSMENT_FOR_YOU}`
            : `${assessmentName} ${NotificationMessageType.ASSESSMENT_PURCHASE_FAILURE}`,
          icon: isSuccess ? IconType.SUCCESS : IconType.ALERT,
        };
        this.notificationService.sendNotification(notificationData);
      }

      if (!isSuccess && payableAmount) {
        this.logger.log(LogMessages.PURCHASE_ASSESSMENT_SERVICE.PURCHASE_ASSESSMENT_FAILED)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode].PURCHASE_ASSESSMENT_FAILED,
        });
      }

      // Save purchase record
      const purchaseAssessment = await new this.purchasedAssessment({
        userId: new Types.ObjectId(userId),
        assessmentId: new Types.ObjectId(assessmentId),
        couponId: couponId ? new Types.ObjectId(couponId) : null,
        qty,
        paymentStatus: payableAmount
          ? charge?.status
          : BuyAssessmentEnums.SUCCESS,
        purchasedBy: new Types.ObjectId(_id),
        baseAmount: assessment.price,
        totalAmount,
        discountAmount,
        payableAmount,
        paymentInitiatedAt: new Date(),
        paymentMethod: payableAmount
          ? charge.payment_method_details?.type
          : BuyAssessmentEnums.FREE,
      }).save();

      if (!purchaseAssessment) {
        this.logger.log(LogMessages.PURCHASE_ASSESSMENT_SERVICE.PURCHASE_ASSESSMENT_FAILED)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode].PURCHASE_ASSESSMENT_FAILED,
        });
      }

      // Save payment history
      const paymentHistory = new this.paymentHistory({
        userId: new Types.ObjectId(userId),
        purchasedAssessmentId: purchaseAssessment._id,
        amount: payableAmount,
        stripePaymentIntentId: payableAmount ? charge.id : '',
        paymentDate: new Date(),
        metaData: charge,
      });

      paymentHistory.save();

      // Get company details
      const company = await this.userService.getCompanyById(
        companyId.toString(),
      );

      const mailData = {
        name: userName?.trim(),
        login_url: process.env.LOGIN_URL,
        email,
        password,
        assessmentName,
        company_name: company?.companyName ?? process.env.COMPANY_NAME,
        street_address: company?.address?.streetAddress || '',
        city: company?.address?.city || '',
        state: company?.address?.state || '',
        zip_code: company?.address?.zipcode || '',
        country: company?.address?.country || '',
        phone: company?.primaryContact?.primaryMobileNumber || '',
        company_email: company?.primaryContact?.primaryEmail || '',
      };

      try {
        this.emailService.sendMailTemplate(
          mailData,
          newUser
            ? EmailEnums.WELCOME
            : EmailEnums.THANKS_FOR_ASSESSMENT_PURCHASED,
          newUser
            ? EmailTemplates.WELCOME_WITH_ASSESSMENT
            : EmailTemplates.ASSESSMENT_PURCHASED,
        );
      } catch (emailError) {
        throw emailError;
      }
      // If assessmentTypeId is 360 degree, donot send instructions otherwise send, 
      if(assessment.assessmentTypeId && assessment.assessmentType.value!=='360degree'){
        this.emailService.sendMailTemplate(
          mailData,
          `${assessmentName} Instructions.`,
          EmailTemplates.ASSESSMENT_INSTRUCTION
        );
      }
    
    } catch (error) {
      this.logger.error(LogMessages.PURCHASE_ASSESSMENT_SERVICE.FAILED_TO_PURCHASE_ASSESSMENT, error);
      throw error;
    }
  }

  /**
   * @description Function to get payment history
   * @param loginUser
   * @returns
   */
  async getPaymentHistoryList(searchDto: SearchDto, loginUser: ILoginUserData) {
    try {
      const {
        page = 1,
        search,
        sortField = 'updatedAt',
        sortOrder = 'desc',
        limit = 10,
        userType,
        onlyOwnPurchases,
      } = searchDto;
      const { _id, roleNames } = loginUser;

      const skip = (page - 1) * limit;
      const sortDirection = sortOrder === 'asc' ? 1 : -1;

      const matchCondition: any = { isDeleted: false };

      if (
        roleNames.includes(Roles.COACH) ||
        roleNames.includes(Roles.CLIENT) ||
        (roleNames.includes(Roles.ADMIN) && onlyOwnPurchases)
      ) {
        matchCondition.purchasedBy = new Types.ObjectId(_id);
      }

      const commonLookups: any[] = [
        {
          $lookup: {
            from: 'users',
            localField: 'userId',
            foreignField: '_id',
            as: 'userDetails',
          },
        },
        { $unwind: { path: '$userDetails' } },
        // Filter by userType after lookup
        ...(userType
          ? [
              {
                $match: {
                  'userDetails.userType': new Types.ObjectId(userType),
                },
              },
            ]
          : []),
        {
          $lookup: {
            from: 'coupons',
            localField: 'couponId',
            foreignField: '_id',
            as: 'couponDetails',
          },
        },
        {
          $unwind: {
            path: '$couponDetails',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'assessments',
            localField: 'assessmentId',
            foreignField: '_id',
            as: 'assessmentDetails',
          },
        },
        {
          $unwind: {
            path: '$assessmentDetails',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'userDetails.userType',
            foreignField: '_id',
            as: 'userTypeDetails',
          },
        },
        {
          $unwind: {
            path: '$userTypeDetails',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'userDetails.gender',
            foreignField: '_id',
            as: 'genderDetails',
          },
        },
        {
          $unwind: {
            path: '$genderDetails',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'couponDetails.discountType',
            foreignField: '_id',
            as: 'discountTypeDetails',
          },
        },
        {
          $unwind: {
            path: '$discountTypeDetails',
            preserveNullAndEmptyArrays: true,
          },
        },
      ];

      const searchStage = search && search.trim() 
        ? [
            {
              $match: {
                $or: [
                  {
                    'userDetails.firstName': {
                      $regex: search,
                      $options: 'i',
                    },
                  },
                  {
                    'userDetails.lastName': { $regex: search, $options: 'i' },
                  },
                  {
                    'assessmentDetails.title.en': {
                      $regex: search,
                      $options: 'i',
                    },
                  },
                  {
                    'couponDetails.couponCode.es': {
                      $regex: search,
                      $options: 'i',
                    },
                  },
                  {
                    paymentStatus: {
                      $regex: search,
                      $options: 'i',
                    },
                  },
                  {
                    $expr: {
                      $eq: [{ $toString: '$totalAmount' }, search.toString()],
                    },
                  },
                  {
                    $expr: {
                      $eq: [{ $toString: '$payableAmount' }, search.toString()],
                    },
                  },
                  {
                    $expr: {
                      $eq: [
                        { $toString: '$discountAmount' },
                        search.toString(),
                      ],
                    },
                  },
                ],
              },
            },
          ]
        : [];

      const aggregationPipeline: any = [
        { $match: matchCondition },
        ...commonLookups,
        ...searchStage,
        {
          $project: {
            _id: 1,
            userId: '$userDetails._id',
            firstName: '$userDetails.firstName',
            lastName: '$userDetails.lastName',
            email: '$userDetails.email',
            profileImageUrl: '$userDetails.profileImageUrl',
            assessmentId: '$assessmentDetails._id',
            assessmentName: '$assessmentDetails.title',
            userType: '$userTypeDetails._id',
            userTypeName: '$userTypeDetails.name',
            gender: '$genderDetails._id',
            genderName: '$genderDetails.name',
            couponId: '$couponDetails._id',
            couponCode: '$couponDetails.couponCode',
            discountType: '$discountTypeDetails._id',
            discountTypeName: '$discountTypeDetails.name',
            createdAt: 1,
            purchasedBy: 1,
            updatedAt: 1,
            qty: 1,
            baseAmount: 1,
            totalAmount: 1,
            discountAmount: 1,
            payableAmount: 1,
            paymentStatus: 1,
            paymentMethod: 1,
          },
        },
        { $sort: { [sortField]: sortDirection } },
        { $skip: skip },
        { $limit: limit },
      ];

      const result =
        await this.purchasedAssessment.aggregate(aggregationPipeline);

      // Get count
      const countPipeline: any = [
        { $match: matchCondition },
        ...commonLookups,
        ...searchStage,
        { $count: 'total' },
      ];
      const totalResult =
        await this.purchasedAssessment.aggregate(countPipeline);
      const total = totalResult.length > 0 ? totalResult[0].total : 0;

      //presigned url for image
      for (let i = 0; i < result.length; i++) {
        const image = result[i]?.profileImageUrl;
        if (image) {
          const presignedUrl = await this.s3Service.getPresignedUrl(image);
          result[i].profileImageUrl = presignedUrl;
        }
      }

      // Calculate Total Amount Spent
      let totalSpentAmount = 0;

      if (roleNames.includes(Roles.ADMIN)) {
        const matchForSpent: any = { isDeleted: false };

        // If admin wants only their own purchases, filter by purchasedBy
        if (onlyOwnPurchases) {
          matchForSpent.purchasedBy = new Types.ObjectId(_id);
        }

        // Aggregate total spent amount
        const spentResult = await this.purchasedAssessment.aggregate([
          { $match: matchForSpent },
          {
            $group: {
              _id: null,
              totalSpent: { $sum: '$payableAmount' },
            },
          },
        ]);

        totalSpentAmount =
          spentResult.length > 0 ? spentResult[0].totalSpent : 0;
      }
      return { result, total, page, limit, totalSpentAmount };
    } catch (error) {
      this.logger.error(LogMessages.PURCHASE_ASSESSMENT_SERVICE.FAILED_TO_GET_PAYMENT_HISTORY, error);
      throw error;
    }
  }

  async getPurchaseAssessmentCountAndTotalAmount(
    loginUser: ILoginUserData,
  ): Promise<{ totalPurchased: number; totalAmount: number }> {
    try {
      const { _id, roleNames } = loginUser;
      const isAdmin = roleNames.includes(Roles.ADMIN);

      const matchCondition: any = {
        paymentStatus: BuyAssessmentEnums.SUCCESS,
        isDeleted: false,
      };

      // If not admin, filter by purchasedBy
      if (!isAdmin) {
        matchCondition.purchasedBy = new Types.ObjectId(_id);
      }

      const result = await this.purchasedAssessment.aggregate([
        { $match: matchCondition },
        {
          $facet: {
            totalCount: [{ $count: 'count' }],
            totalAmount: [
              { $group: { _id: null, sum: { $sum: '$payableAmount' } } },
            ],
          },
        },
      ]);

      const totalPurchased = result[0]?.totalCount[0]?.count || 0;
      const totalAmount = result[0]?.totalAmount[0]?.sum || 0;

      return { totalPurchased, totalAmount };
    } catch (error) {
      this.logger.error(LogMessages.PURCHASE_ASSESSMENT_SERVICE.FAILED_TO_GET_COURSE_COUNT_AND_TOTAL_AMOUNT, error);
      throw error;
    }
  }

  async getRevenueGraphData(
    getRevenueGraphData: GetRevenueGraphDataDto,
    loginUser: ILoginUserData,
  ): Promise<
    null | { month: number; monthName: string; count: number; amount: number }[]
  > {
    try {
      let { year } = getRevenueGraphData;
      if (year && typeof year === 'string') {
        year = parseInt(year);
      }
      if (!year) {
        year = new Date().getFullYear();
      }
      const { _id, roleNames } = loginUser;

      if (!year) {
        year = new Date().getFullYear();
      }
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth(); // 0-based, Jan = 0

      let endMonth = 11; // Default: December (0-based)
      if (year == currentYear) {
        endMonth = currentMonth;
      }

      // Set endDate to the last millisecond of the last relevant month
      const endDate = new Date(year, endMonth + 1, 0, 23, 59, 59, 999);

      const matchCondition: any = {
        isDeleted: false,
        paymentStatus: BuyAssessmentEnums.SUCCESS,
        createdAt: {
          $gte: new Date(`${year}-01-01T00:00:00.000Z`),
          $lte: endDate,
        },
      };
      if (!roleNames.includes(Roles.ADMIN)) {
        return null;
      }
      const pipeline: any = [
        { $match: matchCondition },
        {
          $group: {
            _id: { $month: '$createdAt' },
            count: { $sum: 1 },
            amount: { $sum: '$payableAmount' },
          },
        },
        {
          $project: {
            month: '$_id',
            count: 1,
            amount: 1,
            _id: 0,
          },
        },
        { $sort: { month: 1 } },
      ];

      const result = await this.purchasedAssessment.aggregate(pipeline);

      // Ensure all months are present (1-12), fill missing with 0
      const countsByMonth: {
        [key: number]: { count: number; amount: number };
      } = {};
      result.forEach((item) => {
        countsByMonth[item.month] = { count: item.count, amount: item.amount };
      });

      const monthNames = [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
      ];

      const monthsToInclude = year === currentYear ? currentMonth + 1 : 12;
      const monthlyCounts = Array.from({ length: monthsToInclude }, (_, i) => ({
        month: i + 1,
        monthName: monthNames[i],
        count: countsByMonth[i + 1]?.count || 0,
        amount: countsByMonth[i + 1]?.amount || 0,
      }));

      return monthlyCounts;
    } catch (error) {
      this.logger.error(LogMessages.PURCHASE_ASSESSMENT_SERVICE.FAILED_TO_GET_REVENUE_GRAPH_DATA, error);
      throw error;
    }
  }
}
