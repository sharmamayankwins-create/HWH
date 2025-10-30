import { Controller, UsePipes, UseGuards } from '@nestjs/common';
import { CoBrandingService } from './co-branding.service';
import { AddAndUpdateCoBrandingDto } from './dto/co-branding.dto';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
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
import { addAndUpdateSchema } from './validation/co-branding.validation';

@Controller('co-branding')
@UseGuards(JwtAuthGuard, RoleGuard)
export class CoBrandingController {
  constructor(private readonly coBrandingService: CoBrandingService) {}

  /**
   * Handles the creation or update of co-branding information.
   * @param addAndUpdateCoBrandingDto - Payload containing co-branding details.
   * @param context - The request context, includes user information.
   * @returns A response object with success status, message, and the co-branding data.
   */
  @HasRoles(Roles.COACH)
  @MessagePattern('add-update-branding')
  @UsePipes(new JoiValidationPipe(addAndUpdateSchema))
  async create(
    @Payload('body') addAndUpdateCoBrandingDto: AddAndUpdateCoBrandingDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;

    const { coBranding, isUpdate } =
      await this.coBrandingService.addAndUpdateBranding(
        addAndUpdateCoBrandingDto,
        context?.user,
      );

    const message = isUpdate
      ? ResponseMessages[langCode]?.CO_BRANDING_COMPANY_UPDATED
      : ResponseMessages[langCode]?.CO_BRANDING_COMPANY_CREATED;

    return sendResponse(true, message, coBranding);
  }

  /**
   * Retrieves the co-branding details for the logged-in COACH user.
   * @param context - The request context containing the logged-in user info.
   * @returns A response object with success status, message, and branding details.
   */
  @HasRoles(Roles.COACH, Roles.CLIENT)
  @MessagePattern('get-branding')
  async getSpecificBrand(@Ctx() context: IContext) {
    const langCode = context?.user?.langCode;
    const coBrand = await this.coBrandingService.getCoBranding(context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.CO_BRANDING_COMPANY_FETCHED_SUCCESS,
      coBrand,
    );
  }
}
