import { Module } from '@nestjs/common';
import {
  AppLogger,
  AssessmentCategory,
  AssessmentCategorySchema,
  Common,
  CommonConfigModule,
  DatabaseModule,
  ErrorMessages,
  GoogleTranslateService,
  S3Service,
  StatusCodeEnum,
} from '@app/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { CategoryController } from './category.controller';
import { CategoryService } from './category.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';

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
      { name: AssessmentCategory.name, schema: AssessmentCategorySchema },
    ]),
  ],
  controllers: [CategoryController],
  providers: [CategoryService, GoogleTranslateService,AppLogger, S3Service],
  exports: [CategoryService],
})
export class CategoryModule {}
