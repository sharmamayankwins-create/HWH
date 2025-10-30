import { Module } from '@nestjs/common';
import { ClientsModule, RpcException, Transport } from '@nestjs/microservices';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Company,
  CompanySchema,
  User,
  UserSchema,
  ProfessionalDetails,
  ProfessionalDetailsSchema,
  S3Service,
  Testimony,
  TestimonySchema,
  RoleSchema,
  Role,
  EmailService,
  GoogleCalendarService,
  StatusCodeEnum,
  ErrorMessages,
  Common,
} from '@app/common';
import {
  DatabaseModule,
  CommonConfigModule,
  AppLogger,
  JwtAuthGuard,
} from '@app/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ClientModule } from './clients/client.module';
import { CoachModule } from './coach/coach.module';
import { TeamModule } from './teams/team.module';
import { EmailModule } from 'apps/general/src/email/email.module';
import { BullModule } from '@nestjs/bull';

@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    ClientModule,
    CoachModule,
    TeamModule,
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
        name: 'USER_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.REDIS,
          options: {
           host:configService.get<string>('REDIS_HOST') || 'localhost',
            port: configService.get<number>('REDIS_PORT') || 6379,
            retryAttempts: 0,
            retryDelay: 0,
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
      { name: User.name, schema: UserSchema },
      { name: Company.name, schema: CompanySchema },
      { name: ProfessionalDetails.name, schema: ProfessionalDetailsSchema },
      { name: Testimony.name, schema: TestimonySchema },
      { name: Role.name, schema: RoleSchema },
    ]),
    EmailModule,
  ],
  controllers: [UserController],
  providers: [UserService, AppLogger, JwtAuthGuard, S3Service, EmailService, GoogleCalendarService],
  exports: [AppLogger, JwtAuthGuard, UserService],
})
export class UserModule {}
