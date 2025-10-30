import { Module } from '@nestjs/common';
import { DatabaseModule } from './db/database.module';
import { AppLogger } from './logger/logger.service';
import { CustomJwtService } from './utils/jwt.util';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { CommonConfigModule } from './config/config.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';
import { Common, ErrorMessages, StatusCodeEnum } from './enums';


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
  ],
  providers: [AppLogger, CustomJwtService, JwtService],
  exports: [DatabaseModule, AppLogger, JwtModule, JwtService],
})
export class CommonModule { }
