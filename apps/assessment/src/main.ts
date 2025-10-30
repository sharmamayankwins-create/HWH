import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AssessmentModule } from './assessment.module';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const appContext = await NestFactory.createApplicationContext(AssessmentModule);
  const configService = appContext.get(ConfigService);

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AssessmentModule,
    {
      transport: Transport.REDIS,
      options: {
       host:configService.get<string>('REDIS_HOST') || 'localhost',
        port: configService.get<number>('REDIS_PORT') || 6379,
      },
    },
  );
  await app.listen();
  console.log('🚀 Assessment Service is running...');
}
void bootstrap();

 