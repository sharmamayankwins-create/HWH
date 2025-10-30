import { Controller, Body, UsePipes, UseGuards } from '@nestjs/common';
import { FaqService } from './faq.service';
import {
  CreateFaqDto,
  GetByIdDto,
  RemoveDto,
  SearchDto,
  UpdateFaqDto,
  UpdateStatusDto,
} from './dto/faq.dto';
import {
  Ctx,
  MessagePattern,
  Payload,
  RpcException,
} from '@nestjs/microservices';
import {
  Common,
  ErrorMessages,
  HasRoles,
  IContext,
  JoiValidationPipe,
  JwtAuthGuard,
  ResponseMessages,
  RoleGuard,
  Roles,
  sendResponse,
  StatusCodeEnum,
} from '@app/common';
import {
  createFaqSchema,
  getByIdSchema,
  removeFaqSchema,
  searchDtoSchema,
  updateFaqSchema,
  updateStatusSchema,
} from './validations/faq.validation';

@Controller('faq')
export class FaqController {
  constructor(private readonly faqService: FaqService) {}


   /**
   * @description Function to get all faq user can access it without the need to login
   * @returns
   */
   @MessagePattern('all-faq')
   async allFaq(
   ) {
    const langCode = Common.DEFAULT_LANG
     const data = await this.faqService.allFaq();
     return sendResponse(
       true,
       ResponseMessages[langCode]?.FETCH_FAQ_SUCCESS,
       data,
     );
   }
  
  /**
   * @description Function to create FAQ
   * @param createDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN)
  @MessagePattern('create-faq')
  @UsePipes(new JoiValidationPipe(createFaqSchema))
  async create(@Payload() createDto: CreateFaqDto, @Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;
    await this.faqService.create(createDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.FAQ_CREATED);
  }

  /**
   * @description Function to update faq
   * @param updateDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-faq')
  @UsePipes(new JoiValidationPipe(updateFaqSchema))
  async update(@Payload() updateDto: UpdateFaqDto, @Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;
    this.faqService.update(updateDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.FAQ_UPDATED);
  }

  /**
   * @description Function to remove faq
   * @param removeDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN)
  @MessagePattern('remove-faq')
  @UsePipes(new JoiValidationPipe(removeFaqSchema))
  async remove(@Payload() removeDto: RemoveDto, @Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;
    await this.faqService.remove(removeDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.FAQ_DELETED);
  }

  /**
   * @description Function to get faq
   * @param getDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('get-faq')
  @UsePipes(new JoiValidationPipe(getByIdSchema))
  async get(@Body() getDto: GetByIdDto, @Ctx() context: IContext) {
      const { user } = context;
      const langCode = user.langCode;
      const data = await this.faqService.getByAttribute({
        _id: getDto.id,
        isDeleted: false,
      });
      if (!data) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAQ_NOT_FOUND,
        });
      }
      return sendResponse(
        true,
        ResponseMessages[langCode]?.FETCH_FAQ_SUCCESS,
        data,
      );
  }

  /**
   * @description Function to get list of faq
   * @param searchDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('list-faq')
  @UsePipes(new JoiValidationPipe(searchDtoSchema))
  async listFaq(
    @Payload()
    searchDto: SearchDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    const data = await this.faqService.list(searchDto);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_FAQ_SUCCESS,
      data,
    );
  }

  /**
   * @description Function to update status of faq
   * @param param0
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-faq-status')
  @UsePipes(new JoiValidationPipe(updateStatusSchema))
  async toggleStatus(
    @Payload() updateStatusDto: UpdateStatusDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.faqService.update(updateStatusDto, user);
    return sendResponse(
      true,
      updateStatusDto.isActive
        ? ResponseMessages[langCode]?.FAQ_ACTIVATED
        : ResponseMessages[langCode]?.FAQ_DEACTIVATED,
    );
  }

 
}
