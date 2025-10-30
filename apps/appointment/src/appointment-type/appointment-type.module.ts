import { Module } from '@nestjs/common';
import { AppointmentTypeService } from './appointment-type.service';
import { AppointmentTypeController } from './appointment-type.controller';
import {
  AppLogger,
  AppointmentType,
  AppointmentTypesSchema,
  AssessmentTypeSchema,
  Common,
  CommonConfigModule,
  DatabaseModule,
  ErrorMessages,
  GoogleTranslateService,
  JwtAuthGuard,
  StatusCodeEnum,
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
        { name: AppointmentType.name, schema: AppointmentTypesSchema },
      ]),
    ],
  controllers: [AppointmentTypeController],
  providers: [AppointmentTypeService,AppLogger,JwtAuthGuard],
  exports: [AppointmentTypeService,AppLogger,JwtAuthGuard],
})
export class AppointmentTypeModule {}
