import { Module } from '@nestjs/common';
import { BundleService } from './bundle.service';
import { BundleController } from './bundle.controller';
import {
  Bundle,
  BundleSchema,
  AppLogger,
  Common,
  CommonConfigModule,
  DatabaseModule,
  ErrorMessages,
  JwtAuthGuard,
  StatusCodeEnum,
  S3Service,
  GoogleTranslateService,
} from '@app/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';


@Module({
   imports: [
        DatabaseModule,
        CommonConfigModule,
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
          { name: Bundle.name, schema: BundleSchema },
        ]),
      ],
  controllers: [BundleController],
  providers: [BundleService, GoogleTranslateService, S3Service, AppLogger, JwtAuthGuard],
  exports: [BundleService, AppLogger, JwtAuthGuard],
})
export class BundleModule {}
