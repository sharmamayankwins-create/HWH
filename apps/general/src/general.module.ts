import { Module } from '@nestjs/common';
import { ClientsModule, RpcException, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { GlobalCodeModule } from './globalcode/globalcode.module';
import { UploadModule } from './upload/upload.module';
import { CoBranding, CoBrandingSchema, Common, CommonConfigModule, EmailService, ErrorMessages, S3Service, StatusCodeEnum } from '@app/common';
import { NotificationModule } from './notification/notification.module';
import { CouponModule } from './coupon/coupon.module';
import { FaqModule } from './faq/faq.module';
import { SupportTicketModule } from './support-ticket/support-ticket.module';
import { DashboardModule } from './dashborad/dashborad.module';
import { CoBrandingService } from 'apps/user/src/coach/co-branding/co-branding.service';
import { MongooseModule } from '@nestjs/mongoose';
import { ScheduleModule } from '@nestjs/schedule';
import { CronModule} from './cron/cron.module'
import { JwtModule } from '@nestjs/jwt';
import { EmailModule } from './email/email.module';
import { BullModule } from '@nestjs/bull';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    CommonConfigModule,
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
    UploadModule,
    NotificationModule,
    CouponModule,
    FaqModule,
    CronModule,
    MongooseModule.forFeature([
        { name: CoBranding.name, schema: CoBrandingSchema },
    ]),
    ClientsModule.registerAsync([
      {
        name: 'GENERAL_SERVICE',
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
    GlobalCodeModule,
    EmailModule,
    SupportTicketModule,
    DashboardModule,
  ],
  exports: [
    UploadModule,
    NotificationModule,
    CouponModule,
    FaqModule,
    SupportTicketModule,
    EmailModule
  ],
  providers: [S3Service, NotificationModule, CoBrandingService, EmailService],
})
export class GeneralServiceModule {}
