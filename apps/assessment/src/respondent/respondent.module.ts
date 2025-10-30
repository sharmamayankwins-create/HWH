import { Module } from '@nestjs/common';
import {
  AppLogger,
  Common,
  CommonConfigModule,
  DatabaseModule,
  ErrorMessages,
  RespondentType,
  RespondentTypeSchema,
  StatusCodeEnum,
} from '@app/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';
import { RespondentController } from './respondent.controller';
import { RespondentService } from './respondent.service';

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
      { name: RespondentType.name, schema: RespondentTypeSchema },
    ]),
  ],
  controllers: [RespondentController],
  providers: [AppLogger, RespondentService],
})
export class RespondentModule {}
