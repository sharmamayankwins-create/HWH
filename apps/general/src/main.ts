import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { GeneralServiceModule } from './general.module';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
    const appContext = await NestFactory.createApplicationContext(GeneralServiceModule);
    const configService = appContext.get(ConfigService);
  
    const app = await NestFactory.createMicroservice<MicroserviceOptions>(
      GeneralServiceModule,
      {
        transport: Transport.REDIS,
        options: {
         host:configService.get<string>('REDIS_HOST') || 'localhost',
         port: configService.get<number>('REDIS_PORT') || 6379,
        },
      },
    );
  await app.listen();
  console.log('🚀 General Service is running...!!!!!!!!!!!!');
}
void bootstrap();
