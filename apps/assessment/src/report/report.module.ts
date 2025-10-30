import { Module } from '@nestjs/common';
import { ReportService } from './report.service';
import { ReportContoller } from './report.controller';
import {
  AppLogger,
  Assessment,
  AssessmentCategory,
  AssessmentCategorySchema,
  AssessmentQuestion,
  AssessmentQuestionSchema,
  AssessmentSchema,
  CoBranding,
  CoBrandingSchema,
  CommonConfigModule,
  Company,
  CompanySchema,
  Coupon,
  CouponSchema,
  DatabaseModule,
  EmailService,
  GlobalCode,
  GlobalCodeCategory,
  GlobalCodeCategorySchema,
  GlobalCodesSchema,
  GoogleTranslateService,
  NotificationSchema,
  Notification,
  Organization,
  OrganizationSchema,
  PaymentHistory,
  PaymentHistorySchema,
  PdfService,
  PurchasedAssessment,
  PurchasedAssessmentSchema,
  Role,
  RoleSchema,
  S3Service,
  Team,
  TeamAssessment,
  TeamAssessmentSchema,
  TeamMember,
  TeamMemberSchema,
  TeamSchema,
  User,
  UserAssessment,
  UserAssessmentResponse,
  UserAssessmentResponseSchema,
  UserAssessmentSchema,
  UserSchema,
  ProfessionalDetails,
  ProfessionalDetailsSchema,
  Testimony,
  TestimonySchema,
  StatusCodeEnum,
  ErrorMessages,
  Common,
  AssessmentType,
  AssessmentTypeSchema,
  SharedAssessment,
  SharedAssessmentSchema,
  SharedAssessmentResponse,
  SharedAssessmentResponseSchema,
  GoogleCalendarService,
} from '@app/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { AssessmentService } from '../assessment.service';
import { UserService } from 'apps/user/src/user.service';
import { CategoryService } from '../category/category.service';
import { TeamService } from 'apps/user/src/teams/team.service';
import { CoBrandingService } from 'apps/user/src/coach/co-branding/co-branding.service';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { NotificationGateway } from 'apps/general/src/notification/notification.gateway';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';
import { AssessmentHelperService } from '../assessment.helper.service';

@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    MongooseModule.forFeature([
      { name: UserAssessment.name, schema: UserAssessmentSchema },
      { name: User.name, schema: UserSchema },
      { name: Team.name, schema: TeamSchema },
      { name: TeamMember.name, schema: TeamMemberSchema },
      { name: Organization.name,schema:OrganizationSchema},
      { name: TeamAssessment.name,schema:TeamAssessmentSchema},
      { name: Assessment.name,schema:AssessmentSchema},
      { name: UserAssessmentResponse.name,schema:UserAssessmentResponseSchema},
      { name: AssessmentQuestion.name,schema:AssessmentQuestionSchema},
      { name: Company.name, schema: CompanySchema },
      { name: AssessmentCategory.name, schema: AssessmentCategorySchema },
      { name: Role.name, schema: RoleSchema },
      { name: PurchasedAssessment.name, schema: PurchasedAssessmentSchema },
      { name: Coupon.name, schema: CouponSchema },
      { name: PaymentHistory.name, schema: PaymentHistorySchema },
      { name: GlobalCode.name, schema: GlobalCodesSchema },
      { name: GlobalCodeCategory.name, schema: GlobalCodeCategorySchema },
      { name: CoBranding.name, schema: CoBrandingSchema },
      { name: Notification.name, schema: NotificationSchema },
      { name: ProfessionalDetails.name, schema: ProfessionalDetailsSchema },
      { name: Testimony.name, schema: TestimonySchema },
      { name: AssessmentType.name, schema: AssessmentTypeSchema },
      { name: SharedAssessment.name, schema: SharedAssessmentSchema },
       { name: SharedAssessmentResponse.name, schema: SharedAssessmentResponseSchema},
    ]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const jwtSecret = configService.get<string>('JWT_SECRET');
        const tokenExpireIn = configService.get<string>('TOKEN_EXPIRE_IN');

        if (!jwtSecret || !tokenExpireIn) {
         throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: ErrorMessages[Common.DEFAULT_LANG]?.MISSING_JWT_CONFIG,
          });
        }
        return {
          secret: jwtSecret,
          signOptions: { expiresIn: tokenExpireIn },
        };
      },
    }),
  ],
  controllers: [ReportContoller],
  providers: [ReportService, S3Service, PdfService, AppLogger, AssessmentService, GoogleTranslateService,
              EmailService, UserService, CategoryService, TeamService, CoBrandingService,NotificationService,
              NotificationGateway, AssessmentHelperService,
              EmailService, UserService, CategoryService, TeamService, CoBrandingService,NotificationService,NotificationGateway,
              GoogleCalendarService
  ],
  exports: [],
})
export class ReportModule {}
