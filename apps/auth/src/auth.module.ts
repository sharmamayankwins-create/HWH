import { forwardRef, Module } from '@nestjs/common';
import { ClientsModule, RpcException, Transport } from '@nestjs/microservices';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { MongooseModule } from '@nestjs/mongoose';
import {
  CommonModule,
  Permission,
  PermissionSchema,
  Role,
  RoleSchema,
  User,
  UserSchema,
  GlobalCode,
  GlobalCodesSchema,
  CustomJwtService,
  Notification,
  NotificationSchema,
  Company,
  CompanySchema,
  EmailService,
  S3Service,
  Team,
  TeamSchema,
  TeamMember,
  TeamMemberSchema,
  Organization,
  OrganizationSchema,
  TeamAssessment,
  TeamAssessmentSchema,
  ProfessionalDetails,
  Testimony,
  ProfessionalDetailsSchema,
  TestimonySchema,
  GoogleCalendarService,
  StatusCodeEnum,
  ErrorMessages,
  Common,
} from '@app/common';
import { DatabaseModule, CommonConfigModule, AppLogger } from '@app/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { NotificationGateway } from 'apps/general/src/notification/notification.gateway';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TeamService } from 'apps/user/src/teams/team.service';
import { UserService } from 'apps/user/src/user.service';
import { GoogleStrategy } from './strategies/google.strategy';
import { FacebookStrategy } from './strategies/facebook.strategy';
import { AppleStrategy } from './strategies/apple.strategy';
@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    forwardRef(() => CommonModule),
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Role.name, schema: RoleSchema },
      { name: Company.name, schema: CompanySchema },
      { name: GlobalCode.name, schema: GlobalCodesSchema },
      { name: Permission.name, schema: PermissionSchema },
      { name: Notification.name, schema: NotificationSchema },
      { name: Team.name, schema: TeamSchema },
      { name: TeamMember.name, schema: TeamMemberSchema },
      { name: Organization.name, schema: OrganizationSchema },
      { name: TeamAssessment.name, schema: TeamAssessmentSchema },
      { name: ProfessionalDetails.name, schema: ProfessionalDetailsSchema },
      { name: Testimony.name, schema: TestimonySchema },
    ]),
    ClientsModule.registerAsync([
      {
        name: 'AUTH_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.REDIS,
          options: {
            host:configService.get<string>('REDIS_HOST') || 'localhost',
            port: configService.get<number>('REDIS_PORT') || 6379
          },
        }),
      },
    ]),
    PassportModule.register({ defaultStrategy: 'google' }),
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
  controllers: [AuthController],
  providers: [
    AuthService,
    AppLogger,
    EmailService,
    CustomJwtService,
    NotificationService,
    NotificationGateway,
    GoogleStrategy,
    FacebookStrategy,
    AppleStrategy,
    S3Service,
    TeamService,
    UserService,
    GoogleCalendarService,
  ],
  exports: [
    AppLogger,
    EmailService,
    CustomJwtService,
    AuthService,
    NotificationService,
    NotificationGateway,
  ],
})
export class AuthModule {}
