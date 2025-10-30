import { Injectable } from "@nestjs/common";
import {
  CreateCoachDto,
  RemoveCoachDto,
  SearchDto,
  UpdateCoachDto,
} from './dto/coach.dto';
import {
  Roles,
  User,
  UserDocument,
  Role,
  RoleDocument,
  ErrorMessages,
  generateDummyPassword,
  hashPassword,
  EmailService,
  EmailTemplates,
  StatusCodeEnum,
  EmailEnums,
  ILoginUserData,
  S3Service,
  AppLogger,
  LogMessages,
} from '@app/common';
import { ConfigService } from '@nestjs/config';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { RpcException } from '@nestjs/microservices';
import { UserService } from '../user.service';

@Injectable()
export class CoachService {
  private readonly logger: AppLogger;
  constructor(
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
    private readonly s3Service: S3Service,
    private readonly userService: UserService,
    private readonly loggerService: AppLogger,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
  ) {
      this.logger = this.loggerService.withContext(CoachService.name);
  }

  /**
   * @description Function to create coach
   * @param data
   * @param loginUser
   * @returns
   */
  async create(data: CreateCoachDto, loginUser: ILoginUserData) {
    try {
      const { userId, companyId,langCode } = loginUser;
      const existingUser: User | null = await this.getByAttribute({
        email: data.email,
        isDeleted: false,
      });
      if (existingUser) {
        this.logger.log(LogMessages.COACH_SERVICE.EMAIL_ALREADY_REGISTERED)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.EMAIL_ALREADY_REGISTERED,
        });
      }

      // get roleId of coach
      const getRoleId = await this.getRoleId(Roles.COACH);

      data.createdBy = new Types.ObjectId(userId);
      data.isEmailVerified = true;
      if (data.category && typeof data.category === 'string') {
        data.category = new Types.ObjectId(data.category);
      }
      if (data.gender && typeof data.gender === 'string') {
        data.gender = new Types.ObjectId(data.gender);
      }
      data.companyId = new Types.ObjectId(companyId);
      if (getRoleId && getRoleId._id) {
        data.roles = [new Types.ObjectId(getRoleId._id.toString())];
      }
      if (data.language && typeof data.language === 'string') {
        data.language = new Types.ObjectId(data.language);
      }
      // Create password for new coach
      const password = await generateDummyPassword();
      // Hash the password before saving
      data.password = await hashPassword(password);
      const newUser = new this.userModel(data);
      const response = await newUser.save();

      const company = await this.userService.getCompanyById(
        response.companyId.toString(),
      );
      if (response) {
        // Send welcome email
        try {
          const mailData = {
            name: `${data.firstName} ${data.lastName}`,
            login_url: process.env.LOGIN_URL,
            email: data.email,
            password,
            company_name: company?.companyName ?? process.env.COMPANY_NAME,
            street_address: company?.address?.streetAddress || "",
            city: company?.address?.city || "",
            state: company?.address?.state || "",
            zip_code: company?.address?.zipcode || "",
            country: company?.address?.country || "",
            phone: company?.primaryContact?.primaryMobileNumber || "",
            company_email: company?.primaryContact?.primaryEmail || "",
            user_type: Roles.COACH,
          };
          this.emailService.sendMailTemplate(
            mailData,
            EmailEnums.WELCOME,
            EmailTemplates.WELCOME,
          );
        } catch (emailError) {
          this.logger.error(LogMessages.COACH_SERVICE.EMAIL_WELCOME_ERROR, emailError);
          throw emailError;
        }
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.COACH_SERVICE.FAILED_TO_CREATE_COACH, error);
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
   * @description Function to get user by attribute
   * @param attributes
   * @returns
   */
  async getByAttribute(attributes: object): Promise<User | null> {
    return this.userModel.findOne(attributes).select('-password').exec();
  }

  /**
   * @description Function to update coach
   * @param updateCoachDto
   * @param loginUser
   * @returns
   */
  async update(data: UpdateCoachDto, loginUser: ILoginUserData) {
    try {
      const {langCode} = loginUser;
      const existingUser: User | null = await this.getByAttribute({
        _id: data.id,
        isDeleted: false,
      });
      if (!existingUser) {
        this.logger.log(LogMessages.COACH_SERVICE.COACH_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.COACH_NOT_FOUND,
        });
      }
      if (data.email) {
        const checkEmailId: User | null = await this.getByAttribute({
          email: data.email,
          isDeleted: false,
        });
        if (checkEmailId && checkEmailId._id != data.id) {
          this.logger.log(LogMessages.COACH_SERVICE.EMAIL_ALREADY_REGISTERED);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.EMAIL_ALREADY_REGISTERED,
          });
        }
      }
      if (data.gender && typeof data.gender === 'string') {
        data.gender = new Types.ObjectId(data.gender);
      }
      if (data.category && typeof data.category === 'string') {
        data.category = new Types.ObjectId(data.category);
      }
      if (data.language && typeof data.language === 'string') {
        data.language = new Types.ObjectId(data.language);
      }
      data.updatedBy = new Types.ObjectId(loginUser.userId);
      await this.userModel.findOneAndUpdate(
        { _id: data.id },
        { $set: data },
        { new: true },
      );
      return true;
    } catch (error) {
      this.logger.error(LogMessages.COACH_SERVICE.FAILED_TO_UPDATE_COACH, error);
      throw error;
    }
  }

  /**
   * @description Function to remove coach
   * @param removeCoachDto
   * @param loginUser
   * @returns
   */
  async remove(
    removeCoachDto: RemoveCoachDto,
    loginUser: ILoginUserData,
  ): Promise<User | string> {
    try {
      const user = await this.userModel.findOneAndUpdate(
        { _id: removeCoachDto.id },
        {
          $set: {
            isDeleted: true,
            updatedBy: new Types.ObjectId(loginUser.userId),
          },
        },
        { new: true },
      );

      const company = await this.userService.getCompanyById(
        loginUser.companyId.toString(),
      );
      if (user) {
        // send mail to user to inform that you are removed from the application
        const mailData = {
          name: `${user.firstName} ${user.lastName}`,
          email: user.email,
          company_name: company?.companyName ?? process.env.COMPANY_NAME,
          street_address: company?.address?.streetAddress || "",
          city: company?.address?.city || "",
          state: company?.address?.state || "",
          zip_code: company?.address?.zipcode || "",
          country: company?.address?.country || "",
          phone: company?.primaryContact?.primaryMobileNumber || "",
          company_email: company?.primaryContact?.primaryEmail || "",
          user_type: Roles.COACH,
        };
        this.emailService.sendMailTemplate(
          mailData,
          EmailEnums.REMOVE,
          EmailTemplates.REMOVE,
        );
      }
      return user as User;
    } catch (error) {
      this.logger.error(LogMessages.COACH_SERVICE.FAILED_TO_REMOVE_COACH, error);
      throw error;
    }
  }

  /**
   * @description Function to get list of coaches
   * @param searchDto
   * @returns
   */
  async list(searchDto: SearchDto) {
    try {
      const {
        page = 1,
        search,
        sortField = 'updatedAt',
        sortOrder = 'desc',
        limit = 10,
        categoryId,
      } = searchDto;

      const skip = (page - 1) * limit;
      const sortDirection = sortOrder === 'asc' ? 1 : -1;
      const matchSearch: any = {};

      // Apply search filters if `search` is provided
      if (search) {
        matchSearch.$or = [
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
          { email: { $regex: `^${search}`, $options: 'i' } },
        ];
      }

      // Fetch coach role ID once and reuse
      const coachRole = await this.getRoleId(Roles.COACH);
      let matchCondition: any = {};
      matchCondition.isDeleted = false;

      if (coachRole?._id) {
        matchCondition.roles = new Types.ObjectId(coachRole._id.toString());
      }

      // Apply category filter if provided
      if (categoryId) {
        matchCondition.category = new Types.ObjectId(categoryId);
      }
      const aggregationPipeline: any = [
        { $match: { ...matchCondition, ...matchSearch } },
        {
          $lookup: {
            from: 'global_codes', // Collection name
            localField: 'category',
            foreignField: '_id',
            as: 'categoryDetails',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'gender',
            foreignField: '_id',
            as: 'genderDetails',
          },
        },
        {
          $lookup: {
            from: 'roles',
            localField: 'roles',
            foreignField: '_id',
            as: 'roleDetails',
          },
        },
        {
          $set: {
            category: {
              $ifNull: [{ $arrayElemAt: ['$categoryDetails._id', 0] }, null],
            },
            categoryName: {
              $ifNull: [{ $arrayElemAt: ['$categoryDetails.name', 0] }, null],
            },
            gender: {
              $ifNull: [{ $arrayElemAt: ['$genderDetails._id', 0] }, null],
            },
            genderName: {
              $ifNull: [{ $arrayElemAt: ['$genderDetails.name', 0] }, null],
            },
            roleName: '$roleDetails.role',
          },
        },
        {
          $project: {
            password: 0,
            categoryDetails: 0,
            genderDetails: 0,
            roleDetails: 0,
          },
        },
        {
          $set: {
            sortFieldLower: { $toLower: `$${sortField}` }, // Convert sort field to lowercase
          },
        },
        { $sort: { sortFieldLower: sortDirection } },
        { $skip: skip },
        { $limit: limit },
      ];

      // Get paginated coach
      const result = await this.userModel.aggregate(aggregationPipeline);

      //presigned url for image
      for (let i = 0; i < result.length; i++) {
        const image = result[i]?.profileImageUrl;
        if (image) {
          const presignedUrl = await this.s3Service.getPresignedUrl(image);
          result[i].profileImageUrl = presignedUrl;
        }
      }

      // Get total count
      const totalPipeline: any = [
        { $match: { ...matchCondition, ...matchSearch } },
        { $count: 'total' },
      ];
      const totalResult = await this.userModel.aggregate(totalPipeline);
      const total = totalResult.length > 0 ? totalResult[0].total : 0;

      return { result, total, page, limit };
    } catch (error) {
      this.logger.error(LogMessages.COACH_SERVICE.FAILED_TO_GET_COACHES, error);
      throw error;
    }
  }

  /**
   * @description Function to get all coaches list for dropdown
   * @param loginUser
   * @returns
   */
  async getAll(loginUser: ILoginUserData) {
    try {
      const { companyId } = loginUser;

      // Fetch coach and admin role IDs in parallel
      const [coachRole, adminRole] = await Promise.all([
        this.getRoleId(Roles.COACH),
        this.getRoleId(Roles.ADMIN),
      ]);

      // If neither role exists, return empty array
      if (!coachRole?._id && !adminRole?._id) {
        return [];
      }

      // Define match conditions
      let matchCondition: any = {
        isDeleted: false,
        isActive: true,
        companyId: new Types.ObjectId(companyId),
      };

      // Include both coach and admin roles in $or
      matchCondition.$or = [];
      if (coachRole?._id) {
        matchCondition.$or.push({
          roles: new Types.ObjectId(coachRole._id.toString()),
        });
      }

      if (adminRole?._id) {
        matchCondition.$or.push({
          roles: new Types.ObjectId(adminRole._id.toString()),
        });
      }

      // Use aggregation to combine firstName and lastName into "name"
      return await this.userModel.aggregate([
        { $match: matchCondition },
        {
          $project: {
            _id: 1,
            name: { $concat: ['$firstName', ' ', '$lastName'] },
          },
        },
      ]);
    } catch (error) {
      this.logger.error(LogMessages.COACH_SERVICE.FAILED_TO_GET_ALL_COACHES, error);
      throw error;
    }
  }

  /**
   * @description Function to send mail for account status update
   * @param id
   */
  async sendAccountUpdateMail(id: string,loginUser: ILoginUserData) {
    try {
      const { langCode } = loginUser;
      const existingUser: User | null = await this.getByAttribute({
        _id: id,
        isDeleted: false,
      });
      if (!existingUser) {
        this.logger.log(LogMessages.COACH_SERVICE.COACH_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.COACH_NOT_FOUND,
        });
      }
      const company = await this.userService.getCompanyById(
        existingUser.companyId.toString(),
      );
      const { firstName, lastName, email, isActive } = existingUser;
      const mailData = {
        name: `${firstName} ${lastName}`,
        email: email,
        login_url: process.env.LOGIN_URL,
        company_name: company?.companyName ?? process.env.COMPANY_NAME,
        street_address: company?.address?.streetAddress || "",
        city: company?.address?.city || "",
        state: company?.address?.state || "",
        zip_code: company?.address?.zipcode || "",
        country: company?.address?.country || "",
        phone: company?.primaryContact?.primaryMobileNumber || "",
        company_email: company?.primaryContact?.primaryEmail || "",
      };

      this.emailService.sendMailTemplate(
        mailData,
        isActive ? EmailEnums.ACTIVE : EmailEnums.DEACTIVE,
        isActive ? EmailTemplates.ACTIVE : EmailTemplates.DEACTIVE,
      );
    } catch (error) {
      this.logger.error(LogMessages.COACH_SERVICE.FAILED_TO_SEND_ACCOUNT_UPDATE_EMAIL, error);
      throw error;
    }
  }

  /**
   * @description Function to get total coach count for dashboard
   * @param loginUser
   * @returns
   */
  async getTotalCoachCount(loginUser: ILoginUserData): Promise<number | null> {
    try {
      const {roleNames} = loginUser;

      // Allow only Admins
      if (!roleNames.includes(Roles.ADMIN)) {
        return 0;
      }

      const coachRole: any = await this.getRoleId(Roles.COACH);
      if (!coachRole) {
        return 0;
      }

      const result = await this.userModel.aggregate([
        {
          $match: {
            isDeleted: false,
            roles: { $in: [coachRole._id] },
          },
        },
        {
          $count: 'total',
        },
      ]);

      return result?.[0]?.total || 0;
    } catch (error) {
      this.logger.error(LogMessages.COACH_SERVICE.FAILED_TO_GET_COUNT_FAILED, error)
      throw error;
    }
  }
}
