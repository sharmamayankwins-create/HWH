import { Module } from '@nestjs/common';
import { ClientsModule, RpcException, Transport } from '@nestjs/microservices';
import { AssessmentController } from './assessment.controller';
import { AssessmentService } from './assessment.service';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Assessment,
  AssessmentCategory,
  AssessmentCategorySchema,
  AssessmentSchema,
  AssessmentQuestion,
  AssessmentQuestionSchema,
  JwtAuthGuard,
  GoogleTranslateService,
  S3Service,
  PdfService,
  UserAssessment,
  UserAssessmentSchema,
  UserAssessmentResponse,
  UserAssessmentResponseSchema,
  Notification,
  NotificationSchema,
  UserSchema,
  User,
  Company,
  CompanySchema,
  ProfessionalDetails,
  ProfessionalDetailsSchema,
  Testimony,
  TestimonySchema,
  Role,
  RoleSchema,
  PurchasedAssessment,
  PurchasedAssessmentSchema,
  GlobalCodeCategory,
  GlobalCodeCategorySchema,
  GlobalCode,
  GlobalCodesSchema,
  PaymentHistory,
  PaymentHistorySchema,
  CouponSchema,
  Coupon,
  EmailService,
  StripeService,
  TeamSchema,
  Team,
  TeamAssessmentSchema,
  TeamAssessment,
  TeamMember,
  TeamMemberSchema,
  Organization,
  OrganizationSchema,
  CoBranding,
  CoBrandingSchema,
  GoogleCalendarService,
  StatusCodeEnum,
  ErrorMessages,
  Common,
  RespondentTypeSchema,
  RespondentType,
  AssessmentType,
  AssessmentTypeSchema,
  SharedAssessment,
  SharedAssessmentSchema,
  SharedAssessmentResponse,
  SharedAssessmentResponseSchema,
} from '@app/common';
import { DatabaseModule, CommonConfigModule, AppLogger } from '@app/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PurchaseAssessmentModule } from './purchase-assessment/purchase-assessment.module';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { NotificationGateway } from 'apps/general/src/notification/notification.gateway';
import { UserService } from 'apps/user/src/user.service';
import { ReportModule } from './report/report.module';
import { CategoryModule } from './category/category.module';
import { CouponService } from 'apps/general/src/coupon/coupon.service';
import { GlobalCodeService } from 'apps/general/src/globalcode/globalcode.service';
import { ClientsService } from 'apps/user/src/clients/clients.service';
import { CategoryService } from './category/category.service';
import { TeamService } from 'apps/user/src/teams/team.service';
import { EmailModule } from 'apps/general/src/email/email.module';
import { CoBrandingService } from 'apps/user/src/coach/co-branding/co-branding.service';
import { RespondentService } from './respondent/respondent.service';
import { RespondentModule } from './respondent/respondent.module';
import { AssessmentHelperService } from './assessment.helper.service';
@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    PurchaseAssessmentModule,
    ReportModule,
    CategoryModule,
    RespondentModule,
    ClientsModule.registerAsync([
      {
        name: 'ASSESSMENT_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.REDIS,
          options: {
           host:configService.get<string>('REDIS_HOST') || 'localhost',
            port: configService.get<number>('REDIS_PORT') || 6379,
          },
        }),
      },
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
    MongooseModule.forFeature([
      { name: AssessmentCategory.name, schema: AssessmentCategorySchema },
      { name: Assessment.name, schema: AssessmentSchema },
      { name: AssessmentQuestion.name, schema: AssessmentQuestionSchema },
      { name: UserAssessment.name, schema: UserAssessmentSchema },
      {name: UserAssessmentResponse.name,schema: UserAssessmentResponseSchema},
      { name: Notification.name, schema: NotificationSchema },
      { name: User.name, schema: UserSchema },
      { name: Company.name, schema: CompanySchema },
      { name: ProfessionalDetails.name, schema: ProfessionalDetailsSchema },
      { name: Testimony.name, schema: TestimonySchema },
      { name: Role.name, schema: RoleSchema },
      { name: PurchasedAssessment.name, schema: PurchasedAssessmentSchema },
      { name: Coupon.name, schema: CouponSchema },
      { name: PaymentHistory.name, schema: PaymentHistorySchema },
      { name: GlobalCode.name, schema: GlobalCodesSchema },
      { name: GlobalCodeCategory.name, schema: GlobalCodeCategorySchema },
      { name: Team.name, schema: TeamSchema },
      { name: TeamAssessment.name, schema: TeamAssessmentSchema },
      { name: TeamMember.name, schema: TeamMemberSchema },
      { name: Organization.name, schema: OrganizationSchema },
      { name: CoBranding.name, schema: CoBrandingSchema },
      { name: RespondentType.name, schema: RespondentTypeSchema },
      { name: AssessmentType.name, schema: AssessmentTypeSchema },
      { name: SharedAssessment.name, schema: SharedAssessmentSchema },
      { name: SharedAssessmentResponse.name, schema: SharedAssessmentResponseSchema },
      
    ]),
    EmailModule,
  ],
  controllers: [AssessmentController],
  providers: [
    AssessmentService,
    AppLogger,
    JwtAuthGuard,
    GoogleTranslateService,
    S3Service,
    PdfService,
    NotificationService,
    NotificationGateway,
    UserService,
    CouponService,
    GlobalCodeService,
    EmailService,
    ClientsService,
    StripeService,
    CategoryService,
    RespondentService,
    TeamService,
    CoBrandingService,
    AssessmentHelperService,
    GoogleCalendarService
  ],
  exports: [
    JwtAuthGuard,
    GoogleTranslateService,
    NotificationService,
    NotificationGateway,
    UserService,
    AssessmentService,
    AssessmentHelperService,
    CategoryService,
    TeamService,
  ],
})
export class AssessmentModule {}
