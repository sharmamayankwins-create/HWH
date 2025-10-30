import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import AWS from 'aws-sdk';
import path from 'path';
import { readFileSync } from 'fs';
import * as nodemailer from 'nodemailer';
import * as ejs from 'ejs';
import { Common, CompanyAddress, ErrorMessages, SocialMediaLinks, StatusCodeEnum } from '../enums';
import { RpcException } from '@nestjs/microservices';
import { LoggerService } from '../logger/logger.service';

@Injectable()
export class EmailService {
  private ses: AWS.SES;
  private transporter: nodemailer.Transporter;
  private logger = new LoggerService();

  constructor(private readonly configService: ConfigService) {
    this.ses = new AWS.SES({
      region: this.configService.get<string>('AWS_REGION'),
    });

    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('MAIL_HOST'),
      port: Number(this.configService.get<string>('MAIL_PORT')) || 587,
      secure: false,
      auth: {
        user: this.configService.get<string>('MAIL_USER'),
        pass: this.configService.get<string>('MAIL_PASS'),
      },
      tls: {
        rejectUnauthorized: false,
      },
    });
    this.transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST ,
      port: Number(process.env.MAIL_PORT) || 587, // SMTP port (587 for TLS, 465 for SSL, or 25 for non-secure)
      secure: false,
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS
      },
      tls: {
        rejectUnauthorized: false, // Try disabling strict SSL verification
      },
    });
  }

  public async sendMailTemplate(data: any, subject: string, template: string) {
    try {
      let headerBodyHtml = '';
      let footerHtml = '';

      const headerBodyContent = await this.getTemplateContent(template);
      const footerContent = await this.getTemplateContent('footer');

      const emailData = {
        ...data,
        mediaUrl: this.configService.get<string>('MEDIA_URL'),
        loginUrl: this.configService.get<string>('LOGIN_URL'),
        company_name: data?.company_name || this.configService.get<string>('COMPANY_NAME'),
      };

      const footerData = {
        company_name: data?.company_name || this.configService.get<string>('COMPANY_NAME'),
        companyAddress: CompanyAddress,
        mediaUrl: this.configService.get<string>('MEDIA_URL'),
        loginUrl: this.configService.get<string>('LOGIN_URL'),
        socialMediaLinks: SocialMediaLinks,
      };

      headerBodyHtml = ejs.render(headerBodyContent, emailData);
      footerHtml = ejs.render(footerContent, footerData);
      const fullEmailTemplate = `${headerBodyHtml}\n${footerHtml}`;

      const mailUser = this.configService.get<string>('MAIL_USER');
      if (!mailUser) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].MAIL_USER_NOT_CONFIGURED,
        });
      }

      if (this.configService.get<string>('NODE_ENV') === 'production') {
      const params = {
        Source: `"Happy Whole Human" <${mailUser}>`,
        Destination: {
        ToAddresses: Array.isArray(data.email)
          ? data.email
          : data.email.split(',').map((e: string) => e.trim()),
        },
        Message: {
          Subject: { Data: subject },
          Body: { Html: { Data: fullEmailTemplate } },
        },
      };
      const sendEmail = await this.ses.sendEmail(params).promise();
      return sendEmail;
  
      }else {
        const sendEmail = await this.transporter.sendMail({
          from: `"Happy Whole Human" <${mailUser}>`,
          to: data.email,
          subject,
          html: fullEmailTemplate,
        });
        return sendEmail;
      }

   
    } catch (error) {
       console.log(error);
      this.logger.error('Error sending email', error);
      throw error;
      //  return null
    }
  }

  async getTemplateContent(templateName: string): Promise<string> {
    const templatePath = await this.getTemplatePath(templateName);
    const fullPath = path.join(
      process.cwd(),
      'libs',
      'common',
      'src',
      'email',
      'templates',
      templatePath,
    );
    return readFileSync(fullPath, 'utf-8');
  }

  private getTemplatePath(templateName: string): string {
    const templatePaths = {
      register: 'register.ejs',
      welcome: 'welcome.ejs',
      remove: 'remove.ejs',
      active: 'accountActivated.ejs',
      deactive: 'accountDeactivated.ejs',
      informCoach: 'informCoach.ejs',
      forgotPassword: 'forgotPassword.ejs',
      resetPassword: 'resetPassword.ejs',
      coachAssigned: 'coachAssigned.ejs',
      clientAssigned: 'clientAssigned.ejs',
      newUserAssessmentPurchased: 'newUserAssessmentPurchased.ejs',
      existingUserAssessmentPurchased: 'existingUserAssessmentPurchased.ejs',
      assessmentCompleted: 'assessmentCompleted.ejs',
      assessmentInvitation: 'assessmentInvitation.ejs',
      bookAppointment: 'bookAppointment.ejs',
      cancelAppointment: 'cancelAppointment.ejs',
      completeAppointment: 'completeAppointment.ejs',
      issueRaised: 'issueRaised.ejs',
      issueClosed: 'IssueClosed.ejs',
      supportTickeMessage: 'supportTickeMessage.ejs',
      teamAssessmentInvitation: 'teamAssessmentInvitation.ejs',
      assessmentInstruction: 'assessmentInstruction.ejs',
      sharedAssessmentInvitation:'sharedAssessmentInvitation.ejs',
      bookTeamAppointment: 'bookTeamAppointment.ejs',
      footer: 'partial/footer.ejs',
      shareAssessmentSelfInvitation:'shareAssessmentSelfInvitation.ejs',
      subcoachAssignedToTeam:'subcoachAssignedToTeam.ejs',
    };
    return templatePaths[templateName];
  }
}
