import { Module } from '@nestjs/common';
import { UploadService } from './upload.service';
import { FileUploadController } from './upload.controller';
import {
  AppLogger,
  CoBranding,
  CoBrandingSchema,
  Common,
  CommonConfigModule,
  Company,
  CompanySchema,
  DatabaseModule,
  ErrorMessages,
  JwtAuthGuard,
  S3Service,
  StatusCodeEnum,
  User,
  UserSchema,
} from '@app/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';

@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Company.name, schema: CompanySchema },
      { name: CoBranding.name, schema: CoBrandingSchema },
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
  controllers: [FileUploadController],
  providers: [UploadService, S3Service, JwtAuthGuard, AppLogger],
  exports: [JwtAuthGuard],
})
export class UploadModule {}
