import {
  StatusCodeEnum,
  ErrorMessages,
  UserAssessmentDocument,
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
  PurchasedAssessment,
  AppLogger,
  AnswerType,
  SharedAssessmentResponse,
  SharedAssessmentResponseDocument,
  SharedAssessment,
  SharedAssessmentDocument,
} from '@app/common';
import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import {
  UserAnswerDto,
} from './dto/assessment.dto';

import { CreateNotificationDto } from 'apps/general/src/notification/dto/notification.dto';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { UserService } from 'apps/user/src/user.service';
import _ from 'lodash';



// --- Utility types for this file ---
type QuestionLean = any; 
@Injectable()
export class AssessmentHelperService {
  private readonly logger: AppLogger;
  constructor(
    @InjectModel(UserAssessment.name)
    private userAssessmentModel: Model<UserAssessmentDocument>,
    @InjectModel(UserAssessmentResponse.name)
    private userAssessmentResponseModel: Model<UserAssessmentResponseDocument>,
    @InjectModel(SharedAssessment.name)
    private sharedAssessmentModel: Model<SharedAssessmentDocument>,
    @InjectModel(SharedAssessmentResponse.name)
    private sharedAssessmentResponseModel: Model<SharedAssessmentResponseDocument>,
    
    private readonly emailService: EmailService,
    private readonly notificationService: NotificationService,
    private readonly userService: UserService,
    private readonly loggerService: AppLogger,
  ) {
      this.logger = this.loggerService.withContext(AssessmentHelperService.name);
    }
  // ------------------ Assessment lifecycle ------------------
  async getExistingInProgressUserAssessment(query: any) {
    return this.userAssessmentModel.findOne(query).sort({ createdAt: -1 });
  }
  async expireUserAssessment(userAssessmentId: Types.ObjectId, type?:string, session?: ClientSession) {
    if(type=="sharedAssessment"){
    await this.sharedAssessmentModel.updateOne(
      { _id: userAssessmentId },
      { $set: { status: UserAssessmentStatus.EXPIRED } },
      session ? { session } : {}
    );
    }else{
    await this.userAssessmentModel.updateOne(
      { _id: userAssessmentId },
      { $set: { status: UserAssessmentStatus.EXPIRED } },
      session ? { session } : {}
    );
    }

  }

  async createUserAssessment(createDto: any, session?: ClientSession) {
    const newUA = new this.userAssessmentModel(createDto);
    return newUA.save({ session });
  }

async bulkSaveAnswers(operations: any[], type?: string, session?: ClientSession) {
  if (!operations || !operations.length) return;
  if (type === 'sharedAssessment') {
    await this.sharedAssessmentResponseModel.bulkWrite(operations, { session });
  } else {
    await this.userAssessmentResponseModel.bulkWrite(operations, { session });
  }
}

async markAssessmentCompleted(
  userAssessmentId: Types.ObjectId,
  completedAt: Date,
  type?: string,
  reportUrlKey?: string,
  session?: ClientSession
) {
  const setNew: any = { status: UserAssessmentStatus.COMPLETED, completedAt };

  if (type === 'sharedAssessment') {
    return await this.sharedAssessmentModel.findOneAndUpdate(
      { _id: new Types.ObjectId(userAssessmentId) },
      { $set: setNew },
      { session }
    );
  } else {
    if (reportUrlKey) setNew.reportUrl = reportUrlKey;
    return await this.userAssessmentModel.updateOne(
      { _id: userAssessmentId },
      { $set: setNew },
      { session }
    );
  }
}


  // ------------------ Answer handling ------------------
  /**
   * Build bulkWrite operations for answerArray against questionMap
   */
  prepareAnswerOperations(
    answerArray: UserAnswerDto[],
    questionMap: Map<string, QuestionLean>,
    userAssessmentId: Types.ObjectId,
    userId: Types.ObjectId |null,
    assessmentId: Types.ObjectId,
    type?:string,
  ) {
    const operations: any[] = [];

    // strategy handlers for answer types
    const handlers: Record<string, (ans: any, questionDetail: QuestionLean) => any> = {
      [AnswerType.TEXT]: (ans, questionDetail) => {
        if (!ans.answer || typeof ans.answer !== 'string' || ans.answer.trim() === '') {
          throw new RpcException({ statusCode: StatusCodeEnum.BAD_REQUEST, message: ErrorMessages['en']?.ANSWER_REQUIRED });
        }
        return { answer: ans.answer.trim() };
      },

      [AnswerType.RADIO]: (ans, questionDetail) => {
        if (!ans.answerId) {
          throw new RpcException({ statusCode: StatusCodeEnum.BAD_REQUEST, message: ErrorMessages['en']?.ANSWER_REQUIRED });
        }
        const answerId = new Types.ObjectId(ans.answerId);
        const answerOption = (questionDetail.answerOptions || []).find((opt: any) => opt._id.toString() === answerId.toString());
        if (!answerOption) {
          throw new RpcException({ statusCode: StatusCodeEnum.BAD_REQUEST, message: ErrorMessages['en']?.ANSWER_NOT_FOUND });
        }
        return { answerId, score: answerOption.score };
      },

      // add other types (checkbox, slider, etc.) here
    };

    for (const ans of answerArray) {
      const questionDetail = questionMap.get(ans.questionId.toString());
      if (!questionDetail) {
        throw new RpcException({ statusCode: StatusCodeEnum.BAD_REQUEST, message: ErrorMessages['en']?.QUES_NOT_FOUND });
      }

      const filter:any = {
        assessmentId: new Types.ObjectId(assessmentId),
        questionId: new Types.ObjectId(ans.questionId),
      };
      if(userId && userId!=null){
          filter.userId =  new Types.ObjectId(userId);
      }
      if(type=="sharedAssessment"){
          filter.sharedAssessmentId =  new Types.ObjectId(userAssessmentId);
      }else{
          filter.userAssessmentId =  new Types.ObjectId(userAssessmentId)
      }

      const baseUpdate: any = {
        categoryId: questionDetail.categoryId,
        dimensionId: questionDetail.dimensionId,
        updatedAt: new Date(),
      };

      const handler = handlers[questionDetail.answerType];
      if (!handler) {
        throw new RpcException({ statusCode: StatusCodeEnum.BAD_REQUEST, message: `Unsupported answer type: ${questionDetail.answerType}` });
      }

      const answerData = handler(ans, questionDetail);

      operations.push({
        updateOne: {
          filter,
          update: {
            $set: { ...baseUpdate, ...answerData },
            $setOnInsert: { createdAt: new Date() },
          },
          upsert: true,
        },
      });
    }

    return operations;
  }


  // ------------------ Report + Notifications ------------------
  async generateReportAndNotify(
    params: {
      assessmentId: Types.ObjectId;
      userId: string;
      companyId: Types.ObjectId;
      firstName: string;
      lastName: string;
      assessmentName: any;
      completedAt: Date;
    },
    loginUser: ILoginUserData,
    getRoleIdFn: (role: Roles) => Promise<any>,
    generateReportFn: (args: any, loginUser: ILoginUserData) => Promise<any>,
  ) {
    // generate report
    const { assessmentId, userId, companyId, firstName, lastName, assessmentName, completedAt } = params;
    const { companyDetail, reportDetail } = await generateReportFn({ assessmentId, userId, companyId, firstName, lastName, assessmentName, completedAt }, loginUser);

    // send notification
    let sentTo = loginUser.coachId;
    if (!sentTo) {
      const adminRole = await getRoleIdFn(Roles.ADMIN);
      if (adminRole?._id) {
        const adminData = await this.userService.getByAttribute({ companyId: new Types.ObjectId(companyId), roles: adminRole._id });
        sentTo = adminData?._id || null;
      }
    }

    if (sentTo && sentTo.toString() !== loginUser._id.toString()) {
      const notificationData: CreateNotificationDto = {
        sentBy: new Types.ObjectId(loginUser._id),
        sentTo: new Types.ObjectId(sentTo),
        notificationType: NotificationType.REPORT,
        title: NotificationMessageType.ASSESSMENT_COMPLETED,
        description: `${NotificationMessageType.ASSESSMENT_COMPLETED} by ${firstName} ${lastName}`,
        icon: IconType.INFO,
      };
      this.notificationService.sendNotification(notificationData);
    }

    // send email
    const mailData = {
      user_name: `${firstName?.trim()} ${lastName?.trim()}`,
      email: loginUser.email,
      assessment_name: assessmentName?.[loginUser.langCode],
      company_name: companyDetail?.companyName ?? process.env.COMPANY_NAME,
      street_address: companyDetail?.address?.streetAddress || '',
      city: companyDetail?.address?.city || '',
      state: companyDetail?.address?.state || '',
      zip_code: companyDetail?.address?.zipcode || '',
      country: companyDetail?.address?.country || '',
      phone: companyDetail?.primaryContact?.primaryMobileNumber || '',
      login_url: process.env.LOGIN_URL,
    };
 
   this.emailService.sendMailTemplate(
      mailData,
      EmailEnums.ASSESSMENT_COMPLETED,
      EmailTemplates.ASSESSMENT_COMPLETED
    );

    return reportDetail;
  }
}



