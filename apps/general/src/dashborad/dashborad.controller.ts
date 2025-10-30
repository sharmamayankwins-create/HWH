import { Controller, UseGuards, UsePipes } from '@nestjs/common';
import { DashboradService } from './dashborad.service';
import {
  HasRoles,
  IContext,
  JoiValidationPipe,
  JwtAuthGuard,
  ResponseMessages,
  RoleGuard,
  Roles,
  sendResponse,
} from '@app/common';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import { getReportGraphData, getRevenueGraphData } from './validation/dashboard.validation';
import { GetReportGraphDataDto, GetRevenueGraphDataDto } from './dto/dashborad.dto';

@Controller('dashborad')
@UseGuards(JwtAuthGuard, RoleGuard)
export class DashboradController {
  constructor(private readonly dashboradService: DashboradService) {}

  /**
   * @description Function to get count of total user, coachs, assessments
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)  
  @MessagePattern('get-dashboard-total')
  async getTotalCountsForDashboard(@Ctx() context: IContext) {
    const { langCode } = context.user;
    const data = await this.dashboradService.getTotalCountsForDashboard(context.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.GET_DASHBOARD_COUNTS_SUCCESS,
      data,
    );
  }

  /**
   * @description Function to get the report graph data
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.COACH,Roles.CLIENT)  
  @MessagePattern('get-report-graph-data')
  @UsePipes(new JoiValidationPipe(getReportGraphData))
  async getReportGraphData(@Payload() getReportGraphDataDto:GetReportGraphDataDto, @Ctx() context: IContext) {
    const { langCode } = context.user;
    const data = await this.dashboradService.getReportGraphData(getReportGraphDataDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.GET_DASHBOARD_COUNTS_SUCCESS,
      data,
    );
  }

  /**
   * @description Function to get the report graph data
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN) 
  @MessagePattern('get-revenue-graph-data')
  @UsePipes(new JoiValidationPipe(getRevenueGraphData))
  async getRevenueGraphData(@Payload() getRevenueGraphDataDto:GetRevenueGraphDataDto, @Ctx() context: IContext) {
    const { langCode } = context.user;
    const data = await this.dashboradService.getRevenueGraphData(getRevenueGraphDataDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.GET_DASHBOARD_COUNTS_SUCCESS,
      data,
    );
  }

}
