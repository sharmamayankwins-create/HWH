import { Controller, UseGuards, UsePipes } from '@nestjs/common';
import { GlobalCodeService } from './globalcode.service';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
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
import {
  createGlobalCodeSchema,
  deleteGlobalCodeSchema,
  getGlobalCodeCategorySchema,
  getGlobalCodesSchema,
  updateGlobalCodeSchema
} from './validations/globalcode.validation';
import {
  CreateGlobalCodeDto,
  DeleteGlobalCodeDto,
  GetGlobalCodeCategoryDto,
  GetGlobalCodesDto,
  UpdateGlobalCodeDto,
} from './dto/globalcode.dto';

@Controller('globalcode')
export class GlobalcodeController {
  constructor(private readonly globalCodeService: GlobalCodeService) {}

  /**
   * @description Function to get global userTypes need to registere user
   * @returns
   */
 @MessagePattern('get-user-types')
  async getUserTypes() {
    const langCode = Common.DEFAULT_LANG
    const globalCodes = await this.globalCodeService.getUserTypes();
    return sendResponse(
      true,
      ResponseMessages[langCode]?.GLOBAL_CODES_LIST,
      globalCodes,
    );
  }

  /**
   * @description Function to get global categories
   * @returns
   */
  @UseGuards(JwtAuthGuard, RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH,Roles.CLIENT)  
  @MessagePattern('get-global-categories')
  @UsePipes(new JoiValidationPipe(getGlobalCodeCategorySchema))
  async getGlobalCategories(@Payload() getGlobalCodeCategoryDto : GetGlobalCodeCategoryDto, @Ctx() context: IContext) {
    const langCode = context?.user.langCode;
    const categories = await this.globalCodeService.getGlobalCategories(getGlobalCodeCategoryDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.GLOBAL_CODES_CATEGORIES_LIST,
      categories,
    );
  }

 
  /**
   * @description Function to get global codes
   * @param getGlobalCodesDto
   * @returns
   */
  @UseGuards(JwtAuthGuard, RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH,Roles.CLIENT)  
  @MessagePattern('get-global-codes')
  @UsePipes(new JoiValidationPipe(getGlobalCodesSchema))
  async findAll(@Payload() getGlobalCodesDto: GetGlobalCodesDto , @Pagination() pagination: PaginationParams, @Ctx() context: IContext) {
    const langCode = context?.user.langCode;
    const globalCodes = await this.globalCodeService.getGlobalCodeList(getGlobalCodesDto, pagination, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.GLOBAL_CODES_LIST,
      globalCodes,
    );
  }


  /**
   * @description Function to create global code
   * @param createDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard, RoleGuard)
  @HasRoles(Roles.ADMIN)
  @MessagePattern('create-global-code')
  @UsePipes(new JoiValidationPipe(createGlobalCodeSchema))
  async createGlobalCode(@Payload() createGlobalCodeDTO: CreateGlobalCodeDto, @Ctx() context: IContext) {
    const langCode = context?.user.langCode;
    await this.globalCodeService.createGlobalCode(createGlobalCodeDTO, context?.user);
    return sendResponse(true, ResponseMessages[langCode]?.GLOBAL_CODE_CREATED);
  }

  /**
   * @description Function to update global code
   * @param updateDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard, RoleGuard)
  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-global-code')
  @UsePipes(new JoiValidationPipe(updateGlobalCodeSchema))
  async updateGlobalCode(@Payload() updateGlobalCodeDto: UpdateGlobalCodeDto, @Ctx() context: IContext) {
    const langCode = context?.user.langCode;
    await this.globalCodeService.updateGlobalCode(updateGlobalCodeDto, context?.user);
    return sendResponse(true, ResponseMessages[langCode]?.GLOBAL_CODE_UPDATED);
  }

  /**
   * @description Function to remove global code
   * @param removeDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard, RoleGuard)
  @HasRoles(Roles.ADMIN)
  @MessagePattern('delete-global-code')
  @UsePipes(new JoiValidationPipe(deleteGlobalCodeSchema))
  async remove(@Payload() deleteGlobalCodeDto: DeleteGlobalCodeDto, @Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;
    await this.globalCodeService.deleteGlobalCode(deleteGlobalCodeDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.GLOBAL_CODE_DELETED);
  }

}
