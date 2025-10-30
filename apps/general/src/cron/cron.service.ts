import { AppLogger, LogMessages } from '@app/common';
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ReportService } from 'apps/assessment/src/report/report.service';
import { AssessmentService } from 'apps/assessment/src/assessment.service';

@Injectable()
export class CronService {
      private readonly logger: AppLogger;
    constructor(
        private readonly reportService: ReportService,
         private readonly assessmentService: AssessmentService,
        private readonly loggerService: AppLogger,
    ){ 
        this.logger = this.loggerService.withContext(CronService.name);
    }

@Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleAggregateReportGeneration() {
    try{
    const generateReport = await this.reportService.createAggregateReportCron();
     this.logger.error(LogMessages?.CRON_SERVICE?.AGGREGATE_REPORT_CRON_EXECUTED, generateReport);
     console.log('Running cron job to check & generate aggregate report .Runs every day at midnight.');
    }catch(error){
        this.logger.error(LogMessages?.CRON_SERVICE?.AGGREGATE_REPORT_CRON_FAILED, error);
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async handleIndividualReminder() {
    try {
    const sendReminder = await this.assessmentService.sendAssessmentReminderToUser();
     this.logger.error(LogMessages?.CRON_SERVICE?.INDIVIDUAL_REPORT_CRON_EXECUTED,sendReminder);
    }catch( error ){
        this.logger.error(LogMessages?.CRON_SERVICE?.INDIVIDUAL_REPORT_CRON_FAILED, error);
    }
  }
}
