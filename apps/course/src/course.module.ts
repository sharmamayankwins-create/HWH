import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { 
  Course, 
  CourseSchema,
  GoogleTranslateService, 
  S3Service, 
  AppLogger,
  DatabaseModule,
  CommonConfigModule,
  JwtAuthGuard,
  StatusCodeEnum,
  ErrorMessages,
  Common
} from '@app/common';
import { CourseController } from './course.controller';
import { CourseService } from './course.service';
import { LessonModule } from './lesson/lesson.module';
import { RpcException } from '@nestjs/microservices';
import { BundleModule } from './bundle/bundle.module';

@Module({
  imports: [
    DatabaseModule,
    CommonConfigModule,
    LessonModule,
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
      { name: Course.name, schema: CourseSchema },
    ]),
    BundleModule,
  ],
  controllers: [CourseController],
  providers: [CourseService, GoogleTranslateService, S3Service, AppLogger, JwtAuthGuard],
  exports: [CourseService],
})
export class CourseModule {}