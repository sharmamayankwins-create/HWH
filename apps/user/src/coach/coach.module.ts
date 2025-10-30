import { Module } from '@nestjs/common';
import { CoachService } from './coach.service';
import { CoachController } from './coach.controller';
import {
  Role,
  RoleSchema,
  User,
  UserSchema,
  JwtAuthGuard,
  S3Service,
  Company,
  CompanySchema,
  ProfessionalDetails,
  ProfessionalDetailsSchema,
  TestimonySchema,
  Testimony,
  GoogleCalendarService,
  StatusCodeEnum,
  ErrorMessages,
  Common,
} from '@app/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  DatabaseModule,
  CommonConfigModule,
  EmailService,
  AppLogger,
} from '@app/common';
import { JwtModule } from '@nestjs/jwt';
import { CoBrandingModule } from './co-branding/co-branding.module';
import { UserService } from '../user.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';

@Module({
  imports: [
    DatabaseModule,
    CoBrandingModule,
    CommonConfigModule,
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Role.name, schema: RoleSchema },
      { name: Company.name, schema: CompanySchema },
      { name: ProfessionalDetails.name, schema: ProfessionalDetailsSchema },
      { name: Testimony.name, schema: TestimonySchema },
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
  controllers: [CoachController],
  providers: [
    CoachService,
    EmailService,
    UserService,
    AppLogger,
    JwtAuthGuard,
    S3Service,
    GoogleCalendarService
  ],
  exports: [AppLogger, EmailService, JwtAuthGuard, CoachService],
})
export class CoachModule {}
