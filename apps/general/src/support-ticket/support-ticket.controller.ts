import { Controller, UsePipes, UseGuards } from '@nestjs/common';
import { SupportTicketService } from './support-ticket.service';
import {
  CreateSupportTicketDto,
  GetDto,
  RemoveDto,
  SearchDto,
  SendSupportMessageDto,
  UpdateSupportTicketDto,
} from './dto/support-ticket.dto';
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
import {
  CreateSupportTicketSchema,
  getSupportTicketSchema,
  removeSupportTicketSchema,
  searchDtoSchema,
  SendSupportMessageSchema,
  UpdateSupportTicketSchema,
} from './validations/support-ticket.validation';

@Controller('support-ticket')
@UseGuards(JwtAuthGuard, RoleGuard)
export class SupportTicketController {
  constructor(private readonly supportTicketService: SupportTicketService) {}

  /**
   * @description Function to create ticket
   * @param createDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.COACH,Roles.CLIENT)
  @MessagePattern('create-ticket')
  @UsePipes(new JoiValidationPipe(CreateSupportTicketSchema))
  async create(
    @Payload() createDto: CreateSupportTicketDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.supportTicketService.create(createDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.TICKET_CREATED);
  }

  /**
   * @description Function to update support ticket
   * @param id
   * @param updateSupportTicketDto
   * @returns
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-ticket')
  @UsePipes(new JoiValidationPipe(UpdateSupportTicketSchema))
  async update(
    @Payload() updateDto: UpdateSupportTicketDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.supportTicketService.update(updateDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.TICKET_UPDATED);
  }

  /**
   * @description Function to remove support ticket
   * @param removeDto

   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('remove-ticket')
  @UsePipes(new JoiValidationPipe(removeSupportTicketSchema))
  async remove(@Payload() removeDto: RemoveDto, @Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;
    await this.supportTicketService.remove(removeDto, user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.TICKET_DELETED_SUCCESS,
    );
  }

  /**
   * @description Function to get list of support ticket
   * @param searchDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('list-tickets')
  @UsePipes(new JoiValidationPipe(searchDtoSchema))
  async list(
    @Payload()
    searchDto: SearchDto, //contain pagination, sorting, and filtering parameters
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    const data = await this.supportTicketService.list(searchDto, user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_TICKET_SUCCESS,
      data,
    );
  }

  /**
   * @description Function to send support message
   * @param createDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('send-support-message')
  @UsePipes(new JoiValidationPipe(SendSupportMessageSchema))
  async sendSupportMessage(
    @Payload() createDto: SendSupportMessageDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.supportTicketService.sendSupportMessage(createDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.MESSAGE_SEND_SUCCESS);
  }

  /**
   * @description Function to get support ticket
   * @param getDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('get-support-ticket')
  @UsePipes(new JoiValidationPipe(getSupportTicketSchema))
  async getSupportTicket(@Payload() getDto: GetDto, @Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;
    const data = await this.supportTicketService.getSupportTicket(getDto, user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_TICKET_SUCCESS,
      data,
    );
  }

  /**
   * @description Function to close ticket
   * @param getDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('close-ticket')
  @UsePipes(new JoiValidationPipe(getSupportTicketSchema))
  async closeTicket(@Payload() getDto: GetDto, @Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;
    await this.supportTicketService.closeTicket(getDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.TICKET_STATUS_CLOSE);
  }
}
