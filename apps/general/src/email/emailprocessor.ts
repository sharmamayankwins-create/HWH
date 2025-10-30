import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { Injectable } from '@nestjs/common';
import { AppLogger, EmailService } from '@app/common';
import { EmailTemplates, EmailEnums } from '@app/common';

@Processor('email')
export class EmailProcessor {
    private readonly logger: AppLogger;;
  constructor(
    private readonly emailService: EmailService,
    private readonly loggerService: AppLogger,
    ) {
      this.logger = this.loggerService.withContext(EmailProcessor.name);
    }

  @Process('send-email')
  async handleSendEmail(job: Job) {
    const { template, data, to, emailType } = job.data;
    try {
      await this.emailService.sendMailTemplate(data, emailType, template);
      this.logger.log(`Email sent successfully to ${to}`);
    } catch (error) {
      this.logger.error(`Failed to send email to ${to}: ${error.message}`, error.stack);
    }
  }
}
