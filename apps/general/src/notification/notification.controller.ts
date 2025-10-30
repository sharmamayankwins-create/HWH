import { Controller, UseGuards, UsePipes } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import {
  Common,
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
  CreateNotificationDto,
  GetNotificationDto,
  SearchDto,
  ToggleStatusDto,
  UpdateStatusDto,
} from './dto/notification.dto';
import { getNotificationSchema } from './validation/notification.validation';

@Controller()
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  /**
   * Create Notification - Listens to the `create` event.
   * @param createNotificationDto - Create Notification DTO
   * @returns Success or Failure Response
   */
  @MessagePattern('send')
  async send(@Payload() createNotificationDto: CreateNotificationDto) {
    await this.notificationService.sendNotification(createNotificationDto);
    return sendResponse(
      true,
      ResponseMessages[Common.DEFAULT_LANG]?.NOTIFICATION_SEND_SUCCESS,
    );
  }

  /**
   * Get All Notifications for the Logged-in User
   * @param searchDto: SearchDto,
 - get all notification
   * @returns All Notifications for the User
   */
  @UseGuards(JwtAuthGuard, RoleGuard)
  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('get-all-notification')
  async getAllNotification(
    @Payload('body')
    searchDto: SearchDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.notificationService.listingNotification(
      searchDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.NOTIFICATION_FETCHED_ALL_SUCCESSFULLY,
      result,
    );
  }

  /**
   * Update Notification Status to Read
   * @param toggleStatusDto - DTO containing notificationId
   * @returns Updated Notification Status(active and inactive)
   */
  @UseGuards(JwtAuthGuard, RoleGuard)
  @HasRoles(Roles.ADMIN,Roles.COACH,Roles.CLIENT)
  @MessagePattern('toggle-status')
  async toggleStatus(
    @Payload('body') toggleStatusDto: ToggleStatusDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const { isRead } = toggleStatusDto;
    await this.notificationService.toggleStatus(toggleStatusDto,context?.user);
    return sendResponse(
      true,
      isRead
        ? ResponseMessages[langCode]?.NOTIFICATION_READ_SUCCESSFULLY
        : ResponseMessages[langCode]?.NOTIFICATION_UNREAD_SUCCESSFULLY,
    );
  }

  /**
   * Update Notification Status to Unread
   * @param updateStatusDto - DTO containing notificationId
   * @returns Updated Notification Status(read and unread)
   */
  @UseGuards(JwtAuthGuard, RoleGuard)
  @HasRoles(Roles.ADMIN,Roles.COACH,Roles.CLIENT)
  @MessagePattern('update-unread')
  async updateNotificationStatus(
    @Payload('body') updateStatusDto: UpdateStatusDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.notificationService.updateStatus(updateStatusDto,context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.NOTIFICATION_READ_SUCCESSFULLY,
    );
  }
  /**
   * Mark All Notifications as Read
   * @param context - Microservice Context
   * @returns Updated Notification Status(all unread to read)
   */
  @UseGuards(JwtAuthGuard, RoleGuard)
  @HasRoles(Roles.ADMIN,Roles.COACH,Roles.CLIENT) 
  @MessagePattern('mark-all-notification-read')
  async updateReadAll(
    @Ctx() context: IContext
  ) {
    const langCode = context?.user?.langCode;
    await this.notificationService.markAllRead(context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.NOTIFICATIONS_MARKED_AS_READ_SUCCESSFULLY,
    );
  }

  /**
   * Get a specific notification
   * @param data - DTO containing notificationId
   * @returns Success or Failure Response
   */
  @UseGuards(JwtAuthGuard, RoleGuard)
  @HasRoles(Roles.ADMIN,Roles.COACH,Roles.CLIENT) 
  @MessagePattern('get-specific-notification') //view Notification
  @UsePipes(new JoiValidationPipe(getNotificationSchema))
  async getNotification(
    @Payload() getNotificationDto: GetNotificationDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.notificationService.viewNotification(getNotificationDto,context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.NOTIFICATION_FETCHED_SUCCESS,
      result,
    );
  }

  /**
   * Get Unread Notifications for the Logged-in User
   * @param context - Microservice Context
   * @returns Unread Notifications for the User
   */
  @UseGuards(JwtAuthGuard, RoleGuard)
  @HasRoles(Roles.ADMIN,Roles.COACH,Roles.CLIENT) 
  @MessagePattern('get-unread-notification')
  async getUnreadNotification(@Ctx() context: IContext) {
    const langCode = context?.user.langCode;
    const result = await this.notificationService.getUnreadNotification(context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.NOTIFICATION_FETCHED_SUCCESS,
      result,
    );
  }
}
