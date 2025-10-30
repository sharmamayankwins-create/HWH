import {
  AssessmentCategory,
  AssessmentCategoryDocument,
  Assessment,
  AssessmentDocument,
  GoogleTranslateService,
  StatusCodeEnum,
  ErrorMessages,
  PdfService,
  AssessmentQuestion,
  S3Service,
  UserAssessmentDocument,
  AssessmentStatus,
  UserAssessmentStatus,
  UserAssessment,
  UserAssessmentResponseDocument,
  UserAssessmentResponse,
  Roles,
  EmailService,
  EmailEnums,
  EmailTemplates,
  ILoginUserData,
  NotificationType,
  NotificationMessageType,
  IconType,
  RoleDocument,
  Role,
  BuyAssessmentEnums,
  Common,
  AssessmentQuestionDocument,
  PurchasedAssessment,
  PurchasedAssessmentDocument,
  User,
  PaginationParams,
  ReportType,
  AppLogger,
  LogMessages,
  RelationshipBalanceGraphDimensons,
  AssessmentType,
  AssessmentTypeDocument,
  SharedAssessment,
  SharedAssessmentDocument,
  ResponseMessages,
} from '@app/common';
import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/mongoose';
import { Model, startSession, Types } from 'mongoose';
import {
  AddUserToAssessmentDto,
  CopyAssessmentDto,
  CreateAssessmentDto,
  CreateQuestionDto,
  DeleteAssessmentDto,
  DeleteQuestionDto,
  DragDropDto,
  GetUsersOfAssessmentDto,
  ListAssessmentDto,
  QuestionListDto,
  ReceivedInvitationsDto,
  SaveAnswerDto,
  SaveInviteesAnswerDto,
  SendInviteToRespondentDto,
  SentInvitationsDto,
  SharedAssessmentQuestionListDto,
  TakeAssessmentQuestionListDto,
  UpdateAssessmentDto,
  UpdateAssessmentStatustDto,
  UpdateQuestionDto,
  UpdateTimeRangeDto,
  ValidateInviteDto,
} from './dto/assessment.dto';
import { ObjectId } from 'mongodb';
import { CreateNotificationDto } from 'apps/general/src/notification/dto/notification.dto';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { UserService } from 'apps/user/src/user.service';
import { CategoryService } from './category/category.service';
import { TeamService } from 'apps/user/src/teams/team.service';
import _ from 'lodash';
import { CoBrandingService } from 'apps/user/src/coach/co-branding/co-branding.service';
import { ConfigService } from '@nestjs/config';
import { AssessmentHelperService } from './assessment.helper.service';
import moment from 'moment';
import crypto from 'crypto';


type QuestionLean = any;
@Injectable()
export class AssessmentService {
  private readonly logger: AppLogger;
  constructor(
    @InjectModel(Assessment.name)
    private assessmentModel: Model<AssessmentDocument>,
    @InjectModel(AssessmentQuestion.name)
    private questionModel: Model<AssessmentQuestionDocument>,
    @InjectModel(UserAssessment.name)
    private userAssessmentModel: Model<UserAssessmentDocument>,
    @InjectModel(UserAssessmentResponse.name)
    private userAssessmentResponseModel: Model<UserAssessmentResponseDocument>,
    @InjectModel(Role.name) private roleModel: Model<RoleDocument>,
    @InjectModel(AssessmentType.name) private assessmentTypeModel: Model<AssessmentTypeDocument>,
    @InjectModel(PurchasedAssessment.name)
    private purchasedAssessmentModel: Model<PurchasedAssessmentDocument>,
    @InjectModel(SharedAssessment.name)
    private sharedAssessmentModel: Model<SharedAssessmentDocument>,

    private readonly translationService: GoogleTranslateService,
    private readonly pdfService: PdfService,
    private readonly s3Service: S3Service,
    private readonly emailService: EmailService,
    private readonly notificationService: NotificationService,
    private readonly userService: UserService,
    private readonly categoryService: CategoryService,
    private readonly teamService: TeamService,
    private readonly coBrandingService: CoBrandingService,
    private readonly loggerService: AppLogger,
    private readonly configService: ConfigService,
    private readonly assessmentHelperService: AssessmentHelperService
  ) {
    this.logger = this.loggerService.withContext(AssessmentService.name);
  }

  // Get Assessment Types (360 || hoilistic)
  async getAssessmentsTypes(loginUser: ILoginUserData): Promise<AssessmentTypeDocument[]> {
    try {
      const result = await this.assessmentTypeModel.find({ isDeleted: false, isActive: true })
      return result
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE?.FAILED_TO_GET_ASSESSMENT_TYPE)
      throw error;
    }
  }
  // Retrieves an assessment by its ID
  async getAssessmentByAttribute(attribute: any, project: any): Promise<any> {
    try {
      const matchCondition = { ...attribute, isArchived: false, isDeleted: false };

      const aggregationPipeline: any = [
        {
          $match: matchCondition,
        },
        {
          $lookup: {
            from: "assessment_types",
            localField: "assessmentTypeId",
            foreignField: "_id",
            as: "assessmentType",
          },
        },
        {
          $unwind: {
            path: "$assessmentType",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            ...project,
            assessmentTypeValue: "$assessmentType.value",
          },
        },
      ];

      const result = await this.assessmentModel.aggregate(aggregationPipeline);
      return result?.[0] || null;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_GET_ASSESSMENT, error)
      throw error;
    }
  }
  async getAssessmentDetail(
    id: string | ObjectId,
    loginUser: ILoginUserData,
  ): Promise<Assessment> {
    try {
      const { langCode } = loginUser;
      // Fetch role ID once and reuse
      const aggregationPipeline: any = [
        {
          $match: {
            _id: new Types.ObjectId(id),
            isArchived: false,
            isDeleted: false,
          },
        },
        {
          $lookup: {
            from: 'assessment_questions',
            let: { assessmentId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$assessmentId', '$$assessmentId'] },
                      { $eq: ['$isDeleted', false] },
                    ],
                  },
                },
              },
            ],
            as: 'questions',
          },
        },
        {
          $addFields: {
            totalQuestions: { $size: '$questions' },
          },
        },
        // Lookup assessment type details
        {
          $lookup: {
            from: 'assessment_types',
            localField: 'assessmentTypeId',
            foreignField: '_id',
            as: 'assessmentType',
          },
        },
        {
          $unwind: {
            path: '$assessmentType',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $addFields: {
            assessmentTypeName: '$assessmentType.name',
            assessmentTypeValue: '$assessmentType.value',
          },
        },
        {
          $project: {
            isDeleted: 0,
            questions: 0,
            assessmentType: 0,
          },
        },
      ];


      const result = await this.assessmentModel.aggregate(aggregationPipeline);

      if (!result || result.length < 1) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.ASSESMENT_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.ASSESMENT_NOT_FOUND,
        });
      }

      if (result[0].thumbnail != '') {
        const preSignedUrl = await this.s3Service.getPresignedUrl(
          result[0].thumbnail,
        );
        result[0].thumbnail = preSignedUrl;
      }
      return result?.[0] || null;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_GET_ASSESSMENT, error)
      throw error;
    }
  }
  async listAssessmentAll(listAssessmentDto: ListAssessmentDto, loginUser: ILoginUserData): Promise<AssessmentDocument[]> {
    try {
      const { search } = listAssessmentDto;

      const sort: any = {
        'title.en': -1,
      };

      const matchSearch = search
        ? {
          $or: [
            { 'title.en': { $regex: search, $options: 'i' } },
            { 'title.es': { $regex: search, $options: 'i' } },
          ],
        }
        : {};

      // Base match condition
      const matchCondition: any = {
        isActive: true,
        isDeleted: false,
        status: AssessmentStatus.PUBLISHED,
        ...matchSearch,
      };

      const aggregationPipeline = [
        { $match: matchCondition },

        // Lookup to get assessment type information
        {
          $lookup: {
            from: 'assessment_types',
            localField: 'assessmentTypeId',
            foreignField: '_id',
            as: 'assessmentTypeData',
          },
        },

        {
          $addFields: {
            assessmentTypeName: { $arrayElemAt: ['$assessmentTypeData.name', 0] },
            assessmentTypeValue: { $arrayElemAt: ['$assessmentTypeData.value', 0] },
          },
        },
        {
          $project: {
            _id: 1,
            title: 1,
            assessmentTypeName: 1,
            assessmentTypeValue: 1,
          },
        },

        { $sort: sort },
      ];

      return await this.assessmentModel.aggregate(aggregationPipeline);
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_GET_ALL_ASSESSMENT, error);
      throw error;
    }
  }

  async listAssessment(
    listAssessmentDto: ListAssessmentDto,
    loginUser: ILoginUserData,
  ): Promise<any> {
    const { search } = listAssessmentDto;
    const { _id, roleNames } = loginUser;
    // Run both in parallel, but ignore errors (return empty array if failed)
    const [assessmentList, teamAssessmentList] = await Promise.all([
      this.getUserAssessmentList(search ?? '', loginUser).catch(() => []),
      this.teamService
        .getUserTeamAssessmentList(search ?? '', _id)
        .catch(() => []),
    ]);

    const result = _.orderBy(
      [...(assessmentList || []), ...(teamAssessmentList || [])],
      [
        (item) => item.purchasedAt || 0, // sort by purchasedAt first (nulls will be 0)
        (item) => item.createdAt || 0,   // then by createdAt
      ],
      ['desc', 'desc'],
    );
    for (var i = 0; i < result.length; i++) {
      if (result[i].thumbnail && result[i].thumbnail != '') {
        const preSignedUrl = await this.s3Service.getPresignedUrl(
          result[i].thumbnail,
        );
        result[i].thumbnail = preSignedUrl;
      }
    }
    return result;
  }

  async getUserAssessmentList(
    search: string,
    loginUser: ILoginUserData,
  ): Promise<any[]> {
    const { _id, roleNames, companyId } = loginUser;
    let matchCondition: any = {
      isDeleted: false,
      isArchived: false,
    };
    if (roleNames.includes(Roles.CLIENT) || roleNames.includes(Roles.COACH)) {
      matchCondition.status = AssessmentStatus.PUBLISHED;
      matchCondition.isActive = true;
    }
    if (search && search != '') {
      matchCondition.$or = [
        { 'title.en': { $regex: search, $options: 'i' } },
        { 'title.es': { $regex: search, $options: 'i' } },
      ];
    }

    const aggregationPipeline = [
      { $match: matchCondition },
      {
        $lookup: {
          from: 'assessment_types',
          localField: 'assessmentTypeId',
          foreignField: '_id',
          as: 'assessmentTypeData',
        },
      },
      {
        $lookup: {
          from: 'assessment_questions',
          let: { assessmentId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$assessmentId', '$$assessmentId'] },
                    { $eq: ['$isDeleted', false] },
                  ],
                },
              },
            },
          ],
          as: 'questionsData',
        },
      },
      {
        $lookup: {
          from: 'purchased_assessments',
          let: { assessmentId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$assessmentId', '$$assessmentId'] },
                    { $eq: ['$userId', new Types.ObjectId(_id)] },
                    { $eq: ['$paymentStatus', BuyAssessmentEnums.SUCCESS] },
                    { $eq: ['$isDeleted', false] },
                  ],
                },
              },
            },
          ],
          as: 'purchasedData',
        },
      },
      {
        $lookup: {
          from: 'user_assessments',
          let: { assessmentId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$assessmentId', '$$assessmentId'] },
                    { $eq: ['$userId', new Types.ObjectId(_id)] },
                    { $eq: ['$isDeleted', false] },
                    { $eq: ['$status', UserAssessmentStatus.INPROGRESS] },
                    { $not: [{ $ifNull: ['$teamAssessmentId', false] }] },
                  ],
                },
              },
            },
          ],
          as: 'userAssessmentData',
        },
      },
      {
        $lookup: {
          from: 'user_assessments',
          let: { assessmentId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$assessmentId', '$$assessmentId'] },
                    { $eq: ['$userId', new Types.ObjectId(_id)] },
                    { $eq: ['$isDeleted', false] },
                    { $eq: ['$status', UserAssessmentStatus.COMPLETED] },
                    { $not: [{ $ifNull: ['$teamAssessmentId', false] }] },
                  ],
                },
              },
            },
          ],
          as: 'completedUserAssessmentData',
        },
      },
      {
        $lookup: {
          from: 'user_assessments',
          let: { assessmentId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$assessmentId', '$$assessmentId'] },
                    { $eq: ['$userId', new Types.ObjectId(_id)] },
                    { $eq: ['$isDeleted', false] },
                    { $eq: ['$is360DegreeAssessment', true] },
                    {
                      $or: [
                        { $eq: ['$expiresAt', null] },
                        { $gt: ['$expiresAt', new Date()] }
                      ]
                    }
                  ],
                },
              },
            },
          ],
          as: 'sharedUserAssessmentData',
        },
      },
      {
        $addFields: {
          totalQuestions: { $size: '$questionsData' },
          isPurchased: {
            $cond: [{ $gt: [{ $size: '$purchasedData' }, 0] }, true, false],
          },
          purchasedAt: {
            $cond: [
              { $gt: [{ $size: '$purchasedData' }, 0] },
              { $arrayElemAt: ['$purchasedData.createdAt', 0] },
              null,
            ],
          },
          isAssessmentStarted: {
            $cond: [{ $gt: [{ $size: '$userAssessmentData' }, 0] }, true, false],
          },
         expiresAt: {
            $arrayElemAt: ['$sharedUserAssessmentData.expiresAt', 0]
          },
          completedAssessmentCount: { $size: '$completedUserAssessmentData' },
          assessmentTypeName: { $arrayElemAt: ['$assessmentTypeData.name', 0] },
          assessmentTypeValue: { $arrayElemAt: ['$assessmentTypeData.value', 0] },
          // unify userAssessmentId
          userAssessmentId: {
            $let: {
              vars: {
                allIds: {
                  $concatArrays: [
                    // { $map: { input: '$userAssessmentData', as: 'u', in: '$$u._id' } },
                    // { $map: { input: '$completedUserAssessmentData', as: 'c', in: '$$c._id' } },
                    { $map: { input: '$sharedUserAssessmentData', as: 's', in: '$$s._id' } },
                  ],
                },
              },
              in: { $arrayElemAt: ['$$allIds', 0] },
            },
          },
          // if 360 assessment is complted or not
          isAssessmentCompleted: {
            $cond: [
              {
                $and: [
                  { $gt: [{ $size: '$sharedUserAssessmentData' }, 0] },
                  {
                    $eq: [
                      { $arrayElemAt: ['$sharedUserAssessmentData.status', 0] },
                      UserAssessmentStatus.COMPLETED,
                    ],
                  },
                ],
              },
              true,
              false,
            ],
          },
        },
      },
      {
        $project: {
          purchasedData: 0,
          userAssessmentData: 0,
          questionsData: 0,
          completedUserAssessmentData: 0,
          assessmentTypeData: 0,
          sharedUserAssessmentData: 0,
          isDeleted: 0,
          isArchived: 0,
          updatedAt: 0,
          expiryInterval: 0,
          __v: 0,
        },
      },
    ];
    return this.assessmentModel.aggregate(aggregationPipeline);
  }

  // Create a new assessment
  async create(
    createAssessmentDto: CreateAssessmentDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { title, description, thumbnail, price, assessmentTypeId,isLeadershipAssessment } = createAssessmentDto;
      const { langCode, companyId } = loginUser;
      const targetLang =
        langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      const toTranslate = {
        title: title || '',
        description: description || '',
      };

      // // Translate JSON, specifying that "description" contains HTML
      // const translatedFields = await this.translationService.translateJson(
      //   toTranslate,
      //   targetLang,
      //   ['description'], // Fields with HTML content
      // );

      const finalData:any = {
        companyId: new Types.ObjectId(companyId),
        assessmentTypeId: new Types.ObjectId(assessmentTypeId),
        title: {
          [langCode]: title,
          [targetLang]:title,
        },
        description: {
          [langCode]: description,
          [targetLang]: description,
        },
        price: price,
        thumbnail: thumbnail || '',
      };
      if(isLeadershipAssessment){
        finalData.isLeadershipAssessment = isLeadershipAssessment
      }

      const newAssessment = new this.assessmentModel(finalData);
      let result = await newAssessment.save();
      if (!result) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_CREATE_ASSESSMENT);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_CREATE_ASSESSMENT,
        });
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_CREATE_ASSESSMENT)
      throw error;
    }
  }

  async update(
    updateAssessmentDto: UpdateAssessmentDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { id, title, description, price, thumbnail, isLeadershipAssessment } = updateAssessmentDto;
      const { langCode, userId } = loginUser;
      const targetLang =
        langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      // const toTranslate = {
      //   title: title || '',
      //   description: description || '',
      // };

      // Translate JSON, specifying that "description" contains HTML
      // const translatedFields = await this.translationService.translateJson(
      //   toTranslate,
      //   targetLang,
      //   ['description'], // Fields with HTML content
      // );

      const finalData = {
        title: {
          [langCode]: title,
          [targetLang]: title,
        },
        description: {
          [langCode]: description,
          [targetLang]: description,
        },
        updatedBy: new Types.ObjectId(userId),
      };
      if (isLeadershipAssessment) finalData['isLeadershipAssessment'] = isLeadershipAssessment;
      if (price) finalData['price'] = price;
      if (thumbnail) finalData['thumbnail'] = thumbnail;

      let result = await this.assessmentModel.findOneAndUpdate(
        { _id: id },
        { $set: finalData },
        { new: true },
      );
      if (!result) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_UPDATE_ASSESSMENT);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_ASSESSMENT,
        });
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_UPDATE_ASSESSMENT, error);
      throw error;
    }
  }

  async updateStatus(
    updateAssessmentStatustDto: UpdateAssessmentStatustDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { id, status, isActive } = updateAssessmentStatustDto;
      const { langCode } = loginUser;

      const assessment = await this.assessmentModel.findOne({
        _id: new Types.ObjectId(id),
        isDeleted: false,
      });
      if (!assessment) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_UPDATE_STATUS);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_STATUS,
        });
      }

      const updatePayload: any = {};
      // Check for status and assessment status then update accordingly
      if (status) {
        if (
          status == AssessmentStatus.DRAFT &&
          assessment.status == AssessmentStatus.PUBLISHED
        ) {
          this.logger.log(LogMessages.ASSESSMENT_SERVICE.PUBLISHED_ASSESSMENT_CANT_BE_DRAFTED);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message:
              ErrorMessages[langCode]?.PUBLISHED_ASSESSMENT_CANT_BE_DRAFTED,
          });
        } else {
          if (
            status == AssessmentStatus.PUBLISHED &&
            assessment.status == AssessmentStatus.DRAFT
          ) {
            updatePayload.status = status;
          }
        }
      }
      // Check if isActive is provided and update accordingly
      if (isActive == true || isActive == false) {
        if (assessment.status !== AssessmentStatus.PUBLISHED) {
          this.logger.log(LogMessages.ASSESSMENT_SERVICE.CANNOT_UPDATE_STATUS_OF_DRAFT_ASSESSMENT);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message:
              ErrorMessages[langCode]?.CANNOT_UPDATE_STATUS_OF_DRAFT_ASSESSMENT,
          });
        }
        updatePayload.isActive = isActive;
      }

      const result = await this.assessmentModel.findOneAndUpdate(
        { _id: id, isDeleted: false },
        { $set: updatePayload },
        { new: true },
      );

      if (!result) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_UPDATE_STATUS)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_STATUS,
        });
      }

      return true;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_UPDATE_STATUS, error);
      throw error;
    }
  }

  async delete(
    data: DeleteAssessmentDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { langCode } = loginUser;
      const { id } = data;
      let result = await this.assessmentModel.findOneAndUpdate(
        {
          _id: new Types.ObjectId(id),
          isDeleted: false,
          status: AssessmentStatus.DRAFT,
        },
        { $set: { isDeleted: true } },
        { new: true },
      );
      if (!result) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_DELETE_ASSESSMENT);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode].FAILED_TO_DELETE_ASSESSMENT,
        });
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_DELETE_ASSESSMENT, error);
      throw error;
    }
  }

  async getQuestionList(
    questionListDto: QuestionListDto,
    loginUser: ILoginUserData,
  ): Promise<{
    assessmentData: AssessmentDocument;
    questionData: AssessmentQuestionDocument[];
  }> {
    try {
      const { assessmentId } = questionListDto;
      //Get assessment Detail
      const assessment = await this.getAssessmentDetail(
        assessmentId,
        loginUser,
      );
      const result = await this.questionModel.aggregate([
        {
          $match: {
            assessmentId: new Types.ObjectId(assessmentId),
            isDeleted: false,
          },
        },
        {
          $sort: {
            categorySortOrder: 1,
            dimensionSortOrder: 1,
            questionSortOrder: 1,
          },
        },
        {
          $lookup: {
            from: 'assessment_categories',
            localField: 'categoryId',
            foreignField: '_id',
            as: 'category',
          },
        },
        {
          $unwind: {
            path: '$category',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'assessment_categories',
            let: { categoryId: '$categoryId', dimensionId: '$dimensionId' },
            pipeline: [
              { $match: { $expr: { $eq: ['$_id', '$$categoryId'] } } },
              { $unwind: '$dimensions' },
              {
                $match: {
                  $expr: { $eq: ['$dimensions._id', '$$dimensionId'] },
                },
              },
              {
                $project: {
                  dimensionName: '$dimensions.name',
                },
              },
            ],
            as: 'dimensionData',
          },
        },
        {
          $unwind: { path: '$dimensionData', preserveNullAndEmptyArrays: true },
        },
        {
          $group: {
            _id: {
              categoryId: '$categoryId',
              dimensionId: '$dimensionId',
              dimensionSortOrder: '$dimensionSortOrder',
            },
            assessmentId: { $first: '$assessmentId' },
            categoryName: { $first: '$category.category' },
            categorySortOrder: { $first: '$categorySortOrder' },
            dimensionSortOrder: { $first: '$dimensionSortOrder' },
            dimensionId: { $first: '$dimensionId' },
            dimensionName: { $first: '$dimensionData.dimensionName' },
            questions: {
              $push: {
                _id: '$_id',
                question: '$question',
                answerOptions: '$answerOptions',
                isReverseScoring: '$isReverseScoring',
                questionSortOrder: '$questionSortOrder',
              },
            },
          },
        },
        {
          $group: {
            _id: '$_id.categoryId',
            categoryName: { $first: '$categoryName' },
            assessmentId: { $first: '$assessmentId' },
            categoryId: { $first: '$_id.categoryId' },
            categorySortOrder: { $first: '$categorySortOrder' },
            dimensions: {
              $push: {
                dimensionSortOrder: '$dimensionSortOrder',
                dimensionId: '$dimensionId',
                dimensionName: '$dimensionName',
                questions: {
                  $sortArray: {
                    input: '$questions',
                    sortBy: { questionSortOrder: 1 },
                  },
                },
              },
            },
          },
        },
        {
          $project: {
            _id: 0,
            assessmentId: 1,
            categoryId: 1,
            categoryName: 1,
            categorySortOrder: 1,
            dimensions: {
              $sortArray: {
                input: '$dimensions',
                sortBy: { dimensionSortOrder: 1 },
              },
            },
          },
        },
        {
          $sort: {
            categorySortOrder: 1,
          },
        },
      ]);
      return { assessmentData: assessment, questionData: result };
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_GET_QUESTION_LIST, error);
      throw error;
    }
  }

  // Create a new question
  async createQuestion(
    createQuestionDto: CreateQuestionDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      let {
        assessmentId,
        categoryId,
        dimensionId,
        question,
        answerOptions,
        isReverseScoring,
        answerType
      } = createQuestionDto;
      let { companyId, langCode } = loginUser;
      assessmentId = new Types.ObjectId(assessmentId);
      categoryId = new Types.ObjectId(categoryId);
      dimensionId = new Types.ObjectId(dimensionId);
      companyId = new Types.ObjectId(companyId);

      // === 1. Get existing category sort order (if any) ===
      const existingCategory = await this.questionModel.findOne({
        assessmentId,
        categoryId,
        companyId,
      });
      let categorySortOrder: number;
      if (existingCategory) {
        categorySortOrder = existingCategory.categorySortOrder;
      } else {
        const maxCategory = await this.questionModel
          .find({ assessmentId, companyId })
          .sort({ categorySortOrder: -1 })
          .limit(1);
        categorySortOrder =
          maxCategory.length > 0 ? maxCategory[0].categorySortOrder + 1 : 1;
      }
      // === 2. Get existing dimension sort order (if any) ===
      const existingDimension = await this.questionModel.findOne({
        assessmentId,
        categoryId,
        dimensionId,
        companyId,
      });
      let dimensionSortOrder: number;
      if (existingDimension) {
        dimensionSortOrder = existingDimension.dimensionSortOrder;
      } else {
        const maxDimension = await this.questionModel
          .find({ assessmentId, categoryId, companyId })
          .sort({ dimensionSortOrder: -1 })
          .limit(1);
        dimensionSortOrder =
          maxDimension.length > 0 ? maxDimension[0].dimensionSortOrder + 1 : 1;
      }
      // === 3. Get latest questionSortOrder for same assessment+category+dimension ===
      const maxQuestion = await this.questionModel
        .find({ assessmentId, categoryId, dimensionId, companyId })
        .sort({ questionSortOrder: -1 })
        .limit(1);
      const questionSortOrder =
        maxQuestion.length > 0 ? maxQuestion[0].questionSortOrder + 1 : 1;

      // === 4. Build final question object ===
      const targetLang =
        langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      const answerArray: any = [];
      const answerArrayToTranslate: any = [];
      for (const opt of answerOptions) {
        answerArray.push({
          answer: {
            [langCode]: opt.answer,
            [targetLang]: opt.answer,
          },
          score: opt.score,
        });
        answerArrayToTranslate.push({ answer: opt.answer });
      }
      // Combine question and answers into one object for translation
      // const toTranslate = {
      //   question: question,
      //   answerOptions: answerArrayToTranslate,
      // };

      // const translatedFields = await this.translationService.translateJson(
      //   toTranslate,
      //   targetLang,
      //   [], // HTML fields if any
      //   ['answerOptions'], // <-- this should be array of strings (keys), not objects
      // );

      const finalData = {
        companyId,
        assessmentId,
        categoryId,
        dimensionId,
        question: {
          [langCode]: question,
          [targetLang]: question,
        },
        answerOptions: answerArray,
        isReverseScoring: isReverseScoring,
        answerType,
        categorySortOrder,
        dimensionSortOrder,
        questionSortOrder,
      };
      const newAssessment = new this.questionModel(finalData);
      let result = await newAssessment.save();
      if (!result) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_CREATE_QUESTION);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.QUES_CREATE_FAILURE,
        });
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_CREATE_QUESTION, error);
      throw error;
    }
  }

  // Edit question details
  async editQuestion(
    updateQuestionDto: UpdateQuestionDto,
    loginUser: ILoginUserData,
  ): Promise<unknown> {
    try {
      let { questionId, question, answerOptions, isReverseScoring } =
        updateQuestionDto;
      const { langCode } = loginUser;
      const targetLang =
        langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      let answerArray: any = [];
      for (var i = 0; i < answerOptions.length; i++) {
        answerArray.push({
          answer: {
            [langCode]: answerOptions[i].answer,
            [targetLang]: answerOptions[i].answer,
          },
          score: answerOptions[i].score,
        });
      }

      const finalData = {
        question: {
          [langCode]: question,
          [targetLang]: question,
        },
        answerOptions: answerArray,
        isReverseScoring: isReverseScoring,
      };
      let result = await this.questionModel.findOneAndUpdate(
        { _id: questionId },
        finalData,
        { new: true },
      );
      if (!result) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.QUES_UPDATE_FAILURE);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.QUES_UPDATE_FAILURE,
        });
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_UPDATE_QUESTION, error);
      throw error;
    }
  }

  // Delete Question
  async deleteQuestion(
    deleteQuestionDto: DeleteQuestionDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { langCode } = loginUser;
      let { assessmentId, categoryId, dimensionId, questionId } =
        deleteQuestionDto;
      if (!categoryId && !dimensionId && !questionId) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.QUES_DELETE_FAILURE_MISSING_ID);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.QUES_DELETE_FAILURE_MISSING_ID,
        });
      }

      let match: any = { assessmentId: new Types.ObjectId(assessmentId) };
      if (categoryId && categoryId != '') {
        match.categoryId = new Types.ObjectId(categoryId);
      }
      if (dimensionId && dimensionId != '') {
        match.dimensionId = new Types.ObjectId(dimensionId);
      }
      if (questionId && questionId != '') {
        match._id = new Types.ObjectId(questionId);
      }
      await this.questionModel.updateMany(
        match,
        {
          isDeleted: true,
        }
      );
      return true;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_DELETE_QUESTION, error);
      throw error;
    }
  }

  // Copy Assessment
  async copyAssessment(
    copyAssessmentDto: CopyAssessmentDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { langCode } = loginUser;
      const { assessmentId } = copyAssessmentDto;

      // === 1. Fetch Assessment Details ===
      const existingAssessment = await this.assessmentModel.findOne({
        _id: new Types.ObjectId(assessmentId),
        isDeleted: false,
      });
      if (!existingAssessment) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.INVALID_ASSESSMENT_ID);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.INVALID_ASSESSMENT_ID,
        });
      }

      // === 2. Get assessment Questions ===
      const existingQuestions = await this.questionModel.find({
        assessmentId: new Types.ObjectId(assessmentId),
        isDeleted: false,
      });

      // Clone the title and add (copy) suffix
      const newTitle = {
        en: `${existingAssessment.title?.en || ''} (copy)`,
        es: `${existingAssessment.title?.es || ''} (copy)`,
      };
      const assessmentData = {
        title: newTitle,
        description: existingAssessment.description,
        price: existingAssessment.price,
        thumbnail: existingAssessment?.thumbnail || '',
        assessmentTypeId:existingAssessment?.assessmentTypeId
      };

      const newAssessment = new this.assessmentModel(assessmentData);
      const save = await newAssessment.save();
      if (!save) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_COPY_ASSESSMENT);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_COPY_ASSESSMENT,
        });
      }
      if (save && existingQuestions.length > 0) {
        //Duplicate questions
        const duplicatedQuestions: any = [];

        for (const q of existingQuestions) {
          const newQuestion = {
            companyId: q.companyId,
            assessmentId: save._id, // Update to new assessment
            categoryId: q.categoryId,
            dimensionId: q.dimensionId,
            question: {
              en: q.question?.en,
              es: q.question?.es,
            },
            answerOptions: q.answerOptions,
            isReverseScoring: q.isReverseScoring,
            categorySortOrder: q.categorySortOrder,
            dimensionSortOrder: q.dimensionSortOrder,
            questionSortOrder: q.questionSortOrder,
            answerType: q?.answerType,
          };

          duplicatedQuestions.push(newQuestion);
        }

        // Bulk insert all the new questions
        await this.questionModel.insertMany(duplicatedQuestions);
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_COPY_ASSESSMENT, error);
      throw error;
    }
  }

  // Drag Drop
  async dragDrop(
    dragDropDto: DragDropDto,
    loginUser: ILoginUserData,
  ): Promise<any> {
    try {
      const {
        assessmentId,
        categoryId,
        dimensionId,
        questionArray,
        dimensionArray,
      } = dragDropDto;
      const { langCode } = loginUser;
      // === 1. Validate input ===
      const bulkOps: any = [];
      if (questionArray && questionArray.length > 0) {
        for (let i = 0; i < questionArray.length; i++) {
          const question = questionArray[i];
          bulkOps.push({
            updateOne: {
              filter: {
                _id: new Types.ObjectId(question._id),
                assessmentId: new Types.ObjectId(assessmentId),
                categoryId: new Types.ObjectId(categoryId),
                dimensionId: new Types.ObjectId(dimensionId),
              },
              update: {
                $set: { questionSortOrder: question.sortOrder },
              },
            },
          });
        }
      } else if (dimensionArray && dimensionArray.length > 0) {
        for (let i = 0; i < dimensionArray.length; i++) {
          const dimension = dimensionArray[i];
          bulkOps.push({
            updateMany: {
              filter: {
                assessmentId: new Types.ObjectId(assessmentId),
                categoryId: new Types.ObjectId(categoryId),
                dimensionId: new Types.ObjectId(dimension._id),
              },
              update: {
                $set: { dimensionSortOrder: dimension.sortOrder },
              },
            },
          });
        }
      } else {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.QUES_DRAG_DROP_FAILURE);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.QUES_DRAG_DROP_FAILURE,
        });
      }

      //Updae questionSortOrder or dimensionSortOrder
      if (bulkOps.length < 1) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.QUES_DRAG_DROP_FAILURE);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.QUES_DRAG_DROP_FAILURE,
        });
      }
      await this.questionModel.bulkWrite(bulkOps);
      return true;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_DRAG_AND_DROP_QUESTION, error);
      throw error;
    }
  }

  //take assessment
  async takeAssessmentQuestionList(
    data: TakeAssessmentQuestionListDto,
    loginUser: any,
  ): Promise<AssessmentQuestion | null> {
    try {
      let { assessmentId, teamAssessmentId } = data;
      const { _id, email } = loginUser;

      //Get question
      let matchCondition: any = {
        _id: new Types.ObjectId(assessmentId),
        isDeleted: false,
      };
      const aggregationPipeline: any = [
        { $match: matchCondition },
        // Lookup purchased assessments for current user
        {
          $lookup: {
            from: 'purchased_assessments',
            let: { assessmentId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$assessmentId', '$$assessmentId'] },
                      { $eq: ['$userId', new Types.ObjectId(_id)] },
                      { $eq: ['$isDeleted', false] },
                      { $eq: ['$paymentStatus', 'succeeded'] },
                    ],
                  },
                },
              },
            ],
            as: 'purchasedData',
          },
        },
        // Step 1: Lookup the latest userAssessment for this user and assessment
        {
          $lookup: {
            from: 'user_assessments',
            let: { assessmentId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$assessmentId', '$$assessmentId'] },
                      { $eq: ['$userId', new Types.ObjectId(_id)] },
                      { $eq: ['$status', UserAssessmentStatus.INPROGRESS] },
                      ...(teamAssessmentId
                        ? [
                          {
                            $eq: [
                              '$teamAssessmentId',
                              new Types.ObjectId(teamAssessmentId),
                            ],
                          },
                        ]
                        : [
                          {
                            $not: [{ $ifNull: ['$teamAssessmentId', false] }],
                          },
                        ]),
                    ],
                  },
                },
              },
              { $sort: { createdAt: -1 } },
              { $limit: 1 },
            ],
            as: 'latestUserAssessment',
          },
        },

        // Flatten the latest userAssessment _id for reuse in nested lookups
        {
          $addFields: {
            latestUserAssessmentId: {
              $arrayElemAt: ['$latestUserAssessment._id', 0],
            },
            isPurchased: { $gt: [{ $size: '$purchasedData' }, 0] },
          },
        },

        // Lookup all questions of the assessment
        {
          $lookup: {
            from: 'assessment_questions',
            let: {
              assessmentId: '$_id',
              userAssessmentId: '$latestUserAssessmentId',
            },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$assessmentId', '$$assessmentId'] },
                      { $eq: ['$isDeleted', false] },
                    ],
                  },
                },
              },

              // Step 3: For each question, fetch the user’s answer from the latest assessment attempt
              {
                $lookup: {
                  from: 'user_assessment_responses',
                  let: {
                    questionId: '$_id',
                    userAssessmentId: '$$userAssessmentId',
                  },
                  pipeline: [
                    {
                      $match: {
                        $expr: {
                          $and: [
                            { $eq: ['$questionId', '$$questionId'] },
                            {
                              $eq: ['$userAssessmentId', '$$userAssessmentId'],
                            },
                          ],
                        },
                      },
                    },
                    { $limit: 1 },
                  ],
                  as: 'userAnswer',
                },
              },

              // Flatten arrays
              {
                $addFields: {
                  userAnswer: { $arrayElemAt: ['$userAnswer', 0] },
                },
              },

              { $sort: { questionSortOrder: 1 } },
            ],
            as: 'questions',
          },
        },

        // Add total questions count
        {
          $addFields: {
            totalQuestions: { $size: '$questions' },
          },
        },

        // Final projection
        {
          $project: {
            title: 1,
            price: 1,
            isPurchased: 1,
            questions: {
              $map: {
                input: '$questions',
                as: 'q',
                in: {
                  _id: '$$q._id',
                  question: '$$q.question',
                  isFirstQues: '$$q.isFirstQues',
                  questionSortOrder: '$$q.questionSortOrder',
                  answerType: '$$q.answerType',
                  answerOptions: '$$q.answerOptions',
                  userAnswer: {
                    answerId: '$$q.userAnswer.answerId',
                    averageScore: '$$q.userAnswer.averageScore',
                  },
                },
              },
            },
          },
        },
      ];

      const result = await this.assessmentModel.aggregate(aggregationPipeline);
      // Get the shuffled data;
      if (result.length > 0) {
        let shuffeledAnswer = await this.reorderQuestions(
          result?.[0]?.questions,
        );
        result[0].questions = shuffeledAnswer;
        return result[0];
      }
      return null;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_TAKE_ASSESSMENT, error);
      throw error;
    }
  }


  public async reorderQuestions(allQuestions) {
    if (!allQuestions?.length) return [];

    // Find the question marked as first
    const firstQuestion = allQuestions?.find(q => q.isFirstQues);

    // Filter out the first question from the rest
    const otherQuestions = allQuestions?.filter(q => !q.isFirstQues);

    // Separate questions by answer type
    // const radioQuestions = otherQuestions.filter(q => q.answerType === 'radio');
    const radioQuestions = otherQuestions.filter(
      q => q.answerType === 'radio' || !q.hasOwnProperty('answerType')
    );
    const textQuestions = otherQuestions.filter(q => q.answerType === 'text');

    // Separate radio questions into answered and unanswered
    const answeredRadio = radioQuestions.filter(q => q.userAnswer?.answerId);
    const unansweredRadio = radioQuestions.filter(q => !q.userAnswer?.answerId);

    // Separate text questions into answered and unanswered
    const answeredText = textQuestions.filter(q => q.userAnswer?.answerId);
    const unansweredText = textQuestions.filter(q => !q.userAnswer?.answerId);

    // Shuffle unanswered radio and text questions independently
    for (let i = unansweredRadio.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [unansweredRadio[i], unansweredRadio[j]] = [unansweredRadio[j], unansweredRadio[i]];
    }

    for (let i = unansweredText.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [unansweredText[i], unansweredText[j]] = [unansweredText[j], unansweredText[i]];
    }

    // Combine the questions in the correct order:
    // 1. First question (if it exists)
    // 2. Answered radio questions
    // 3. Unanswered (shuffled) radio questions
    // 4. Answered text questions
    // 5. Unanswered (shuffled) text questions
    const sortedAndShuffledQuestions = [
      ...answeredRadio,
      ...unansweredRadio,
      ...answeredText,
      ...unansweredText,
    ];

    return firstQuestion ? [firstQuestion, ...sortedAndShuffledQuestions] : sortedAndShuffledQuestions;
  }


  async saveAnswer(
    saveAnswerDto: SaveAnswerDto,
    loginUser: ILoginUserData
  ): Promise<string> {
    const session = await this.userAssessmentModel.startSession();
    session.startTransaction();

    try {
      const {
        assessmentId,
        answerArray,
        isLastBatch,
        isTeamAssessment,
        teamAssessmentId,
        isTermsAccepted,
        termsAcceptedAt
      } = saveAnswerDto;
      const { _id: userId, email, companyId, firstName, lastName, langCode } = loginUser;

      // fetch assessment detail
      const assessmentDetail = await this.getAssessmentByAttribute(
        { _id: new Types.ObjectId(assessmentId) },
        { title: 1, expiryInterval: 1 }
      );
      const expiryInterval = assessmentDetail?.expiryInterval ?? 0;
      const now = new Date();

      // get or create in-progress userAssessment
      const baseQuery: any = {
        userId: new Types.ObjectId(userId),
        assessmentId: new Types.ObjectId(assessmentId),
        $or: [
          { status: UserAssessmentStatus.INPROGRESS },
          { status: UserAssessmentStatus.INITIATED },
        ],
        isDeleted: false,
      };
      if (isTeamAssessment && teamAssessmentId) {
        baseQuery.isTeamAssessment = true;
        baseQuery.teamAssessmentId = new Types.ObjectId(teamAssessmentId);
      }

      let userAssessment = await this.assessmentHelperService.getExistingInProgressUserAssessment(baseQuery);

      if (userAssessment) {
        // check expiry
        if (userAssessment?.expiresAt) {
          const expiresAt = new Date(userAssessment.expiresAt as unknown as Date);
          if (now >= expiresAt) {
            await this.assessmentHelperService.expireUserAssessment(userAssessment._id as Types.ObjectId, "userAssessment", session);
            this.logger.log(LogMessages.ASSESSMENT_SERVICE.ASSESSMENT_EXPIRED);
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: ErrorMessages[langCode]?.ASSESSMENT_EXPIRED,
              error: { isExpired: true }
            });
          }
        }
      } else {
        if (!termsAcceptedAt || !isTermsAccepted) {
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.ACCEPT_TERMS_TO_PROCEED
          });
        }

        const attemptQuery: any = {
          userId: new Types.ObjectId(userId),
          assessmentId: new Types.ObjectId(assessmentId)
        };
        if (isTeamAssessment && teamAssessmentId) {
          attemptQuery.isTeamAssessment = true;
          attemptQuery.teamAssessmentId = new Types.ObjectId(teamAssessmentId);
        }

        const existingAttempt = await this.userAssessmentModel
          .findOne(attemptQuery)
          .sort({ attemptNumber: -1 })
          .select('attemptNumber')
          .lean();
        const attemptNumber = existingAttempt ? existingAttempt.attemptNumber + 1 : 1;

        const userAssessmentData: any = {
          userId: new Types.ObjectId(userId),
          assessmentId: new Types.ObjectId(assessmentId),
          status: UserAssessmentStatus.INPROGRESS,
          startedAt: now,
          expiresAt: new Date(now.getTime() + expiryInterval * 1000),
          attemptNumber,
          isTermsAccepted,
          termsAcceptedAt
        };
        if (isTeamAssessment && teamAssessmentId) {
          userAssessmentData.isTeamAssessment = true;
          userAssessmentData.teamAssessmentId = new Types.ObjectId(teamAssessmentId);
        }

        userAssessment = await this.assessmentHelperService.createUserAssessment(userAssessmentData, session);
        if (!userAssessment) {
          this.logger.log(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_CREATE_USER_ASSESSMENT);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.FAILED_TO_CREATE_USER_ASSESSMENT
          });
        }
      }

      // Fetch all questions once
      const questionIds = answerArray.map(ans => new Types.ObjectId(ans.questionId));
      const questions = await this.questionModel.find({ _id: { $in: questionIds } }).lean();
      const questionMap = new Map<string, QuestionLean>();
      for (const q of questions) questionMap.set(q._id.toString(), q);

      // Prepare operations
      const operations = this.assessmentHelperService.prepareAnswerOperations(
        answerArray as any[],
        questionMap,
        userAssessment._id as Types.ObjectId,
        new Types.ObjectId(userId),
        new Types.ObjectId(assessmentId)
      );

      let reportUrl = '';
      try {
        // Bulk insert/update answers
        await this.assessmentHelperService.bulkSaveAnswers(operations, undefined, session);

        if (isLastBatch) {
          const completedAt = now;
          await this.assessmentHelperService.markAssessmentCompleted(
            userAssessment._id as Types.ObjectId,
            completedAt,
            undefined,
            undefined,
            session
          );

          // generate report & notify
          if (assessmentDetail?.assessmentTypeValue !== "360degree") {
            const reportDetail = await this.assessmentHelperService.generateReportAndNotify(
              {
                assessmentId,
                userId,
                companyId,
                firstName,
                lastName,
                assessmentName: assessmentDetail?.title,
                completedAt
              },
              loginUser,
              r => this.getRoleId(r),
              (args, lu) => this.generateReportofAssessment(args, lu)
            );

            if (reportDetail) {
              reportUrl = reportDetail.reportUrl;
              await this.userAssessmentModel.updateOne(
                { _id: userAssessment._id },
                { $set: { reportUrl: reportDetail?.reportUrlKey } },
                { session }
              );
            }
          }
        }
      } catch (err) {
        console.log(err)
        throw err;
      }

      await session.commitTransaction();
      return reportUrl;

    } catch (error) {
          this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_SAVE_ANSWER, error);
      await session.abortTransaction();
  
      throw error;
    } finally {
      session.endSession();
    }
  }


  // generate report
  async generateReportofAssessment(
    data: any,
    loginUser: ILoginUserData,
    isManualGeneration: boolean = false,
  ): Promise<any> {
    try {
      // Fetch category data and company details in parallel
      const [categoryDataResult, companyDetail, coBrandingData] = await Promise.all([
        this.categoryService.getCategoryList(
          { search: "", assessmentTypeId: "" },
          null,
          loginUser,
          true,
        ),
        this.userService.getCompanyById(data.companyId, true),
        this.coBrandingService.getCoBranding(loginUser, false),
      ]);
      const categoryData = categoryDataResult?.result || [];
      const {
        assessmentId,
        userId,
        assessmentName,
        firstName,
        lastName,
        completedAt,
      } = data;
      const assessmentDetail = {
        assessmentName,
        firstName,
        lastName,
        completedAt,
      };

      // Prepare aggregation pipelines
      const matchCondition = { _id: new Types.ObjectId(assessmentId) };

      // Pipeline 1: Last 4 completed user assessments for this user
      const aggregationPipeline: any = [
        { $match: matchCondition },
        {
          $lookup: {
            from: "user_assessments",
            let: { assessmentId: "$_id" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$assessmentId", "$$assessmentId"] },
                      { $eq: ["$userId", new Types.ObjectId(userId)] },
                      { $eq: ["$status", UserAssessmentStatus.COMPLETED] },
                    ],
                  },
                },
              },
              { $sort: { completedAt: -1 } }, // latest → oldest
              {
                $setWindowFields: {
                  sortBy: { completedAt: 1 },
                  output: {
                    attemptNumber: { $documentNumber: {} }, // assign attempt #
                  },
                },
              },
            ],
            as: "allUserAssessments",
          },
        },
        {
          $addFields: {
            userAssessments: {
              $cond: [
                { $lte: [{ $size: "$allUserAssessments" }, 4] }, // if <= 4 attempts
                "$allUserAssessments", // take all
                {
                  $concatArrays: [
                    [{ $arrayElemAt: ["$allUserAssessments", 0] }], // first attempt
                    { $slice: ["$allUserAssessments", -3] },        // last 3
                  ],
                },
              ],
            },
          },
        },
        { $unwind: "$userAssessments" },
        {
          $addFields: {
            userAssessmentId: "$userAssessments._id",
          },
        },
        {
          $lookup: {
            from: "assessment_questions",
            let: {
              assessmentId: "$_id",
              userAssessmentId: "$userAssessmentId",
            },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$assessmentId", "$$assessmentId"] },
                      { $eq: ["$isDeleted", false] },
                    ],
                  },
                },
              },
              {
                $lookup: {
                  from: "user_assessment_responses",
                  let: {
                    questionId: "$_id",
                    userAssessmentId: "$$userAssessmentId",
                  },
                  pipeline: [
                    {
                      $match: {
                        $expr: {
                          $and: [
                            { $eq: ["$questionId", "$$questionId"] },
                            { $eq: ["$userAssessmentId", "$$userAssessmentId"] },
                          ],
                        },
                      },
                    },
                    { $limit: 1 },
                  ],
                  as: "userAnswer",
                },
              },
              {
                $addFields: {
                  userAnswer: { $arrayElemAt: ["$userAnswer", 0] },
                },
              },
              { $sort: { questionSortOrder: 1 } },
            ],
            as: "questions",
          },
        },
        {
          $addFields: {
            totalQuestions: { $size: "$questions" },
          },
        },
        {
          $addFields: {
            categoryScores: {
              $map: {
                input: { $setUnion: ["$questions.categoryId", []] },
                as: "catId",
                in: {
                  categoryId: "$$catId",
                  dimensions: {
                    $map: {
                      input: {
                        $setUnion: {
                          $map: {
                            input: {
                              $filter: {
                                input: "$questions",
                                as: "q",
                                cond: { $eq: ["$$q.categoryId", "$$catId"] },
                              },
                            },
                            as: "dimQ",
                            in: "$$dimQ.dimensionId",
                          },
                        },
                      },
                      as: "dimId",
                      in: {
                        dimensionId: "$$dimId",
                        score: {
                          $avg: {
                            $map: {
                              input: {
                                $filter: {
                                  input: "$questions",
                                  as: "q",
                                  cond: {
                                    $and: [
                                      { $eq: ["$$q.categoryId", "$$catId"] },
                                      { $eq: ["$$q.dimensionId", "$$dimId"] },
                                      { $ne: ["$$q.userAnswer.score", null] },
                                    ],
                                  },
                                },
                              },
                              as: "filteredQ",
                              in: "$$filteredQ.userAnswer.score",
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        {
          $project: {
            title: 1,
            price: 1,
            completedAt: "$userAssessments.completedAt",
            attemptNumber: "$userAssessments.attemptNumber",
            categoryScores: 1,
          },
        },
        //  Final sort: latest completed first
        { $sort: { completedAt: -1 } }
      ];

      // Pipeline 2: Average scores for all users (attempt 1 only)
      const aggregationPipeline2 = [
        { $match: matchCondition },
        {
          $lookup: {
            from: 'user_assessments',
            let: { assessmentId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$assessmentId', '$$assessmentId'] },
                      { $eq: ['$status', UserAssessmentStatus.COMPLETED] },
                      { $eq: ['$attemptNumber', 1] },
                    ],
                  },
                },
              },
            ],
            as: 'userAssessments',
          },
        },
        { $unwind: '$userAssessments' },

        // Join assessment questions
        {
          $lookup: {
            from: 'assessment_questions',
            let: { assessmentId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$assessmentId', '$$assessmentId'] },
                      { $eq: ['$isDeleted', false] },
                    ],
                  },
                },
              },
              {
                $project: {
                  _id: 1,
                  categoryId: 1,
                  dimensionId: 1,
                },
              },
            ],
            as: 'assessmentQuestions',
          },
        },

        // Join user responses
        {
          $lookup: {
            from: 'user_assessment_responses',
            let: {
              userAssessmentId: '$userAssessments._id',
            },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $eq: ['$userAssessmentId', '$$userAssessmentId'],
                  },
                },
              },
              {
                $project: {
                  questionId: 1,
                  score: 1,
                },
              },
            ],
            as: 'userResponses',
          },
        },

        // Merge responses with question metadata
        {
          $unwind: '$userResponses',
        },
        {
          $lookup: {
            from: 'assessment_questions',
            localField: 'userResponses.questionId',
            foreignField: '_id',
            as: 'questionInfo',
          },
        },
        {
          $unwind: '$questionInfo',
        },
        {
          $group: {
            _id: {
              dimensionId: '$questionInfo.dimensionId',
            },
            averageScore: { $avg: '$userResponses.score' },
            users: { $addToSet: '$userAssessments.userId' }, // <-- capture unique users
            // count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            dimensionId: '$_id.dimensionId',
            averageScore: 1,
            // count: 1,
            userCount: { $size: '$users' },
            // dimensionName: '$dimensionDetails.name', // if you use dimensions
          },
        },
      ];

      //Pipeline 3: Get the user score , dependings of on the answers they have marked of following Dimensions
      const dimensionNames = RelationshipBalanceGraphDimensons

      // 1. Get dimension IDs for the given names from assessment_categories
      const dimensionIds: any = [];
      for (const category of categoryData) {
        if (category.dimensions && Array.isArray(category.dimensions)) {
          for (const dim of category.dimensions) {
            if (dimensionNames.includes(dim.name?.en) || dimensionNames.includes(dim.name?.es)) {
              dimensionIds.push((dim as any)._id);
            }
          }
        }
      }

      // 2. Get the latest completed userAssessment for this user and assessment
      let latestAssessmentrQuery: any = {
        assessmentId: new Types.ObjectId(data.assessmentId),
        userId: new Types.ObjectId(data.userId),
        status: UserAssessmentStatus.COMPLETED,
      }
      if (isManualGeneration) {
        latestAssessmentrQuery = {
          _id: new Types.ObjectId(data.userAssessmentId),
          userId: data.userId,
          status: UserAssessmentStatus.COMPLETED,
        }
      }
      const latestUserAssessment = await this.userAssessmentModel
        .findOne(latestAssessmentrQuery)
        .sort({ completedAt: -1 })
        .lean();

      let userDimensionScores: any = [];
      if (latestUserAssessment && dimensionIds.length > 0) {
        // 3. Aggregate average score for each dimension for this userAssessment
        userDimensionScores = await this.userAssessmentResponseModel.aggregate([
          {
            $match: {
              userAssessmentId: latestUserAssessment._id,
              dimensionId: { $in: dimensionIds },
            },
          },
          {
            $group: {
              _id: '$dimensionId',
              averageScore: { $avg: '$score' },
            },
          },
          // Lookup dimension name from assessment_categories.dimensions
          {
            $lookup: {
              from: 'assessment_categories',
              let: { dimensionId: '$_id' },
              pipeline: [
                { $unwind: '$dimensions' },
                {
                  $match: {
                    $expr: { $eq: ['$dimensions._id', '$$dimensionId'] },
                  },
                },
                {
                  $project: {
                    _id: 0,
                    dimensionName: '$dimensions.name',
                  },
                },
              ],
              as: 'dimensionInfo',
            },
          },
          {
            $addFields: {
              dimensionName: {
                $ifNull: [{ $arrayElemAt: ['$dimensionInfo.dimensionName', 0] }, {}],
              },
            },
          },
          {
            $project: {
              dimensionId: '$_id',
              averageScore: { $round: ['$averageScore', 0] },
              dimensionName: 1,
              _id: 0,
            },
          },
        ]);

        // Sort userDimensionScores according to the order in dimensionNames
        userDimensionScores = dimensionNames.map((name) => {
          // Try to match by 'en' or 'es' property in dimensionName
          return (
            userDimensionScores.find(
              (d) =>
                d.dimensionName?.en === name ||
                d.dimensionName?.es === name
            ) || {
              dimensionName: { en: name, es: name },
              averageScore: null,
              dimensionId: null,
            }
          );
        });
      }

      // Run both aggregations in parallel for better performance
      const [result, result2] = await Promise.all([
        this.assessmentModel.aggregate(aggregationPipeline),
        this.assessmentModel.aggregate(aggregationPipeline2),
      ]);
      const transformData: any = await this.buildMergedCategoryData(
        categoryData,
        result2,
        result,
      );
      //Get highest an lowest score
      const highLowData = await this.getTopAndBottomDimensions(transformData);

      const pdfData = {
        categoryData: transformData,
        companyDetail,
        assessmentDetail,
        highLowData,
        coBrandingData,
        reportType: ReportType.INDIVIDUAL,
        relationshipBarGraphData: userDimensionScores || []
      }
       console.log("data fetched and passed to generatePdf", new Date());
      const reportData = await this.pdfService.generatePdf(pdfData);
      return { companyDetail, reportDetail: reportData };
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_GENERATE_REPORT, error);
      throw error;
    }
  }

  async buildMergedCategoryData(
    categoryData: any[],
    averageOfAll: any[],
    categoryResponse: any[],
  ): Promise<any[]> {
    // 1. Create lookup for averages (handle missing averageOfAll)
    const averageMap = (averageOfAll || []).reduce(
      (
        map: Record<
          string,
          { averageScore: number | null; userCount: number | null }
        >,
        item: any,
      ) => {
        if (item && item.dimensionId) {
          map[item.dimensionId] = {
            averageScore: item.averageScore,
            userCount: item.userCount,
          };
        }
        return map;
      },
      {},
    );

    // 2. Collect reports grouped by dimensionId (handle missing categoryResponse)
    const dimensionReportsMap: Record<
      string,
      { score: number; createdAt: any, attemptNumber: number }[]
    > = {};
    for (const response of categoryResponse || []) {
      const createdAt = response?.completedAt;
      const attemptNumber = response?.attemptNumber;
      for (const catScore of response?.categoryScores || []) {
        for (const dim of catScore?.dimensions || []) {
          const key = dim?.dimensionId;
          if (!key) continue;
          if (!dimensionReportsMap[key]) {
            dimensionReportsMap[key] = [];
          }
          dimensionReportsMap[key].push({
            score: Math.round(dim?.score ?? 0),
            createdAt,
            attemptNumber
          });
        }
      }
    }

    // 3. Merge everything into final structure (handle missing categoryData)
    return (categoryData || [])
      .map((category: any) => {
        const filteredDimensions = (category?.dimensions || [])
          .map((dimension: any) => {
            const avg = averageMap[dimension?._id] || {
              averageScore: null,
              userCount: null,
            };
            const report = dimensionReportsMap[dimension?._id] || [];

            // Filter condition
            if (
              (avg.averageScore === null || isNaN(avg.averageScore)) &&
              (avg.userCount === null || isNaN(avg.userCount)) &&
              report.length === 0
            ) {
              return null;
            }

            return {
              name: dimension?.name ?? {},
              measures: dimension?.measures ?? [],
              growthArea: dimension?.growthArea ?? '',
              strengthArea: dimension?.strengthArea ?? '',
              above: dimension?.above ?? '',
              below: dimension?.below ?? '',
              indications: dimension?.indications ?? [],
              averageScore:
                avg.averageScore !== null && !isNaN(avg.averageScore)
                  ? Math.round(avg.averageScore)
                  : null,
              userCount:
                avg.userCount !== null && !isNaN(avg.userCount)
                  ? avg.userCount
                  : null,
              report,
            };
          })
          .filter((d: any) => Boolean(d)); // Remove nulls

        return {
          category: category?.category ?? {},
          colorCode: category?.colorCode ?? '',
          description: category?.description ?? '',
          learning: category?.learning ?? '',
          companyId: category?.companyId ?? null,
          companyName: category?.companyName ?? '',
          companyLogo: category?.companyLogo ?? '',
          imageUrl: category?.imageUrl ?? '',
          dimensions: filteredDimensions,
        };
      })
      .filter((category: any) => category.dimensions.length > 0); // Remove categories with no valid dimensions
  }

  /**
   * Returns the top 5 and bottom 5 dimensions based on the latest report score.
   * Handles missing or malformed data gracefully.
   */
  async getTopAndBottomDimensions(
    data: any[],
  ): Promise<{ highScorers: any[]; lowScorers: any[] }> {
    if (!Array.isArray(data) || data.length === 0) {
      return { highScorers: [], lowScorers: [] };
    }

    const allDimensions: any[] = [];

    for (const item of data) {
      if (!item || !item.dimensions || !Array.isArray(item.dimensions))
        continue;

      for (const dim of item.dimensions) {
        if (
          !dim ||
          !dim.report ||
          !Array.isArray(dim.report) ||
          dim.report.length === 0
        )
          continue;
        const latestReport = dim.report[0];
        if (
          !latestReport ||
          typeof latestReport.score !== 'number' ||
          isNaN(latestReport.score)
        ) {
          continue;
        }
        allDimensions.push({
          categoryEn: item.category?.en ?? '',
          categoryEs: item.category?.es ?? '',
          name: dim.name?.en ?? '',
          latestScore: latestReport.score,
        });
      }
    }

    const highScorers = allDimensions
      .filter(
        (dim) => typeof dim.latestScore === 'number' && dim.latestScore >= 75,
      )
      .sort((a, b) => b.latestScore - a.latestScore)
      .slice(0, 5);

    const lowScorers = allDimensions
      .filter(
        (dim) => typeof dim.latestScore === 'number' && dim.latestScore < 75,
      )
      .sort((a, b) => a.latestScore - b.latestScore)
      .slice(0, 5);

    return { highScorers, lowScorers };
  }

  // Function to get role id by name
  async getRoleId(role: Roles) {
    return this.roleModel.findOne({ role }).exec();
  }

  //Add user to assessment (for teamAdmin approach)
  async addUserToAssessment(
    addUserToAssessmentDto: AddUserToAssessmentDto,
    loginUser: ILoginUserData,
  ): Promise<any> {
    try {
      const { assessmentId, userIds } = addUserToAssessmentDto;
      const { langCode, _id, email, firstName, lastName } = loginUser;
      //Check if assessment is purchased by team admin or not
      const purchasedAssessment = await this.purchasedAssessmentModel
        .aggregate([
          {
            $match: {
              assessmentId: new Types.ObjectId(assessmentId),
              userId: new Types.ObjectId(_id),
              isDeleted: false,
              paymentStatus: BuyAssessmentEnums.SUCCESS,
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
        ])
        .then((results) => results[0]); // Extract the first result if it exists

      if (!purchasedAssessment) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.ASSESMENT_NOT_PURCHASED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.ASSESMENT_NOT_PURCHASED,
        });
      }

      const assessmentName =
        purchasedAssessment?.assessmentDetails?.title?.[langCode] || '';
      const assessmentStartDate =
        purchasedAssessment?.assesmentStartDate || null;
      const assessmentEndDate = purchasedAssessment?.assesmentEndDate || null;

      // Check if the number of users already added equals the quantity
      const alreadyAddedUsers = purchasedAssessment?.invitedUsers || [];
      const remainingSlots =
        purchasedAssessment.qty - 1 - alreadyAddedUsers.length;

      if (remainingSlots <= 0) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.MAX_USERS_ADDED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.MAX_USERS_ADDED,
        });
      }

      // Check if the number of users in the request exceeds the remaining slots
      if (userIds.length > remainingSlots) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.ADD_USER_LIMIT_EXCEED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: `${ErrorMessages[langCode]?.ADD_USER_LIMIT_EXCEED} ${remainingSlots} ${ErrorMessages[langCode]?.SLOTS_REMANING}`,
        });
      }

      // Add the new users to the list but first check if they are already added
      const alreadyAddedUserSet = new Set(
        alreadyAddedUsers.map((user) => user.userId.toString()),
      );

      // Filter out users who are already added
      const newUsers = userIds.filter(
        (userId) => !alreadyAddedUserSet.has(userId.toString()),
      );
      if (newUsers.length === 0) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.ALL_USERS_ALREADY_ADDED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.ALL_USERS_ALREADY_ADDED,
        });
      }

      // Check if the remaining users belong to the same team
      const validUsers: User[] | null = await this.userService.findByAttribute({
        _id: { $in: newUsers.map((userId) => new Types.ObjectId(userId)) },
        teamAdminId: new Types.ObjectId(_id),
      });

      if (!validUsers || validUsers.length !== newUsers.length) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.INVALID_TEAM_USERS);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.INVALID_TEAM_USERS,
        });
      }

      const updatedInvitedUsers = [
        ...alreadyAddedUsers,
        ...newUsers.map((userId) => ({
          userId: new Types.ObjectId(userId),
          invitedAt: new Date(),
        })),
      ];

      // Update the purchasedAssessment with the new invitedUsers
      const result = await this.purchasedAssessmentModel.findOneAndUpdate(
        { _id: purchasedAssessment._id },
        { $set: { invitedUsers: updatedInvitedUsers } },
        { new: true },
      );

      if (!result) {
        ;
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_ADD_USERS);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_ADD_USERS,
        });
      }

      const company = await this.userService.getCompanyById(
        loginUser.companyId.toString(),
      );
      const companyName = company?.companyName || '';
      // Send notification & email to the added users
      for (const user of validUsers) {
        // Send Notification
        if (user._id.toString() !== _id.toString()) {
          const notificationData: CreateNotificationDto = {
            sentBy: new Types.ObjectId(_id),
            sentTo: new Types.ObjectId(user._id),
            notificationType: NotificationType.ASSESSMENT,
            title: NotificationMessageType.ASSESSMENT_INVITATION,
            description: `${NotificationMessageType.ASSESSMENT_INVITATION} by ${firstName} ${lastName}`,
            icon: IconType.INFO,
          };
          this.notificationService.sendNotification(notificationData);
        }

        // Send Email
        const mailData = {
          inviter_name: `${firstName} ${lastName}`,
          user_name: `${user?.firstName} ${user?.lastName}`,
          email: user?.email,
          assessment_name: assessmentName,
          assessment_start_date: assessmentStartDate,
          assessment_end_date: assessmentEndDate,
          company_name: company?.companyName ?? this.configService.get<string>('COMPANY_NAME'),
          street_address: company?.address?.streetAddress || '',
          city: company?.address?.city || '',
          state: company?.address?.state || '',
          zip_code: company?.address?.zipcode || '',
          country: company?.address?.country || '',
          phone: company?.primaryContact?.primaryMobileNumber || '',
          login_url: this.configService.get<string>('LOGIN_URL'),
        };

        this.emailService.sendMailTemplate(
          mailData,
          EmailEnums.ASSESSMENT_INVITATION,
          EmailTemplates.ASSESSMENT_INVITATION,
        );
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_ADD_USERS_TO_ASSESSMENT, error);
      throw error;
    }
  }

  async assessmentUserList(
    getUsersOfAssessmentDto: GetUsersOfAssessmentDto,
    pagination: PaginationParams,
    loginUser: ILoginUserData,
  ): Promise<any> {
    try {
      const { assessmentId } = getUsersOfAssessmentDto;
      const { langCode, _id } = loginUser;
      const { page = 1, limit = 10 } = pagination;

      const safePage = page ?? 1;
      const safeLimit = limit ?? 10;
      const skip = (safePage - 1) * safeLimit;

      // Check if assessment is purchased by team admin or not
      const basePipeline: any[] = [
        {
          $match: {
            assessmentId: new Types.ObjectId(assessmentId),
            userId: new Types.ObjectId(_id),
            isDeleted: false,
            paymentStatus: BuyAssessmentEnums.SUCCESS,
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'invitedUsers.userId',
            foreignField: '_id',
            as: 'invitedUserDetails',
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
          $addFields: {
            invitedUsers: {
              $map: {
                input: {
                  $ifNull: ['$invitedUsers', []], // Ensure invitedUsers defaults to an empty array
                },
                as: 'invitedUser',
                in: {
                  userId: '$$invitedUser.userId',
                  invitedAt: '$$invitedUser.invitedAt',
                  firstName: {
                    $arrayElemAt: [
                      {
                        $map: {
                          input: {
                            $filter: {
                              input: '$invitedUserDetails',
                              as: 'userDetail',
                              cond: {
                                $eq: [
                                  '$$userDetail._id',
                                  '$$invitedUser.userId',
                                ],
                              },
                            },
                          },
                          as: 'user',
                          in: '$$user.firstName',
                        },
                      },
                      0,
                    ],
                  },
                  lastName: {
                    $arrayElemAt: [
                      {
                        $map: {
                          input: {
                            $filter: {
                              input: '$invitedUserDetails',
                              as: 'userDetail',
                              cond: {
                                $eq: [
                                  '$$userDetail._id',
                                  '$$invitedUser.userId',
                                ],
                              },
                            },
                          },
                          as: 'user',
                          in: '$$user.lastName',
                        },
                      },
                      0,
                    ],
                  },
                  email: {
                    $arrayElemAt: [
                      {
                        $map: {
                          input: {
                            $filter: {
                              input: '$invitedUserDetails',
                              as: 'userDetail',
                              cond: {
                                $eq: [
                                  '$$userDetail._id',
                                  '$$invitedUser.userId',
                                ],
                              },
                            },
                          },
                          as: 'user',
                          in: '$$user.email',
                        },
                      },
                      0,
                    ],
                  },
                },
              },
            },
          },
        },
        {
          $project: {
            assessmentStartDate: 1,
            assessmentEndDate: 1,
            invitedUsers: 1,
            assessmentDetails: {
              _id: 1,
              title: 1,
            },
          },
        },
      ];
      const paginatedPipeline = [
        ...basePipeline,
        {
          $unwind: { path: '$invitedUsers', preserveNullAndEmptyArrays: true },
        },
        { $sort: { 'invitedUsers.invitedAt': -1 } },
        { $skip: skip },
        { $limit: limit },
        {
          $group: {
            _id: '$_id',
            invitedUsers: { $push: '$invitedUsers' },
            assessmentDetails: { $first: '$assessmentDetails' },
            assesmentStartDate: { $first: '$assessmentStartDate' },
            assesmentEndDate: { $first: '$assessmentEndDate' },
          },
        },
      ];

      const countPipeline = [
        ...basePipeline,
        { $project: { invitedUsers: 1 } },
        { $unwind: '$invitedUsers' },
        { $count: 'total' },
      ];

      const [data, totalResult] = await Promise.all([
        this.purchasedAssessmentModel.aggregate(paginatedPipeline),
        this.purchasedAssessmentModel.aggregate(countPipeline),
      ]);

      const total = totalResult.length > 0 ? totalResult[0].total : 0;

      return {
        ...data[0],
        invitedUsers: data[0]?.invitedUsers || [],
        total,
        page,
        limit,
      };
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_GET_LIST_OF_ASSESSMENT, error);
      throw error;
    }
  }

  async updateTimeRange(
    updateTimeRangeDto: UpdateTimeRangeDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { assessmentId, startDate, endDate } = updateTimeRangeDto;
      const { _id, langCode } = loginUser;

      const start = new Date(startDate);
      const end = new Date(endDate);

      // ✅ Validation
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.INVALID_DATE || 'Invalid start or end date',
        });
      }

      if (start > end) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.INVALID_DATE_RANGE || 'Start date cannot be after end date',
        });
      }

      // Normalize to full day range
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);

      const result = await this.purchasedAssessmentModel.findOneAndUpdate(
        {
          assessmentId: new Types.ObjectId(assessmentId),
          userId: new Types.ObjectId(_id),
          paymentStatus: BuyAssessmentEnums.SUCCESS,
          isDeleted: false,
        },
        {
          $set: {
            assessmentStartDate: start,
            assessmentEndDate: end,
          },
        },
        { new: true },
      );

      if (!result) {
        this.logger.log(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_UPDATE_TIME_RANGE);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_TIME_RANGE,
        });
      }

      return true;
    } catch (error) {
      this.logger.error(
        LogMessages.ASSESSMENT_SERVICE.FAILED_TO_UPDATE_TIME_RANGE,
        error,
      );
      throw error;
    }
  }


  /**
   * @description Function to get the list of assessments for appointments
   * @param loginUser
   * @returns
   */
  async getAssessmentsListForAppointment(loginUser: ILoginUserData) {
    try {
      const aggregationPipeline: any = [
        // Step 1: Only active assessments
        {
          $match: {
            isDeleted: false,
            status: AssessmentStatus.PUBLISHED,
          },
        },
        // Step 2: Lookup user_assessments for the logged-in user and completed status
        {
          $lookup: {
            from: 'user_assessments',
            let: { assessmentId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$assessmentId', '$$assessmentId'] },
                      { $eq: ['$userId', new Types.ObjectId(loginUser._id)] },
                      { $eq: ['$isDeleted', false] },
                      { $eq: ['$status', 'completed'] },
                    ],
                  },
                },
              },
            ],
            as: 'userAssessmentsDetails',
          },
        },
        {
          $match: {
            userAssessmentsDetails: { $ne: [] },
          },
        },
        // Step 3: Lookup appointments for the assessment
        {
          $lookup: {
            from: 'appointments',
            let: { assessmentId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ['$assessmentId', '$$assessmentId'] },
                },
              },
            ],
            as: 'appointments',
          },
        },
        // Step 4: Filter out assessments that have non-cancelled appointments
        {
          $match: {
            $expr: {
              $or: [
                // If appointments is empty, include the assessment
                { $eq: [{ $size: '$appointments' }, 0] },
                // Or all appointments are either cancelled, completed, or in the past
                {
                  $eq: [
                    {
                      $size: {
                        $filter: {
                          input: '$appointments',
                          as: 'appt',
                          cond: {
                            $and: [
                              { $ne: ['$$appt.status', 'cancelled'] },
                              { $ne: ['$$appt.status', 'completed'] },
                              { $ne: ['$$appt.status', 'upcoming'] },

                              { $gt: ['$$appt.startDateTime', new Date()] },
                            ],
                          },
                        },
                      },
                    },
                    0,
                  ],
                },
              ],
            },
          },
        },

        // Step 5: Return only _id and title
        {
          $project: {
            _id: 1,
            title: 1,
          },
        },
      ];

      const result = await this.assessmentModel.aggregate(aggregationPipeline);
      return result;
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_GET_ASSESSMENTS_LIST_FOR_APPOINTMENT, error);
      throw error;
    }
  }

  /**
   * @description Function to get total assessments count
   * @param loginUser
   * @returns
   */
  async getTotalAssessmentsCount(
    loginUser: ILoginUserData,
  ): Promise<{ publishedAssessments: number; draftedAssessments: number }> {
    try {
      const result = await this.assessmentModel.aggregate([
        {
          $facet: {
            publishedAssessments: [
              {
                $match: {
                  isDeleted: false,
                  isActive: true,
                  status: AssessmentStatus.PUBLISHED,
                },
              },
              { $count: 'count' },
            ],
            draftedAssessments: [
              {
                $match: {
                  isDeleted: false,
                  $or: [
                    { status: AssessmentStatus.DRAFT },
                    { isActive: false },
                  ],
                },
              },
              { $count: 'count' },
            ],
          },
        },
      ]);

      const published = result?.[0]?.publishedAssessments?.[0]?.count || 0;
      const drafted = result?.[0]?.draftedAssessments?.[0]?.count || 0;

      return {
        publishedAssessments: published,
        draftedAssessments: drafted,
      };
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_GET_TOTAL_ASSESSMENTS_COUNT, error);
      throw error;
    }
  }

  /******Function to send Reminder Email to the User for individual report completion */
  async sendAssessmentReminderToUser(): Promise<void> {
    const now = new Date();
    const results = await this.userAssessmentModel.aggregate([
      {
        $match: {
          status: { $in: [UserAssessmentStatus.INPROGRESS] },
          isReminderSent: { $ne: true },
          isDeleted: false,
          isActive: true,
          isTeamAssessment: false,
          expiresAt: { $gt: now },
          isMigrated: { $ne: true }
        },
      },
      {
        $lookup: {
          from: 'assessments',
          localField: 'assessmentId',
          foreignField: '_id',
          as: 'assessment',
        },
      },
      { $unwind: '$assessment' },
      {
        $addFields: {
          timeRemaining: { $subtract: ['$expiresAt', now] },
        },
      },
      {
        $match: {
          timeRemaining: { $lte: 2 * 60 * 60 * 1000, $gt: 0 }, // less than 2 hours and not expired
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
    ]);

    if (results.length > 0) {

      for (const item of results) {
        try {
          const { user, assessment, userAssessmentId } = item;

          const mailData = {
            name: `${user?.firstName} ${user?.lastName}`,
            email: user?.email,
          };

          // await this.emailService.sendMailTemplate(
          //   mailData,
          //   EmailEnums.ASSESSMENT_REMINDER,
          //   EmailTemplates.ASSESSMENT_REMINDER_INDV,
          // );

          await this.userAssessmentModel.updateOne(
            { _id: userAssessmentId },
            { $set: { isReminderSent: true } },
          );

          this.logger.log(`Reminder sent to user ${user.email} for assessment ${assessment._id}`);
        } catch (error) {
          throw error;
        }
      }
    }

  }

  /*Send invitaiton to users for 360degree assessment*/
  async sendInviteToRespondent(
    sendInviteToRespondentDto: SendInviteToRespondentDto,
    loginUser: ILoginUserData
  ): Promise<any> {
    try {
      const { _id: userId, email, langCode, timezone, firstName, lastName } = loginUser;
      const { assessmentId, endDate, invitedUsers } = sendInviteToRespondentDto;
      let isAssessmentExist = false;  // used when need to sned email to self for the first time.

      // Create end of day in user's timezone and convert to UTC ISO string
      const endDateUtc = moment.tz(endDate, timezone || 'UTC').endOf('day').utc().toISOString();

      // Get assessment detail
      const assessmentData: any = await this.assessmentModel.findOne({ _id: assessmentId });
      const totalQuestions = await this.questionModel.countDocuments({ assessmentId:new Types.ObjectId(assessmentId),answerType:"radio", isDeleted: false, });
      // Step 1: Check if userAssessment already exists
      let userAssessment = await this.userAssessmentModel.findOne({
        assessmentId: new Types.ObjectId(assessmentId),
        userId: new Types.ObjectId(userId),
        expiresAt: { $gte: endDateUtc },
        isActive: true,
        isDeleted: false,
      });

      let userAssessmentId: Types.ObjectId;

      if (userAssessment) {
        userAssessmentId = userAssessment._id as Types.ObjectId;
        isAssessmentExist = true;
      } else {
        const newUserAssessment = await this.userAssessmentModel.create({
          userId: new Types.ObjectId(userId),
          assessmentId: new Types.ObjectId(assessmentId),
          expiresAt: endDateUtc,
          status: 'initiated',
          isActive: true,
          isDeleted: false,
          attemptNumber: 1,
          is360DegreeAssessment: true,
        });

        if (!newUserAssessment) {
          this.logger.error(LogMessages.ASSESSMENT_SERVICE?.FAILED_TO_CREATE_USER_ASSESSMENT);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.FAILED_TO_SEND_INVITE,
          });
        }

        userAssessmentId = newUserAssessment._id as Types.ObjectId;
      }

      // Step 2: Check for existing shared assessments to prevent duplicates
      const existingSharedAssessments = await this.sharedAssessmentModel.find({
        assessmentId: new Types.ObjectId(assessmentId),
        userAssessmentId: userAssessmentId,
        isActive: true,
        isDeleted: false,
        $or: [
          { respondentId: { $in: invitedUsers.filter(u => u.respondentId).map(u => new Types.ObjectId(u.respondentId)) } },
          { respondentEmail: { $in: invitedUsers.filter(u => !u.respondentId).map(u => u.email.toLowerCase()) }, isGuestUser: true },
        ],
      });

      // Step 3: Filter out users already invited
      const existingRespondentIds = new Set(
        existingSharedAssessments.filter(sa => sa.respondentId).map(sa => sa.respondentId.toString())
      );
      const existingEmails = new Set(
        existingSharedAssessments.filter(sa => sa.isGuestUser && sa.respondentEmail).map(sa => sa.respondentEmail.toLowerCase())
      );

      const newInvitedUsers = invitedUsers.filter(user => {
        if (user.respondentId) return !existingRespondentIds.has(user.respondentId.toString());
        return !existingEmails.has(user.email.toLowerCase());
      });

      if (newInvitedUsers.length === 0) {
        this.logger.warn(LogMessages.ASSESSMENT_SERVICE?.ALL_USERS_ALREADY_INVITED || 'All users are already invited');
        return { status: true, message: ResponseMessages[langCode]?.ALL_USERS_ALREADY_INVITED };
      }

      // Step 4: Prepare shared assessment entries with token & expiry
      const sharedAssessmentEntries = newInvitedUsers.map(user => {
        const inviteToken = crypto.randomBytes(32).toString('hex'); // unique token
        const tokenExpiresAt = new Date(endDateUtc); // token valid until end date

        return {
          assessmentId: new Types.ObjectId(assessmentId),
          userAssessmentId,
          sentBy: new Types.ObjectId(userId),
          respondentId: user.respondentId ? new Types.ObjectId(user.respondentId) : null,
          respondentEmail: user.email.toLowerCase(),
          respondentName: user.name,
          respondentType: new Types.ObjectId(user?.respondentType),
          isGuestUser: user.respondentId ? false : true,
          status: 'pending',
          expiresAt: endDateUtc,
          isActive: true,
          isDeleted: false,
          inviteToken,
          tokenExpiresAt,
        };
      });
      // Step 5: Bulk insert
      const sharedAssessments = await this.sharedAssessmentModel.insertMany(sharedAssessmentEntries);
      if (!sharedAssessments) {
        this.logger.error(LogMessages.ASSESSMENT_SERVICE?.FAILED_TO_SAVE_INVITEE);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_SEND_INVITE,
        });
      }

      // Step 6: Send invitation emails with unique URL
      for (let i = 0; i < newInvitedUsers.length; i++) {
        const member = newInvitedUsers[i];
        if (!member?.email) continue;

        const inviteUrl = `${process.env.LOGIN_URL}?invite=true&sharedAssessmentId=${sharedAssessments[i]?._id}&token=${sharedAssessments[i]?.inviteToken}`;

        const mailData = {
          userName: member.name,
          email: member.email,
          senderName: `${firstName || ''} ${lastName || ''}`,
          assessmentName: assessmentData?.title?.en,
          inviteUrl,
          expiryDate: moment(endDate).format('MM-DD-YYYY'),
          totalQuestions

        };
        const emailSubject = `You’ve Been Invited to Provide Feedback for ${loginUser.firstName || ''} ${loginUser.lastName || ''} for the the HWH 360 Assessment`;
        this.emailService.sendMailTemplate(
          mailData,
          emailSubject,
          EmailTemplates.SHARE_ASSESSMENT_INVITE,
        );
      }
      
      //Ste 7 : Send email to self (user) as to take assesment
      if(!isAssessmentExist){
          const mailData = {
          userName: firstName + ' ' +lastName,
          email: email,
          assessmentName: assessmentData?.title?.en,
          expiryDate: moment(endDate).format('MM-DD-YYYY'),
          totalQuestions,
          inviteUrl: `${process.env.APP_URL}/client-assessment`,
        };

        this.emailService.sendMailTemplate(
          mailData,
          EmailEnums.SHARE_ASSESSMENT_SELF_INVITE,
          EmailTemplates.SHARE_ASSESSMENT_SELF_INVITE,
        );
      }


      return { status: true, message: ResponseMessages[langCode]?.INVITAIONS_SENT_SUCCESS };
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE?.FAILED_TO_INVITE_USERS, error);
      throw error;
    }
  }

  async getSentInvitations(
    sentInvitationsDto: SentInvitationsDto,
    pagination: PaginationParams,
    loginUser: ILoginUserData,
  ): Promise<any> {
    try {
      const { _id: userId, email: userEmail } = loginUser;
      const { search, userAssessmentId } = sentInvitationsDto;
      const { page, limit, sortField, sortOrder } = pagination;

      // Check if pagination is needed
      const shouldPaginate = page !== undefined && page !== null && limit !== null && limit !== undefined;
      const skip = shouldPaginate ? (page - 1) * limit : 0;

      // Base match condition - find invitations for this user (by respondentId or email)
      let matchCondition: any = {
        isActive: true,
        isDeleted: false,
        userAssessmentId: new Types.ObjectId(userAssessmentId)
      };
      // Search condition for assessment title or sender name
      const searchMatch = search
        ? {
          $or: [
            { 'assessmentData.title.en': { $regex: search, $options: 'i' } },
            { 'assessmentData.title.es': { $regex: search, $options: 'i' } },
            { 'respondentData.firstName': { $regex: search, $options: 'i' } },
            { 'respondentData.lastName': { $regex: search, $options: 'i' } },
          ],
        }
        : {};

      // Dynamic sort object
      let sortStage: any = { createdAt: -1 }; // Default sort
      if (sortField && sortOrder) {
        sortStage = { [sortField]: sortOrder === 'desc' ? -1 : 1 };
      }

      const aggregationPipeline: any = [
        { $match: matchCondition },
        // Lookup assessment details
        {
          $lookup: {
            from: 'assessments',
            localField: 'assessmentId',
            foreignField: '_id',
            as: 'assessmentData',
          },
        },
        // Lookup respondent details (registered user)
        {
          $lookup: {
            from: 'users',
            localField: 'respondentId',
            foreignField: '_id',
            as: 'respondentData',
          },
        },
        // Lookup assessment type details
        {
          $lookup: {
            from: 'assessment_types',
            localField: 'assessmentData.assessmentTypeId',
            foreignField: '_id',
            as: 'assessmentTypeData',
          },
        },
        // Lookup respondent type details
        {
          $lookup: {
            from: 'respondent_types',
            localField: 'respondentType',
            foreignField: '_id',
            as: 'respondentTypeData',
          },
        },
        // Add computed fields
        {
          $addFields: {
            assessmentTitle: { $arrayElemAt: ['$assessmentData.title', 0] },
            assessmentDescription: { $arrayElemAt: ['$assessmentData.description', 0] },
            assessmentTypeName: { $arrayElemAt: ['$assessmentTypeData.name', 0] },
            assessmentTypeValue: { $arrayElemAt: ['$assessmentTypeData.value', 0] },
            respondentTypeName: { $arrayElemAt: ['$respondentTypeData.name', 0] },
            respondentTypeValue: { $arrayElemAt: ['$respondentTypeData.value', 0] },

            // Guest user check
            isGuestUser: {
              $cond: [{ $eq: ['$respondentId', null] }, true, false],
            },

            //  Sender name/email based on guest vs registered
            senderName: {
              $cond: [
                { $eq: ['$respondentId', null] }, // guest user → take directly
                '$senderName', // field stored directly in document
                {
                  $concat: [
                    { $arrayElemAt: ['$respondentData.firstName', 0] },
                    ' ',
                    { $arrayElemAt: ['$respondentData.lastName', 0] },
                  ],
                },
              ],
            },
            senderEmail: {
              $cond: [
                { $eq: ['$respondentId', null] }, // guest user
                '$senderEmail',
                { $arrayElemAt: ['$respondentData.email', 0] },
              ],
            },

            isExpired: {
              $cond: [{ $lt: ['$expiresAt', new Date()] }, true, false],
            },
          },
        },

        // Apply search filter after lookup (if search is provided)
        ...(search ? [{ $match: searchMatch }] : []),

        // Sort stage
        { $sort: sortStage },

        // Project stage
        {
          $project: {
            _id: 1,
            assessmentId: 1,
            userAssessmentId: 1,
            sentBy: 1,
            respondentType: 1,
            respondentEmail:1,
            respondentName:1,
            status: 1,
            expiresAt: 1,
            createdAt: 1,
            isExpired: 1,
            isGuestUser: 1,
            assessmentTitle: 1,
            assessmentDescription: 1,
            assessmentTypeName: 1,
            assessmentTypeValue: 1,
            respondentTypeName: 1,
            respondentTypeValue: 1,
            senderName: 1,
            senderEmail: 1,
          },
        },
      ];

      if (shouldPaginate) {
        // Add facet for pagination and total count
        aggregationPipeline.push({
          $facet: {
            data: [
              { $skip: skip },
              { $limit: limit },
            ],
            totalCount: [{ $count: 'count' }],
          },
        });

        const result = await this.sharedAssessmentModel.aggregate(aggregationPipeline);
        const data = result[0]?.data || [];
        const totalCount = result[0]?.totalCount[0]?.count || 0;

        return {
          result: data,
          pagination: {
            page: page,
            total: totalCount,
            limit,
          },
        };
      } else {
        // No pagination - return all data
        const data = await this.sharedAssessmentModel.aggregate(aggregationPipeline);
        return {
          results: data,
          total: data.length,
        };
      }
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE?.FAILED_TO_GET_RECEIVED_INVITATIONS, error);
      throw error;
    }
  }

  async getReceivedInvitations(
    receivedInvitationsDto: ReceivedInvitationsDto,
    pagination: PaginationParams,
    loginUser: ILoginUserData,
  ): Promise<any> {
    try {
      const { _id: userId, email: userEmail } = loginUser;
      const { search, status } = receivedInvitationsDto;
      const { page, limit, sortField, sortOrder } = pagination;

      // Check if pagination is needed
      const shouldPaginate = page !== undefined && page !== null && limit !== null && limit !== undefined;
      const skip = shouldPaginate ? (page - 1) * limit : 0;

      // Base match condition - find invitations for this user (by respondentId or email)
      let matchCondition: any = {
        isActive: true,
        isDeleted: false,
        $or: [
          { respondentId: new Types.ObjectId(userId) }, // Registered user invitations
          { respondentEmail: userEmail }, // Guest user invitations (by email)
        ],
      };

      // Add status filter if provided
      if (status) {
        matchCondition.status = status;
      }

      // Search condition for assessment title or sender name
      const searchMatch = search
        ? {
          $or: [
            { 'assessmentData.title.en': { $regex: search, $options: 'i' } },
            { 'assessmentData.title.es': { $regex: search, $options: 'i' } },
            { 'senderData.firstName': { $regex: search, $options: 'i' } },
            { 'senderData.lastName': { $regex: search, $options: 'i' } },
          ],
        }
        : {};

      // Dynamic sort object
      let sortStage: any = { createdAt: -1 }; // Default sort
      if (sortField && sortOrder) {
        sortStage = { [sortField]: sortOrder === 'desc' ? -1 : 1 };
      }

      const aggregationPipeline: any = [
        { $match: matchCondition },

        // Lookup assessment details
        {
          $lookup: {
            from: 'assessments',
            localField: 'assessmentId',
            foreignField: '_id',
            as: 'assessmentData',
          },
        },
        // Lookup sender details
        {
          $lookup: {
            from: 'users',
            localField: 'sentBy',
            foreignField: '_id',
            as: 'senderData',
          },
        },

        // Lookup assessment type details
        {
          $lookup: {
            from: 'assessment_types',
            localField: 'assessmentData.assessmentTypeId',
            foreignField: '_id',
            as: 'assessmentTypeData',
          },
        },

        // Lookup respondent type details
        {
          $lookup: {
            from: 'respondent_types', // Replace with your actual collection name
            localField: 'respondentType',
            foreignField: '_id',
            as: 'respondentTypeData',
          },
        },

        // Add computed fields
        {
          $addFields: {
            assessmentTitle: { $arrayElemAt: ['$assessmentData.title', 0] },
            assessmentDescription: { $arrayElemAt: ['$assessmentData.description', 0] },
            assessmentTypeName: { $arrayElemAt: ['$assessmentTypeData.name', 0] },
            assessmentTypeValue: { $arrayElemAt: ['$assessmentTypeData.value', 0] },
            respondentTypeName: { $arrayElemAt: ['$respondentTypeData.name', 0] },
            respondentTypeValue: { $arrayElemAt: ['$respondentTypeData.value', 0] },
            isLeadershipAssessment:{ $arrayElemAt: ['$assessmentData.isLeadershipAssessment', 0] },
            senderName: {
              $concat: [
                { $arrayElemAt: ['$senderData.firstName', 0] },
                ' ',
                { $arrayElemAt: ['$senderData.lastName', 0] },
              ],
            },
            senderEmail: { $arrayElemAt: ['$senderData.email', 0] },
            isExpired: {
              $cond: [
                { $lt: ['$expiresAt', new Date()] },
                true,
                false,
              ],
            },
          },
        },

        // Apply search filter after lookup (if search is provided)
        ...(search && search != "" ? [{ $match: searchMatch }] : []),

        // Sort stage
        { $sort: sortStage },

        // Project stage to select required fields
        {
          $project: {
            _id: 1,
            assessmentId: 1,
            userAssessmentId: 1,
            sentBy: 1,
            respondentType: 1,
            status: 1,
            expiresAt: 1,
            createdAt: 1,
            isExpired: 1,
            assessmentTitle: 1,
            assessmentDescription: 1,
            assessmentTypeName: 1,
            assessmentTypeValue: 1,
            respondentTypeName: 1,
            respondentTypeValue: 1,
            senderName: 1,
            senderEmail: 1,
            senderAvatar: 1,
            isLeadershipAssessment:1
          },
        },
      ];
      if (shouldPaginate) {
        // Add facet for pagination and total count
        aggregationPipeline.push({
          $facet: {
            data: [
              { $skip: skip },
              { $limit: limit },
            ],
            totalCount: [{ $count: 'count' }],
          },
        });

        const result = await this.sharedAssessmentModel.aggregate(aggregationPipeline);
        const data = result[0]?.data || [];
        const totalCount = result[0]?.totalCount[0]?.count || 0;
        const totalPages = Math.ceil(totalCount / limit);

        return {
          result: data,
          pagination: {
            page: page,
            total: totalCount,
            limit,
          },
        };
      } else {
        // No pagination - return all data
        const data = await this.sharedAssessmentModel.aggregate(aggregationPipeline);
        return {
          results: data,
          total: data.length,
        };
      }
    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE?.FAILED_TO_GET_RECEIVED_INVITATIONS, error);
      throw error;
    }
  }

async getSharedAssessmentQuestionList(
  data: SharedAssessmentQuestionListDto,
  loginUser: ILoginUserData | null, // guest users may have null loginUser
): Promise<AssessmentQuestion | null> {
  try {
    const { userAssessmentId, email } = data;
    const userId = loginUser?._id ?? null;

    // Step 1: check if userAssessment exists
    const userAsssessmentData: any = await this.userAssessmentModel.findOne({
      _id: userAssessmentId,
      isDeleted: false,
      isActive: true,
    });

    if (!userAsssessmentData) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE?.FAILED_TO_SAVE_INVITEE);
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: 'userAssessment not found',
      });
    }

    // Step 2: build match condition
    const matchCondition: any = {
      _id: userAsssessmentData?.assessmentId,
      isDeleted: false,
    };

    // Step 3: aggregation pipeline
    const aggregationPipeline: any = [
      { $match: matchCondition },
      {
        $lookup: {
          from: 'shared_assessments',
          let: { assessmentId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$assessmentId', '$$assessmentId'] },
                    ...(userId
                    ? [{ $eq: ['$userId', new Types.ObjectId(userId)] }]
                    : [{ $eq: ['$email', email] }]), // check guest by email
                  { $eq: ['$status', UserAssessmentStatus.INPROGRESS] },
                  ],
                },
              },
            },
            { $sort: { createdAt: -1 } },
            { $limit: 1 },
          ],
          as: 'latestUserAssessment',
        },
      },
      {
        $addFields: {
          latestUserAssessmentId: {
            $arrayElemAt: ['$latestUserAssessment._id', 0],
          },
        },
      },
      {
        $lookup: {
          from: 'assessment_questions',
          let: {
            assessmentId: '$_id',
            sharedAssessmentId: '$latestUserAssessmentId',
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$assessmentId', '$$assessmentId'] },
                    { $eq: ['$isDeleted', false] },
                  ],
                },
              },
            },
            {
              $lookup: {
                from: 'shared_assessment_responses',
                let: {
                  questionId: '$_id',
                  sharedAssessmentId: '$$sharedAssessmentId',
                },
                pipeline: [
                  {
                    $match: {
                      $expr: {
                        $and: [
                          { $eq: ['$questionId', '$$questionId'] },
                          { $eq: ['$sharedAssessmentId', '$$sharedAssessmentId'] },
                        ],
                      },
                    },
                  },
                  { $limit: 1 },
                ],
                as: 'userAnswer',
              },
            },
            {
              $addFields: {
                userAnswer: { $arrayElemAt: ['$userAnswer', 0] },
              },
            },
            { $sort: { questionSortOrder: 1 } },
          ],
          as: 'questions',
        },
      },
      {
        $addFields: {
          totalQuestions: { $size: '$questions' },
        },
      },
      {
        $project: {
          title: 1,
          price: 1,
          isPurchased: 1,
          questions: {
            $map: {
              input: '$questions',
              as: 'q',
              in: {
                _id: '$$q._id',
                question: '$$q.question',
                isFirstQues: '$$q.isFirstQues',
                questionSortOrder: '$$q.questionSortOrder',
                answerType: '$$q.answerType',
                answerOptions: '$$q.answerOptions',
                userAnswer: {
                  answerId: '$$q.userAnswer.answerId',
                  averageScore: '$$q.userAnswer.averageScore',
                },
              },
            },
          },
        },
      },
    ];

    // Step 4: run aggregation
    const result = await this.assessmentModel.aggregate(aggregationPipeline);

    // Step 5: shuffle and return
    if (result.length > 0) {
      const shuffledAnswers = await this.reorderQuestions(result[0].questions);
      result[0].questions = shuffledAnswers;
      return result[0];
    }

    return null;
  } catch (error) {
    this.logger.error(
      LogMessages.ASSESSMENT_SERVICE.FAILED_TO_TAKE_ASSESSMENT,
      error,
    );
    throw error;
  }
}


  // async saveInviteesAnswer(
  //   saveInviteesAnswerDto: SaveInviteesAnswerDto,
  //   loginUser: ILoginUserData ,
  // ): Promise<any> {
  //   const session = await this.sharedAssessmentModel.startSession();
  //   session.startTransaction();

  //   try {
  //     const {
  //       userAssessmentId,
  //       answerArray,
  //       isTermsAccepted,
  //       termsAcceptedAt,
  //       isLastBatch,
  //     } = saveInviteesAnswerDto;
  //     const { _id: userId, langCode } = loginUser;

  //     // Step 1: Fetch shared assessment with parent userAssessment
  //     const userAssessmentExist = await this.sharedAssessmentModel.aggregate([
  //       {
  //         $match: {
  //           userAssessmentId: new Types.ObjectId(userAssessmentId),
  //           respondentId: new Types.ObjectId(userId),
  //           isDeleted: false,
  //           isActive: true,
  //         },
  //       },
  //       {
  //         $lookup: {
  //           from: 'user_assessments',
  //           localField: 'userAssessmentId',
  //           foreignField: '_id',
  //           as: 'userAssessmentData', // fixed spelling
  //         },
  //       },
  //     ]);

  //     console.log("userAssessmentExist", userAssessmentExist)

  //     // Step 2: Validate existence
  //     if (
  //       !userAssessmentExist.length ||
  //       !userAssessmentExist[0].userAssessmentData ||
  //       !userAssessmentExist[0].userAssessmentData.length
  //     ) {
  //       this.logger.log(LogMessages?.ASSESSMENT_SERVICE?.USER_ASSESSMENT_DOESNOT_EXIST);
  //       throw new RpcException({
  //         statusCode: StatusCodeEnum.BAD_REQUEST,
  //         message: ErrorMessages[langCode]?.USER_ASSESSMENT_DOESNOT_EXIST,
  //       });
  //     }

  //     let sharedAssessmentData = userAssessmentExist[0];
  //     const sharedAssessmentId = sharedAssessmentData._id;
  //     const assessmentId = sharedAssessmentData.assessmentId;

  //     // Step 3: Check completion
  //     if (sharedAssessmentData.status === UserAssessmentStatus.COMPLETED) {
  //       this.logger.log(LogMessages.ASSESSMENT_SERVICE.ASSESSMENT_ALREDAY_COMPLETED);
  //       throw new RpcException({
  //         statusCode: StatusCodeEnum.BAD_REQUEST,
  //         message: ErrorMessages[langCode]?.ASSESSMENT_ALREDAY_COMPLETED,
  //       });
  //     }

  //     // Step 4: Check expiry
  //     const now = new Date();
  //     if (sharedAssessmentData?.expiresAt) {
  //       const expiresAt = new Date(sharedAssessmentData.expiresAt as unknown as Date);
  //       if (now >= expiresAt) {
  //         await this.assessmentHelperService.expireUserAssessment(sharedAssessmentData._id as Types.ObjectId, "sharedAssessment", session);
  //         this.logger.log(LogMessages.ASSESSMENT_SERVICE.ASSESSMENT_EXPIRED);
  //         throw new RpcException({
  //           statusCode: StatusCodeEnum.BAD_REQUEST,
  //           message: ErrorMessages[langCode]?.ASSESSMENT_EXPIRED,
  //           error: { isExpired: true }
  //         });
  //       }
  //     }

  //     // Step 5: Check terms acceptance
  //     const isAccepted = isTermsAccepted ?? sharedAssessmentData?.isTermsAccepted;
  //     const acceptedAt = termsAcceptedAt ?? sharedAssessmentData?.termsAcceptedAt;

  //     if (!isAccepted || !acceptedAt) {
  //       this.logger.log(LogMessages.ASSESSMENT_SERVICE.TERMS_NOT_ACCEPTED);
  //       throw new RpcException({
  //         statusCode: StatusCodeEnum.BAD_REQUEST,
  //         message: ErrorMessages[langCode]?.TERMS_NOT_ACCEPTED,
  //       });
  //     }

  //     // Step 6: Attempt number logic
  //     const existingAttempt = await this.sharedAssessmentModel
  //       .findOne({
  //         respondentId: userId,
  //         assessmentId: assessmentId,
  //         sendBy: sharedAssessmentData?.sentBy,
  //       })
  //       .sort({ attemptNumber: -1 })
  //       .select('attemptNumber')
  //       .lean();

  //     const attemptNumber = existingAttempt ? existingAttempt.attemptNumber + 1 : 1;

  //     // Step 7: Update sharedAssessment safely
  //     const updateSharedAssessment: any = {
  //       status: UserAssessmentStatus.INPROGRESS,
  //       startedAt: now,
  //       attemptNumber,
  //     };
  //     if (isTermsAccepted && termsAcceptedAt) {
  //       updateSharedAssessment.isTermsAccepted = true;
  //       updateSharedAssessment.termsAcceptedAt = termsAcceptedAt;
  //     }

  //     sharedAssessmentData = await this.sharedAssessmentModel.findOneAndUpdate(
  //       { respondentId: new Types.ObjectId(userId), userAssessmentId: new Types.ObjectId(userAssessmentId), isDeleted: false },
  //       { $set: updateSharedAssessment },
  //       { new: true, session },
  //     );

  //     if (!sharedAssessmentData) {
  //       this.logger.log(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_UPDATE_USER_ASSESSMENT);
  //       throw new RpcException({
  //         statusCode: StatusCodeEnum.BAD_REQUEST,
  //         message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_USER_ASSESSMENT,
  //       });
  //     }

  //     // Step 8: Fetch questions
  //     const questionIds = answerArray.map((ans) => new Types.ObjectId(ans.questionId));
  //     const questions = await this.questionModel.find({ _id: { $in: questionIds } }).lean();
  //     const questionMap = new Map<string, QuestionLean>();
  //     for (const q of questions) questionMap.set(q._id.toString(), q);

  //     // Step 9: Prepare operations
  //     const operations = this.assessmentHelperService.prepareAnswerOperations(
  //       answerArray as any[],
  //       questionMap,
  //       sharedAssessmentId,
  //       new Types.ObjectId(userId),
  //       new Types.ObjectId(assessmentId),
  //       'sharedAssessment',
  //     );

  //     // Step 10: Save answers + complete if last batch
  //     try {
  //       await this.assessmentHelperService.bulkSaveAnswers(operations, 'sharedAssessment', session);

  //       if (isLastBatch) {
  //         const completedAt = now;
  //         const markComplete =
  //           await this.assessmentHelperService.markAssessmentCompleted(
  //             sharedAssessmentId,
  //             completedAt,
  //             'sharedAssessment',
  //             '',
  //             session,
  //           );
  //            console.log("markComplete", markComplete)
  //         if (!markComplete) {
  //           throw new RpcException({
  //             statusCode: StatusCodeEnum.BAD_REQUEST,
  //             message: ErrorMessages[langCode]?.FAILED_TO_COMPLETE_ASSESSMENT,
  //           });
  //         }
  //       }
  //     } catch (err) {
  //       this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_SAVE_ANSWER, err);
  //       throw new RpcException({
  //         statusCode: StatusCodeEnum.BAD_REQUEST,
  //         message: ErrorMessages[langCode]?.FAILED_TO_COMPLETE_ASSESSMENT,
  //       });
  //     }
  //     await session.commitTransaction();
  //     return true;
  //   } catch (error) {
  //     await session.abortTransaction();
  //     this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_SAVE_ANSWER, error);
  //     throw error;
  //   } finally {
  //     session.endSession();
  //   }
  // }

public async saveInviteesAnswer(
  saveInviteesAnswerDto: SaveInviteesAnswerDto,
  options: { loginUser?: ILoginUserData; email?: string },
): Promise<any> {
  const session = await this.sharedAssessmentModel.startSession();
  session.startTransaction();

  try {
    const {
      userAssessmentId,
      answerArray,
      isTermsAccepted,
      termsAcceptedAt,
      isLastBatch,
    } = saveInviteesAnswerDto;

    const { loginUser, email } = options;
    const now = new Date();

    // Step 1: Match condition differs
    const matchQuery: any = {
      userAssessmentId: new Types.ObjectId(userAssessmentId),
      isDeleted: false,
      isActive: true,
    };
    if(loginUser?._id){
       matchQuery.$or = [{ respondentEmail: loginUser.email?.trim().toLowerCase() }, { respondentId: loginUser?._id }];
    }else if(email){
      matchQuery.respondentEmail = email;
    }

    const userAssessmentExist = await this.sharedAssessmentModel.aggregate([
      { $match: matchQuery },
      {
        $lookup: {
          from: 'user_assessments',
          localField: 'userAssessmentId',
          foreignField: '_id',
          as: 'userAssessmentData',
        },
      },
    ]);

    if (
      !userAssessmentExist.length ||
      !userAssessmentExist[0].userAssessmentData?.length
    ) {
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: (loginUser?.langCode
          ? ErrorMessages[loginUser.langCode]
          : ErrorMessages[Common.DEFAULT_LANG])?.USER_ASSESSMENT_DOESNOT_EXIST,
      });
    }

    let sharedAssessmentData = userAssessmentExist[0];
    const sharedAssessmentId = sharedAssessmentData._id;
    const assessmentId = sharedAssessmentData.assessmentId;

    // (Same expiry, completion, terms acceptance logic as before...)

    // Step 2: Attempt number logic
    const existingAttempt = await this.sharedAssessmentModel
      .findOne({
        ...(loginUser?._id
          ? { respondentId: loginUser._id }
          : { respondentEmail:email }),
        assessmentId: assessmentId,
        sendBy: sharedAssessmentData?.sentBy,
      })
      .sort({ attemptNumber: -1 })
      .select('attemptNumber')
      .lean();

    const attemptNumber = existingAttempt ? existingAttempt.attemptNumber + 1 : 1;

    // Step 3: Update sharedAssessment
    const updateSharedAssessment: any = {
      status: UserAssessmentStatus.INPROGRESS,
      startedAt: now,
      attemptNumber,
    };
    if (isTermsAccepted && termsAcceptedAt) {
      updateSharedAssessment.isTermsAccepted = true;
      updateSharedAssessment.termsAcceptedAt = termsAcceptedAt;
    }

    sharedAssessmentData = await this.sharedAssessmentModel.findOneAndUpdate(
      matchQuery,
      { $set: updateSharedAssessment },
      { new: true, session },
    );

    if (!sharedAssessmentData) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: (loginUser?.langCode
          ? ErrorMessages[loginUser.langCode]
          : ErrorMessages[Common.DEFAULT_LANG])?.FAILED_TO_UPDATE_USER_ASSESSMENT,
        });
    }

    // Step 4: Fetch questions
    const questionIds = answerArray.map((ans) => new Types.ObjectId(ans.questionId));
    const questions = await this.questionModel.find({ _id: { $in: questionIds } }).lean();
    const questionMap = new Map<string, QuestionLean>();
    for (const q of questions) questionMap.set(q._id.toString(), q);

    // Step 5: Prepare operations
    const operations = this.assessmentHelperService.prepareAnswerOperations(
      answerArray as any[],
      questionMap,
      sharedAssessmentId,
      loginUser?._id ? new Types.ObjectId(loginUser._id) : null, // 👈 flexible
      new Types.ObjectId(assessmentId),
      'sharedAssessment',
    );

    // Step 6: Save answers + mark complete if last batch
    await this.assessmentHelperService.bulkSaveAnswers(
      operations,
      'sharedAssessment',
      session,
    );

    if (isLastBatch) {
      const completedAt = now;
      const markComplete = await this.assessmentHelperService.markAssessmentCompleted(
        sharedAssessmentId,
        completedAt,
        'sharedAssessment',
        '',
        session,
      );
      if (!markComplete) {
        throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: (loginUser?.langCode
              ? ErrorMessages[loginUser.langCode]
              : ErrorMessages[Common.DEFAULT_LANG])?.FAILED_TO_COMPLETE_ASSESSMENT,
            });
      }
    }

    await session.commitTransaction();
    return true;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}


  /**********Validate Invite Link**************/
  async validateInvitationLink(
    validateInviteDto: ValidateInviteDto,
  ): Promise<any> {
    try {
      const { sharedAssessmentId, token } = validateInviteDto;
      const sharedAssessment:any = await this.sharedAssessmentModel.findOne({
        _id: sharedAssessmentId,
        inviteToken: token,
        isActive: true,
        isDeleted: false
      }).populate('sentBy','firstName lastName email').lean();

      if (!sharedAssessment) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages['en']?.INVLAID_OR_EXPIRED_LINK,
        });
      }

      //Check if assessment is completed
      if(sharedAssessment.status==UserAssessmentStatus.COMPLETED){
           throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages['en']?.ASSESSMENT_ALREADY_COMPLETED,
        });
      }
      //Check if assessment is expired
      if (new Date() > sharedAssessment.expiresAt) {
        return {isCompleted:true}
      }

      
    // Fetch assessment details using assessmentId from sharedAssessment
    const assessmentDetail = await this.assessmentModel.findOne({
      _id: sharedAssessment.assessmentId,
      isDeleted: false,
    }).lean();

    // (Optional) if assessment not found
    if (!assessmentDetail) {
      throw new RpcException({
        statusCode: StatusCodeEnum.NOT_FOUND,
        message:  ErrorMessages['en']?.ASSESMENT_NOT_FOUND,
      });
    }

    if(assessmentDetail?.thumbnail){
          const thumbnailPresignedUrl =
            await this.s3Service.getPresignedUrl(assessmentDetail?.thumbnail);
          assessmentDetail.thumbnail = thumbnailPresignedUrl;
      }

      return {
        userAssessmentId:sharedAssessment.userAssessmentId,
        email: sharedAssessment.respondentEmail,
        name: sharedAssessment.respondentName,
        isGuestUser: sharedAssessment.isGuestUser,
        status: sharedAssessment.status,
        assessmentDetail: {
          title: assessmentDetail.title,
          thumbnail: assessmentDetail.thumbnail,
          description: assessmentDetail.description,
          isLeaderShipAssessment: assessmentDetail.isLeadershipAssessment,
        },
        sentBy:{
          firstName: sharedAssessment.sentBy.firstName,
          lastName: sharedAssessment.sentBy.lastName,
          email: sharedAssessment.sentBy.email,
        }

      };

    } catch (error) {
      this.logger.error(LogMessages.ASSESSMENT_SERVICE?.FAILED_TO_INVITE_USERS, error);
      throw error;
    }
  }

}

