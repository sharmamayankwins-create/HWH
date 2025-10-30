import { Injectable } from '@nestjs/common';
import {
  Notification,
  NotificationDocument,
  StatusCodeEnum,
  ErrorMessages,
  ILoginUserData,
  AppLogger,
  LogMessages,
} from '@app/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import {
  CreateNotificationDto,
  GetNotificationDto,
  SearchDto,
  ToggleStatusDto,
  UpdateStatusDto,
} from './dto/notification.dto';
import { RpcException } from '@nestjs/microservices';
import {NotificationIcon} from 'libs/common/src/enums/Notification';
import { NotificationGateway } from './notification.gateway';

@Injectable()
export class NotificationService {
  private readonly logger: AppLogger;
  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
    private readonly notificationGateway: NotificationGateway,
    private readonly loggerService: AppLogger,
  ) {
      this.logger = this.loggerService.withContext(NotificationService.name);
    }

  /**
   * Fetch a notification by its attributes.
   * @param attributes - The attributes to search for in the notification.
   * @returns The found notification or null if not found.
   */
  async getByAttribute(attributes: object): Promise<Notification | null> {
    return this.notificationModel.findOne(attributes).exec();
  }
  /**
   * Create a new notification and send it via WebSocket.
   * This method creates a new notification in the database and broadcasts it
   * to the user through WebSocket so they receive it in real-time.
   * @param data - CreateNotificationDto containing notification details.
   * @returns The created Notification document.
   */
  async sendNotification(createNotificationDto: CreateNotificationDto): Promise<Notification> {
    try {
      const icon = NotificationIcon['createNotificationDto.notificationType'] || NotificationIcon.DEFAULT;
      const notification = new this.notificationModel({
        ...createNotificationDto,
        isRead: createNotificationDto.isRead ?? false,
        isDeleted: createNotificationDto.isDeleted ?? false,
        readAt: createNotificationDto.isRead ? new Date() : '',
        icon,
      });

      const savedNotification = await notification.save();

      // Emit to user-specific room
      const userId = createNotificationDto.sentTo.toString();
      this.notificationGateway.sendAllNotificationToUser(
        userId,
        // savedNotification,
      );

      return savedNotification;
    } catch (error) {
      this.logger.error(LogMessages.NOTIFICATION_SERVICE.FAILED_TO_SEND_NOTIFICATION, error);
      throw error;
    }
  }

  /**
   * Retrieve a paginated and filtered list of notifications for a specific user.
   * @param data - SearchDto containing pagination, search, and sorting options.
   * @param loginUser - Logged-in user's ID.
   * @returns list of notifications along with metadata (total count, total pages, current page).
   */
  async listingNotification(searchDto: SearchDto, loginUser:ILoginUserData): Promise<any> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        sortField = 'createdAt',
        // sortField = 'receivedAt',
        sortOrder = 'desc',
      } = searchDto;
      const { userId } = loginUser;
      // Validate Pagination Parameters
      const skip = (page - 1) * limit;

      // Match Stage for User and Non-Deleted Notifications
      const matchStage: PipelineStage.Match = {
        $match: {
          sentTo: new Types.ObjectId(userId),
          isDeleted: false,
          // isRead: false,
        },
      };

      // Search Filter
      if (search) {
        matchStage.$match.$or = [
          { notificationType: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
        ];
      }

      // Sorting Stage with Validation
      const sortStage: PipelineStage.Sort = {
        $sort: { [sortField]: sortOrder === 'asc' ? 1 : -1 },
      };

      const pipeline: PipelineStage[] = [
        matchStage,
        {
          $lookup: {
            from: 'users',
            localField: 'sentBy',
            foreignField: '_id',
            as: 'sender',
          },
        },
        { $unwind: { path: '$sender', preserveNullAndEmptyArrays: true } },

        {
          $lookup: {
            from: 'companies',
            localField: 'companyId',
            foreignField: '_id',
            as: 'company',
          },
        },
        { $unwind: { path: '$company', preserveNullAndEmptyArrays: true } },

        // Sorting
        sortStage,

        {
          $project: {
            _id: 1,
            notificationType: 1,
            description: 1,
            createdAt: 1,
            // receivedAt: '$createdAt',
            readAt: {
              $cond: [{ $eq: ['$isRead', true] }, '$updatedAt', '--'],
            },
            status: {
              $cond: [{ $eq: ['$isRead', true] }, 'Read', 'Unread'],
            },
          },
        },

        // Pagination using $facet
        {
          $facet: {
            totalCount: [{ $count: 'count' }],
            notifications: [{ $skip: skip }, { $limit: limit }],
          },
        },
      ];

      const result = await this.notificationModel.aggregate(pipeline).exec();

      // Extract Data
      const notifications = result[0]?.notifications || [];
      const total = result[0]?.totalCount?.[0]?.count || 0;

      return {
        result: notifications,
        total,
        page,
        limit,
      };
    } catch (error) {
      this.logger.error(LogMessages.NOTIFICATION_SERVICE.FAILED_TO_LIST_NOTIFICATION, error);
      throw error;
    }
  }

  /**
   * Update the notification's status to read/unread.
   * @param data - UpdateNotificationDto containing the notification ID and the new isRead status.
   * @returns A boolean indicating whether the update was successful.
   */
  async toggleStatus(toggleStatusDto: ToggleStatusDto,loginUser:ILoginUserData): Promise<boolean> {
    try {
      const { id, isRead } = toggleStatusDto;
      const { langCode,_id } = loginUser;
      // Validate if coupon exists and is not deleted
      const existingNotification = await this.getByAttribute({
        _id: id,
        isDeleted: false,
      });

      if (!existingNotification) {
        this.logger.log(LogMessages.NOTIFICATION_SERVICE.NOTIFICATION_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.NOTIFICATION_NOT_FOUND,
        });
      }

      // Update the status and set the updatedBy field
      const updateData = {
        isRead,
        readAt: isRead ? new Date() : null,
        updatedBy: new Types.ObjectId(_id),
      };
      const updatedNotification = await this.notificationModel.findOneAndUpdate(
        { _id: id },
        { $set: updateData },
        { new: true, runValidators: true },
      );
      if (!updatedNotification) {
        this.logger.log(LogMessages.NOTIFICATION_SERVICE.NOTIFICATION_UPDATE_FAILED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.NOTIFICATION_UPDATE_FAILED,
        });
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.NOTIFICATION_SERVICE.FAILED_TO_UPDATE_STATUS, error);
      throw error;
    }
  }

  async updateStatus(updateStatusDto: UpdateStatusDto,loginUser:ILoginUserData): Promise<boolean> {
    try {
      const { id } = updateStatusDto;
      const { langCode, _id} = loginUser;
      const updatedNotification = await this.notificationModel.findOneAndUpdate(
        {
          _id: id,
          isDeleted: false,
          isRead: false,
        },
        {
          $set: {
            isRead: true,
            readAt: new Date(),
          },
        },
        { new: true }, // Return the updated document
      );

      if (!updatedNotification) {
        this.logger.log(LogMessages.NOTIFICATION_SERVICE.NOTIFICATION_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.NOTIFICATION_NOT_FOUND,
        });
      }
      if (_id) {
        this.notificationGateway.sendAllNotificationToUser(_id);
      }

      if (_id) {
        this.notificationGateway.sendAllNotificationToUser(_id);
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.NOTIFICATION_SERVICE.FAILED_TO_UPDATE_STATUS, error);
      throw error;
    }
  }

  /**
   * Marks all unread notifications as read for a specific user.
   * @param userId - The ID of the user whose notifications should be marked as read.
   * @returns all unread notifications.
   */
  async markAllRead(loginUser: ILoginUserData): Promise<boolean> {
    try {
      const {userId,langCode} =loginUser
      // Check for unread notifications
      const unreadCount = await this.notificationModel
        .find({
          sentTo: new Types.ObjectId(userId),
          isRead: false,
          isDeleted: false,
        })
        .exec();

      if (!unreadCount) {
        this.logger.log(LogMessages.NOTIFICATION_SERVICE.NOTIFICATION_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.NOTIFICATION_NOT_FOUND,
        });
      }

      // Update all unread notifications to read
      await this.notificationModel.updateMany(
        {
          sentTo: new Types.ObjectId(userId),
          isRead: false,
          isDeleted: false,
        },
        {
          $set: {
            isRead: true,
            readAt: new Date(),
          },
        },
      );

      this.notificationGateway.sendAllNotificationToUser(userId);
      return true;
    } catch (error) {
      this.logger.error(LogMessages.NOTIFICATION_SERVICE.FAILED_TO_MARK_ALL_NOTIFICATION_READ, error);
      throw error;
    }
  }

  /**
   * Get a specific notification by its ID and update the stautus to read.
   * @param data - DTO containing the ID of the notification to retrieve.
   * @returns  notification.
   */
  async viewNotification(getNotificationDto: GetNotificationDto,loginUser:ILoginUserData): Promise<Notification> {
    try {
      const { id } = getNotificationDto;
      const { langCode,_id } =loginUser
      const notification = await this.notificationModel.findOne({
        _id: id,
        isDeleted: false,
      });

      if (!notification) {
        this.logger.log(LogMessages.NOTIFICATION_SERVICE.NOTIFICATION_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.NOTIFICATION_NOT_FOUND,
        });
      }

    // Mark as read only if it's not already
    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();
      await notification.save();
    
      if (_id) {
        this.notificationGateway.sendAllNotificationToUser(_id);
      }
    } 
      
    return notification;
  } catch (error) {
    this.logger.error(LogMessages.NOTIFICATION_SERVICE.FAILED_TO_GET_NOTIFICATION, error);
    throw error;
  }
}

  /**
   * Fetches all unread notifications for a specific user.
   * @param sentTo - The ID of the user (as a string) to fetch unread notifications for.
   * @returns the list of unread notifications and the total count.
   */
  async getUnreadNotification(userId) {
    try {
      const filter = {
        sentTo: new Types.ObjectId(userId),
        isRead: false,
        isDeleted: false,
      };

      const [notifications, totalCount] = await Promise.all([
        // this.notificationModel.find(filter).sort({ receivedAt: -1 }),
        this.notificationModel.find(filter).sort({ createdAt: -1 }),
        this.notificationModel.countDocuments(filter),
      ]);

      return {
        notifications,
        totalCount,
      };
    } catch (error) {
      this.logger.error(LogMessages.NOTIFICATION_SERVICE.FAILED_TO_GET_UNREAD_NOTIFICATION, error);
      throw error;
    }
  }
}

