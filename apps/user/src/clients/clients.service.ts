import {
  CreateClientDto,
  RemoveClientDto,
  UpdateClientDto,
  SearchDto,
  GetByEmailForAssessmentDto,
  ValidateClientEmailForTeamDto,
  LinkClientsWithTeamDto,
  ImportClientDto,
} from './dto/client.dto';
import {
  readCSV,
  Roles,
  User,
  UserDocument,
  EmailService,
  EmailTemplates,
  StatusCodeEnum,
  ErrorMessages,
  generateDummyPassword,
  hashPassword,
  EmailEnums,
  Common,
  ILoginUserData,
  UserType,
  PurchasedAssessmentDocument,
  PurchasedAssessment,
  S3Service,
  ResponseMessages,
  GlobalCodeDocument,
  AppLogger,
  LogMessages,
  MigrationService,
} from '@app/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import {Injectable} from '@nestjs/common';
import { Role, RoleDocument } from '@app/common';
import { Model, Types } from 'mongoose';
import { RpcException } from '@nestjs/microservices';
import { GlobalCodeService } from 'apps/general/src/globalcode/globalcode.service';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { EmailQueueService } from 'apps/general/src/email/emailservice';
import { UserService } from '../user.service';

/**
 * Service dealing with client-related operations.
 */
@Injectable()
export class ClientsService {
  private readonly logger: AppLogger;

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
    @InjectModel(PurchasedAssessment.name)
    private purchaseAssessmentModel: Model<PurchasedAssessmentDocument>,
    private readonly emailService: EmailService,
    private readonly globalCodeService: GlobalCodeService,
    private readonly s3Service: S3Service,
    private readonly emailqueue: EmailQueueService,
    private readonly userService: UserService,
    private readonly loggerService: AppLogger,
    private readonly migrationService: MigrationService
  ) {
      this.logger = this.loggerService.withContext(ClientsService.name);
    }
  

  /**
   * Retrieves a client by specific attributes.
   * @param attributes - The attributes to search for.
   * @returns A promise that resolves to the found user or null if no user is found.
   */
  async getByAttribute(attributes: object): Promise<User | null> {
    return this.userModel.findOne(attributes).select('-password').exec();
  }

  /**
   * @description Function to create new client
   * @param createClientDto
   * @param loginUser
   * @returns
   */
  async createNewClient(
    createClientDto: CreateClientDto,
    loginUser: ILoginUserData,
  ): Promise<{
    firstName: string;
    lastName: string;
    email: string;
    profileImageUrl: string;
  } | null> {
    try {
      const { langCode } = loginUser;

      const clientRole = await this.getRoleId(Roles.CLIENT);
  
      const existingUser: User | null = await this.getByAttribute({
        email: createClientDto.email,
        isDeleted: false,
      });
      if (existingUser) {
        this.logger.log(LogMessages.CLIENT_SERVICE.EMAIL_ALREADY_REGISTERED)
        throw new RpcException({
          statusCode: StatusCodeEnum.ALREADY_EXIST,
          message: ErrorMessages[langCode]?.EMAIL_ALREADY_REGISTERED,
        });
      }

      // Set teamAdminId and userType for TEAM client
      if (
        loginUser?.roleNames.includes(Roles.CLIENT) &&
        loginUser.userTypeName.toLowerCase() === UserType.TEAM
      ) {
        createClientDto.teamAdminId = new Types.ObjectId(loginUser?._id);
        const globalCodeData = await this.globalCodeService.getGlobalCode(
          UserType.INDIVIDUAL,
        );
        createClientDto.userType = globalCodeData?._id;
        createClientDto.teamJoinDate = new Date();
      } else if (
        createClientDto.userType &&
        typeof createClientDto.userType === 'string'
      ) {
        createClientDto.userType = new Types.ObjectId(createClientDto.userType);
      } else {
        if (!createClientDto.userType) {
          // If userType is not sent, default to INDIVIDUAL
          const globalCodeData = await this.globalCodeService.getGlobalCode(
            UserType.INDIVIDUAL,
          );
          createClientDto.userType = globalCodeData?._id;
        } else if (typeof createClientDto.userType === 'string') {
          createClientDto.userType = new Types.ObjectId(
            createClientDto.userType,
          );
        }
      }

      // Set required fields
      createClientDto.isEmailVerified = true;
      createClientDto.createdBy = new Types.ObjectId(loginUser?._id);
      createClientDto.companyId = new Types.ObjectId(loginUser?.companyId);

      if (loginUser.roleNames.includes(Roles.COACH)) {
        createClientDto.coachId = new Types.ObjectId(loginUser?._id);
      }
      if (
        createClientDto.gender &&
        typeof createClientDto.gender === 'string'
      ) {
        createClientDto.gender = new Types.ObjectId(createClientDto.gender);
      }
      if (
        createClientDto.language &&
        typeof createClientDto.language === 'string'
      ) {
        createClientDto.language = new Types.ObjectId(createClientDto.language);
      }
      if (clientRole) {
        createClientDto.roles = [clientRole._id];
      }

      const password = await generateDummyPassword();
      createClientDto.password = await hashPassword(password);

      const company = await this.userService.getCompanyById(
        loginUser.companyId.toString(),
      );
      // Create client
      const response = await this.createClient(createClientDto);

      // Send welcome email (non-blocking)
      if (response) {
        const mailData = {
          name: `${createClientDto.firstName} ${createClientDto.lastName}`,
          login_url: process.env.LOGIN_URL,
          email: createClientDto.email,
          password,
          company_name: company?.companyName ?? process.env.COMPANY_NAME,
          street_address: company?.address?.streetAddress || "",
          city: company?.address?.city || "",
          state: company?.address?.state || "",
          zip_code: company?.address?.zipcode || "",
          country: company?.address?.country || "",
          phone: company?.primaryContact?.primaryMobileNumber || "",
          company_email: company?.primaryContact?.primaryEmail || "",
          user_type: Roles.CLIENT
        };
        this.emailService.sendMailTemplate(
          mailData,
          EmailEnums.WELCOME,
          EmailTemplates.WELCOME,
        );
      }
      //image
      if (response.profileImageUrl) {
        response.profileImageUrl = await this.s3Service.getPresignedUrl(
          response.profileImageUrl,
        );
      }
      const clientData = {
        _id: response.id,
        firstName: response.firstName,
        lastName: response.lastName,
        email: response.email,
        profileImageUrl: response.profileImageUrl,
      };

      return clientData;
    } catch (error) {
      this.logger.error(LogMessages?.CLIENT_SERVICE?.ERROR_CREATING_CLIENT, error);
      throw error;
    }
  }

  /**
   * Creates a new client.
   * @param createClientDto - The data transfer object containing the details of the client to create.
   * @returns A promise that resolves to the newly created user.
   */
  async createClient(createClientDto:CreateClientDto): Promise<User> {
    const newUser = new this.userModel(createClientDto);
    await newUser.save();
    return newUser;
  }
  /**
   * Creates a new client via Import 
   * @param importClientDto - The data transfer object containing the details of the client to create.
   * @returns A promise that resolves to the newly created user.
   */
  async saveImportedClient(importClientDto:ImportClientDto): Promise<User> {
    const newUser = new this.userModel(importClientDto);
    await newUser.save();
    return newUser;
  }
  /**
   * @description Function to update client info
   * @param updateClientDto
   * @param loginUser
   * @returns
   */
  async updateClientInfo(
    updateClientDto: UpdateClientDto,
    loginUser: ILoginUserData,
  ) {
    try {
      const { langCode } = loginUser;
      const existingUser = await this.getByAttribute({
          _id: updateClientDto.id,
          isDeleted: false,
      })
      
      if (!existingUser) {
        this.logger.log(LogMessages.CLIENT_SERVICE.CLIENT_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.CLIENT_NOT_FOUND,
        });
      }
      
      if (updateClientDto.email) {
        const checkEmailId: User | null = await this.getByAttribute({
          email: updateClientDto.email,
          isDeleted: false,
        });
        if (
          checkEmailId &&
          checkEmailId._id.toString() !== updateClientDto.id
        ) {
          this.logger.log(LogMessages.CLIENT_SERVICE.EMAIL_ALREADY_REGISTERED)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.EMAIL_ALREADY_REGISTERED,
          });
        }
      }
      // Convert string IDs to ObjectId where necessary
      const fieldsToConvert = ['userType', 'gender', 'language'];
      for (const field of fieldsToConvert) {
        if (
          updateClientDto[field] &&
          typeof updateClientDto[field] === 'string'
        ) {
          updateClientDto[field] = new Types.ObjectId(updateClientDto[field]);
        }
      }
      if (
        loginUser?.roleNames.includes(Roles.CLIENT) &&
        loginUser.userTypeName.toLowerCase() === UserType.TEAM &&
        loginUser?._id.toString() === existingUser.teamAdminId?.toString()
      ) {
        updateClientDto.teamAdminId = new Types.ObjectId(loginUser?._id);
        const globalCodeData = await this.globalCodeService.getGlobalCode(
          UserType.INDIVIDUAL,
        );
        updateClientDto.userType = globalCodeData?._id;
      }
      updateClientDto.updatedBy = new Types.ObjectId(loginUser?._id);
      await this.update(updateClientDto, loginUser);
      return true;
    } catch (error) {
      this.logger.error(LogMessages.CLIENT_SERVICE.FAILED_TO_UPDATE_CLIENT, error);
      throw error;
    }
  }

  /**
   * Updates a client.
   * @param updateClientDto - The data transfer object containing the updated details of the client.
   * @returns A promise that resolves to the updated user or a string indicating an error.
   * @throws BadRequestException if there is an error updating the user.
   */
  async update(
    updateClientDto: UpdateClientDto,
    loginUser: ILoginUserData,
  ): Promise<User | string> {
    try {
      const {langCode} = loginUser;
      const updatedUser = await this.userModel.findOneAndUpdate(
          { _id: updateClientDto.id },
          { $set: updateClientDto },
          { new: true },
        )
      if (!updatedUser) {
        this.logger.log(LogMessages.CLIENT_SERVICE.CLIENT_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.CLIENT_NOT_FOUND,
        });
      }
      return updatedUser as User;
    } catch (error) {
      this.logger.log(LogMessages.CLIENT_SERVICE.FAILED_TO_UPDATE_CLIENT)
      throw error;
    }
  }

  /**
   * Marks a client as deleted.
   * @param removeClientDto - The data transfer object containing the ID of the client to remove.
   * @returns A promise that resolves to the updated user or a string indicating an error.
   * @throws BadRequestException if there is an error removing the user.
   */
  async remove(
    removeClientDto: RemoveClientDto,
    loginUser: ILoginUserData,
  ): Promise<User | string> {
    try {
      const {langCode} = loginUser;
      const  updatedUser = await this.userModel.findOneAndUpdate(
          { _id: removeClientDto.id },
          {
            $set: {
              isDeleted: true,
              updatedBy: new Types.ObjectId(loginUser?.userId),
            },
          },
          { new: true },
      )
      
      if (!updatedUser) {
        this.logger.log(LogMessages.CLIENT_SERVICE.CLIENT_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.CLIENT_NOT_FOUND,
        });
      }
      return updatedUser as User;
    } catch (error) {
      this.logger.error(LogMessages.CLIENT_SERVICE.FAILED_TO_REMOVE_CLIENT, error);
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
   * @description Function to get list of clients
   * @param searchDto
   * @param loginUser
   * @returns
   */
  async listClients(searchDto: SearchDto, loginUser: ILoginUserData) {
    try {
      const {
        page = 1,
        search,
        sortField = 'updatedAt',
        sortOrder = 'desc',
        limit = 10,
        type,
        coachId,
        userType,
        pagination,
      } = searchDto;

      const skip = (page - 1) * limit;
      const sortDirection = sortOrder === 'asc' ? 1 : -1;

      const matchSearch = search
        ? {
            $or: [
              { firstName: { $regex: search, $options: 'i' } },
              { lastName: { $regex: search, $options: 'i' } },
              { email: { $regex: `^${search}`, $options: 'i' } },
            ],
          }
        : {};

      // Fetch role ID once and reuse
      const clientRole = await this.getRoleId(Roles.CLIENT);
      let matchCondition: any = {};
      if (clientRole?._id) {
        matchCondition.roles = new Types.ObjectId(clientRole._id);
        matchCondition.isDeleted = false;
      }

      if (type === 'self') {
        if (loginUser.roleNames.includes(Roles.ADMIN)) {
          matchCondition.$or = [
            { createdBy: new Types.ObjectId(loginUser._id) },
            { createdBy: { $exists: false } },
          ];
        } else {
          matchCondition.createdBy = new Types.ObjectId(loginUser._id);
        }
      } else if (type === 'assigned') {
        matchCondition.coachId = new Types.ObjectId(loginUser._id);
        matchCondition.createdBy = { $ne: new Types.ObjectId(loginUser._id) };
      } else if (type === 'otherCoaches') {
        matchCondition.createdBy = {
          $ne: new Types.ObjectId(loginUser._id),
          $exists: true,
        };
        matchCondition.coachId = { $exists: true };
      } else if (type === 'unassigned') {
        matchCondition.coachId = { $exists: false };
      } else if (type !== 'self') {
        // Prevent overwrite of self-type condition
        if (loginUser.roleNames.includes(Roles.ADMIN)) {
          matchCondition.$or = [
            { coachId: new Types.ObjectId(loginUser._id) },
            { coachId: { $exists: false } },
            { coachAssignedBy: new Types.ObjectId(loginUser._id) },
          ];
        } else if (
          loginUser?.roleNames.includes(Roles.CLIENT) &&
          loginUser.userTypeName.toLowerCase() === UserType.TEAM
        ) {
          matchCondition.teamAdminId = new Types.ObjectId(loginUser._id);
        } else {
          matchCondition.coachId = new Types.ObjectId(loginUser._id);
        }
      }

      if (coachId) {
        matchCondition.coachId = new Types.ObjectId(coachId);
      }

      if (userType) {
        matchCondition.userType = new Types.ObjectId(userType);
      }

      const aggregationPipeline: any = [
        {
          $match: {
            $and: [matchCondition, matchSearch],
          },
        },

        {
          $lookup: {
            from: 'global_codes', // Collection name
            localField: 'userType',
            foreignField: '_id',
            as: 'userTypeDetails',
          },
        },
        {
          $lookup: {
            from: "global_codes",
            localField: "gender",
            foreignField: "_id",
            as: "genderDetails",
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
          $lookup: {
            from: 'purchased_assessments',
            localField: '_id',
            foreignField: 'userId',
            as: 'purchasedAssessmentsDetails',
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
            from: 'user_assessments',
            let: {
              userId: '$_id',
              // assessmentIds: '$purchasedAssessmentsDetails.assessmentId',
            },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$userId', '$$userId'] },
                      // { $in: ['$assessmentId', '$$assessmentIds'] },
                      { $eq: ['$status', 'completed'] },
                    ],
                  },
                },
              },
              {
                $lookup: {
                  from: 'assessments',
                  localField: 'assessmentId',
                  foreignField: '_id',
                  as: 'assessmentInfo',
                },
              },
              {
                $addFields: {
                  assessmentTitle: {
                    $ifNull: [
                      { $arrayElemAt: ['$assessmentInfo.title', 0] },
                      null,
                    ],
                  },
                },
              },
              {
                $project: {
                  _id: 1,
                  assessmentId: 1,
                  attemptNumber: 1,
                  completedAt: 1,
                  assessmentTitle: 1,
                },
              },
            ],
            as: 'completedUserAssessments',
          },
        },
        {
          $set: {
            userType: {
              $ifNull: [{ $arrayElemAt: ['$userTypeDetails._id', 0] }, null],
            },
            userTypeName: {
              $ifNull: [{ $arrayElemAt: ['$userTypeDetails.name', 0] }, null],
            },
            gender: {
              $ifNull: [{ $arrayElemAt: ['$genderDetails._id', 0] }, null],
            },
            genderName: {
              $ifNull: [{ $arrayElemAt: ['$genderDetails.name', 0] }, null],
            },
            coachId: {
              $ifNull: [{ $arrayElemAt: ['$coachDetails._id', 0] }, null],
            },
            coachName: {
              $trim: {
                input: {
                  $concat: [
                    {
                      $ifNull: [
                        { $arrayElemAt: ['$coachDetails.firstName', 0] },
                        '',
                      ],
                    },
                    ' ',
                    {
                      $ifNull: [
                        { $arrayElemAt: ["$coachDetails.lastName", 0] },
                        "",
                      ],
                    },
                  ],
                },
              },
            },
            allowModification: {
              $cond: {
                if: {
                  $or: [
                    {
                      $or: [
                        { $eq: ['$coachId', null] }, // coachId doesn't exist
                        { $eq: ['$coachId', undefined] }, // coachId is undefined (optional)
                        { $not: { $ifNull: ['$coachId', false] } }, // coachId doesn't exist in the document
                      ],
                    },
                    {
                      $eq: [
                        { $ifNull: ['$coachAssignedBy', null] },
                        new Types.ObjectId(loginUser?._id),
                      ],
                    },
                  ],
                },
                then: true,
                else: false,
              },
            },
            purchasedAssessmentCount: {
              $size: {
                $ifNull: ['$purchasedAssessmentsDetails', []],
              },
            },
            roleName: '$roleDetails.role',
            completedAssessmentCount: {
              $size: {
                $ifNull: ['$completedUserAssessments', []],
              },
            },
          },
        },
        {
          $project: {
            password: 0,
            userTypeDetails: 0,
            genderDetails: 0,
            coachDetails: 0,
            purchasedAssessmentsDetails: 0,
            assessmentDetails: 0,
            roleDetails: 0,
          },
        },
        {
          $set: {
            sortFieldLower: { $toLower: `$${sortField}` },
          },
        },
        { $sort: { sortFieldLower: sortDirection } },
      ];

      // Apply pagination only if pagination is not false
      if (pagination !== false) {
        aggregationPipeline.push({ $skip: skip });
        aggregationPipeline.push({ $limit: limit });
      }

      const result = await this.userModel.aggregate(aggregationPipeline);
      // Calculate total only if pagination is enabled
      let total = 0;
      if (pagination !== false) {
        const totalPipeline: any = [
          {
            $match: {
              $and: [matchCondition, matchSearch],
            },
          },
          { $count: 'total' },
        ];

        const totalResult = await this.userModel.aggregate(totalPipeline);
        total = totalResult.length > 0 ? totalResult[0].total : 0;
      } else {
        total = result.length;
      }

      //presigned URL for image
      for (let i = 0; i < result.length; i++) {
        const image = result[i]?.profileImageUrl;
        if (image) {
          const presignedUrl = await this.s3Service.getPresignedUrl(image);
          result[i].profileImageUrl = presignedUrl;
        }
      }

      return {
        result,
        total,
        page: pagination !== false ? page : 1,
        limit: pagination !== false ? limit : result.length,
      };
    } catch (error) {
      this.logger.error(LogMessages.CLIENT_SERVICE.FAILED_TO_GET_CLIENTS, error);
      throw error;
    }
  }

  async listAllClients(loginUser: ILoginUserData): Promise<UserDocument[]> {
    try {
      const { _id, roleNames, langCode } = loginUser;

      const clientRole = await this.getRoleId(Roles.CLIENT);
      if (!clientRole?._id) {
        return [];
      }

      const matchCondition: any = {
        roles: clientRole._id,
        isDeleted: false,
        isEmailVerified: true,
      };

      let clients: UserDocument[] = [];

      if (roleNames.includes(Roles.ADMIN)) {
        clients = await this.userModel
          .find(matchCondition)
          .select('firstName lastName email profileImageUrl');
      } else if (roleNames.includes(Roles.COACH)) {
        matchCondition.coachId = new Types.ObjectId(_id);
        clients = await this.userModel
          .find(matchCondition)
          .select('firstName lastName email profileImageUrl');
      } else {
        this.logger.warn(LogMessages.CLIENT_SERVICE.UNAUTHORIZED_ACCESS);
        throw new RpcException({
          statusCode: StatusCodeEnum.FORBIDDEN,
          message: ErrorMessages[langCode]?.UNAUTHORIZED_ACCESS,
        });
      }

      for (const client of clients) {
        if (client.profileImageUrl) {
          client.profileImageUrl = await this.s3Service.getPresignedUrl(
            client.profileImageUrl,
          );
        }
      }

      return clients;
    } catch (error) {
      this.logger.error(LogMessages.CLIENT_SERVICE.FAILED_TO_GET_CLIENTS, error);
      throw error;
    }
  }

  /**
   * @description Function to save CSV data
   * @param files
   * @param loginUser
   * @returns
   */

  async saveCSVData(
    file: any,
    loginUser: ILoginUserData,
    isForceUpload = false,
  ): Promise<any> {
    try {
      const {langCode, companyId} = loginUser
      const csvData = await readCSV(file);
      if (!csvData || csvData.length <= 1) {
        this.logger.log(LogMessages.CLIENT_SERVICE.FAILED_TO_UPLOAD_CSV);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.EMPTY_CSV,
        });
      }

      //Get the user default roleID for client
      const [role, companyData] = await Promise.all([
      this.getRoleId(Roles.CLIENT),
      this.userService.getCompanyById(companyId.toString()),
    ]);

      // Remove header row
      const dataRows = csvData.slice(1);

      // Trim strings
      for (const row of dataRows) {
        for (const key in row) {
          if (typeof row[key] === 'string') {
            row[key] = row[key].trim();
          }
        }
      }

      const validRows: any[] = [];
      const failedValidation: any[] = [];

      // Basic validation
      dataRows.forEach((row, index) => {
        const rowNum = index + 2;
        const firstName = row['_0'];
        const lastName = row['_1'];
        const gender = row['_2'];
        const email = row['_3'];

        const validationErrors: { field: string; message: string }[] = [];

        //validate firstname
        if (!firstName || firstName.trim()==""){
          validationErrors.push({
            field: 'firstName',
            message: ErrorMessages[langCode]?.FIRSTNAME_MISSING,
          })
        }else if (!/^[A-Za-z\s]+$/.test(firstName.trim())) {
          validationErrors.push({
            field: 'firstName',
            message: ErrorMessages[langCode]?.FIRSTNAME_VALIDATION,
          });
        }
        //validatin in lastName
        if (lastName && lastName.trim() !== "") {
          if (!/^[A-Za-z\s]+$/.test(lastName.trim())) {
            validationErrors.push({
              field: 'lastName',
              message: ErrorMessages[langCode]?.LASTNAME_VALIDATION,
            });
          }
        }
        //validate gender
        if (!gender || gender.trim()=="")
          validationErrors.push({
            field: 'gender',
            message: ErrorMessages[langCode]?.GENDER_MISSING,
          });
        //validate email
        if (!email) {
          validationErrors.push({
            field: 'email',
            message: ErrorMessages[langCode]?.EMAIL_MISSING,
          });
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          validationErrors.push({
            field: 'email',
            message: ErrorMessages[langCode]?.EMAIL_VALID_FORMAT,
          });
        }
        if (validationErrors.length > 0) {
          failedValidation.push({
            email: email || '',
            row: rowNum,
            status: 'Invalid Data',
            errors: validationErrors,
          });
        } else {
          validRows.push({ ...row, __originalRowNum: rowNum });
        }
      });

      //Check if isForceUpload == flase & there is failedValidation then send the reponse back without saving any data in DB
      if (!isForceUpload && failedValidation.length > 0) {
        const validDataPreview = validRows.map((row, index) => ({
          row: row.__originalRowNum || 'unknown',
          email: row['_3'],
          firstName: row['_0'],
          lastName: row['_1'],
          gender: row['_2'],
          phoneNumber: row['_10'],
          language: row['_12'],
          status:"Valid Data"
        }));

        return {
          status: false,
          message: ErrorMessages[langCode]?.VALIDATION_FAILED,
          errors: failedValidation, // send errors too
          previewData: validDataPreview, // send parsed data here
        };
      }

      //Check if email exist
      const emails = validRows.map((row) => row['_3']);
      const existingUsers = await this.userModel
        .find({ email: { $in: emails }, isDeleted: false })
        .lean();

      const existingEmailSet = new Set(existingUsers.map((u) => u.email));

      //Get global code keys for gender and language
      const globalCodeKeys = [
        ...new Set(
          validRows.flatMap((row) => [
            row['_2']?.toLowerCase(), // gender
            row['_12']?.toLowerCase(), // language
          ]),
        ),
        Common.DEFAULT_LANG,
        UserType.INDIVIDUAL,
      ].filter(Boolean);

      const globalCodes =
        await this.globalCodeService.getMultipleGlobalCodesByValue(
          globalCodeKeys,
        );
      const codeMap: Record<string, GlobalCodeDocument> = {};
      for (const code of Object.values(globalCodes)) {
        codeMap[code.name.toLowerCase()] = code;
      }
      const BATCH_SIZE = 50;
      const results: any[] = [];

      for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
        const batch = validRows.slice(i, i + BATCH_SIZE);

        const batchResults = await Promise.allSettled(
          batch.map(async (row, index) => {
            const rowNum = i + index + 2;
            const email = row['_3'];

            if (existingEmailSet.has(email)) {
              return {
                email,
                row: rowNum,
                status: 'skipped',
                reason: ErrorMessages[langCode]?.USER_ALREADY_EXISTS,
              };
            }
            try {
              const password = await generateDummyPassword();
              const hashedPassword = await hashPassword(password);

              const gender = codeMap[row['_2']?.toLowerCase() ?? ''];
              let lang = row['_12']?.toLowerCase();
              let matchedLang: any =
                Object.values(globalCodes).find(
                  (code) => code.value === lang,
                ) || null;

              const dataToCreate = plainToInstance(ImportClientDto, {
                firstName: row['_0'],
                lastName: row['_1'],
                gender: gender?._id,
                email,
                address: {
                  streetAddress: row['_4'],
                  streetAddress2: row['_5'],
                  city: row['_6'],
                  state: row['_7'],
                  zipcode: row['_8'],
                  country: row['_9'],
                },
                contactDetails: {
                  phoneNumber: row['_10'],
                  altPhoneNumber: row['_11'],
                },
                language: matchedLang?._id,
                userType: codeMap.individual?._id,
                notes: row['_13'],
                isActive: true,
                isEmailVerified: true,
                createdBy: new Types.ObjectId(loginUser.userId),
                companyId: new Types.ObjectId(loginUser.companyId),
                roles: [role?._id],
                password: hashedPassword,
                ...(loginUser.roleNames.includes(Roles.COACH) && {
                  coachId: new Types.ObjectId(loginUser._id),
                }),
              });

              const errors = await validate(dataToCreate);
              if (errors.length > 0) {
                const dtoValidationErrors = errors.flatMap((e) =>
                  Object.values(e.constraints || {}).map((msg) => ({
                    field: e.property,
                    message: msg,
                  })),
                );

                return {
                  email,
                  row: rowNum,
                  status: 'failed',
                  errors: dtoValidationErrors,
                };
              }

              const createdUser = await this.saveImportedClient(dataToCreate);

              if (createdUser) {
                const mailData = {
                  name: `${dataToCreate.firstName} ${dataToCreate.lastName}`,
                  company_name: companyData.companyName || process.env.COMPANY_NAME,
                  company_email: companyData?.primaryContact?.primaryEmail || process.env.MAIL_USER,
                  login_url: process.env?.LOGIN_URL || '',
                  email,
                  password,
                  user_type:Roles.CLIENT,
                };
                await this.emailqueue.addToQueue(
                  EmailTemplates.WELCOME,
                  mailData,
                  email,
                  EmailEnums.WELCOME
                );

                return { email, row: rowNum, status: 'created' };
              }

              return {
                email,
                row: rowNum,
                status: 'failed',
                errors: [
                  {
                    field: 'unknown',
                    message: ErrorMessages[langCode]?.USER_CREATION_FAILED,
                  },
                ],
              };
            } catch (err) {
              return {
                email,
                row: rowNum,
                status: 'failed',
                errors: [
                  {
                    field: 'exception',
                    message: ErrorMessages[langCode]?.UNEXPECTED_USER_CREATION_ERROR,
                  },
                ],
              };
            }
          }),
        );

        results.push(
          ...batchResults.map((r) =>
            r.status === 'fulfilled'
              ? r.value
              : {
                  email: '',
                  row: -1,
                  status: 'failed',
                  errors: [
                    {
                      field: 'exception',
                      message: ErrorMessages[langCode].BATCH_PROCESSING_FAILED,
                    },
                  ],
                },
          ),
        );
      }

      return {status:true,results:results}
   
    } catch (error) {
      this.logger.error(LogMessages.CLIENT_SERVICE.FAILED_TO_UPLOAD_CSV, error);
      throw error;
    }
  }

  /**
   * @description Function to get user by email
   * @param email
   * @param langCode
   * @returns
   */
  async getUserByEmailForAssessment(
    userDto: GetByEmailForAssessmentDto,
  ): Promise<User | null> {
    try {
      const { email, assessmentId } = userDto;
      const attributes = { email, isDeleted: false, isActive: true };

      const data = await this.userModel
        .aggregate([
          { $match: attributes },

          // Perform $lookup to fetch role details
          {
            $lookup: {
              from: 'roles',
              localField: 'roles',
              foreignField: '_id',
              as: 'roleDetails',
            },
          },

          // Lookup purchased assessments
          {
            $lookup: {
              from: 'purchased_assessments',
              localField: '_id',
              foreignField: 'userId',
              as: 'assessmentDetails',
            },
          },

          // If assessmentId is provided, filter assessmentDetails array
          ...(assessmentId
            ? [
                {
                  $addFields: {
                    assessmentDetails: {
                      $filter: {
                        input: '$assessmentDetails',
                        as: 'item',
                        cond: {
                          $eq: [
                            '$$item.assessmentId',
                            new Types.ObjectId(assessmentId),
                          ],
                        },
                      },
                    },
                  },
                },
              ]
            : []),

          // Always safely extract fields
          {
            $set: {
              assessmentId: {
                $ifNull: [
                  { $arrayElemAt: ['$assessmentDetails.assessmentId', 0] },
                  null,
                ],
              },
              roleNames: {
                $map: {
                  input: '$roleDetails',
                  as: 'role',
                  in: {
                    $cond: [
                      { $ifNull: ['$$role.role', false] },
                      '$$role.role',
                      null,
                    ],
                  },
                },
              },
            },
          },

          {
            $project: {
              password: 0,
              roleDetails: 0,
              assessmentDetails: 0,
            },
          },
        ])
        .exec();
      return data[0];
    } catch (error) {
      this.logger.error(LogMessages.CLIENT_SERVICE.FAILED_TO_GET_USER_BY_EMAIL, error);
      throw error;
    }
  }

  /**
   * @description Function to get user by email
   * @param email
   * @param langCode
   * @returns
   */
  async validateClientEmailForTeam(
    userDto: ValidateClientEmailForTeamDto,
    loginUser: ILoginUserData,
  ): Promise<User | null> {
    try {
      const { langCode } = loginUser;
      const { email } = userDto;
      const globalCodeData = await this.globalCodeService.getGlobalCode(UserType.INDIVIDUAL);

      const attributes = {
        email,
        isDeleted: false,
        isActive: true,
        // roles: clientRole?._id,
        userType: globalCodeData?._id,
      };

      const data = await this.userModel
        .findOne(attributes)
        .select('-password')
        .exec();
      if (!data) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.CLIENT_NOT_FOUND,
        });
      }
      if (
        data.teamAdminId &&
        data?.teamAdminId?.toString() != loginUser._id?.toString()
      ) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.CLIENT_ASSOCIATE_WITH_OTHER_TEAM,
        });
      }
      return data;
    } catch (error) {
      this.logger.error(LogMessages.CLIENT_SERVICE.CLIENT_ALREADY_ASSOCIATE_WITH_TEAM, error);
      throw error;
    }
  }

  /**
   * @description Function to link clients with team
   * @param userDto
   * @param langCode
   * @returns
   */
  async linkClientsWithTeam(
    userDto: LinkClientsWithTeamDto,
    loginUser: ILoginUserData,
  ) {
    try {
      const { emailIds } = userDto;

      // Update all users whose _id is in emailIds
      const result = await this.userModel.updateMany(
        { _id: { $in: emailIds } },
        {
          $set: {
            teamAdminId: new Types.ObjectId(loginUser._id),
            teamJoinDate: new Date(),
          },
        },
      );
      return {
        modifiedCount: result.modifiedCount,
        matchedCount: result.matchedCount,
      };
    } catch (error) {
      this.logger.error(LogMessages.CLIENT_SERVICE.FAILED_TO_LINK_CLIENTS_WITH_TEAM, error);
      throw error;
    }
  }

  /**
   * @description Function to remove client from team
   * @param removeClientDto
   * @param loginUser
   * @returns
   */
  async removeClientFromTeam(
    removeClientDto: RemoveClientDto,
    loginUser: ILoginUserData,
  ) {
    try {
      const {langCode} = loginUser;
      
      const updatedUser = await this.userModel.findOneAndUpdate(
        {
          _id: removeClientDto.id,
          teamAdminId: new Types.ObjectId(loginUser?._id),
        },
        {
          $unset: { teamAdminId: '', teamJoinDate: '' }, // This removes the field
          $set: {
            updatedBy: new Types.ObjectId(loginUser?._id),
          },
        },
        { new: true },
      );

      if (!updatedUser) {
        this.logger.log(LogMessages.CLIENT_SERVICE.CLIENT_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.CLIENT_NOT_FOUND,
        });
      }
      //Update the invitedUser status to 'isDeleted true` in purhcased_assessments collection
      await this.purchaseAssessmentModel.updateMany(
        {
          userId: new Types.ObjectId(loginUser?._id),
          'invitedUsers.userId': new Types.ObjectId(removeClientDto.id),
        },
        {
          $set: {
            'invitedUsers.$.isDeleted': true,
          },
        },
      );
      return true;
    } catch (error) {
      this.logger.error(LogMessages.CLIENT_SERVICE.FAILED_TO_REMOVE_CLIENT_FROM_TEAM, error);
      throw error;
    }
  }

  /**
   * @description Function to get total clients
   * @param loginUser
   * @returns
   */

  async getTotalClientCount(
    loginUser: ILoginUserData,
  ): Promise<{ myClients: number; otherCoachClients: number }> {
    try {
      const { _id, roleNames } = loginUser;
      const isAdmin = roleNames.includes(Roles.ADMIN);
      const isCoach = roleNames.includes(Roles.COACH);

      const clientRole = await this.getRoleId(Roles.CLIENT);
      if (!clientRole?._id) {
        return { myClients: 0, otherCoachClients: 0 };
      }

      const baseMatch = {
        roles: { $in: [new Types.ObjectId(clientRole._id)] },
        isDeleted: false,
        isEmailVerified: true,
      };

      if (isAdmin) {
        const result = await this.userModel.aggregate([
          {
            $match: baseMatch,
          },
          {
            $facet: {
              myClients: [
                {
                  $match: {
                    $or: [
                      { createdBy: new Types.ObjectId(_id) },
                      { createdBy: { $exists: false } },
                    ],
                  },
                },
                { $count: 'count' },
              ],
              otherCoachClients: [
                {
                  $match: {
                    createdBy: { $exists: true, $ne: new Types.ObjectId(_id) },
                  },
                },
                { $count: 'count' },
              ],
            },
          },
        ]);

        const myClientsCount = result?.[0]?.myClients?.[0]?.count || 0;
        const otherCoachClientsCount =
          result?.[0]?.otherCoachClients?.[0]?.count || 0;

        return {
          myClients: myClientsCount,
          otherCoachClients: otherCoachClientsCount,
        };
      } else if (isCoach) {
        const myClientsCount = await this.userModel.countDocuments({
          ...baseMatch,
          createdBy: new Types.ObjectId(_id),
        });

        return {
          myClients: myClientsCount,
          otherCoachClients: 0,
        };
      } else {
        return { myClients: 0, otherCoachClients: 0 };
      }
    } catch (error) {
      this.logger.error(LogMessages.CLIENT_SERVICE.FAILED_TO_GET_TOTAL_CLIENT_COUNT, error);
      throw error;
    }
  }

  async checkClientEmailExists(
    email: string,
    loginUser: ILoginUserData,
  ): Promise<{
    status: string;
    message: string;
    data?:any;
  }> {
    try {
      const {langCode} = loginUser;

      if (!email) {
        this.logger.log(LogMessages.CLIENT_SERVICE.EMAIL_IS_REQUIRED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.EMAIL_IS_REQUIRED,
        });
      }

      const normalizedEmail = email.toLowerCase().trim();

      const existingUser: User | null = await this.getByAttribute({
        email: normalizedEmail,
        isDeleted: false,
      });

      if (existingUser) {
        return {
          status: ErrorMessages[langCode]?.ALREADY_EXISTS,
          message: ErrorMessages[langCode]?.EMAIL_ALREADY_REGISTERED,
          data:existingUser
        };
      }

      return {
        status: ResponseMessages[langCode]?.SUCCESS,
        message: ResponseMessages[langCode]?.EMAIL_IS_AVAILABLE,
      };
    } catch (error) {
      this.logger.error(LogMessages.CLIENT_SERVICE.FAILED_TO_CHECK_CLIENT_EMAIL_EXISTS, error);
      throw error;
    }
  }

  async migrateClientData(
    loginUser: ILoginUserData,
  ): Promise<any> {
    try {
      const { companyId , _id} = loginUser;
      const role = await this.getRoleId(Roles.CLIENT);
      const globalCodeData = await this.globalCodeService.getGlobalCode(UserType.INDIVIDUAL); 
      const hashedPassword = await hashPassword('Hwh_Password@2025!');
      const userMetaData = {
        role,
        password: hashedPassword,
        userType:globalCodeData?._id,
        companyId,
        createdBy:_id,
        email: "",
      }
      const clientData:any = await this.migrationService.parseUsersFromExcel(userMetaData)
      if(!clientData || !clientData.length) {
        this.logger.warn("No new user to migrate")
      }
      else {
        const userAdded = await this.userModel.insertMany(clientData);
        // this.logger.log("user's migrated",userAdded)
        // For each inserted user, call migration for their questions
        const emailUserIdMap = userAdded.reduce((acc, user) => {
          acc[user.email.toLowerCase()] = user._id;
          return acc;
        }, {} as Record<string, any>);
        await this.migrationService.parseQuestionAnswersFromExcel({ emailUserIdMap });
        return true
      }
    } catch (error) {
      console.error('CSV upload error:', error);
      throw new RpcException({
        statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
        message: error.message || 'Unexpected error occurred',
      });
    }
  }


}
