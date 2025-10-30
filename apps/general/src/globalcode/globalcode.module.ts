export class GlobalcodeModule {}
import { Module } from '@nestjs/common';
import { GlobalCodeService } from './globalcode.service';
import { GlobalcodeController } from './globalcode.controller';
import {
  DatabaseModule,
  GlobalCodesSchema,
  GlobalCode,
  CommonConfigModule,
  GlobalCodeCategory,
  GlobalCodeCategorySchema,
  AppLogger,
  StatusCodeEnum,
  ErrorMessages,
  Common,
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
      { name: GlobalCode.name, schema: GlobalCodesSchema },
      { name: GlobalCodeCategory.name, schema: GlobalCodeCategorySchema },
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
  controllers: [GlobalcodeController],
  providers: [GlobalCodeService, AppLogger],
  exports: [GlobalCodeService],
})
export class GlobalCodeModule {}
