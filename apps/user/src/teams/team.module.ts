import { Module } from '@nestjs/common';
import { TeamService } from './team.service';
import { TeamController } from './team.controller';
import {
  JwtAuthGuard,
  Team,
  TeamSchema,
  TeamMember,
  TeamMemberSchema,
  Organization,
  OrganizationSchema,
  TeamAssessment,
  TeamAssessmentSchema,
  S3Service,
  EmailService,
  Company,
  CompanySchema,
  ProfessionalDetails,
  Testimony,
  ProfessionalDetailsSchema,
  TestimonySchema,
  User,
  UserSchema,
  RoleSchema,
  Role,
  Notification,
  NotificationSchema,
  GoogleCalendarService,
  StatusCodeEnum,
  ErrorMessages,
  Common
} from '@app/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import {
  DatabaseModule,
  CommonConfigModule,
  AppLogger,
} from '@app/common';
import { UserService } from '../user.service';
import { NotificationGateway } from 'apps/general/src/notification/notification.gateway';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';


@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    MongooseModule.forFeature([
      { name: Team.name, schema: TeamSchema },
      { name: TeamMember.name, schema: TeamMemberSchema },
      { name: Organization.name, schema: OrganizationSchema },
      { name: TeamAssessment.name, schema: TeamAssessmentSchema },
      { name: User.name, schema: UserSchema },
      { name: Role.name, schema: RoleSchema },
      { name: Company.name, schema: CompanySchema },
      { name: ProfessionalDetails.name, schema: ProfessionalDetailsSchema },
      { name: Testimony.name, schema: TestimonySchema },
      { name: Notification.name, schema: NotificationSchema },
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
  controllers: [TeamController],
  providers: [
    TeamService,
    AppLogger,
    JwtAuthGuard,
    S3Service,
    EmailService,
    UserService,
    NotificationGateway,
    NotificationService,
    GoogleCalendarService
  ],
  exports: [AppLogger, JwtAuthGuard, TeamService, UserService],
})
export class TeamModule {}
