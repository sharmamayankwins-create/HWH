import { forwardRef, Module } from '@nestjs/common';
import { ClientsService } from './clients.service';
import { ClientsController } from './client.controller';
import {
  Role,
  RoleSchema,
  User,
  UserSchema,
  JwtAuthGuard,
  GlobalCode,
  GlobalCodesSchema,
  Notification,
  NotificationSchema,
  PurchasedAssessment,
  PurchasedAssessmentSchema,
  GlobalCodeCategory,
  GlobalCodeCategorySchema,
  S3Service,
  Company,
  CompanySchema,
  ProfessionalDetails,
  ProfessionalDetailsSchema,
  Testimony,
  TestimonySchema,
  MigrationService,
  Assessment,
  AssessmentSchema,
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
import {
  DatabaseModule,
  CommonConfigModule,
  EmailService,
  AppLogger,
} from '@app/common';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { NotificationGateway } from 'apps/general/src/notification/notification.gateway';
import { GlobalCodeService } from 'apps/general/src/globalcode/globalcode.service';
import { EmailModule } from 'apps/general/src/email/email.module';
import { UserService } from '../user.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';

@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Role.name, schema: RoleSchema },
      { name: GlobalCode.name, schema: GlobalCodesSchema },
      { name: GlobalCodeCategory.name, schema: GlobalCodeCategorySchema },
      { name: Notification.name, schema: NotificationSchema },
      { name: PurchasedAssessment.name, schema: PurchasedAssessmentSchema },
      { name: Company.name, schema: CompanySchema },
      { name: ProfessionalDetails.name, schema: ProfessionalDetailsSchema },
      { name: Testimony.name, schema: TestimonySchema },
      { name: Assessment.name, schema: AssessmentSchema },
      { name: AssessmentQuestion.name, schema: AssessmentQuestionSchema},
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
  controllers: [ClientsController],
  providers: [
    ClientsService,
    EmailService,
    AppLogger,
    JwtAuthGuard,
    NotificationService,
    NotificationGateway,
    S3Service,
    GlobalCodeService,
    UserService,
    MigrationService,
    GoogleCalendarService
  ],
  exports: [
    AppLogger,
    EmailService,
    JwtAuthGuard,
    NotificationService,
    NotificationGateway,
    ClientsService,
    UserService,
    MigrationService
  ],
})
export class ClientModule {}
