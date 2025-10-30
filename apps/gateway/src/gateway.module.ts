import { forwardRef, Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ProxyController } from './gateway.controller';
import { AppController } from './app.controller';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from 'apps/auth/src/auth.module';
import { GoogleCalendarService } from '@app/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { UserModule } from 'apps/user/src/user.module';
@Module({
  imports: [
    ConfigModule.forRoot(),
    ClientsModule.registerAsync([
      {
        name: 'AUTH_SERVICE',
        useFactory: (configService: ConfigService) => ({
          transport: Transport.REDIS,
          options: {
           host:configService.get<string>('REDIS_HOST') || 'localhost',
            port: configService.get<number>('REDIS_PORT') || 6379,
            retryAttempts: 0,
            retryDelay: 0,
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'USER_SERVICE',
        useFactory: (configService: ConfigService) => ({
          transport: Transport.REDIS,
          options: {
           host:configService.get<string>('REDIS_HOST') || 'localhost',
            port: configService.get<number>('REDIS_PORT') || 6379,
            retryAttempts: 0,
            retryDelay: 0,
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'ASSESSMENT_SERVICE',
        useFactory: (configService: ConfigService) => ({
          transport: Transport.REDIS,
          options: {
           host:configService.get<string>('REDIS_HOST') || 'localhost',
            port: configService.get<number>('REDIS_PORT') || 6379,
            retryAttempts: 0,
            retryDelay: 0,
          },
        }),
        inject: [ConfigService],
      },
        {
        name: 'COURSE_SERVICE',
        useFactory: (configService: ConfigService) => ({
          transport: Transport.REDIS,
          options: {
           host:configService.get<string>('REDIS_HOST') || 'localhost',
            port: configService.get<number>('REDIS_PORT') || 6379,
            retryAttempts: 0,
            retryDelay: 0,
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'APPOINTMENT_SERVICE',
        useFactory: (configService: ConfigService) => ({
          transport: Transport.REDIS,
          options: {
           host:configService.get<string>('REDIS_HOST') || 'localhost',
            port: configService.get<number>('REDIS_PORT') || 6379,
            retryAttempts: 0,
            retryDelay: 0,
          },
        }),
        inject: [ConfigService],
      },
      {
        name: 'GENERAL_SERVICE',
        useFactory: (configService: ConfigService) => ({
          transport: Transport.REDIS,
          options: {
           host:configService.get<string>('REDIS_HOST') || 'localhost',
            port: configService.get<number>('REDIS_PORT') || 6379,
            retryAttempts: 0,
            retryDelay: 0,
          },
        }),
        inject: [ConfigService],
      },
    ]),
    forwardRef(() => AuthModule),
    forwardRef(() => UserModule), 
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'libs','common','src','public'),
      serveRoot: '/public',
}),
  ],
  controllers: [ProxyController, AppController],
  providers: [GoogleCalendarService],
})
export class ApiGatewayModule {}
