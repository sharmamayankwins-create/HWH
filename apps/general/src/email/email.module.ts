// email.module.ts
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { EmailQueueService } from './emailservice';
import { EmailProcessor } from './emailprocessor';
import { EmailService } from '@app/common';
import { LoggerModule } from 'libs/common/src/logger/logger.module';

@Module({
  imports: [BullModule.registerQueue({ name: 'email' }), LoggerModule],
  providers: [EmailQueueService, EmailProcessor, EmailService],
  exports: [EmailQueueService],
})
export class EmailModule {}
