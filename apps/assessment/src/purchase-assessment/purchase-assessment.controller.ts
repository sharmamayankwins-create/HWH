import { Controller, UseGuards, UsePipes } from '@nestjs/common';
import { PurchaseAssessmentService } from './purchase-assessment.service';
import {
  GetTotalsDto,
  PurchaseAssessmentDto,
  SearchDto,
} from './dto/purchase-assessment.dto';
import {
  getLanguageCode,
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
import {
  getTotalsSchema,
  purchaseAssessmentSchema,
  searchDtoSchema,
} from './validations/purchase-assessment.validation';

@Controller('purchase-assessment')
@UseGuards(JwtAuthGuard, RoleGuard)
export class PurchaseAssessmentController {
  constructor(
    private readonly purchaseAssessmentService: PurchaseAssessmentService,
  ) {}

  @HasRoles(Roles.ADMIN,Roles.CLIENT,Roles.COACH)
  @MessagePattern('get-totals')
  @UsePipes(new JoiValidationPipe(getTotalsSchema))
  async create(
    @Payload() getTotalsDto: GetTotalsDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    const data = await this.purchaseAssessmentService.getTotals(
      getTotalsDto,
      user,
    );
    let message = ResponseMessages[langCode].CALCULATIONS_SUCCESS;
    if (data?.couponId) {
      message = ResponseMessages[langCode]?.COUPON_APPLIED_SUCCESSFULLY;
    }
    return sendResponse(true, message, data);
  }

  /**
   * @description Function to purchase assessment
   * @param purchaseAssessmentDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.CLIENT,Roles.COACH)
  @MessagePattern('purchase-assessment')
  @UsePipes(new JoiValidationPipe(purchaseAssessmentSchema))
  async purchaseAssessment(
    @Payload() purchaseAssessmentDto: PurchaseAssessmentDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.purchaseAssessmentService.purchaseAssessment(
      purchaseAssessmentDto,
      user,
    );
    return sendResponse(true, ResponseMessages[langCode]?.ASSESSMENT_PURCHASED);
  }

  /**
   * @description Function to get payment history
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.CLIENT,Roles.COACH)
  @MessagePattern('get-payment-history')
  @UsePipes(new JoiValidationPipe(searchDtoSchema))
  async getPaymentHistoryList(
    @Payload('body') searchDto: SearchDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = await getLanguageCode(user);
    const coachs = await this.purchaseAssessmentService.getPaymentHistoryList(
      searchDto,
      user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.PAYMENT_HISTORY_SUCCESS,
      coachs,
    );
  }
}
