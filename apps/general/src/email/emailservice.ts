// email.queue.service.ts
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { Injectable, Logger } from '@nestjs/common';
import { EmailEnums, EmailTemplates } from '@app/common';

@Injectable()
export class EmailQueueService {
  private readonly logger = new Logger(EmailQueueService.name);

  constructor(@InjectQueue('email') private readonly emailQueue: Queue) {}

  async addToQueue(
    template: EmailTemplates,
    data: any,
    to: string,
    emailType:string
  ): Promise<any> {
    try {
      this.logger.log(`Adding email to queue: ${JSON.stringify({ template, to })}`);
      await this.emailQueue.add('send-email', {
        template,
        data,
        to,
        emailType:emailType || EmailEnums.WELCOME, 
      });
      this.logger.log(`Email queued successfully for ${to}`);
      return { success: true};
    } catch (error) {
      this.logger.error(`Failed to add email to queue for ${to}`, error.stack || error);
      throw error; 
    }
  }
}
