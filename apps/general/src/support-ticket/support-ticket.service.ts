import { Injectable } from '@nestjs/common';
import {
  CreateSupportTicketDto,
  GetDto,
  RemoveDto,
  SearchDto,
  SendSupportMessageDto,
  UpdateSupportTicketDto,
} from './dto/support-ticket.dto';
import {
  ErrorMessages,
  ILoginUserData,
  StatusCodeEnum,
  SupportTicket,
  SupportTicketDocument,
  SupportTicketStatus,
  SupportMessage,
  SupportMessageDocument,
  Roles,
  NotificationType,
  IconType,
  EmailEnums,
  EmailTemplates,
  EmailService,
  S3Service,
  AppLogger,
  LogMessages,
} from '@app/common';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { RpcException } from '@nestjs/microservices';
import { GlobalCodeService } from '../globalcode/globalcode.service';
import { CreateNotificationDto } from '../notification/dto/notification.dto';
import { NotificationService } from '../notification/notification.service';
import { UserService } from 'apps/user/src/user.service';

@Injectable()
export class SupportTicketService {
  private readonly logger: AppLogger;
  constructor(
    @InjectModel(SupportTicket.name)
    private supportTicketModel: Model<SupportTicketDocument>,
    @InjectModel(SupportMessage.name)
    private supportMessageModel: Model<SupportMessageDocument>,
    private readonly globalCodeService: GlobalCodeService,
    private readonly notificationService: NotificationService,
    private readonly userService: UserService,
    private readonly emailService: EmailService,
    private readonly s3Service: S3Service,
    private readonly loggerService: AppLogger,
  ) {
      this.logger = this.loggerService.withContext(SupportTicketService.name);
    }

  /**
   * @description Function to create support ticket
   * @param createDto
   * @param loginUser
   * @returns
   */
  async create(createDto: CreateSupportTicketDto, loginUser: ILoginUserData) {
    try {
      const { userId } = loginUser;

      createDto.createdBy = new Types.ObjectId(userId);

      if (typeof createDto.priority === 'string') {
        createDto.priority = new Types.ObjectId(createDto.priority);
      }
      if (typeof createDto.ticketCategory === 'string') {
        createDto.ticketCategory = new Types.ObjectId(createDto.ticketCategory);
      }

      // Add this to handle images
      createDto.images = Array.isArray(createDto.images)
        ? createDto.images.map((img) => String(img))
        : [];

      const status = await this.globalCodeService.getGlobalCode(
        SupportTicketStatus.OPEN,
      );
      createDto.status = status?._id;

      // Now images will be included when saving
      const data = await new this.supportTicketModel(createDto).save();
      const ticketWithCategory = await this.globalCodeService.getByAttribute({
        _id: data.ticketCategory,
      });

      const messageDto: SendSupportMessageDto = {
        senderId: new Types.ObjectId(userId),
        ticketId:
          data && data._id && typeof data._id === 'string'
            ? new Types.ObjectId(data._id)
            : data && data._id && typeof data._id === 'object'
              ? data._id
              : undefined,
        message: createDto.message ?? '', // fallback to empty string if undefined
        images: createDto.images,
      };
      await new this.supportMessageModel(messageDto).save();
      let sentTo = '';
      let adminEmail = '';
      const adminRole = await this.userService.getRoleId(Roles.ADMIN);
      if (adminRole?._id) {
        const adminData = await this.userService.getByAttribute({
          companyId: new Types.ObjectId(loginUser.companyId),
          roles: adminRole._id,
        });
        sentTo = adminData?._id || null;
        adminEmail = adminData?.email || ''; // Capture admin's email
      }
      // Fetch company details for email
      let companyDetail: any = null;
      if (loginUser.companyId) {
        companyDetail = await this.userService.getCompanyById(
          loginUser.companyId.toString(),
        );
      }
      // Send notification to admin
      const notificationData: CreateNotificationDto = {
        sentBy: new Types.ObjectId(loginUser._id),
        sentTo: new Types.ObjectId(sentTo),
        notificationType: NotificationType.SUPPORT_TICKET,
        title: 'New Support ticket',
        description: `${loginUser.firstName} ${loginUser.lastName}(${loginUser.roleNames}) has created a new support ticket.`,
        icon: IconType.INFO,
      };
      this.notificationService.sendNotification(notificationData);

      // Send email to Admin
      const mailData = {
        user_name: `${loginUser?.firstName?.trim()} ${loginUser?.lastName?.trim()}`,
        user_email: `${loginUser.email}`,
        email: adminEmail,
        ticket_id: data?.ticketId,
        message: messageDto?.message,
        category: ticketWithCategory?.name,
        issue_description: createDto?.message,
        company_name: companyDetail?.companyName ?? process.env.COMPANY_NAME,
        street_address: companyDetail?.address?.streetAddress || '',
        city: companyDetail?.address?.city || '',
        state: companyDetail?.address?.state || '',
        zip_code: companyDetail?.address?.zipcode || '',
        country: companyDetail?.address?.country || '',
        phone: companyDetail?.primaryContact?.primaryMobileNumber || '',
        company_email: companyDetail?.primaryContact?.primaryEmail || '',
      };

      await this.emailService.sendMailTemplate(
        mailData,
        EmailEnums.ISSUE_RAISED,
        EmailTemplates.ISSUE_RAISED,
      );
      return data;
    } catch (error) {
      this.logger.error(LogMessages.SUPPORT_TICKET_SERVICE.FAILED_TO_CREATE_SUPPORT_TICKET, error);
      throw error;
    }
  }

  /**
   * @description Function to get by attribute
   * @param attributes
   * @returns
   */
  async getByAttribute(attributes: object): Promise<SupportTicket | null> {
    return this.supportTicketModel.findOne(attributes).exec();
  }

  /**
   * @description Function to update ticket
   * @param updateDto
   * @param loginUser
   * @returns
   */
  async update(updateDto: UpdateSupportTicketDto, loginUser: ILoginUserData) {
    try {
      const { langCode } = loginUser;
      const isExist: SupportTicket | null = await this.getByAttribute({
        _id: updateDto.id,
        isDeleted: false,
      });
      if (!isExist) {
        this.logger.log(LogMessages.SUPPORT_TICKET_SERVICE.SUPPORT_TICKET_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.TICKET_NOT_FOUND,
        });
      }
      if (typeof updateDto.priority === 'string') {
        updateDto.priority = new Types.ObjectId(updateDto.priority);
      }
      if (typeof updateDto.ticketCategory === 'string') {
        updateDto.ticketCategory = new Types.ObjectId(updateDto.ticketCategory);
      }

      // Add this to handle images
      updateDto.images = Array.isArray(updateDto.images)
        ? updateDto.images.map((img) => String(img))
        : [];
      const data = await this.supportTicketModel.findOneAndUpdate(
        { _id: updateDto.id },
        { $set: updateDto },
        { new: true },
      );

      if (!data) {
        this.logger.log(LogMessages.SUPPORT_TICKET_SERVICE.SUPPORT_TICKET_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.TICKET_NOT_FOUND,
          error: ErrorMessages[langCode]?.TICKET_NOT_FOUND,
        });
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.SUPPORT_TICKET_SERVICE.FAILED_TO_UPDATE_SUPPORT_TICKET, error);
      throw error;
    }
  }

  /**
   * @description Function to remove Support ticket
   * @param removeDto
   * @param loginUser
   * @returns
   */
  async remove(
    removeDto: RemoveDto,
    loginUser: ILoginUserData,
  ): Promise<SupportTicket | string> {
    try {
      const { langCode } = loginUser;

      const data = await this.supportTicketModel.findOneAndUpdate(
        { _id: removeDto.id, isDeleted: false },
        {
          $set: {
            isDeleted: true,
          },
        },
        { new: true },
      );

      if (!data) {
        this.logger.log(LogMessages.SUPPORT_TICKET_SERVICE.SUPPORT_TICKET_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.TICKET_NOT_FOUND,
          error: ErrorMessages[langCode]?.TICKET_NOT_FOUND,
        });
      }
      return data as SupportTicket;
    } catch (error) {
      this.logger.error(LogMessages.SUPPORT_TICKET_SERVICE.FAILED_TO_REMOVE_SUPPORT_TICKET, error);
      throw error;
    }
  }

  /**
   * @description Function to get list of support ticket
   * @param searchDto
   * @returns
   */
  async list(searchDto: SearchDto, loginUser: ILoginUserData) {
    try {
      const {
        page = 1,
        search,
        sortField = 'updatedAt',
        sortOrder = 'desc',
        limit = 10,
        ticketCategoryId,
        priorityId,
        statusId,
      } = searchDto;
      const { roleNames, _id } = loginUser;

      const skip = (page - 1) * limit;
      const sortDirection = sortOrder === 'asc' ? 1 : -1;

      const matchCondition: any = {
        isDeleted: false,
      };

      if (!roleNames.includes(Roles.ADMIN)) {
        matchCondition.createdBy = new Types.ObjectId(_id);
      }

      if (ticketCategoryId) {
        matchCondition.ticketCategory = new Types.ObjectId(ticketCategoryId);
      }
      if (priorityId) {
        matchCondition.priority = new Types.ObjectId(priorityId);
      }
      if (statusId) {
        matchCondition.status = new Types.ObjectId(statusId);
      }
      const commonPipeline: any[] = [
        { $match: matchCondition },
        {
          $lookup: {
            from: 'users',
            localField: 'createdBy',
            foreignField: '_id',
            as: 'userDetails',
          },
        },
        {
          $set: {
            firstName: {
              $ifNull: [{ $arrayElemAt: ['$userDetails.firstName', 0] }, null],
            },
            lastName: {
              $ifNull: [{ $arrayElemAt: ['$userDetails.lastName', 0] }, null],
            },
            userId: {
              $ifNull: [{ $arrayElemAt: ['$userDetails._id', 0] }, null],
            },
            profileImageUrl: {
              $ifNull: [
                { $arrayElemAt: ['$userDetails.profileImageUrl', 0] },
                null,
              ],
            },
          },
        },
        { $unwind: { path: '$userDetails', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'roles',
            localField: 'userDetails.roles',
            foreignField: '_id',
            as: 'roleDetails',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'status',
            foreignField: '_id',
            as: 'supportTicketStatus',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'priority',
            foreignField: '_id',
            as: 'supportTicketPriority',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'ticketCategory',
            foreignField: '_id',
            as: 'supportTicketCategory',
          },
        },
        {
          $set: {
            roleName: {
              $ifNull: [{ $arrayElemAt: ['$roleDetails.role', 0] }, null],
            },
            status: {
              $ifNull: [
                { $arrayElemAt: ['$supportTicketStatus._id', 0] },
                null,
              ],
            },
            statusName: {
              $ifNull: [
                { $arrayElemAt: ['$supportTicketStatus.name', 0] },
                null,
              ],
            },
            priority: {
              $ifNull: [
                { $arrayElemAt: ['$supportTicketPriority._id', 0] },
                null,
              ],
            },
            priorityName: {
              $ifNull: [
                { $arrayElemAt: ['$supportTicketPriority.name', 0] },
                null,
              ],
            },
            ticketCategory: {
              $ifNull: [
                { $arrayElemAt: ['$supportTicketCategory._id', 0] },
                null,
              ],
            },
            ticketCategoryName: {
              $ifNull: [
                { $arrayElemAt: ['$supportTicketCategory.name', 0] },
                null,
              ],
            },
            images: {
              $ifNull: [
                { $arrayElemAt: ['$supportTicketCategory.images', 0] },
                null,
              ],
            },
          },
        },
        {
          $project: {
            userDetails: 0,
            roleDetails: 0,
            supportTicketStatus: 0,
            supportTicketPriority: 0,
            supportTicketCategory: 0,
          },
        },
      ];

      // Add search filter AFTER lookup
      if (search) {
        commonPipeline.push({
          $match: {
            $or: [
              { title: { $regex: search, $options: 'i' } },
              { ticketId: { $regex: search, $options: 'i' } },
              { firstName: { $regex: search, $options: 'i' } },
              { lastName: { $regex: search, $options: 'i' } },
            ],
          },
        });
      }

      // Clone for count query
      const totalPipeline = [...commonPipeline, { $count: 'total' }];

      // Add sort and pagination for result query
      commonPipeline.push(
        {
          $set: {
            sortFieldLower: { $toLower: `$${sortField}` },
          },
        },
        {
          $sort: { sortFieldLower: sortDirection },
        },
        { $skip: skip },
        { $limit: limit },
      );

      const result = await this.supportTicketModel.aggregate(commonPipeline);
      const totalResult =
        await this.supportTicketModel.aggregate(totalPipeline);
      const total = totalResult.length > 0 ? totalResult[0].total : 0;

      //presigned url for image
      for (let i = 0; i < result.length; i++) {
        const image = result[i]?.profileImageUrl;
        if (image) {
          const presignedUrl = await this.s3Service.getPresignedUrl(image);
          result[i].profileImageUrl = presignedUrl;
        }

        if (image) {
          const presignedUrl = await this.s3Service.getPresignedUrl(image);
          result[i].images = presignedUrl;
        }
      }
      return { result, total, page, limit };
    } catch (error) {
      this.logger.error(LogMessages.SUPPORT_TICKET_SERVICE.FAILED_TO_LIST_SUPPORT_TICKET, error);
      throw error;
    }
  }

  /**
   * @description Function to send support message
   * @param createDto
   * @param loginUser
   * @returns
   */
  async sendSupportMessage(
    createDto: SendSupportMessageDto,
    loginUser: ILoginUserData,
  ) {
    try {
      const { langCode } = loginUser;
      const isExist: SupportTicket | null = await this.getByAttribute({
        _id: createDto.ticketId,
        isDeleted: false,
      });
      if (!isExist) {
        this.logger.log(LogMessages.SUPPORT_TICKET_SERVICE.SUPPORT_TICKET_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.TICKET_NOT_FOUND,
        });
      }
      const { userId, roleNames } = loginUser;
      createDto.senderId = new Types.ObjectId(userId);
      if (typeof createDto.ticketId === 'string') {
        createDto.ticketId = new Types.ObjectId(createDto.ticketId);
      }

      // Images is an array of strings if provided
      createDto.images = Array.isArray(createDto.images)
        ? createDto.images.map((img) => String(img))
        : [];

      const data = await new this.supportMessageModel(createDto).save();

      let sentTo: Types.ObjectId | null = null;
      let recipientUser: any = null;
      if (!roleNames.includes(Roles.ADMIN)) {
        const adminRole = await this.userService.getRoleId(Roles.ADMIN);
        if (adminRole?._id) {
          const adminData = await this.userService.getByAttribute({
            companyId: new Types.ObjectId(loginUser.companyId),
            roles: adminRole._id,
          });
          sentTo = adminData?._id || null;
          recipientUser = adminData;
        }
      } else {
        sentTo = isExist.createdBy;
        recipientUser = await this.userService.getByAttribute({
          _id: isExist.createdBy || null,
        });
      }

      //Notification
      if (sentTo) {
        const notificationData: CreateNotificationDto = {
          sentBy: new Types.ObjectId(loginUser._id),
          sentTo: new Types.ObjectId(sentTo),
          notificationType: NotificationType.SUPPORT_TICKET,
          title: 'New Support ticket message',
          description: `${loginUser.firstName} ${loginUser.lastName} (${loginUser.roleNames}) has sent a support ticket message.`,
          icon: IconType.INFO,
        };
        this.notificationService.sendNotification(notificationData);
      }

      // Fetch company details for email
      const companyDetail = await this.userService.getCompanyById(
        loginUser.companyId.toString(),
      );
      //Email data
      const ticketWithCategory = await this.globalCodeService.getByAttribute({
        _id: isExist?.ticketCategory,
      });

      const createdAt = new Date();
      const formattedDate = new Intl.DateTimeFormat('en-US', {
        year: '2-digit',
        month: '2-digit',
        day: '2-digit',
      }).format(createdAt);
      if(recipientUser!=null){
          const mailData = {
            user_name: loginUser ? `${(loginUser?.firstName?.trim() || '')} ${(loginUser?.lastName?.trim() || '')}` : '',
            user_eamil: loginUser.email,
            email: recipientUser.email,
            receiver_name: `${recipientUser.firstName || ''} ${recipientUser.lastName || ''}`,
            ticket_id: isExist?.ticketId || '',
            category: ticketWithCategory?.name || 'N/A',
            message_content: createDto.message || '',
            created_at: formattedDate, // MM/DD/YY format
            company_name: companyDetail?.companyName ?? process.env.COMPANY_NAME,
            street_address: companyDetail?.address?.streetAddress || '',
            city: companyDetail?.address?.city || '',
            state: companyDetail?.address?.state || '',
            zip_code: companyDetail?.address?.zipcode || '',
            country: companyDetail?.address?.country || '',
            phone: companyDetail?.primaryContact?.primaryMobileNumber || '',
            company_email: companyDetail?.primaryContact?.primaryEmail || '',
          };
          // Send email
          await this.emailService.sendMailTemplate(
            mailData,
            EmailEnums.SUPPORT_TICKET_MESSAGE,
            EmailTemplates.SUPPORT_TICKET_MESSAGE,
          );
      }
      return data;
    } catch (error) {
      this.logger.error(LogMessages.SUPPORT_TICKET_SERVICE.FAILED_TO_SEND_SUPPORT_MESSAGE, error);
      throw error;
    }
  }

  /**
   * @description Function to get support ticket
   * @param getDto
   * @param loginUser
   * @returns
   */

  async getSupportTicket(getDto: GetDto, loginUser: ILoginUserData) {
    try {
      const { id } = getDto;
      const { langCode } = loginUser;
      const matchCondition: any = {
        _id: new Types.ObjectId(id),
        isDeleted: false,
      };

      const pipeline: any[] = [
        { $match: matchCondition },
        {
          $lookup: {
            from: 'users',
            localField: 'createdBy',
            foreignField: '_id',
            as: 'userDetails',
          },
        },
        {
          $set: {
            firstName: {
              $ifNull: [{ $arrayElemAt: ['$userDetails.firstName', 0] }, null],
            },
            lastName: {
              $ifNull: [{ $arrayElemAt: ['$userDetails.lastName', 0] }, null],
            },
            email: {
              $ifNull: [{ $arrayElemAt: ['$userDetails.email', 0] }, null],
            },
          },
        },
        {
          $unwind: { path: '$userDetails', preserveNullAndEmptyArrays: true },
        },
        {
          $lookup: {
            from: 'roles',
            localField: 'userDetails.roles',
            foreignField: '_id',
            as: 'roleDetails',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'status',
            foreignField: '_id',
            as: 'supportTicketStatus',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'priority',
            foreignField: '_id',
            as: 'supportTicketPriority',
          },
        },
        {
          $lookup: {
            from: 'global_codes',
            localField: 'ticketCategory',
            foreignField: '_id',
            as: 'supportTicketCategory',
          },
        },
        {
          $lookup: {
            from: 'support_messages',
            let: { ticketId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ['$ticketId', '$$ticketId'] },
                },
              },
              {
                $lookup: {
                  from: 'users',
                  localField: 'senderId',
                  foreignField: '_id',
                  as: 'userDetails',
                },
              },
              {
                $addFields: {
                  firstName: {
                    $ifNull: [
                      { $arrayElemAt: ['$userDetails.firstName', 0] },
                      null,
                    ],
                  },
                  lastName: {
                    $ifNull: [
                      { $arrayElemAt: ['$userDetails.lastName', 0] },
                      null,
                    ],
                  },
                },
              },
              {
                $project: {
                  userDetails: 0,
                },
              },
            ],
            as: 'supportTicketMessages',
          },
        },
        {
          $set: {
            roleName: {
              $ifNull: [{ $arrayElemAt: ['$roleDetails.role', 0] }, null],
            },
            status: {
              $ifNull: [
                { $arrayElemAt: ['$supportTicketStatus._id', 0] },
                null,
              ],
            },
            statusName: {
              $ifNull: [
                { $arrayElemAt: ['$supportTicketStatus.name', 0] },
                null,
              ],
            },
            priority: {
              $ifNull: [
                { $arrayElemAt: ['$supportTicketPriority._id', 0] },
                null,
              ],
            },
            priorityName: {
              $ifNull: [
                { $arrayElemAt: ['$supportTicketPriority.name', 0] },
                null,
              ],
            },
            ticketCategory: {
              $ifNull: [
                { $arrayElemAt: ['$supportTicketCategory._id', 0] },
                null,
              ],
            },
            ticketCategoryName: {
              $ifNull: [
                { $arrayElemAt: ['$supportTicketCategory.name', 0] },
                null,
              ],
            },
          },
        },
        {
          $project: {
            userDetails: 0,
            roleDetails: 0,
            supportTicketStatus: 0,
            supportTicketPriority: 0,
            supportTicketCategory: 0,
          },
        },
      ];

      const [ticket] = await this.supportTicketModel.aggregate(pipeline);

      if (!ticket) {
        this.logger.log(LogMessages.SUPPORT_TICKET_SERVICE.SUPPORT_TICKET_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.TICKET_NOT_FOUND,
        });
      }

      // Process supportTicketMessages images
      const messages = ticket.supportTicketMessages ? [...ticket.supportTicketMessages] : [];
      for (let i = 0; i < messages.length; i++) {
        const images = messages[i].images as string[] | undefined;
        if (images && Array.isArray(images) && images.length > 0) {
          const presignedUrls: string[] = [];
          for (let j = 0; j < images.length; j++) {
            const presignedUrl = await this.s3Service.getPresignedUrl(
              images[j],
            );
            presignedUrls.push(presignedUrl);
          }
          messages[i].images = presignedUrls;
        }
      }
      ticket.supportTicketMessages = messages;

      // Process main ticket images
      const ticketImages = ticket.images as string[] | null;
      if (
        ticketImages &&
        Array.isArray(ticketImages) &&
        ticketImages.length > 0
      ) {
        const presignedUrls: string[] = [];
        for (let k = 0; k < ticketImages.length; k++) {
          const presignedUrl = await this.s3Service.getPresignedUrl(
            ticketImages[k],
          );
          presignedUrls.push(presignedUrl);
        }
        ticket.images = presignedUrls;
      }

      return ticket;
    } catch (error) {
      this.logger.error(LogMessages.SUPPORT_TICKET_SERVICE.FAILED_TO_GET_SUPPORT_TICKET, error);
      throw error;
    }
  }

  /**
   * @description Function to close ticket
   * @param getDto
   * @param loginUser
   * @returns
   */
  async closeTicket(getDto: GetDto, loginUser: ILoginUserData) {
    try {
    const { langCode } = loginUser;
    const {id} = getDto;
     const status = await this.globalCodeService.getGlobalCode(
        SupportTicketStatus.CLOSED,
      );
      const data = await this.supportTicketModel.findOneAndUpdate(
        { _id: new Types.ObjectId(id), isDeleted: false },
        {
          $set: {
            status: status?._id,
          },
        },
        { new: true },
      );

      if (!data) {
        this.logger.log(LogMessages.SUPPORT_TICKET_SERVICE.SUPPORT_TICKET_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.TICKET_NOT_FOUND,
        });
      }

      const ticketWithCategory = await this.globalCodeService.getByAttribute({
        _id: data?.ticketCategory,
      });

      if (data.createdBy) {
        const notificationData: CreateNotificationDto = {
          sentBy: new Types.ObjectId(loginUser._id),
          sentTo: new Types.ObjectId(data.createdBy),
          notificationType: NotificationType.SUPPORT_TICKET,
          title: 'Ticket has been closed',
          description: `Ticket Id - ${data?.ticketId} has been closed by Admin.`,
          icon: IconType.INFO,
        };
        this.notificationService.sendNotification(notificationData);
      }

      // Send email to Clinet
      const user = await this.userService.getByAttribute({
        _id: new Types.ObjectId(data.createdBy),
      });

      // Fetch company details for email
      let companyDetail: any = null;
      if (loginUser.companyId) {
        companyDetail = await this.userService.getCompanyById(
          loginUser.companyId.toString(),
        );
      }
      //Email data
      const mailData = {
        user_name: `${(user?.firstName?.trim() || '')} ${(user?.lastName?.trim() || '')}`, // User's full name
        email: user?.email || '', // User's email
        closed_by: `${loginUser.firstName || ''} ${loginUser?.lastName || ''}`,
        ticket_id: data?.ticketId || 'N/A',
        category: ticketWithCategory?.name || 'N/A',
        company_name: companyDetail?.companyName ?? process.env.COMPANY_NAME,
        street_address: companyDetail?.address?.streetAddress || '',
        city: companyDetail?.address?.city || '',
        state: companyDetail?.address?.state || '',
        zip_code: companyDetail?.address?.zipcode || '',
        country: companyDetail?.address?.country || '',
        phone: companyDetail?.primaryContact?.primaryMobileNumber || '',
      };
      await this.emailService.sendMailTemplate(
        mailData,
        EmailEnums.ISSUE_CLOSED,
        EmailTemplates.ISSUE_CLOSED,
      );
      return true;
    } catch (error) {
      this.logger.error(LogMessages.SUPPORT_TICKET_SERVICE.FAILED_TO_CLOSE_SUPPORT_TICKET, error);
      throw error;
    }
  }
}
