import { Module } from '@nestjs/common';
import { PurchaseAssessmentService } from './purchase-assessment.service';
import { PurchaseAssessmentController } from './purchase-assessment.controller';
import {
  Assessment,
  AssessmentSchema,
  CommonConfigModule,
  Coupon,
  CouponSchema,
  DatabaseModule,
  PurchasedAssessment,
  PurchasedAssessmentSchema,
  User,
  EmailService,
  UserSchema,
  Role,
  RoleSchema,
  AppLogger,
  StripeService,
  PaymentHistorySchema,
  PaymentHistory,
  GlobalCodesSchema,
  GlobalCode,
  Notification,
  NotificationSchema,
  S3Service,
  GlobalCodeCategory,
  GlobalCodeCategorySchema,
  CompanySchema,
  Company,
  ProfessionalDetails,
  ProfessionalDetailsSchema,
  Testimony,
  TestimonySchema,
  MigrationService,
  AssessmentQuestion,
  AssessmentQuestionSchema,
  UserAssessment,
  UserAssessmentSchema,
  UserAssessmentResponse,
  UserAssessmentResponseSchema,
  GoogleCalendarService,
  StatusCodeEnum,
  ErrorMessages,
  Common,
} from '@app/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { CouponService } from 'apps/general/src/coupon/coupon.service';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { NotificationGateway } from 'apps/general/src/notification/notification.gateway';
import { ClientsService } from 'apps/user/src/clients/clients.service';
import { GlobalCodeService } from 'apps/general/src/globalcode/globalcode.service';
import { EmailModule } from 'apps/general/src/email/email.module';
import { UserService } from 'apps/user/src/user.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';

@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    MongooseModule.forFeature([
      { name: Assessment.name, schema: AssessmentSchema },
      { name: PurchasedAssessment.name, schema: PurchasedAssessmentSchema },
      { name: Coupon.name, schema: CouponSchema },
      { name: Role.name, schema: RoleSchema },
      { name: User.name, schema: UserSchema },
      { name: PaymentHistory.name, schema: PaymentHistorySchema },
      { name: GlobalCodeCategory.name, schema: GlobalCodeCategorySchema },
      { name: GlobalCode.name, schema: GlobalCodesSchema },
      { name: Notification.name, schema: NotificationSchema },
      { name: Company.name, schema: CompanySchema },
      { name: ProfessionalDetails.name, schema: ProfessionalDetailsSchema },
      { name: Testimony.name, schema: TestimonySchema},
      { name: AssessmentQuestion.name, schema: AssessmentQuestionSchema },
      { name: UserAssessment.name, schema: UserAssessmentSchema },
      { name: UserAssessmentResponse.name, schema: UserAssessmentResponseSchema },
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
    EmailModule,
  ],
  controllers: [PurchaseAssessmentController],
  providers: [
    PurchaseAssessmentService,
    EmailService,
    AppLogger,
    StripeService,
    CouponService,
    ClientsService,
    NotificationService,
    NotificationGateway,
    S3Service,
    GlobalCodeService,
    UserService,
    MigrationService,
    GoogleCalendarService
  ],
  exports: [
    EmailService,
    AppLogger,
    NotificationService,
    NotificationGateway,
    PurchaseAssessmentService,
    MigrationService
  ],
})
export class PurchaseAssessmentModule {}
