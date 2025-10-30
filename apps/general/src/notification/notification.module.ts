import { Module } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { NotificationController } from './notification.controller';
import {
  AppLogger,
  Common,
  CommonConfigModule,
  DatabaseModule,
  ErrorMessages,
  JwtAuthGuard,
  Notification,
  NotificationSchema,
  StatusCodeEnum,
} from '@app/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationGateway } from './notification.gateway';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';

@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    MongooseModule.forFeature([
      { name: Notification.name, schema: NotificationSchema },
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
  controllers: [NotificationController, NotificationGateway],
  providers: [NotificationService, NotificationGateway, JwtAuthGuard,AppLogger],
  exports: [NotificationService, JwtAuthGuard],
})
export class NotificationModule {}
