import { Module } from '@nestjs/common';
import { DashboradService } from './dashborad.service';
import { DashboradController } from './dashborad.controller';
import {
  Assessment,
  AssessmentCategory,
  AssessmentCategorySchema,
  AssessmentQuestion,
  AssessmentQuestionSchema,
  AssessmentSchema,
  AssessmentType,
  AssessmentTypeSchema,
  CoBranding,
  CoBrandingSchema,
  Common,
  CommonConfigModule,
  Company,
  CompanySchema,
  Coupon,
  CouponSchema,
  DatabaseModule,
  ErrorMessages,
  GlobalCode,
  GlobalCodeCategory,
  GlobalCodeCategorySchema,
  GlobalCodesSchema,
  GoogleCalendarService,
  GoogleTranslateService,
  JwtAuthGuard,
  MigrationService,
  Notification,
  NotificationSchema,
  Organization,
  OrganizationSchema,
  PaymentHistory,
  PaymentHistorySchema,
  PdfService,
  ProfessionalDetails,
  ProfessionalDetailsSchema,
  PurchasedAssessment,
  PurchasedAssessmentSchema,
  Role,
  RoleSchema,
  SharedAssessment,
  SharedAssessmentResponse,
  SharedAssessmentResponseSchema,
  SharedAssessmentSchema,
  StatusCodeEnum,
  StripeService,
  Team,
  TeamAssessment,
  TeamAssessmentSchema,
  TeamMember,
  TeamMemberSchema,
  TeamSchema,
  Testimony,
  TestimonySchema,
  User,
  UserAssessment,
  UserAssessmentResponse,
  UserAssessmentResponseSchema,
  UserAssessmentSchema,
  UserSchema,
} from '@app/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { ClientsService } from 'apps/user/src/clients/clients.service';
import { EmailService } from '@app/common';
import { GlobalCodeService } from '../globalcode/globalcode.service';
import { S3Service } from '@app/common';
import { AppLogger } from '@app/common';
import { AssessmentService } from 'apps/assessment/src/assessment.service';
import { CouponService } from '../coupon/coupon.service';
import { CoachService } from 'apps/user/src/coach/coach.service';
import { PurchaseAssessmentService } from 'apps/assessment/src/purchase-assessment/purchase-assessment.service';
import { NotificationService } from '../notification/notification.service';
import { UserService } from 'apps/user/src/user.service';
import { CategoryService } from 'apps/assessment/src/category/category.service';
import { NotificationGateway } from '../notification/notification.gateway';
import { ReportService } from 'apps/assessment/src/report/report.service';
import { TeamService } from 'apps/user/src/teams/team.service';
import { EmailModule } from 'apps/general/src/email/email.module';
import { CoBrandingService } from 'apps/user/src/coach/co-branding/co-branding.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';
import { AssessmentHelperService } from 'apps/assessment/src/assessment.helper.service';

@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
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
      { name: User.name, schema: UserSchema },
      { name: Role.name, schema: RoleSchema },
      { name: PurchasedAssessment.name, schema: PurchasedAssessmentSchema },
      { name: GlobalCode.name, schema: GlobalCodesSchema },
      { name: GlobalCodeCategory.name, schema: GlobalCodeCategorySchema },
      { name: Assessment.name, schema: AssessmentSchema },
      { name: AssessmentCategory.name, schema: AssessmentCategorySchema },
      { name: Testimony.name, schema: TestimonySchema },
      { name: Team.name, schema: TeamSchema },
      { name: TeamAssessment.name, schema: TeamAssessmentSchema },
      { name: TeamMember.name, schema: TeamMemberSchema },
      { name: Organization.name, schema: OrganizationSchema },
      { name: CoBranding.name, schema: CoBrandingSchema },
      { name: ProfessionalDetails.name, schema: ProfessionalDetailsSchema },
      { name: Notification.name, schema: NotificationSchema },
      { name: PaymentHistory.name, schema: PaymentHistorySchema },
      { name: Company.name, schema: CompanySchema },
      { name: Coupon.name, schema: CouponSchema },
      { name: UserAssessmentResponse.name, schema: UserAssessmentResponseSchema },
      { name: UserAssessment.name, schema: UserAssessmentSchema },
      { name: AssessmentQuestion.name, schema: AssessmentQuestionSchema },
      { name: AssessmentType.name, schema: AssessmentTypeSchema },
      { name: SharedAssessment.name, schema: SharedAssessmentSchema },
      { name: SharedAssessmentResponse.name, schema: SharedAssessmentResponseSchema},
    ]),
    EmailModule,
  ],
  controllers: [DashboradController],
  providers: [
    DashboradService,
    JwtAuthGuard,
    ClientsService,
    EmailService,
    GlobalCodeService,
    S3Service,
    AppLogger,
    AssessmentService,
    CouponService,
    CoachService,
    PurchaseAssessmentService,
    GoogleTranslateService,
    PdfService,
    NotificationService,
    UserService,
    CategoryService,
    StripeService,
    NotificationService,
    NotificationGateway,
    ReportService,
    TeamService,
    CoBrandingService,
    MigrationService,
    AssessmentHelperService,
    GoogleCalendarService
  ],
})
export class DashboardModule { }
