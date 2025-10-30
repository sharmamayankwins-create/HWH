import { Controller, UseGuards, UsePipes } from '@nestjs/common';
import { CouponService } from './coupon.service';
import {
  CreateCouponDto,
  DeleteCouponDto,
  GetAvailableCouponsDto,
  GetCouponDto,
  SearchDto,
  UpdateCouponDto,
  UpdateCouponStatusDto,
} from './dto/coupon.dto';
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
import {
  createCoupon,
  deleteCoupon,
  getAvailableCoupons,
  getCoupon,
  updateCoupon,
  updateCouponStatus,
} from './validation/coupon.validation';

@Controller('coupon')
@UseGuards(JwtAuthGuard, RoleGuard)
export class CouponController {
  constructor(private readonly couponService: CouponService) {}

  // Fetches a paginated and filtered list of coupons.
  @HasRoles(Roles.ADMIN)
  @MessagePattern('listing-coupon')
  async listCoupon(
    @Payload('body')
    searchDto: SearchDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const coupon = await this.couponService.listing(searchDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_COUPON_SUCCESS,
      coupon,
    );
  }
  
  // Create a new coupon.
  @HasRoles(Roles.ADMIN)
  @MessagePattern('create-coupon')
  @UsePipes(new JoiValidationPipe(createCoupon))
  async create(
    @Payload() createCouponDto: CreateCouponDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.couponService.create(createCouponDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.COUPON_CREATED,
    );
  }

  // Update an existing coupon.
  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-coupon')
  @UsePipes(new JoiValidationPipe(updateCoupon))
  async update(
    @Payload() updateCouponDto: UpdateCouponDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.couponService.update(updateCouponDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.COUPON_UPDATED,
    );
  }

  // Delete a coupon.
  // The coupon ID is passed in the DTO.
  @HasRoles(Roles.ADMIN)
  @MessagePattern('delete-coupon')
  @UsePipes(new JoiValidationPipe(deleteCoupon))
  async delete(
    @Payload() deleteCouponDto: DeleteCouponDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.couponService.delete(deleteCouponDto,context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.COUPON_DELETED,
    );
  }

  // Fetch a specific coupon by ID.
  @HasRoles(Roles.ADMIN)
  @MessagePattern('get-specific-coupon')
  @UsePipes(new JoiValidationPipe(getCoupon))
  async getSpecificCoupon(
    @Payload() getCouponDto: GetCouponDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const coupon = await this.couponService.getCouponById(getCouponDto,context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_COUPON_SUCCESS,
      coupon,
    );
  }

  // Update the status of a coupon (active/inactive).
  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-coupon-status')
  @UsePipes(new JoiValidationPipe(updateCouponStatus))
  async toggleStatus(
    @Payload() updateCouponStatusDto: UpdateCouponStatusDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const { isActive } = updateCouponStatusDto;
    await this.couponService.updateStatus(updateCouponStatusDto, context?.user);
    return sendResponse(
      true,
      isActive
        ? ResponseMessages[langCode]?.COUPON_ACTIVATED
        : ResponseMessages[langCode]?.COUPON_DEACTIVATED,
    );
  }

  /**
   * @description Get available coupons for a specific user.
   * @param getAvailableCouponsDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('get-available-coupons')
  @UsePipes(new JoiValidationPipe(getAvailableCoupons))
  async getAvailableCoupons(
    @Payload() getAvailableCouponsDto: GetAvailableCouponsDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const {langCode} = context?.user;
    const coupons = await this.couponService.getAvailableCoupons(
      getAvailableCouponsDto,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_COUPON_SUCCESS,
      coupons,
    );
  }
}
