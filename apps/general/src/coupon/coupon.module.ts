import { Module } from '@nestjs/common';
import { CouponService } from './coupon.service';
import { CouponController } from './coupon.controller';
import {
  DatabaseModule,
  CommonConfigModule,
  Coupon,
  GlobalCode,
  CouponSchema,
  GlobalCodesSchema,
  AppLogger,
  JwtAuthGuard,
  PurchasedAssessment,
  PurchasedAssessmentSchema,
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
      { name: Coupon.name, schema: CouponSchema },
      { name: GlobalCode.name, schema: GlobalCodesSchema },
      { name: PurchasedAssessment.name, schema: PurchasedAssessmentSchema },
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
  controllers: [CouponController],
  providers: [CouponService, AppLogger, JwtAuthGuard],
  exports: [CouponService, AppLogger, JwtAuthGuard],
})
export class CouponModule {}
