import { Module } from '@nestjs/common';
import { SupportTicketService } from './support-ticket.service';
import { SupportTicketController } from './support-ticket.controller';
import {
  AppLogger,
  Common,
  CommonConfigModule,
  Company,
  CompanySchema,
  Counter,
  CounterSchema,
  DatabaseModule,
  EmailService,
  ErrorMessages,
  GlobalCode,
  GlobalCodeCategory,
  GlobalCodeCategorySchema,
  GlobalCodesSchema,
  GoogleCalendarService,
  Notification,
  NotificationSchema,
  ProfessionalDetails,
  ProfessionalDetailsSchema,
  Role,
  RoleSchema,
  S3Service,
  StatusCodeEnum,
  SupportMessage,
  SupportMessageSchema,
  SupportTicket,
  SupportTicketSchema,
  Testimony,
  TestimonySchema,
  User,
  UserSchema,
} from '@app/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { GlobalCodeService } from '../globalcode/globalcode.service';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { NotificationGateway } from 'apps/general/src/notification/notification.gateway';
import { UserService } from 'apps/user/src/user.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';

@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    MongooseModule.forFeature([
      { name: SupportTicket.name, schema: SupportTicketSchema },
      { name: Counter.name, schema: CounterSchema },
      { name: SupportMessage.name, schema: SupportMessageSchema },
      { name: GlobalCode.name, schema: GlobalCodesSchema },
      { name: Notification.name, schema: NotificationSchema },
      { name: User.name, schema: UserSchema },
      { name: Company.name, schema: CompanySchema },
      { name: ProfessionalDetails.name, schema: ProfessionalDetailsSchema },
      { name: GlobalCodeCategory.name, schema: GlobalCodeCategorySchema },
      { name: Testimony.name, schema: TestimonySchema },
      { name: Role.name, schema: RoleSchema },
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
  controllers: [SupportTicketController],
  providers: [
    AppLogger,
    SupportTicketService,
    NotificationService,
    NotificationGateway,
    UserService,
    S3Service,
    EmailService,
    GlobalCodeService,
    GoogleCalendarService,
  ],
  exports: [AppLogger, EmailService],
})
export class SupportTicketModule {}
