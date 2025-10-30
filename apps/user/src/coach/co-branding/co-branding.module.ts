import { Module } from '@nestjs/common';
import { CoBrandingService } from './co-branding.service';
import { CoBrandingController } from './co-branding.controller';
import {
  AppLogger,
  CoBranding,
  CoBrandingSchema,
  CommonConfigModule,
  Company,
  CompanySchema,
  CustomJwtService,
  DatabaseModule,
  EmailService,
  GlobalCode,
  GlobalCodesSchema,
  Role,
  RoleSchema,
  JwtAuthGuard,
  S3Service,
  User,
  UserSchema,
  Team,
  TeamSchema,
  TeamMember,
  Organization,
  TeamAssessment,
  TeamMemberSchema,
  OrganizationSchema,
  TeamAssessmentSchema,
  ProfessionalDetails,
  ProfessionalDetailsSchema,
  TestimonySchema,
  Testimony,
  NotificationSchema,
  Notification,
  GoogleCalendarService,
  StatusCodeEnum,
  ErrorMessages,
  Common
} from '@app/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from 'apps/auth/src/auth.service';
import { TeamService } from '../../teams/team.service';
import { UserService } from '../../user.service';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { NotificationGateway } from 'apps/general/src/notification/notification.gateway';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';

@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    MongooseModule.forFeature([
      { name: Company.name, schema: CompanySchema },
      { name: User.name, schema: UserSchema },
      { name: Role.name, schema: RoleSchema },
      { name: GlobalCode.name, schema: GlobalCodesSchema },
      { name: CoBranding.name, schema: CoBrandingSchema },
      { name: Team.name, schema: TeamSchema },
      { name: TeamMember.name, schema: TeamMemberSchema },
      { name: Organization.name,schema:OrganizationSchema},
      { name: TeamAssessment.name,schema:TeamAssessmentSchema},
      { name: ProfessionalDetails.name, schema: ProfessionalDetailsSchema },
      { name: Testimony.name, schema: TestimonySchema },
      {name: Notification.name, schema: NotificationSchema  },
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
  controllers: [CoBrandingController],
  providers: [
    CoBrandingService,
    S3Service,
    AuthService,
    CustomJwtService,
    AppLogger,
    JwtAuthGuard,
    TeamService,
    EmailService,
    UserService,
    NotificationService,
    GoogleCalendarService,
    NotificationGateway,
  ],
  exports: [CoBrandingService],
})
export class CoBrandingModule {}
