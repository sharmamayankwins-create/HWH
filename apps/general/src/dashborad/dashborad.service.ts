import { Injectable } from '@nestjs/common';
import {
  AppLogger,
  ILoginUserData,
  LogMessages,
  Roles,
} from '@app/common';
import { ClientsService } from 'apps/user/src/clients/clients.service';
import { AssessmentService } from 'apps/assessment/src/assessment.service';
import { PurchaseAssessmentService } from 'apps/assessment/src/purchase-assessment/purchase-assessment.service';
import { CoachService } from 'apps/user/src/coach/coach.service';
import { CouponService } from 'apps/general/src/coupon/coupon.service';
import { ReportService } from 'apps/assessment/src/report/report.service';
import { GetReportGraphDataDto, GetRevenueGraphDataDto } from './dto/dashborad.dto';
import { TeamService } from 'apps/user/src/teams/team.service';

@Injectable()
export class DashboradService {
  private readonly logger: AppLogger;
  constructor(
    private readonly clientService: ClientsService,
    private readonly assessmentService: AssessmentService,
    private readonly couponService: CouponService,
    private readonly purchaseAssessmentService: PurchaseAssessmentService,
    private readonly coachService: CoachService,
    private readonly reportService: ReportService, 
    private readonly teamService: TeamService, 
    private readonly loggerService: AppLogger,
  ) { 
    this.logger = this.loggerService.withContext(ClientsService.name);
   }

  /**
   * @description Function to get count of total user, coachs, assessments
   * @param loginUser
   * @returns
   */
  async getTotalCountsForDashboard(loginUser: ILoginUserData) {
    try {
      const { roleNames } = loginUser;
      const [
        totalClients,
        totalCoachs,
        totalAssessments,
        totalCoupon,
        totalPurchaseAssessment,
        totalReports,
        totalTeamCount
      ] = await Promise.all([
        this.clientService.getTotalClientCount(loginUser),
        this.coachService.getTotalCoachCount(loginUser),
        this.assessmentService.getTotalAssessmentsCount(loginUser),
        this.couponService.getTotalCouponCount(loginUser),
        this.purchaseAssessmentService.getPurchaseAssessmentCountAndTotalAmount(loginUser),
        this.reportService.getTotalReportCount(loginUser),
        this.teamService.getTotalTeamCount(loginUser), // Assuming teamService is defined elsewhere
      ]);

      if (roleNames.includes(Roles.ADMIN)) {
        return {
          totalClients,
          totalCoachs,
          totalAssessments,
          totalCoupon,
          totalTeamCount,
          totalPurchaseAssessment:{
            totalPurchased: totalPurchaseAssessment.totalPurchased},
        };
      }
      else if (roleNames.includes(Roles.COACH)) {
        // Return selective fields for coach
        return {
          totalClients: {
            myClients: totalClients.myClients
          },
          totalCoachs, // if you want to show total coaches count to coaches
          totalAssessments: {
            publishedAssessments: totalAssessments.publishedAssessments,
          },
          totalTeamCount,
           totalPurchaseAssessment:{
            totalPurchased: totalPurchaseAssessment.totalPurchased},
        };
      }
      else if (roleNames.includes(Roles.CLIENT)) {
        // Return only purchased assessments count
        return {
          totalPurchaseAssessment,
          totalReports
        };
      }

      // Default fallback if no role matches (optional)
      return {};
    } catch (error) {
      this.logger.error(LogMessages.DASHBOARD_SERVICE.FAILED_TO_GET_DASHBOARD_DATA, error);
      throw error;
    }
  }

  /**
   * @description API to get report graph data
   * @param loginUser
   * @returns
   */
  async getReportGraphData(getReportGraphDataDto:GetReportGraphDataDto, loginUser: ILoginUserData) {
    try {
      return await this.reportService.getReportGraphData(getReportGraphDataDto, loginUser);
    } catch (error) {
      this.logger.error(LogMessages.DASHBOARD_SERVICE.FAILED_TO_GET_REPORT_GRAPH_DATA, error);
      throw error;
    }
  }
  /**
   * @description API to get revenue graph data
   * @param loginUser
   * @returns
   */
  async getRevenueGraphData(getRevenueGraphDataDto:GetRevenueGraphDataDto, loginUser: ILoginUserData) {
    try {
      return await this.purchaseAssessmentService.getRevenueGraphData(getRevenueGraphDataDto, loginUser);
    } catch (error) {
      this.logger.error(LogMessages.DASHBOARD_SERVICE.FAILED_TO_GET_REVENUE_GRAPH_DATA, error);
      throw error;
    }
  }


}
