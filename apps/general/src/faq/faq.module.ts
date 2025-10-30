import { Module } from '@nestjs/common';
import { FaqService } from './faq.service';
import { FaqController } from './faq.controller';
import {
  AppLogger,
  Common,
  CommonConfigModule,
  DatabaseModule,
  ErrorMessages,
  FAQ,
  FAQSchema,
  JwtAuthGuard,
  StatusCodeEnum,
} from '@app/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';

@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    MongooseModule.forFeature([{ name: FAQ.name, schema: FAQSchema }]),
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
  controllers: [FaqController],
  providers: [FaqService, JwtAuthGuard, AppLogger],
  exports: [JwtAuthGuard],
})
export class FaqModule {}
