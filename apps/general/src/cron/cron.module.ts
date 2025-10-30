import { Module } from '@nestjs/common';
import { CronService } from './cron.service';
import { AppLogger, Assessment, AssessmentCategory, AssessmentCategorySchema, AssessmentQuestion, AssessmentQuestionSchema, AssessmentSchema, AssessmentType, AssessmentTypeSchema, CoBranding, CoBrandingSchema, Company, CompanySchema, Coupon, CouponSchema, DatabaseModule, EmailService, GlobalCode, GlobalCodeCategory, GlobalCodeCategorySchema, GlobalCodesSchema, GoogleCalendarService, GoogleTranslateService, MigrationService, Notification, NotificationSchema, Organization, OrganizationSchema, PaymentHistory, PaymentHistorySchema, PdfService, ProfessionalDetails, ProfessionalDetailsSchema, PurchasedAssessment, PurchasedAssessmentSchema, Role, RoleSchema, S3Service, SharedAssessment, SharedAssessmentResponse, SharedAssessmentResponseSchema, SharedAssessmentSchema, StripeService, Team, TeamAssessment, TeamAssessmentSchema, TeamMember, TeamMemberSchema, TeamSchema, Testimony, TestimonySchema, User, UserAssessment, UserAssessmentResponse, UserAssessmentResponseSchema, UserAssessmentSchema, UserSchema } from '@app/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationService } from '../notification/notification.service';
import { ClientsService } from 'apps/user/src/clients/clients.service';
import { CategoryService } from 'apps/assessment/src/category/category.service';
import { TeamService } from 'apps/user/src/teams/team.service';
import { CoBrandingService } from 'apps/user/src/coach/co-branding/co-branding.service';
import { UserService } from 'apps/user/src/user.service';
import { NotificationGateway } from '../notification/notification.gateway';
import { GlobalCodeService } from '../globalcode/globalcode.service';
import { EmailModule } from 'apps/general/src/email/email.module';
import { ReportService } from 'apps/assessment/src/report/report.service';
import { AssessmentService } from 'apps/assessment/src/assessment.service';
import { AssessmentHelperService } from 'apps/assessment/src/assessment.helper.service';
@Module({
   imports: [
      DatabaseModule,
      MongooseModule.forFeature([
          { name: UserAssessment.name, schema: UserAssessmentSchema },
          { name: User.name, schema: UserSchema },
          { name: TeamAssessment.name, schema: TeamAssessmentSchema },
          { name: UserAssessment.name, schema: UserAssessmentSchema },
          { name: UserAssessmentResponse.name, schema: UserAssessmentResponseSchema },
          { name: AssessmentQuestion.name, schema: AssessmentQuestionSchema },
          { name: Company.name, schema: CompanySchema },
          { name: Assessment.name, schema: AssessmentSchema },
          { name: ProfessionalDetails.name, schema: ProfessionalDetailsSchema },
          { name: Testimony.name, schema: TestimonySchema },
          { name: Role.name, schema: RoleSchema },
          { name: PurchasedAssessment.name, schema: PurchasedAssessmentSchema },
          { name: Coupon.name, schema: CouponSchema },
          { name: PaymentHistory.name, schema: PaymentHistorySchema },
          { name: GlobalCode.name, schema: GlobalCodesSchema },
          { name: GlobalCodeCategory.name, schema: GlobalCodeCategorySchema },
          { name: Team.name, schema: TeamSchema },
          { name: TeamMember.name, schema: TeamMemberSchema },
          { name: Organization.name, schema: OrganizationSchema },
          { name: CoBranding.name, schema: CoBrandingSchema },
          { name: Notification.name, schema: NotificationSchema },
          { name: AssessmentCategory.name, schema: AssessmentCategorySchema },
          { name: AssessmentType.name, schema: AssessmentTypeSchema },
          { name: SharedAssessment.name, schema: SharedAssessmentSchema },
          { name: SharedAssessmentResponse.name, schema: SharedAssessmentResponseSchema},
      ]),
      EmailModule,
    ],
    providers: [CronService, S3Service, ReportService, AppLogger, PdfService, AssessmentService,
    CronService,
    S3Service,
    ReportService,
    AppLogger,
    PdfService,
    AssessmentService,
    GoogleTranslateService,
    EmailService,
    NotificationService,
    ClientsService,
    StripeService,
    CategoryService,
    TeamService,
    CoBrandingService,
    UserService,
    NotificationGateway,
    GlobalCodeService,
    MigrationService,
    AssessmentHelperService,
    GoogleCalendarService,
  ],
  
})
export class CronModule {
    
}