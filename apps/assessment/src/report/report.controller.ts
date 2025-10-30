import { Controller, UseGuards, UsePipes } from '@nestjs/common';
import { ReportService } from './report.service';
import { AggregateReportDetailDto, IndividualReportDetailDto, ReportListDto } from './dto/report.dto';
import {
  Common,
  HasRoles,
  IContext,
  JoiValidationPipe,
  JwtAuthGuard,
  Pagination,
  PaginationParams,
  ResponseMessages,
  RoleGuard,
  Roles,
  sendResponse,
} from '@app/common';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import { aggregateReportDetail, generateIndvReport, reportList } from './validations/report.validation';

@Controller('report')
@UseGuards(JwtAuthGuard, RoleGuard)
export class ReportContoller {
  constructor(private readonly reportService: ReportService) {}

  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('report-list')
  @UsePipes(new JoiValidationPipe(reportList))
  async create(@Payload() data: ReportListDto, @Pagination() pagination :PaginationParams, @Ctx() context: IContext) {
    const { user } = context;
    const langCode = user?.langCode;
    const result = await this.reportService.getReportList(data,pagination, user);
    return sendResponse(true, ResponseMessages[langCode]?.REPORT_LIST_FETCHED, result);
  }

  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('aggregate-report-list')
  @UsePipes(new JoiValidationPipe(reportList))
  async generateAggregateReport(@Payload() reportListDto: ReportListDto,  @Pagination() pagination :PaginationParams, @Ctx() context: IContext) {
    const langCode = context?.user?.langCode;
    const result = await this.reportService.getAggregateReportList(reportListDto,pagination, context.user);
    return sendResponse(true, ResponseMessages[langCode]?.REPORT_LIST_FETCHED, result);
  }

  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('report-detail')
  @UsePipes(new JoiValidationPipe(aggregateReportDetail))
  async getReportDetail(@Payload() reprotDetailDto: AggregateReportDetailDto,@Pagination() pagination :PaginationParams, @Ctx() context: IContext) {
    const { langCode } = context.user;
    const result = await this.reportService.getReportDetail(reprotDetailDto, pagination);
    return sendResponse(true, ResponseMessages[langCode]?.REPORT_DETAIL_FETCHED, result);
  }

  /*This api is used to generate the aggregate report manually , when the cron job is not working or for any other reason.*/
  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('generate-aggregate-report')
  @UsePipes(new JoiValidationPipe(aggregateReportDetail))
  async generateAggregateReportManually(@Payload() aggregateReportDto: AggregateReportDetailDto,@Ctx() context: IContext) {
    const result = await this.reportService.generateAggregateReportManually(aggregateReportDto, context.user);
    return sendResponse(true, ResponseMessages[Common.DEFAULT_LANG]?.REPORT_GENERATED_SUCCESS, result);
  }
  /*This api is used to generate the individual  report manually ,for migrated users or if by any reason report is not generated automatically*/
  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('generate-individual-report')
  @UsePipes(new JoiValidationPipe(generateIndvReport))
  async generateIndividualReportManually(@Payload() indvReportDto: IndividualReportDetailDto,@Ctx() context: IContext) {
    const result = await this.reportService.generateIndividualReportManually(indvReportDto, context.user);
    return sendResponse(true, ResponseMessages[Common.DEFAULT_LANG]?.REPORT_GENERATED_SUCCESS, result);
  }

 // TESTING ONLY: This method is for testing the Cron job function manually
 @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('aggregate-report-cron')
  async createAggregateReportCron() {
    const result = await this.reportService.createAggregateReportCron();
    return sendResponse(true, ResponseMessages[Common.DEFAULT_LANG]?.REPORT_FILE_CREATED_SUCCESS, result);
  }

  /*******************Generate report ****************/
  @HasRoles(Roles.ADMIN,Roles.CLIENT, Roles.COACH)
  @MessagePattern('generate-360-report')
  async generateReportOf360DegreeAssesment(
    @Payload('body') data: any,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.reportService.generate360DegreeReport(
      data,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[Common.DEFAULT_LANG]?.REPORT_GENERATED_SUCCESS,
      result,
    );
  }
}
