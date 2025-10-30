import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import {
  ErrorMessages,
  User,
  Role,
  UserDocument,
  RoleDocument,
  EmailTemplates,
  EmailService,
  Roles,
  StatusCodeEnum,
  CustomJwtService,
  IModuleItem,
  Company,
  CompanyDocument,
  EmailEnums,
  Common,
  SocialTypes,
  GlobalCode,
  GlobalCodeDocument,
  UserType,
  SocialKeyTypes,
  S3Service,
  AppLogger,
  LogMessages,
} from '@app/common';
import {
  ForgetPasswordDto,
  LoginUserDto,
  RefreshTokenDto,
  RegisterUserDto,
  ResetPasswordDto,
  // SocialLoginDto,
  VerifyEmailDto,
  socialLoginDto,
} from './dto/auth.dto';
import { RpcException } from '@nestjs/microservices';
@Injectable()
export class AuthService {
  constructor(
    private readonly emailService: EmailService,
    private readonly customJwtService: CustomJwtService,
    private readonly s3Service: S3Service,
    private readonly logger: AppLogger,

    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
    @InjectModel(Company.name) private companyModel: Model<CompanyDocument>,
    @InjectModel(GlobalCode.name)
    private globalCodeModel: Model<GlobalCodeDocument>,
  ) { }

  /**
   * Register a new user.
   *
   * @param registerUserDto - The user registration data (firstName, lastName, email, password, userType, timezone).
   * @returns A Promise that resolves to the created user.
  */
  async register(registerUserDto: RegisterUserDto): Promise<boolean> {
    try {
      let {
        firstName,
        lastName,
        email,
        password,
        userType,
        timezone,
      } = registerUserDto;

      // Normalize & sanitize input
      email = email?.trim()?.toLowerCase();
      firstName = this.capitalizeName(firstName);
      if (lastName) {
        lastName = this.capitalizeName(lastName);
      }

      const [existingUser, hashedPassword, token, role, company] =
        await Promise.all([
          this.userModel.findOne({ email, isDeleted: false }),
          this.hashPassword(password),
          this.customJwtService.generateToken({ email }), // this token is to verify email after register
          this.getRoleId(),
          this.getCompanyById(),
        ]);

      // Prepare user payload
      const userPayload: any = {
        firstName,
        lastName,
        email,
        password: hashedPassword,
        userType: Types.ObjectId.isValid(userType)
          ? new Types.ObjectId(userType)
          : userType,
        token,
        timezone,
        ...(role?._id && { roles: [role._id] }),
        ...(company?._id && { companyId: company._id }),
      };

      if (existingUser) {
        if (existingUser.isEmailVerified) {
          this.logger.log(LogMessages.AUTH_SERVICE.EMAIL_ALREADY_REGISTERED)
          throw new RpcException({
            statusCode: StatusCodeEnum?.BAD_REQUEST,
            message:
              ErrorMessages[Common.DEFAULT_LANG]?.EMAIL_ALREADY_REGISTERED,
          });
        }
        await this.userModel.findByIdAndUpdate(existingUser._id, userPayload, {
          new: true,
        });
      } else {
        const newUser = new this.userModel(userPayload);
        await newUser.save();
      }

      // Prepare email template data
      const verificationUrl = `${process.env.APP_URL}/verify-email?token=${token}`;
      const mailData = {
        name: `${firstName} ${lastName || ''}`?.trim(),
        url: verificationUrl,
        email,
        company_name: company?.companyName ?? process.env.COMPANY_NAME,
        street_address: company?.address?.streetAddress || '',
        city: company?.address?.city || '',
        state: company?.address?.state || '',
        zip_code: company?.address?.zipcode || '',
        country: company?.address?.country || '',
        phone: company?.primaryContact?.primaryMobileNumber || '',
      };

      // Send email
      this.emailService.sendMailTemplate(
        mailData,
        EmailEnums.REGISTER,
        EmailTemplates.REGISTER,
      );

      return true;
    } catch (error) {
      this.logger.error(LogMessages?.AUTH_SERVICE?.REGISTER_ERROR, error);
      throw error;
    }
  }


  /**
   * Verify user's email using a token.
   * @param token - The verification token sent to the user's email.
   * @returns A Promise that resolves to true if verification is successful.
   */
  async verifyEmail(verifyEmailDto: VerifyEmailDto): Promise<boolean> {
    const { token } = verifyEmailDto;
    try {
      const user = await this.userModel.findOne({
        token,
        isDeleted: false,
      });

      if (!user) {
        this.logger.warn(LogMessages.AUTH_SERVICE.INVALID_TOKEN_TO_VERIFY);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[Common.DEFAULT_LANG].INVALID_TOKEN,
        });
      }

      if (user.isEmailVerified) {
        this.logger.log(LogMessages.AUTH_SERVICE.ALREADY_VERIFIED);
        return true;
      }

      const updateResult = await this.userModel.updateOne(
        { _id: user._id },
        { $set: { isEmailVerified: true, token: null } },
      );

      if (updateResult.modifiedCount === 0) {
        this.logger.warn(LogMessages.AUTH_SERVICE.VERIFY_EMAIL_UPDATE_FAILED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message:
            ErrorMessages[Common.DEFAULT_LANG].FAILED_TO_VERIFY_EMAIL,
        });
      }

      return true;
    } catch (error) {
      this.logger.error(LogMessages.AUTH_SERVICE.VERIFY_EMAIL_ERROR, error);
      throw error;
    }
  }


  /**
   * Login user
   * @param loginUserDto - User login credentials.
   * @returns A Promise that resolves to the user object and tokens if successful.
   */
  async login(loginUserDto: LoginUserDto): Promise<any> {
    const { email, password, timezone } = loginUserDto;

    try {
      const [user] = await this.userModel.aggregate([
        { $match: { email, isDeleted: false } },
        {
          $lookup: {
            from: 'roles',
            localField: 'roles',
            foreignField: '_id',
            as: 'roleDetails',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'userType',
            foreignField: '_id',
            as: 'userTypeDetails',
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
          $addFields: {
            coachId: { $toObjectId: '$coachId' },
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'coachId',
            foreignField: '_id',
            as: 'coachUser',
          },
        },
        { $unwind: { path: '$coachUser', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$userTypeDetails', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$genderDetails', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$coBrandingDetail', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            email: 1,
            coachId: 1,
            firstName: 1,
            lastName: 1,
            password: 1,
            isActive: 1,
            isEmailVerified: 1,
            profileImageUrl: 1,
            timezone:1,
            roles: 1,
            loginType:1,
            roleNames: '$roleDetails.role',
            userType: { $ifNull: ['$userTypeDetails._id', null] },
            userTypeName: { $ifNull: ['$userTypeDetails.name', null] },
            gender: { $ifNull: ['$genderDetails._id', null] },
            coachName: {
              $trim: {
                input: {
                  $concat: [
                    { $ifNull: ['$coachUser.firstName', ''] },
                    ' ',
                    { $ifNull: ['$coachUser.lastName', ''] },
                  ],
                },
              },
            },
            coachProfileImageUrl: {
              $ifNull: ['$coachUser.profileImageUrl', null],
            },
          },
        },
      ]);

      if (!user) {
        this.logger.warn(LogMessages.AUTH_SERVICE.EMAIL_NOT_REGISTERED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].EMAIL_NOT_REGISTERED,
        });
      }

      const { isActive, isEmailVerified ,_id} = user;

      if (!isActive) {
        this.logger.warn(LogMessages.AUTH_SERVICE.ACCOUNT_DEACTIVATED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].ACCOUNT_DEACTIVATED,
        });
      }

      if (!isEmailVerified) {
        this.logger.warn(LogMessages.AUTH_SERVICE.EMAIL_NOT_VERIFIED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].EMAIL_NOT_VERIFIED,
        });
      }

      if(user?.password === undefined || user?.password === null || user?.password === ''){
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[Common.DEFAULT_LANG].INVALID_CRED,
          });
      }
      
      const isPasswordMatch = await bcrypt.compare(password, user.password);
      if (!isPasswordMatch) {
        this.logger.warn(LogMessages?.AUTH_SERVICE?.INVALID_CREDENTIALS);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].INVALID_CRED,
        });
      }

      const [token, refreshToken] = await Promise.all([
        this.customJwtService.generateToken({
          userId: user._id.toString(),
          timezone,
        }),
        this.customJwtService.generateRefreshToken({
          userId: user._id.toString(),
        }),
      ]);

      // Pre-sign user and coach image URLs if present
      const [profileImageUrl, coachProfileImageUrl] = await Promise.all([
        user.profileImageUrl
          ? this.s3Service.getPresignedUrl(user.profileImageUrl)
          : null,
        user.coachProfileImageUrl
          ? this.s3Service.getPresignedUrl(user.coachProfileImageUrl)
          : null,
      ]);
      //Check if timezone has changed or not if changed then only updated the user timezone
      if(timezone && user.timezone!=timezone){
         await this.userModel.findOneAndUpdate({_id},{timezone},{new:true});
      }
    
      const response: any = {
        user: {
          ...user,
          timezone,
          password: undefined,
          profileImageUrl,
          coachProfileImageUrl,
          coachId: user.coachId || undefined,
          coachName: user.coachId ? user.coachName : undefined,
        },
        token,
        refreshToken,
      };
      return response;
    } catch (error) {
      this.logger.error(LogMessages.AUTH_SERVICE.LOGIN_ERROR, error);
      throw error;
    }
  }

  /**
   * Send a password reset link to the user's email.
   * @param forgetPasswordDto - The user's email.
   * @returns A Promise that resolves to true if the email was sent successfully.
   */
  async forgotPassword(forgetPasswordDto: ForgetPasswordDto): Promise<boolean> {
    const { email } = forgetPasswordDto;
    try {
      // Find user by email
      const existingUser = await this.getUserByAttribute({
        email,
        isDeleted: false,
        isEmailVerified: true,
      });

      if (!existingUser) {
        this.logger.warn(LogMessages.AUTH_SERVICE.EMAIL_NOT_REGISTERED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].EMAIL_NOT_REGISTERED,
        });
      }

      if (!existingUser.isActive) {
        this.logger.warn(LogMessages.AUTH_SERVICE.ACCOUNT_DEACTIVATED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].ACCOUNT_DEACTIVATED,
        });
      }

      const [resetToken, company] = await Promise.all([
        this.customJwtService.generateToken({ userId: existingUser._id }),
        existingUser.companyId
          ? this.companyModel.findById(existingUser.companyId).lean()
          : null,
      ]);

      // Store Reset Token
      await this.userModel.updateOne(
        { _id: existingUser._id },
        { $set: { resetPasswordToken: resetToken } },
      );

      const resetLink = `${process.env.APP_URL}/reset-password?token=${resetToken}`;

      const mailData = {
        name: `${existingUser.firstName} ${existingUser.lastName || ''}`?.trim(),
        url: resetLink,
        email: existingUser.email,
        company_name: company?.companyName ?? process.env.COMPANY_NAME,
        street_address: company?.address?.streetAddress || '',
        city: company?.address?.city || '',
        state: company?.address?.state || '',
        zip_code: company?.address?.zipcode || '',
        country: company?.address?.country || '',
        phone: company?.primaryContact?.primaryMobileNumber || '',
      };

      this.emailService.sendMailTemplate(
        mailData,
        EmailEnums.FORGOT_PASSWORD,
        EmailTemplates.FORGOT_PASSWORD,
      );
      return true;
    } catch (error) {
      this.logger.error(LogMessages.AUTH_SERVICE.FORGOT_PASSWORD_ERROR, error);
      throw error;
    }
  }


  /**
 * Reset user password using a token.
 * @param resetPasswordDto - The new password and the reset token.
 * @returns A Promise that resolves to true if the password was reset successfully.
 */
  async resetPassword(resetPasswordDto: ResetPasswordDto): Promise<boolean> {
    const { token, password } = resetPasswordDto;
    try {
      // Find user by reset token
      const user = await this.userModel.findOne({ resetPasswordToken: token });
      if (!user) {
        this.logger.warn(LogMessages.AUTH_SERVICE.RESET_INVALID_TOKEN);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].RESET_INVALID_TOKEN,
        });
      }

      // Check if password is the same
      const isSamePassword = await bcrypt.compare(password, user.password);
      if (isSamePassword) {
        this.logger.warn(LogMessages.AUTH_SERVICE.PASSWORD_SAME_AS_OLD);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].PASSWORD_CAN_NOT_BE_SAME,
        });
      }

      // Hash new password and fetch company in parallel
      const [hashedPassword, company] = await Promise.all([
        this.hashPassword(password),
        user.companyId ? this.companyModel.findById(user.companyId).lean() : null,
      ]);

      // Update password and remove token
      await this.userModel.updateOne(
        { _id: user._id },
        {
          $set: {
            password: hashedPassword,
            token: null,
          },
        },
      );

      // Prepare email data
      const mailData = {
        name: `${user.firstName} ${user?.lastName || ''}`?.trim(),
        email: user.email,
        url: process.env.LOGIN_URL,
        company_name: company?.companyName ?? process.env.COMPANY_NAME,
        street_address: company?.address?.streetAddress || '',
        city: company?.address?.city || '',
        state: company?.address?.state || '',
        zip_code: company?.address?.zipcode || '',
        country: company?.address?.country || '',
        phone: company?.primaryContact?.primaryMobileNumber || '',
        company_email: company?.primaryContact?.primaryEmail || '',
      };

      this.emailService.sendMailTemplate(
        mailData,
        EmailEnums.RESET_PASSWORD,
        EmailTemplates.RESET_PASSWORD,
      );
      return true;
    } catch (error) {
      this.logger.error(LogMessages.AUTH_SERVICE.RESET_PASSWORD_ERROR, error);
      throw error;
    }
  }


  /**
   * Refresh user token
   * @param refreshTokenDto - The refresh token.
   * @returns A Promise that resolves to the new token and refresh token.
   */
  async refreshToken(
    refreshTokenDto: RefreshTokenDto,
  ): Promise<{ token: string; refreshToken: string }> {
    const { refreshToken: refreshTokenValue } = refreshTokenDto;
    try {
      const decoded = await this.customJwtService.verifyToken(refreshTokenValue);

      if (!decoded?.userId) {
        this.logger.warn(LogMessages.AUTH_SERVICE.INVALID_REFRESH_TOKEN);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].INVALID_REFRESH_TOKEN,
        });
      }

      const user = await this.userModel.findById(decoded.userId);
      if (!user) {
        this.logger.warn(LogMessages.AUTH_SERVICE.USER_NOT_FOUND_REFRESH);
        throw new RpcException({
          statusCode: StatusCodeEnum.UNAUTHORIZED,
          message: ErrorMessages[Common.DEFAULT_LANG].INVALID_REFRESH_TOKEN,
        });
      }

      const [newToken, newRefreshToken] = await Promise.all([
        this.customJwtService.generateToken({ userId: user._id }),
        this.customJwtService.generateRefreshToken({ userId: user._id }),
      ]);
      return { token: newToken, refreshToken: newRefreshToken };
    } catch (error) {
      this.logger.error(LogMessages.AUTH_SERVICE.REFRESH_TOKEN_ERROR, error);
      throw error;
    }
  }

   /**
   * @description Function to save user login by social media
   * @param userInfo
   * @param socialType
   * @returns
   */
  async saveSocialLogin(userInfo: any, socialType: string) {
    try {
      let user: any = null;
      // Determine the key name for the provider
      let currentKey: SocialKeyTypes;
      if (socialType === SocialTypes.APPLE) {
        currentKey = SocialKeyTypes.APPLE_ID;
      } else if (socialType === SocialTypes.FACEBOOK) {
        currentKey = SocialKeyTypes.FACEBOOK_ID;
      } else if (socialType === SocialTypes.GOOGLE) {
        currentKey = SocialKeyTypes.GOOGLE_ID;
      } else {
        throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: `${ErrorMessages[Common.DEFAULT_LANG]?.INVALID_SOCIAL_TYPE} ${socialType}`,
      });
      }

      // 1. Try to find user by provider key
      user = await this.userModel.findOne({ [`key.${currentKey}`]: userInfo.id, isDeleted: false });
      if (user) {
        user.firstName = userInfo.firstName;
        user.lastName = userInfo.lastName;
        user.email = userInfo.email;
        user.loginType = socialType;
        if (!user.key) user.key = {};
        user.key[currentKey] = userInfo.id;
        await user.save();
        return user;
      }
      // 2. If not found, try by email
      user = await this.userModel.findOne({ email: userInfo.email, isDeleted: false });
      if (user) {
        user.firstName = userInfo.firstName;
        user.lastName = userInfo.lastName;
        user.loginType = socialType;
        if (!user.key) user.key = {};
        user.key[currentKey] = userInfo.id;
        await user.save();
        return user;
      }
      // 3. If not found, create new user
      const [role, company, userType] = await Promise.all([
        this.getRoleId(),
        this.getCompanyById(),
        this.getGlobalCode(UserType.INDIVIDUAL),
      ]);
      const keyObj: any = {};
      keyObj[currentKey] = userInfo.id;
      user = new this.userModel({
        email: userInfo.email,
        firstName: userInfo.firstName,
        lastName: userInfo.lastName,
        loginType: socialType,
        key: keyObj,
        roles: role?._id ? [role._id] : [],
        companyId: company?._id || null,
        isEmailVerified: true,
        userType: userType?._id,
      });
      await user.save();
      return user;
    } catch (error) {
      throw new RpcException({
        statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
        message: ErrorMessages[Common.DEFAULT_LANG].SOCIAL_LOGIN_FAILED,
      });
    }
  }


  /*Common funciton wihint the auth module*/

  /**
   * Retrieves a global code document by its value.
   * @param value - The global code value to look up.
   * @returns A Promise that resolves to the GlobalCode document or null.
   * @throws RpcException on internal errors.
   */
  private async getGlobalCode(value: string): Promise<GlobalCode | null> {
    try {
      return await this.globalCodeModel.findOne({ value }).lean().exec();
    } catch (error) {
      this.logger.error(LogMessages.AUTH_SERVICE.ERROR_FETCH_GLOBAL_CODE, error);
      throw new RpcException({
        statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
        message: ErrorMessages[Common.DEFAULT_LANG].GLOBAL_CODE_FETCH_FAILED,
      });
    }
  }


  private async hashPassword(password: string): Promise<string> {
    try {
      const saltRounds = 10;
      return await bcrypt.hash(password, saltRounds);
    } catch (error) {
      this.logger.error(LogMessages.AUTH_SERVICE.FAILED_TO_HASH, error);
      throw new RpcException({
        statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
        message: ErrorMessages[Common.DEFAULT_LANG].HASHING_FAILED,
      });

    }
  }

  /**
   * Retrieves a user based on provided attributes.
   * @param attributes - The query object to search by.
   * @returns A Promise that resolves to a User document or throws on failure.
   */
  private async getUserByAttribute(attributes: object): Promise<User | null> {
    try {
      const user = await this.userModel.findOne(attributes).exec();
      if (!user) {
        this.logger.warn(LogMessages.AUTH_SERVICE.USER_NOT_FOUND_ATTRIBUTE + JSON.stringify(attributes));
        return null;
      }
      return user;
    } catch (error) {
      this.logger.error(LogMessages.AUTH_SERVICE.FAIEED_TO_FETCH_USER, error);
      throw new RpcException({
        statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
        message: ErrorMessages[Common.DEFAULT_LANG]?.USER_FETCH_FAILED,
      });
    }
  }
  /**
   * Retrieves the client role from the database.
   * @returns The client Role document.
   * @throws RpcException if role is not found or on error.
   */
  private async getRoleId(): Promise<Role> {
    try {
      const role = await this.roleModel
        .findOne({ role: Roles.CLIENT })
        .lean()
        .exec();

      if (!role) {
        this.logger.warn('Client role not found in getRoleId()');
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[Common.DEFAULT_LANG].CLIENT_ROLE_NOT_FOUND,
        });
      }

      return role;
    } catch (error) {
      this.logger.error(LogMessages.AUTH_SERVICE.FAILED_TO_FETCH_ROLE, error);
      throw new RpcException({
        statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
        message: ErrorMessages[Common.DEFAULT_LANG].ROLE_NOT_FOUND,
      });
    }
  }

  /**
   * Retrieves a company by ID, or the default company if no ID is provided.
   * @param id - Optional company ID.
   * @returns A Promise that resolves to the Company document.
   * @throws RpcException if not found or on failure.
   */
  private async getCompanyById(id?: string): Promise<Company> {
    try {
      const matchCondition: any = {};

      if (id) {
        matchCondition._id = new Types.ObjectId(id);
      }

      const company = await this.companyModel.findOne(matchCondition).exec();
      if (!company) {
        this.logger.error(LogMessages.AUTH_SERVICE.COMPMAY_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG]?.COMPANY_NOT_FOUND,
        });
      }

      return company;
    } catch (error) {
      this.logger.error(LogMessages.AUTH_SERVICE.FAILED_TO_FETCH_COMPANY, error)
      throw new RpcException({
        statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
        message: ErrorMessages[Common.DEFAULT_LANG].COMPANY_FETCH_FAILED,
      });
    }
  }

  /**
   * Capitalizes the first letter of a given name and converts the rest to lowercase.
   * @param name - The name to be capitalized.
   * @returns A capitalized name.
   */
  private capitalizeName(name: string): string {
    return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
  }

  /**
   * Build Module Hierarchy // For future referance
   */
  private buildModuleHierarchy(modules: IModuleItem[]): IModuleItem[] {
    const moduleMap: Record<string, IModuleItem> = {};
    const roots: IModuleItem[] = [];

    // Initialize map
    modules.forEach((mod) => {
      moduleMap[mod._id.toString()] = { ...mod, children: [] };
    });

    // Link children to parents
    modules.forEach((mod) => {
      if (mod.parentId) {
        const parent = moduleMap[mod.parentId.toString()];
        if (parent) {
          parent.children!.push(moduleMap[mod._id.toString()]);
        }
      } else {
        roots.push(moduleMap[mod._id.toString()]);
      }
    });

    // Sort roots and their children by sortOrder
    const sortModules = (items: IModuleItem[]) => {
      return items
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((item) => ({
          ...item,
          children: sortModules(item.children || []),
        }));
    };

    return sortModules(roots);
  }

  /**
   * Validates a social login token and retrieves user details.
   * @param socialLoginDto - The social login token details.
   * @returns A Promise that resolves to the user object and tokens if successful.
   */
  async socialLoginTokenValidate(socialLoginDto: socialLoginDto): Promise<any> {
    const { token, timezone} = socialLoginDto;
    try {
      // Verify the token (assuming a method exists in customJwtService)
      const decodedToken = await this.customJwtService.verifyToken(token);
      if (!decodedToken || !decodedToken.userId) {
        throw new RpcException({
          statusCode: StatusCodeEnum.UNAUTHORIZED,
          message: ErrorMessages[Common.DEFAULT_LANG].INVALID_TOKEN,
        });
      }

      // Fetch user details based on the decoded token's userId
       const [user] = await this.userModel.aggregate([
        { $match: { _id:new Types.ObjectId(decodedToken.userId), isDeleted: false } },
        {
          $lookup: {
            from: 'roles',
            localField: 'roles',
            foreignField: '_id',
            as: 'roleDetails',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'userType',
            foreignField: '_id',
            as: 'userTypeDetails',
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
          $addFields: {
            coachId: { $toObjectId: '$coachId' },
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'coachId',
            foreignField: '_id',
            as: 'coachUser',
          },
        },
        { $unwind: { path: '$coachUser', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$userTypeDetails', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$genderDetails', preserveNullAndEmptyArrays: true } },
        { $unwind: { path: '$coBrandingDetail', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            email: 1,
            coachId: 1,
            firstName: 1,
            lastName: 1,
            password: 1,
            isActive: 1,
            isEmailVerified: 1,
            profileImageUrl: 1,
            timezone:1,
            roles: 1,
            loginType:1,
            roleNames: '$roleDetails.role',
            userType: { $ifNull: ['$userTypeDetails._id', null] },
            userTypeName: { $ifNull: ['$userTypeDetails.name', null] },
            gender: { $ifNull: ['$genderDetails._id', null] },
            coachName: {
              $trim: {
                input: {
                  $concat: [
                    { $ifNull: ['$coachUser.firstName', ''] },
                    ' ',
                    { $ifNull: ['$coachUser.lastName', ''] },
                  ],
                },
              },
            },
            coachProfileImageUrl: {
              $ifNull: ['$coachUser.profileImageUrl', null],
            },
          },
        },
      ]);
      if (!user) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].USER_NOT_FOUND,
        });
      }

      const { isActive, isEmailVerified} = user;

      if (!isActive) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].ACCOUNT_DEACTIVATED,
        });
      }

      if (!isEmailVerified) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].EMAIL_NOT_VERIFIED,
        });
      }
      
      //If user exist then updatet the timezone if changed
      if(timezone && user.timezone!=timezone){
         await this.userModel.findOneAndUpdate({_id:new Types.ObjectId(decodedToken.userId)},{timezone},{new:true});
      }

      const [tokenResponse, refreshToken] = await Promise.all([
        this.customJwtService.generateToken({
          userId: user._id,
        }),
        this.customJwtService.generateRefreshToken({
          userId: user._id,
        }),
      ]);

      const [profileImageUrl, coachProfileImageUrl] = await Promise.all([
        user.profileImageUrl && user.profileImageUrl!=""
          ? this.s3Service.getPresignedUrl(user.profileImageUrl)
          : null,
        user.coachProfileImageUrl &&  user.coachProfileImageUrl!=""
          ? this.s3Service.getPresignedUrl(user.coachProfileImageUrl)
          : null,
      ]);

      const response: any = {
        user: {
          ...user,
          password: undefined,
          profileImageUrl,
          coachProfileImageUrl,
          coachId: user.coachId || undefined,
          coachName: user.coachId ? user.coachName : undefined,
          timezone:timezone || user.timezone,
        },
        token: tokenResponse,
        refreshToken,
      };

      return response;
    } catch (error) {
      this.logger.error(LogMessages.AUTH_SERVICE?.SOCIAL_LOGIN_ERROR, error);
      throw error;
    }
  }

  async saveGoogleCalendarTokens(userId: string, tokens: any) {
    // Save the Google Calendar tokens in the database for the user
    await this.userModel.updateOne(
      { _id: userId },
      {
        $set: {
          googleAccessToken: tokens.access_token,
          googleRefreshToken: tokens.refresh_token,
        },
      },
    );
  }
}
