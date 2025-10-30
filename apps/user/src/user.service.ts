import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Company,
  ErrorMessages,
  StatusCodeEnum,
  User,
  ProfessionalDetails,
  ProfessionalDetailsType,
  hashPassword,
  ProfileEnum,
  Common,
  S3Service,
  Testimony,
  ILoginUserData,
  Roles,
  Role,
  RoleDocument,
  AppLogger,
  LogMessages,
} from '@app/common';
import { RpcException } from '@nestjs/microservices';
import {
  ChangePasswordDto,
  CreateProfessionalDetailsDto,
  createTestimonyDto,
  deleteTestimonyDto,
  GetDetailByTypeDto,
  GetDto,
  removeCertificateImageDto,
  RemoveDto,
  SearchDto,
  TimezoneDto,
  UpdateProfessionalDetailsDto,
  UpdateProfileDto,
  updateTestimonyDto,
} from './dto/profile.dto';
import { CreateCompanyDto, UpdateCompanyDto } from './dto/company.dto';
import * as bcrypt from 'bcryptjs';
import { GoogleCalendarService } from '@app/common';

@Injectable()
export class UserService {
  private readonly logger: AppLogger;
  constructor(
    @InjectModel(User.name) private userModel: Model<User>,
    @InjectModel(Company.name) private companyModel: Model<Company>,
    @InjectModel(ProfessionalDetails.name)
    private professionalDetailsModel: Model<ProfessionalDetails>,
    @InjectModel(Testimony.name) private testimonyModel: Model<Testimony>,
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
    private readonly s3Service: S3Service,
    private readonly loggerService: AppLogger,
    private readonly googleCalendarService: GoogleCalendarService,
  ) {
      this.logger = this.loggerService.withContext(UserService.name);
    }

  dates = [ProfileEnum.START_DATE, ProfileEnum.END_DATE];

  /*This function is used to get the detail of user from the userId , that has been passed from JWT AuthGaurd*/
  async getAuthenticatedUserData(id: string): Promise<User | null> {
    const user = await this.userModel.aggregate([
      {
        $match: {
          _id: new Types.ObjectId(id),
          isDeleted: false,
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
        $unwind: {
          path: '$userTypeDetails',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: '$genderDetails',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 1,
          email: 1,
          firstName: 1,
          lastName: 1,
          password: 1,
          isActive: 1,
          isEmailVerified: 1,
          companyId: 1,
          roleNames: '$roleDetails.role',
          roles: 1,
          coachId: 1,
          timezone:1,
          stripeCustomerId: 1,
          googleCalendarSyncEnabled:1,
          googleCalendarId:1,
          googleCalendarTokens:1,
          googleCalendarUserInfo:1,
          userType: { $ifNull: ['$userTypeDetails._id', null] },
          userTypeName: { $ifNull: ['$userTypeDetails.name', null] },
          gender: { $ifNull: ['$genderDetails._id', null] },
          genderName: { $ifNull: ['$genderDetails.name', null] },
        },
      },
    ]);
    if (user.length) {
      return user[0];
    }
    return null;
  }

  /* This api is used to fetch the user detail and is used in other services to get user detais*/
  async findUserById(id:string):Promise<User |null>
  {
  const [user] = await this.userModel.aggregate([
      {
        $match: {
          _id: new Types.ObjectId(id),
          isDeleted: false,
        },
      }
    ]);
    if (user) {
      return user;
    }
    return null;
  }
  /**
   * @description Function to get company by ID
   * @param companyId
   * @returns
   */
  async getCompanyById(
    companyId: string,
    isExternalRequest: boolean = false,
  ): Promise<Company> {
    try {
      // Find company by ID and ensure it's not deleted
      let selectFields = '';
      if (!isExternalRequest) {
        selectFields = '-pdfConfig';
      }
      const company = await this.companyModel
        .findOne({
          _id: new Types.ObjectId(companyId),

          isDeleted: false,
          isActive: true,
        })
        .select(selectFields);

      if (!company) {
        this.logger.log(LogMessages.USER_SERVICE.COMPANY_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG]?.COMPANY_NOT_FOUND,
        });
      }
      // Get image presigned URL
      if (company.logo && company.logo != '') {
        const preSignedUrl = await this.s3Service.getPresignedUrl(company.logo);
        company.logo = preSignedUrl;
      }
      return company;
    } catch (error) {
      this.logger.error(LogMessages?.USER_SERVICE.FAILED_TO_FETCH_COMPANY, error);
      throw error;
    }
  }

  /**
   * @description Function to update company details
   * @param updateCompanyDto
   * @returns
   */
  async updateCompany(updateCompanyDto: UpdateCompanyDto,loginUser:ILoginUserData): Promise<Company> {
    try {
      const{langCode ,companyId} = loginUser;
      // Validate if company exists
      const existingCompany = await this.companyModel.findOne({
        _id: companyId,
        isDeleted: false,
      });

      if (!existingCompany) {
        this.logger.log(LogMessages.USER_SERVICE.COMPANY_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.COMPANY_NOT_FOUND,
        });
      }

      // Update company details
      const updatedCompany = await this.companyModel.findByIdAndUpdate(
        companyId,
        { $set: { ...updateCompanyDto } },
        { new: true, runValidators: true },
      );

      if (!updatedCompany) {
        this.logger.log(LogMessages.USER_SERVICE.FAILED_TO_UPDATE_COMPANY);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_COMPANY,
        });
      }

      return updatedCompany;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_UPDATE_COMPANY);
      throw error;
    }
  }

  //for testing
  async createCompany(createCompanyDto: CreateCompanyDto,loginUser:ILoginUserData): Promise<Company> {
    try {
      const {langCode} = loginUser;
      // Check if company name is provided
      if (!createCompanyDto.companyName) {
        this.logger.log(LogMessages.USER_SERVICE.COMPANY_NAME_REQUIRED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.COMPANY_NAME_REQUIRED,
        });
      }

      // Check if company already exists
      const existingCompany = await this.companyModel.findOne({
        companyName: createCompanyDto.companyName,
        isDeleted: false,
      });

      if (existingCompany) {
        this.logger.log(LogMessages.USER_SERVICE.COMPANY_NAME_REQUIRED);
        throw new RpcException({
          statusCode: StatusCodeEnum.ALREADY_EXIST,
          message: ErrorMessages[langCode]?.COMPANY_ALREADY_EXISTS,
        });
      }

      // Create new company
      const newCompany = new this.companyModel({
        ...createCompanyDto,
        isActive: true,
        isDeleted: false,
      });

      return await newCompany.save();
    } catch (error) {
      this.logger.error(LogMessages?.USER_SERVICE.FAILED_TO_CREATE_COMPANY,error)
      throw error;  
    }
  }

  /**
   * @description Function to add professional details
   * @param createDto
   * @param langCode
   * @returns
   */
  async addProfessionalDetails(
    createDto: CreateProfessionalDetailsDto,
    langCode: string,
  ) {
    try {
      const {
        type,
        userId,
        isCurrentWorking,
        coachingLevel,
        certificateImages,
      } = createDto;

      if (
        (type === ProfessionalDetailsType.EXPERIENCE ||
          type === ProfessionalDetailsType.HWH_EXPERIENCE) &&
        isCurrentWorking
      ) {
        const existingData = await this.professionalDetailsModel.exists({
          type,
          userId,
          isCurrentWorking,
          isDeleted: false,
        });
        if (existingData) {
          this.logger.log(LogMessages.USER_SERVICE.IS_CURRENT_WORKING);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.IS_CURRENT_WORKING,
          });
        }
      }

      // Convert certificateImages format
      if (
        Array.isArray(certificateImages) &&
        certificateImages.every((img) => typeof img === 'string')
      ) {
        createDto.certificateImages = certificateImages.map((img) => ({ img }));
      }

      if (type === ProfessionalDetailsType.HWH_EXPERIENCE) {
        if (coachingLevel && typeof coachingLevel === 'string') {
          createDto.coachingLevel = new Types.ObjectId(coachingLevel);
        }
      }

      // Save new entry
      return await this.professionalDetailsModel.create(createDto);
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_ADD_PROFESSIONAL_DETAILS, error);
      throw error;
    }
  }

  /**
   * @description Function to update professional details
   * @param updateDto
   * @param langCode
   * @returns
   */
  async updateProfessionalDetails(
    updateDto: UpdateProfessionalDetailsDto,
    loginUser: ILoginUserData,
  ) {
    try {
      const { type, userId, isCurrentWorking, certificateImages } = updateDto;
        const { langCode } = loginUser;
      if (
        (type === ProfessionalDetailsType.EXPERIENCE ||
          type === ProfessionalDetailsType.HWH_EXPERIENCE) &&
        isCurrentWorking
      ) {
        const existingData = await this.professionalDetailsModel.exists({
          type,
          userId,
          isCurrentWorking,
          isDeleted: false,
        });

        if (
          existingData &&
          !existingData._id.equals(new Types.ObjectId(updateDto.id))
        ) {
          this.logger.log(LogMessages.USER_SERVICE.IS_CURRENT_WORKING);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.IS_CURRENT_WORKING,
          });
        }
      }

      // Convert certificateImages format
      if (
        Array.isArray(certificateImages) &&
        certificateImages.every((img) => typeof img === 'string')
      ) {
        updateDto.certificateImages = certificateImages.map((img) => ({ img }));
      }
      if (
        updateDto.coachingLevel &&
        typeof updateDto.coachingLevel === 'string'
      ) {
        updateDto.coachingLevel = new Types.ObjectId(updateDto.coachingLevel);
      }

      // Prepare update query
      const updateQuery: any = { $set: {} };

      // Add all fields to $set except certificateImages
      Object.keys(updateDto).forEach((key) => {
        if (key !== 'certificateImages') {
          updateQuery.$set[key] = updateDto[key];
        }
      });

      // If certificateImages exist, push new ones without replacing existing ones
      if (
        updateDto.certificateImages &&
        updateDto.certificateImages.length > 0
      ) {
        updateQuery.$push = {
          certificateImages: { $each: updateDto.certificateImages },
        };
      }

      // Update document
      const updatedData = await this.professionalDetailsModel.findOneAndUpdate(
        { _id: updateDto.id, type: updateDto.type },
        updateQuery,
        { new: true },
      );

      if (!updatedData) {
        this.logger.log(LogMessages.USER_SERVICE.PROFESSIONAL_DETAILS_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.NOT_FOUND,
        });
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_UPDATE_PROFESSIONAL_DETAILS, error);
      throw error;
    }
  }

  /**
   * @description Function to get user profile
   * @param userId
   * @returns
   */
  async getUserProfile(userId: string) {
    try {
      const objectId = new Types.ObjectId(userId);

      const result = await this.userModel.aggregate([
        { $match: { _id: objectId, isDeleted: false } },
        {
          $lookup: {
            from: 'professional_details', 
            let: { userId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$userId', '$$userId'] },
                      { $eq: ['$isDeleted', false] },
                    ],
                  },
                },
              },
              {
                $lookup: {
                  from: 'global_codes', 
                  localField: 'coachingLevel', 
                  foreignField: '_id', 
                  as: 'coachingLevelDetails',
                },
              },
              {
                $set: {
                  coachingLevel: {
                    $arrayElemAt: ['$coachingLevelDetails._id', 0],
                  },
                  coachingLevelName: {
                    $arrayElemAt: ['$coachingLevelDetails.name', 0],
                  },
                  coachingLevelDescription: {
                    $arrayElemAt: ['$coachingLevelDetails.description', 0],
                  },
                },
              },
              {
                $project: {
                  coachingLevelDetails: 0,
                },
              },
            ],
            as: 'professionalDetails',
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
            from: 'global_codes', 
            localField: 'userType', 
            foreignField: '_id', 
            as: 'userTypeDetails',
          },
        },
        {
          $lookup: {
            from: 'global_codes', 
            localField: 'language', 
            foreignField: '_id', 
            as: 'languageDetails',
          },
        },
        {
          $lookup: {
            from: 'testimonies',
            let: { userId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$userId', '$$userId'] },
                      { $eq: ['$isDeleted', false] },
                      { $eq: ['$isActive', true] },
                    ],
                  },
                },
              },
            ],
            as: 'testimonials',
          },
        },
        {
          $set: {
            genderName: { $arrayElemAt: ['$genderDetails.name', 0] },
            userTypeName: { $arrayElemAt: ['$userTypeDetails.name', 0] },
            languageName: { $arrayElemAt: ['$languageDetails.name', 0] },
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'coachId',
            foreignField: '_id',
            as: 'coachDetails',
          },
        },
        {
          $unwind: {
            path: '$coachDetails',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'coachDetails.category',
            foreignField: '_id',
            as: 'coachCategoryDetails',
          },
        },
        {
          $set: {
            'coachDetails.category': {
              $arrayElemAt: ['$coachCategoryDetails', 0],
            },
          },
        },

        {
          $unwind: {
            path: '$professionalDetails',
            preserveNullAndEmptyArrays: true,
          },
        },

        {
          $group: {
            _id: '$_id',
            firstName: { $first: '$firstName' },
            lastName: { $first: '$lastName' },
            email: { $first: '$email' },
            profileImageUrl: { $first: '$profileImageUrl' },
            gender: { $first: '$gender' },
            category: { $first: '$category' },
            genderName: { $first: '$genderName' },
            userType: { $first: '$userType' },
            userTypeName: { $first: '$userTypeName' },
            isActive: { $first: '$isActive' },
            createdAt: { $first: '$createdAt' },
            updatedAt: { $first: '$updatedAt' },
            address: { $first: '$address' },
            contactDetails: { $first: '$contactDetails' },
            meetingLink: { $first: '$meetingLink' },
            bio: { $first: '$bio' },
            testimonials: { $first: '$testimonials' },
            languageName: { $first: '$languageName' },
            notes: { $first: '$notes' },
            coachId: { $first: '$coachId' },
            coachDetails: { $first: '$coachDetails' },
            googleCalendarSyncEnabled: { $first: '$googleCalendarSyncEnabled' },
            googleAccessToken: { $first: '$googleAccessToken' },
            googleCalendarId: { $first: '$googleCalendarId' },
            // Separate arrays for education, experience, and certification
            education: {
              $push: {
                $cond: {
                  if: { $eq: ['$professionalDetails.type', 'education'] },
                  then: {
                    _id: '$professionalDetails._id',
                    school: '$professionalDetails.school',
                    degree: '$professionalDetails.degree',
                    field: '$professionalDetails.field',
                    startDate: '$professionalDetails.startDate',
                    endDate: '$professionalDetails.endDate',
                  },
                  else: '$$REMOVE',
                },
              },
            },

            experience: {
              $push: {
                $cond: {
                  if: { $eq: ['$professionalDetails.type', 'experience'] },
                  then: {
                    _id: '$professionalDetails._id',
                    organization: '$professionalDetails.organization',
                    department: '$professionalDetails.department',
                    position: '$professionalDetails.position',
                    startDate: '$professionalDetails.startDate',
                    endDate: '$professionalDetails.endDate',
                    isCurrentWorking: '$professionalDetails.isCurrentWorking',
                  },
                  else: '$$REMOVE',
                },
              },
            },

            specialization: {
              $push: {
                $cond: {
                  if: { $eq: ['$professionalDetails.type', 'specialization'] },
                  then: {
                    _id: '$professionalDetails._id',
                    certificate: '$professionalDetails.certificate',
                    experience: '$professionalDetails.experience',
                    description: '$professionalDetails.description',
                  },
                  else: '$$REMOVE',
                },
              },
            },

            certification: {
              $push: {
                $cond: {
                  if: { $eq: ['$professionalDetails.type', 'certification'] },
                  then: {
                    _id: '$professionalDetails._id',
                    certificationName: '$professionalDetails.certificationName',
                    issuedBy: '$professionalDetails.issuedBy',
                    certificateImages: '$professionalDetails.certificateImages',
                  },
                  else: '$$REMOVE',
                },
              },
            },

            hwhExperience: {
              $push: {
                $cond: {
                  if: { $eq: ['$professionalDetails.type', 'hwhExperience'] },
                  then: {
                    _id: '$professionalDetails._id',
                    coachingLevel: '$professionalDetails.coachingLevel',
                    coachingLevelName: '$professionalDetails.coachingLevelName',
                    coachingLevelDescription:
                      '$professionalDetails.coachingLevelDescription',
                    comments: '$professionalDetails.comments',
                    startDate: '$professionalDetails.startDate',
                    endDate: '$professionalDetails.endDate',
                    isCurrentWorking: '$professionalDetails.isCurrentWorking',
                  },
                  else: '$$REMOVE',
                },
              },
            },
          },
        },

        {
          $lookup: {
            from: 'global_codes',
            localField: 'category',
            foreignField: '_id',
            as: 'categoryDetails',
          },
        },
        {
          $set: {
            category: {
              $arrayElemAt: ['$categoryDetails', 0],
            },
          },
        },
        {
          $lookup: {
            from: 'co_brandings',
            localField: '_id',
            foreignField: 'userId',
            as: 'branding',
          },
        },
        {
          $unwind: {
            path: '$branding',
            preserveNullAndEmptyArrays: true,
          },
        },

        {
          $project: {
            _id: 1,
            firstName: 1,
            lastName: 1,
            email: 1,
            profileImageUrl: 1,
            gender: 1,
            category: 1,
            genderName: 1,
            userType: 1,
            userTypeName: 1,
            address: 1,
            contactDetails: 1,
            meetingLink: 1,
            bio: 1,
            testimonials: 1,
            notes: 1,
            languageName: 1,
            coachId: 1,
            coachDetails: 1,
            googleCalendarSyncEnabled:1,
            googleAccessToken:1,
            googleCalendarId:1,
            professionalDetails: {
              education: '$education',
              experience: '$experience',
              specialization: '$specialization',
              certification: '$certification',
              hwhExperience: '$hwhExperience',
            },
            branding: {
              companyId: '$branding.companyId',
              companyName: '$branding.companyName',
              logo: '$branding.logo',
              address: '$branding.address',
            },
          },
        },
      ]);

      if (!result || !result[0]) return null;
      const userProfile = result[0];

      // Apply presigned URL to profile image if available
      if (userProfile.profileImageUrl) {
        userProfile.profileImageUrl = await this.s3Service.getPresignedUrl(
          userProfile.profileImageUrl,
        );
      }
      if (userProfile.branding?.logo) {
        userProfile.branding.logo = await this.s3Service.getPresignedUrl(
          userProfile.branding.logo,
        );
      }

      if (
        userProfile.professionalDetails &&
        userProfile.professionalDetails.certification &&
        Array.isArray(userProfile.professionalDetails.certification)
      ) {
        for (const cert of userProfile.professionalDetails.certification) {
          if (cert.certificateImages && Array.isArray(cert.certificateImages)) {
            for (const imgObj of cert.certificateImages) {
              if (imgObj.img) {
                imgObj.img = await this.s3Service.getPresignedUrl(imgObj.img);
              }
            }
          }
        }
      }
      return userProfile;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_GET_USER, error);
      throw error;
    }
  }

  /**
   * @description Function to remove professional details
   * @param removeDto
   * @param langCode
   * @returns
   */
  async removeProfessionalDetails(removeDto: RemoveDto, loginUser:ILoginUserData) {
    try {
      const { langCode } = loginUser;
      const updatedData = await this.professionalDetailsModel
        .findOneAndUpdate(
          { _id: removeDto.id },
          { $set: { isDeleted: true } },
          { new: true },
        )
        .exec();

      if (!updatedData) {
        this.logger.debug(LogMessages.USER_SERVICE.PROFESSIONAL_DETAILS_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.NOT_FOUND,
        });
      }
      return updatedData;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_REMOVE_PROFESSIONAL_DETAILS, error);
      throw error;
    }
  }

  /**
   * @description Function to get user by attribute
   * @param attributes
   * @returns
   */
  async getUserByAttribute(attributes: object): Promise<User | null> {
    try {
      const user = await this.userModel.findOne(attributes).exec();
      return user;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_GET_USER_BY_ATTRIBUTES, error);
      throw error;
    }
  }

  /**
   * @description Function to change password
   * @param changePasswordDto
   * @param loginUser
   * @returns
   */
  async changePassword(
    changePasswordDto: ChangePasswordDto,
    loginUser: ILoginUserData,
  ) {
    try {
      const { langCode } = loginUser;
      const { oldPassword, newPassword } = changePasswordDto;
      if (oldPassword === newPassword) {
        this.logger.log(LogMessages.USER_SERVICE.PASSWORD_CAN_NOT_BE_SAME);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.PASSWORD_CAN_NOT_BE_SAME, // User not registered
        });
      }
      const user = await this.getUserByAttribute({
        _id: loginUser._id,
        isDeleted: false,
      });

      if (!user) {
        this.logger.log(LogMessages.USER_SERVICE.EMAIL_NOT_REGISTERED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.EMAIL_NOT_REGISTERED, // User not registered
        });
      }

      if (!user.isActive) {
        this.logger.log(LogMessages.USER_SERVICE.ACCOUNT_DEACTIVATED_BY_ADMIN)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.ACCOUNT_DEACTIVATED_BY_ADMIN,
        });
      }
      if (!user.isEmailVerified) {
        this.logger.log(LogMessages.USER_SERVICE.EMAIL_NOT_VERIFIED)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.EMAIL_NOT_VERIFIED,
        });
      }

      /*Match Password*/
      const isMatch = await bcrypt.compare(oldPassword, user.password);
      if (!isMatch) {
        this.logger.log(LogMessages.USER_SERVICE.INVALID_OLD_PASSWORD)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.INVALID_OLD_PASSWORD,
        });
      }
      const password = await hashPassword(newPassword);
      const updatedData = await this.userModel
        .findOneAndUpdate(
          { _id: new Types.ObjectId(loginUser._id) },
          { $set: { password } },
          { new: true },
        )
        .exec();

      if (!updatedData) {
        this.logger.log(LogMessages.USER_SERVICE.FAILED_TO_CHANGE_PASSWORD);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.NOT_FOUND,
        });
      }
      return updatedData;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_CHANGE_PASSWORD, error);
      throw error;
    }
  }

  /**
   * @description Function to get professional details
   * @param attributes
   * @param loginUser
   * @returns
   */
  async getProfessionalDetail(
    attributes: GetDto,
    loginUser: ILoginUserData,
  ): Promise<any> {
    try {
      const {langCode} = loginUser
      const data = await this.professionalDetailsModel.aggregate([
        {
          $match: { _id: new Types.ObjectId(attributes.id), isDeleted: false },
        },
        {
          $lookup: {
            from: 'global_codes', // Collection name for Global Codes
            localField: 'coachingLevel', // Field in professionalDetailsModel
            foreignField: '_id', // Matching field in global_codes collection
            as: 'coachingLevelDetails',
          },
        },
        {
          $set: {
            coachingLevel: { $arrayElemAt: ['$coachingLevelDetails._id', 0] },
            coachingLevelName: {
              $arrayElemAt: ['$coachingLevelDetails.name', 0],
            },
            coachingLevelDescription: {
              $arrayElemAt: ['$coachingLevelDetails.description', 0],
            },
          },
        },
        {
          $project: {
            coachingLevelDetails: 0,
          },
        },
      ]);

      if (!data.length) {
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.NOT_FOUND,
        });
      }
      if (data[0]?.certificateImages?.length) {
        const images = data[0].certificateImages;

        for (let i = 0; i < images.length; i++) {
          const presignedUrl = await this.s3Service.getPresignedUrl(
            images[i].img,
          );
          images[i].img = presignedUrl;
        }
      }
      return data[0];
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_GET_PROFESSIONAL_DETAILS, error);
      throw error;
    }
  }

  /**
   * @description Function to get user by attribute
   * @param attributes
   * @returns
   */
  async getByAttribute(attributes: object): Promise<User | null> {
    try {
      // Await the database query
      const data = await this.userModel.findOne(attributes).select('-password');
      // .lean();

      // Ensure data exists before accessing profileImageUrl
      if (data?.profileImageUrl) {
        data.profileImageUrl = await this.s3Service.getPresignedUrl(
          data.profileImageUrl,
        );
      }
      return data;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_GET_USER_BY_ATTRIBUTES, error);
      throw error;
    }
  }

  /**
   * @description Function to get user by attribute
   * @param attributes
   * @returns
   */
  async findByAttribute(attributes: object): Promise<User[] | null> {
    try {
      // Await the database query
      const data = await this.userModel.find(attributes).select('-password');
      // .lean();

      return data;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_GET_USER_BY_ATTRIBUTES, error);
      throw error;
    }
  }

  /**
   * Retrieves the role ID for a client.
   * @returns A promise that resolves to the found role or null if no role is found.
   */
  async getRoleId(role: Roles): Promise<Role | null> {
    return this.roleModel.findOne({ role }).exec();
  }

  /**
   * @description Function to update user profile
   * @param updateDto
   * @param loginUser
   * @returns
   */
  async update(updateDto: UpdateProfileDto, loginUser: ILoginUserData) {
    try {
      const {langCode} = loginUser;
      const existingUser: User | null = await this.getByAttribute({
        _id: loginUser?._id,
        isDeleted: false,
      });
      if (!existingUser) {
        this.logger.log(LogMessages.USER_SERVICE.USER_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.NOT_FOUND,
        });
      }
      if (updateDto.email) {
        const checkEmailId: User | null = await this.getByAttribute({
          email: updateDto.email,
          isDeleted: false,
        });
        if (checkEmailId && checkEmailId._id != loginUser?._id) {
          this.logger.log(LogMessages.USER_SERVICE.EMAIL_ALREADY_REGISTERED);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.EMAIL_ALREADY_REGISTERED,
          });
        }
      }
      let data: any = updateDto;
      if (data.userType) {
        data.userType = new Types.ObjectId(data.userType);
      }
      if (data.gender) {
        data.gender = new Types.ObjectId(data.gender);
      }
      if (data.category) {
        data.category = new Types.ObjectId(data.category);
      }
      if (data.language) {
        data.language = new Types.ObjectId(data.language);
      }
      if (data.profileImageUrl == '') {
        delete data.profileImageUrl;
      }
      data.updatedBy = new Types.ObjectId(loginUser?._id);

      await this.userModel.findOneAndUpdate(
        { _id: loginUser?._id },
        { $set: data },
        { new: true },
      );
      return true;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_UPDATE_PROFILE, error);
      throw error;
    }
  }

  /**
   * @description Function to get professional details by type
   * @param attributes
   * @param loginUser
   * @returns
   */
  async getProfessionalDetailByType(
    attributes: GetDetailByTypeDto,
    loginUser: ILoginUserData,
  ): Promise<any> {
    try {
      const data = await this.professionalDetailsModel.aggregate([
        {
          $match: {
            userId: new Types.ObjectId(loginUser?._id),
            type: attributes.type,
            isDeleted: false,
          },
        },
        {
          $lookup: {
            from: 'global_codes', // Collection name for Global Codes
            localField: 'coachingLevel', // Field in professionalDetailsModel
            foreignField: '_id', // Matching field in global_codes collection
            as: 'coachingLevelDetails',
          },
        },
        {
          $set: {
            coachingLevel: { $arrayElemAt: ['$coachingLevelDetails._id', 0] },
            coachingLevelName: {
              $arrayElemAt: ['$coachingLevelDetails.name', 0],
            },
            coachingLevelDescription: {
              $arrayElemAt: ['$coachingLevelDetails.description', 0],
            },
          },
        },
        {
          $project: {
            coachingLevelDetails: 0,
          },
        },
      ]);

      return data;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_GET_PROFESSIONAL_DETAILS, error);
      throw error;
    }
  }

  /**
   * @description Function to remove certificate image
   * @param removeDto
   * @param loginUser
   * @returns
   */
  async removeCertificateImage(
    removeDto: removeCertificateImageDto,
    loginUser: ILoginUserData,
  ) {
    try {
      const {langCode} = loginUser;
      const updatedData = await this.professionalDetailsModel.findOneAndUpdate(
        { _id: new Types.ObjectId(removeDto.id) }, // Ensure you're targeting the correct user
        {
          $pull: {
            certificateImages: { _id: new Types.ObjectId(removeDto.imageId) },
          },
        }, // Remove the image by its _id
        { new: true }, // Return the updated document
      );

      if (!updatedData) {
        this.logger.log(LogMessages.USER_SERVICE.CERTIFICATE_IMAGE_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.NOT_FOUND,
        });
      }

      return updatedData; // Return the updated document
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_REMOVE_CERTIFICATE_IMAGE, error);
      throw error;
    }
  }

  /**
   * @description Function to create testimony
   * @param data
   * @param loginUser
   * @returns
   */
  async createTestimony(
    data: createTestimonyDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const newTestimony = new this.testimonyModel({
        ...data,
        userId: new Types.ObjectId(loginUser._id),
        companyId: new Types.ObjectId(loginUser.companyId),
      });

      await newTestimony.save();
      return true;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_CREATE_TESTIMONY, error);
      throw error;
    }
  }

  /**
   * @description Function to update testimony
   * @param data
   * @param loginUser
   * @returns
   */
  async updateTestimony(data: updateTestimonyDto): Promise<boolean> {
    try {
      await this.testimonyModel.findOneAndUpdate(
        { _id: new Types.ObjectId(data?.id) },
        data,
        { new: true },
      );
      return true;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_UPDATE_TESTIMONY, error);
      throw error;
    }
  }

  /**
   * @description Function to delete testimony
   * @param data
   * @param loginUser
   * @returns
   */
  async deleteTestimony(data: deleteTestimonyDto): Promise<boolean> {
    try {
      await this.testimonyModel.findOneAndUpdate(
        { _id: new Types.ObjectId(data?.id) },
        { $set: { isDeleted: true } },
        { new: true },
      );
      return true;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_DELETE_TESTIMONY, error);
      throw error;
    }
  }

  /**
   * @description Function to list testimony
   * @param data
   * @param loginUser
   * @returns
   */
  async listTestimony(
    data: SearchDto,
    loginUser: ILoginUserData,
  ): Promise<any> {
    try {
      const {
        page = 1,
        search,
        sortField = 'updatedAt',
        sortOrder = 'asc',
        limit = 10,
      } = data;

      const skip = (page - 1) * limit;
      const sort = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

      const matchSearch = search
        ? {
            $or: [{ feedbackBy: { $regex: search, $options: 'i' } }],
          }
        : {};

      // Fetch role ID once and reuse
      let matchCondition: any = {
        userId: new Types.ObjectId(loginUser._id),
        isDeleted: false,
      };

      const aggregationPipeline: any = [
        { $match: { ...matchCondition, ...matchSearch } },
        {
          $project: {
            userId: 1,
            feedback: 1,
            feedbackBy: 1,
            isActive: 1,
            createdAt: 1,
            updatedAt: 1,
          },
        },
        { $sort: sort },
        { $skip: skip },
        { $limit: limit },
      ];

      // Get paginated clients
      const result = await this.testimonyModel.aggregate(aggregationPipeline);

      // Get total count
      const totalPipeline: any = [
        { $match: { ...matchCondition, ...matchSearch } },
        { $count: 'total' },
      ];
      const totalResult = await this.testimonyModel.aggregate(totalPipeline);
      const total = totalResult.length > 0 ? totalResult[0].total : 0;

      return { result, total, page, limit };
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_LIST_TESTIMONY, error);
      throw error;
    }
  }

  /**
   * @description Function to remove image
   * @param removeDto
   * @param langCode
   * @returns
   */
  async removeProfileImage(removeDto: RemoveDto, loginUser: ILoginUserData): Promise<User | string> {
    try {
      const { langCode } = loginUser;
  
      const user = await this.userModel.findById(removeDto.id);
      if (!user || !user.profileImageUrl) {
        this.logger.log(LogMessages.USER_SERVICE.USER_PROFILE_IMAGE_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.USER_PROFILE_IMAGE_NOT_FOUND,
        });
      }
  
      await this.s3Service.deleteFile(user.profileImageUrl);
  
      const updatedData = await this.userModel.findByIdAndUpdate(
        removeDto.id,
        { $set: { profileImageUrl: '' } },
        { new: true },
      );
      if (!updatedData) {
        this.logger.log(LogMessages.USER_SERVICE.USER_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.USER_NOT_FOUND,
        });
      }
      return updatedData;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_REMOVE_IMAGE, error);
      throw error;
    }
  }

  /**
   * @description Function to save Google Calendar tokens
   * @param userId
   * @param tokens
   * @returns
   */
  async saveGoogleCalendarTokensAndDetails(userId: string, data: any): Promise<void> {
    try {
     const { tokens, googleCalendarUserInfo } = data;
     await this.userModel.updateOne(
        { _id: new Types.ObjectId(userId) },
        { $set: { googleCalendarSyncEnabled:true,googleCalendarTokens:tokens, googleCalendarUserInfo:googleCalendarUserInfo } },
      );
    } catch (error) {
      this.logger.error(ErrorMessages[Common.DEFAULT_LANG]?.FAILED_TO_SAVE_GOOGLE_CALENDAR_TOKEN, error);
      throw error;
    }
  }
  async disconnectGoogleCalendar(loginUser: ILoginUserData): Promise<boolean> {
    const { userId, langCode } = loginUser;
    try {
      const user = await this.userModel.findById(userId);
      if (!user) {  
        this.logger.log(LogMessages?.USER_SERVICE?.USER_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.USER_NOT_FOUND,
        });
      }
      if (!user.googleCalendarSyncEnabled) {
        this.logger.log(LogMessages?.GOOGLE_CALENDAR_SERVICE?.GOOGLE_CALENDAR_NOT_SYNCED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.GOOGLE_CALENDAR_NOT_SYNCED,
        });
      }
      const accessToken = user.googleCalendarTokens?.access_token;
      const refreshToken = user.googleCalendarTokens?.refresh_token;
      if (!accessToken || !refreshToken) {
        this.logger.log(LogMessages?.GOOGLE_CALENDAR_SERVICE?.GOOGLE_CALENDAR_ACCESS_TOKEN_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.GOOGLE_CALENDAR_ACCESS_TOKEN_NOT_FOUND,
        });
      }

      const disconnectUser = await this.googleCalendarService.disconnectGoogleCalendar(refreshToken);
      if(!disconnectUser){
          this.logger.log(LogMessages?.GOOGLE_CALENDAR_SERVICE?.FAILED_TO_DISCONNECT_CALENDAR);
          throw new RpcException({
            statusCode: StatusCodeEnum.NOT_FOUND,
            message: ErrorMessages[langCode]?.FAILED_TO_DISCONNECT_CALENDAR,
          });
      }
      const updatedUser = await this.userModel.findByIdAndUpdate(userId,     
        {
          googleCalendarSyncEnabled: false,
          googleCalendarTokens  :{},           
        },
       { new: true });
      if (!updatedUser) { 
          this.logger.log(LogMessages.USER_SERVICE.USER_NOT_FOUND);
          throw new RpcException({
            statusCode: StatusCodeEnum.NOT_FOUND,
            message: ErrorMessages[langCode]?.USER_NOT_FOUND,
          });
        }
       return true;
    } catch (error) {
      this.logger.error(LogMessages?.GOOGLE_CALENDAR_SERVICE?.FAILED_TO_DISCONNECT_CALENDAR, error);
      throw error;
    }
  }
  async findByGoogleUserIdAndEmail({
    googleCalendarUserId,
    googleCalendarEmail,
  }: {
    googleCalendarUserId: string;
    googleCalendarEmail: string;
  }): Promise<User | null> {
    try {
      const user = await this.userModel.findOne({
        "googleCalendarUserInfo.userId": googleCalendarUserId,
        "googleCalendarUserInfo.email": googleCalendarEmail,
      }, 
      { _id: 1, email: 1,googleCalendarSyncEnabled: 1, googleCalendarTokens:1,googleCalendarUserInfo:1 }).exec();
      return user;
    } catch (error) {
      this.logger.error(
        LogMessages?.USER_SERVICE?.FAILED_TO_GET_USER_BY_GOOGLE_ID,
        error,
      );
      throw error;
    }
  }

  /**
   * @description Function to remove image
   * @param timezoneDto
   * @param langCode
   * @returns
   */
  async updateTimezone(timezoneDto: TimezoneDto, loginUser: ILoginUserData): Promise<boolean> {
    try {
      const {_id, langCode } = loginUser;
  
      const user = await this.userModel.findOneAndUpdate({_id:new Types.ObjectId(_id)}, { $set: { timezone: timezoneDto.timezone } }, { new: true });
      if (!user) {
        this.logger.log(LogMessages.USER_SERVICE.FAILED_TO_UPDATE_TIMEZONE)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_TIMEZONE,
        });
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.USER_SERVICE.FAILED_TO_UPDATE_TIMEZONE, error);
      throw error;
    }
  }
}
