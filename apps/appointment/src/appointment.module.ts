import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ClientsModule, RpcException, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AppointmentController } from './appointment.controller';
import { AppointmentService } from './appointment.service';
import { UserService } from 'apps/user/src/user.service';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { NotificationGateway } from 'apps/general/src/notification/notification.gateway';
import {
DatabaseModule,
CommonConfigModule,
EmailService,
AppLogger,
S3Service,
StatusCodeEnum,
ErrorMessages,
Common,
GoogleCalendarService,
Team,
TeamSchema,
TeamMember,
TeamMemberSchema,
Organization,
TeamAssessment,
OrganizationSchema,
TeamAssessmentSchema,
PaymentHistory,
PaymentHistorySchema,
StripeService,
} from '@app/common';
import {
WeeklyAvailability,
WeeklyAvailabilitySchema,
BlockTime,
BlockTimeSchema,
User,
UserSchema,
Company,
CompanySchema,
ProfessionalDetails,
ProfessionalDetailsSchema,
Testimony,
TestimonySchema,
Role,
RoleSchema,
AppointmentType,
AppointmentTypesSchema,
Appointment,
AppointmentsSchema,
Notification,
NotificationSchema,
} from '@app/common';
import { TeamService } from 'apps/user/src/teams/team.service';
import { EmailModule } from 'apps/general/src/email/email.module';
import { AppointmentHelperService } from './appointment.helpers.service';
import { BullModule } from '@nestjs/bull';
import { AppointmentTypeModule } from './appointment-type/appointment-type.module';


@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    // Bull for queues (email, background jobs)
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        redis: {
          host: configService.get<string>('REDIS_HOST') || 'localhost',
          port: configService.get<number>('REDIS_PORT') || 6379,
        },
      }),
    }),
    ClientsModule.registerAsync([
      {
        name: 'APPOINTMENT_SERVICE',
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
      { name: WeeklyAvailability.name, schema: WeeklyAvailabilitySchema },
      { name: BlockTime.name, schema: BlockTimeSchema },
      { name: User.name, schema: UserSchema },
      { name: Company.name, schema: CompanySchema },
      { name: ProfessionalDetails.name, schema: ProfessionalDetailsSchema },
      { name: Testimony.name, schema: TestimonySchema },
      { name: Role.name, schema: RoleSchema },
      { name: AppointmentType.name, schema: AppointmentTypesSchema },
      { name: Appointment.name, schema: AppointmentsSchema },
      { name: Notification.name, schema: NotificationSchema },
      { name:Team.name,schema:TeamSchema},
      { name:TeamMember.name,schema:TeamMemberSchema},
      { name:Organization.name,schema:OrganizationSchema},
      { name:TeamAssessment.name,schema:TeamAssessmentSchema},
      { name:PaymentHistory.name,schema:PaymentHistorySchema},

    ]),
    EmailModule,
    AppointmentTypeModule
  ],
  controllers: [AppointmentController],
  providers: [
    AppointmentService,
    UserService,
    TeamService,
    S3Service,
    NotificationService,
    NotificationGateway,
    EmailService,
    AppLogger,
    GoogleCalendarService,
    AppointmentHelperService,
    StripeService,
    
  ],
  exports: [],
})
export class AppointmentModule {}
