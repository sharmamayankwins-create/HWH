import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  AppLogger,
  Appointment,
  AppointmentDocument,
  AppointmentStatus,
  AppointmentType,
  AppointmentTypeDocument,
  BlockTime,
  BlockTimeDocument,
  BlockTimeType,
  Company,
  CompanyDocument,
  EmailEnums,
  EmailService,
  EmailTemplates,
  ErrorMessages,
  GoogleCalendarService,
  IconType,
  ILoginUserData,
  LogMessages,
  NotificationType,
  PaymentFor,
  PaymentHistory,
  PaymentHistoryDocument,
  PaymentStatus,
  Roles,
  S3Service,
  StatusCodeEnum,
  StripeService,
  User,
  UserDocument,
  WeeklyAvailability,
  WeeklyAvailabilityDocument,
} from '@app/common';
import {
  BookAppointmentDto,
  BookTeamAppointmentDto,
  CancelAppointmentDto,
  CreateBlockTimeDto,
  CreateWeeklyAvailabilityDto,
  GetAppointmentsDto,
  GetCoachAppointmentDto,
  GetDto,
  GetSlotsDto,
  RemoveDto,
  SearchDto,
  UpdateBlockTimeDto,
} from './dto/appointment.dto';
import { RpcException } from '@nestjs/microservices';
import { UserService } from 'apps/user/src/user.service';
import { TeamService } from 'apps/user/src/teams/team.service';
import moment from 'moment';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { CreateNotificationDto } from 'apps/general/src/notification/dto/notification.dto';
import { CalendarEventDto } from './dto/calendar.dto';
import { EmailQueueService } from 'apps/general/src/email/emailservice';
import { AppointmentHelperService } from './appointment.helpers.service';
@Injectable()
export class AppointmentService {
  private readonly logger: AppLogger;
  constructor(
    @InjectModel(BlockTime.name)
    private readonly blockTimeModel: Model<BlockTimeDocument>,
    @InjectModel(WeeklyAvailability.name)
    private readonly weeklyAvailabilityModel: Model<WeeklyAvailabilityDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(AppointmentType.name)
    private appointmentTypeModel: Model<AppointmentTypeDocument>,
    @InjectModel(Appointment.name)
    private appointmentModel: Model<AppointmentDocument>,
    @InjectModel(Company.name) private companyModel: Model<CompanyDocument>,
    @InjectModel(PaymentHistory.name)
    private paymentHistory: Model<PaymentHistoryDocument>,
    private readonly userService: UserService,
    private readonly teamService: TeamService,
    private readonly s3Service: S3Service,
    private readonly notificationService: NotificationService,
    private readonly emailService: EmailService,
    private readonly loggerService: AppLogger,
    private readonly googleCalendarService: GoogleCalendarService,
    private readonly emailQueue: EmailQueueService,
    private readonly appointmentHelperService: AppointmentHelperService,
    private readonly stripeService: StripeService,


  ) {
    this.logger = this.loggerService.withContext(AppointmentService.name);
  }

  /**
   * @description Function to save update weekly availability
   * @param coachId
   * @param availability
   * @returns
   */

  async getOverlapDates(
    start1: moment.Moment,
    end1: moment.Moment,
    start2: moment.Moment,
    end2: moment.Moment,
  ): Promise<string[]> {
    const start = moment.max(start1, start2);
    const end = moment.min(end1, end2);
    const dates: string[] = [];

    let current = start.clone();
    while (current.isSameOrBefore(end, 'day')) {
      dates.push(current.format('YYYY-MM-DD'));
      current.add(1, 'day');
    }

    return dates;
  }

  /**
  * Creates or updates weekly availability for a coach.
  * @param coachId - The coach's ObjectId string.
  * @param availability - Weekly availability data.
  * @returns The created or updated WeeklyAvailability document.
  */
  async createWeeklyAvailability(
    coachId: string,
    availability: CreateWeeklyAvailabilityDto['availability'],
  ): Promise<WeeklyAvailability> {
    try {
      const coachObjectId = new Types.ObjectId(coachId);
      const existing = await this.weeklyAvailabilityModel.findOne({ coachId: coachObjectId });
      if (existing) {
        existing.availability = availability;
        const updated = await existing.save();
        return updated;
      }
      const newAvailability = new this.weeklyAvailabilityModel({
        coachId: coachObjectId,
        availability,
      });
      const created = await newAvailability.save();
      return created;
    } catch (error) {
      this.logger.error(
        LogMessages.APPOINTMENT_SERVICE.FAILED_TO_CREATE_AVAILABLITY,
        error,
      );
      throw error;
    }
  }


  /**
   * @description Function to get availability
   * @param coachId
   * @param loginUser
   * @returns
   */
  async getWeeklyAvailability(coachId: string) {
    try {
      const data = await this.weeklyAvailabilityModel
        .findOne({ coachId: new Types.ObjectId(coachId) })
        .exec();
      return data;
    } catch (error) {
      this.logger.error(
        LogMessages.APPOINTMENT_SERVICE?.FAILED_TO_FETCH_AVAILABLITY,
        error,
      );
      throw error;
    }
  }

  async createBlockTime(payload: CreateBlockTimeDto, loginUser: ILoginUserData) {
    try {
      const { _id, timezone, langCode } = loginUser;
      let { startDate, endDate, startTime, endTime, type, recurringDays } = payload;

      const coachId = new Types.ObjectId(_id);

      // Step 1: Build datetime ranges in UTC
      let startDateTimeUTC: moment.Moment;
      let endDateTimeUTC: moment.Moment;

      if (type === BlockTimeType.SINGLE_DAY) {
        // Combine date and time using user’s timezone
        startDateTimeUTC = moment.tz(`${moment(startDate).format('YYYY-MM-DD')}T${startTime}`, timezone).utc();
        endDateTimeUTC = moment.tz(`${moment(endDate).format('YYYY-MM-DD')}T${endTime}`, timezone).utc();
      } else {
        // For multi-day or full-day block, use startOfDay and endOfDay in user's timezone and convert to UTC
        const startUserTz = moment.tz(startDate, timezone).startOf('day');
        const endUserTz = moment.tz(endDate, timezone).endOf('day');

        startDateTimeUTC = startUserTz.clone().utc();
        endDateTimeUTC = endUserTz.clone().utc();
      }

      // Step 2: Check start date is not in the past (UTC now vs user-converted start)
      const todayStartInUserTz = moment.tz(timezone).startOf('day').utc();
      if (startDateTimeUTC.isBefore(todayStartInUserTz)) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.START_DATE_IN_PAST)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.START_DATE_CANNOT_BE_IN_PAST,
          error: ErrorMessages[langCode]?.START_DATE_CANNOT_BE_IN_PAST,
        });
      }

      // Step 3: If SINGLE_DAY and startDate is today, validate startTime is not in past
      if (type === BlockTimeType.SINGLE_DAY && startDateTimeUTC.isSame(moment().utc(), 'day') && startTime) {
        const nowUTC = moment.utc();
        if (startDateTimeUTC.isBefore(nowUTC)) {
          this.logger.log(LogMessages.APPOINTMENT_SERVICE.START_TIME_IN_PAST)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.START_TIME_CANNOT_BE_IN_PAST,
            error: ErrorMessages[langCode]?.START_TIME_CANNOT_BE_IN_PAST,
          });
        }
      }
      //Step 4.1: Check for overlapping time slots (for all types, single,multiple)
      if (type == BlockTimeType.SINGLE_DAY || type == BlockTimeType.MULTI_DAY) {
        //Check in ***Single Day & Multiple Day***
        const overlappingBlock = await this.blockTimeModel.findOne({
          coachId,
          type: { $ne: BlockTimeType.RECURRING },
          isDeleted: false,
          startDate: { $lt: endDateTimeUTC.toDate() },
          endDate:   { $gt: startDateTimeUTC.toDate() },
        })
        if (overlappingBlock) {
          this.logger.log(LogMessages.APPOINTMENT_SERVICE.BLOCK_TIME_ALREADY_EXISTS)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.BLOCK_TIME_ALREADY_EXISTS,
          });
        }
        //Check if userSelcted Date are already blocked in the ***Recurring*** Block time
        //get the weekday & then check if this weekday witin this time period is already blocked in recurring
        let currentStart = startDateTimeUTC.clone();
        let currentEnd = endDateTimeUTC.clone();
        let weekDays = new Set();
        while (currentStart.isSameOrBefore(currentEnd, 'day')) {
          const dayName = currentStart.format('dddd'); // e.g., "Monday", "Tuesday"
          weekDays.add(dayName);
          currentStart.add(1, 'day');
        }
        const uniqueWeekNames = Array.from(weekDays);
        const overlappingRecurringBlock = await this.blockTimeModel.findOne({
          coachId,
          type: BlockTimeType.RECURRING,
          isDeleted: false,
          startDate: { $lt: endDateTimeUTC.toDate() },
          endDate: { $gt: startDateTimeUTC.toDate() },
          recurringDays: { $in: uniqueWeekNames }
        })
        if (overlappingRecurringBlock) {
          this.logger.log(LogMessages.APPOINTMENT_SERVICE.BLOCK_TIME_ALREADY_EXISTS)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.BLOCK_TIME_ALREADY_EXISTS,
          });
        }
      }
      //Step 4.2
      else if (type == BlockTimeType.RECURRING) {
        //check if dates selected for the recurring exactly lies between the savedDate  & time then showerror 
        const overlappingRecurringBlock = await this.blockTimeModel.findOne({
          coachId,
          type: { $in: [BlockTimeType.RECURRING, BlockTimeType.MULTI_DAY] },
          isDeleted: false,
          startDate: { $lt: endDateTimeUTC.toDate() },
          endDate: { $gt: startDateTimeUTC.toDate() },
        })

        if (overlappingRecurringBlock) {
          let isRecurringConflict;
          if (recurringDays?.length) {

            isRecurringConflict =
              overlappingRecurringBlock.type === BlockTimeType.RECURRING &&
              overlappingRecurringBlock.recurringDays?.some((day) =>
                recurringDays.includes(day)
              );
          }

          // for MULTI_DAY, we throw immediately (since date range overlaps)
          // for RECURRING, only throw if days overlap
          if (
            overlappingRecurringBlock.type === BlockTimeType.MULTI_DAY ||
            isRecurringConflict
          ) {
            this.logger.log(LogMessages.APPOINTMENT_SERVICE.BLOCK_TIME_ALREADY_EXISTS)
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: ErrorMessages[langCode]?.BLOCK_TIME_ALREADY_EXISTS,
            });
          }
        }
      }

      //  Step 5: Save the block
      const block = new this.blockTimeModel({
        type,
        coachId,
        startDate: startDateTimeUTC.toDate(),
        endDate: endDateTimeUTC.toDate(),
        startTime,
        endTime,
        recurringDays: type === BlockTimeType.RECURRING ? recurringDays : undefined,
      });
      return await block.save();
    } catch (error) {
      this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_CREATE_BLOCK_TIME, error);
      throw error;
    }
  }
  async updateBlockTime(
    payload: UpdateBlockTimeDto,
    loginUser: ILoginUserData
  ) {
    try {
      const { _id, timezone, langCode } = loginUser;
      const coachId = new Types.ObjectId(_id);
   
      const { startDate, endDate,id, startTime, endTime, recurringDays} = payload;
      const blockId = id;
      // Step 1: Fetch existing block to get type, recurringDays, times
      const existingBlock = await this.blockTimeModel.findById(blockId);
      if (!existingBlock) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.BLOCK_TIME_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.BLOCK_TIME_NOT_FOUND
        });
      }

      const { type } = existingBlock;

      // Step 2: Construct datetime range in UTC
      let startDateTimeUTC: moment.Moment;
      let endDateTimeUTC: moment.Moment;

      if (type === BlockTimeType.SINGLE_DAY) {
        startDateTimeUTC = moment.tz(`${moment(startDate).format('YYYY-MM-DD')}T${startTime}`, timezone).utc();
        endDateTimeUTC = moment.tz(`${moment(endDate).format('YYYY-MM-DD')}T${endTime}`, timezone).utc();
      } else {
        const startUserTz = moment.tz(startDate, timezone).startOf('day');
        const endUserTz = moment.tz(endDate, timezone).endOf('day');
        startDateTimeUTC = startUserTz.clone().utc();
        endDateTimeUTC = endUserTz.clone().utc();
      }

      // Step 3: Validate not in the past
      const todayStartInUserTz = moment.tz(timezone).startOf('day');
      if (startDateTimeUTC.isBefore(todayStartInUserTz.clone().utc())) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.START_DATE_IN_PAST);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.START_DATE_CANNOT_BE_IN_PAST,
        });
      }

      if (type === BlockTimeType.SINGLE_DAY && startDateTimeUTC.isSame(moment().utc(), 'day') && startTime) {
        const nowUTC = moment.utc();
        if (startDateTimeUTC.isBefore(nowUTC)) {
          this.logger.log(LogMessages.APPOINTMENT_SERVICE.START_TIME_IN_PAST)
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.START_TIME_CANNOT_BE_IN_PAST,
          });
        }
      }

      // Step 4: Conflict checks
      if (type === BlockTimeType.SINGLE_DAY || type === BlockTimeType.MULTI_DAY) {
        const overlappingBlock = await this.blockTimeModel.findOne({
          _id: { $ne: blockId },
          coachId,
          type: { $ne: BlockTimeType.RECURRING },
          isDeleted: false,
          startDate: { $lt: endDateTimeUTC.toDate() },
          endDate: { $gt: startDateTimeUTC.toDate() },
        });

        if (overlappingBlock) {
          this.logger.log(LogMessages.APPOINTMENT_SERVICE.BLOCK_TIME_ALREADY_EXISTS);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.BLOCK_TIME_ALREADY_EXISTS,
          });
        }

        // Check against RECURRING blocks
        let currentStart = startDateTimeUTC.clone();
        let currentEnd = endDateTimeUTC.clone();
        const weekDays = new Set<string>();
        while (currentStart.isSameOrBefore(currentEnd, 'day')) {
          weekDays.add(currentStart.format('dddd'));
          currentStart.add(1, 'day');
        }
        const uniqueWeekNames = Array.from(weekDays);

        const recurringOverlap = await this.blockTimeModel.findOne({
          _id: { $ne: blockId },
          coachId,
          type: BlockTimeType.RECURRING,
          isDeleted: false,
          startDate: { $lt: endDateTimeUTC.toDate() },
          endDate: { $gt: startDateTimeUTC.toDate() },
          recurringDays: { $in: uniqueWeekNames },
        });

        if (recurringOverlap) {
          this.logger.log(LogMessages.APPOINTMENT_SERVICE.BLOCK_TIME_ALREADY_EXISTS);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.BLOCK_TIME_ALREADY_EXISTS,
          });
        }
      } else if (type === BlockTimeType.RECURRING) {
        const overlappingRecurringBlock = await this.blockTimeModel.findOne({
          _id: { $ne: blockId },
          coachId,
          type: { $in: [BlockTimeType.RECURRING, BlockTimeType.MULTI_DAY] },
          isDeleted: false,
          startDate: { $lt: endDateTimeUTC.toDate() },
          endDate: { $gt: startDateTimeUTC.toDate() },
        });

        if (overlappingRecurringBlock) {
          let isRecurringConflict ;
          if (recurringDays?.length) {
            isRecurringConflict = overlappingRecurringBlock.type === BlockTimeType.RECURRING &&
              overlappingRecurringBlock.recurringDays?.some(day =>
                recurringDays.includes(day)
              );
          }

          if (
            overlappingRecurringBlock.type === BlockTimeType.MULTI_DAY ||
            isRecurringConflict
          ) {
            this.logger.log(LogMessages.APPOINTMENT_SERVICE.BLOCK_TIME_ALREADY_EXISTS);
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: ErrorMessages[langCode]?.BLOCK_TIME_ALREADY_EXISTS,
            });
          }
        }
      }

      // Step 5: Perform update
      const updatedBlock = await this.blockTimeModel.findByIdAndUpdate(
        blockId,
        {
          startDate: startDateTimeUTC.toDate(),
          endDate: endDateTimeUTC.toDate(),
        },
        { new: true }
      );

      return updatedBlock;

    } catch (error) {
      this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_UPDATE_BLOCK_TIME, error);
      throw error;
    }
  }
  /**
   * @description Function to get block times
   * @param query
   * @param loginUser
   * @returns
   */
  async getAllBlockTimes(query: SearchDto, loginUser: ILoginUserData) {
    try {
      const {
        coachId,
        search,
        type,
        sortField = 'startDate',
        sortOrder = 'asc',
        page = 1,
        limit = 10,
      } = query;

      const skip = (page - 1) * limit;
      const sortDirection = sortOrder === 'asc' ? 1 : -1;

      const matchCondition: any = {
        coachId: new Types.ObjectId(coachId || loginUser._id),
        isDeleted: false,
      };
      if (type) {
        matchCondition.type = type;
      }
      const matchSearch: any = {};
      if (search) {
        matchSearch.$or = [{ reason: { $regex: search, $options: 'i' } }];
      }

      const aggregationPipeline: any = [
        { $match: { ...matchCondition, ...matchSearch } },
        {
          $set: {
            sortFieldLower: { $toLower: `$${sortField}` },
          },
        },
        { $sort: { sortFieldLower: sortDirection } },
        { $skip: skip },
        { $limit: limit },
      ];

      const result = await this.blockTimeModel.aggregate(aggregationPipeline);

      const totalPipeline = [
        { $match: { ...matchCondition, ...matchSearch } },
        { $count: 'total' },
      ];
      const totalResult = await this.blockTimeModel.aggregate(totalPipeline);
      const total = totalResult.length > 0 ? totalResult[0].total : 0;

      return { result, total, page, limit };
    } catch (error) {
      this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_GET_BLOCK_TIMES, error);
      throw error;
    }
  }

  /**
   * @description Function to remove block time
   * @param removeDto
   * @param loginUser
   * @returns
   */
  async deleteBlockTime(removeDto: RemoveDto, loginUser: ILoginUserData) {
    try {
      const langCode = loginUser.langCode;
      const data = await this.blockTimeModel.findOneAndUpdate(
        { _id: removeDto.id },
        {
          $set: {
            isDeleted: true,
          },
        },
        { new: true },
      );
      if (!data) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.BLOCK_TIME_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.BLOCK_TIME_NOT_FOUND,
          error: ErrorMessages[langCode]?.BLOCK_TIME_NOT_FOUND,
        });
      }
      return data;
    } catch (error) {
      this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_DELETE_BLOCK_TIME, error);
      throw error;
    }
  }

  /**
   * @description Function to get block time
   * @param coachId
   * @param loginUser
   * @returns
   */
  async getBlockTime(getDto: GetDto, loginUser: ILoginUserData) {
    try {
      const langCode = loginUser.langCode;
      const data = await this.blockTimeModel
        .findOne({ _id: getDto.id, isDeleted: false })
        .exec();
      if (!data) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.BLOCK_TIME_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.BLOCK_TIME_NOT_FOUND,
          error: ErrorMessages[langCode]?.BLOCK_TIME_NOT_FOUND,
        });
      }
      return data;
    } catch (error) {
      this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_GET_BLOCK_TIME, error);
      throw error;
    }
  }

  /**
   * @description Function to update block time
   * @param updateDto
   * @param loginUser
   * @returns
   */
  async updateBlockTimeOld(
    updateDto: UpdateBlockTimeDto,
    loginUser: ILoginUserData,
  ) {
    try {
      const { _id, langCode } = loginUser;

      const existing = await this.blockTimeModel.findOne({
        _id: updateDto.id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.BLOCK_TIME_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.BLOCK_TIME_NOT_FOUND,
          error: ErrorMessages[langCode]?.BLOCK_TIME_NOT_FOUND,
        });
      }

      // Apply defaults if not provided in update
      const startDate = updateDto.startDate || existing.startDate;
      const endDate = updateDto.endDate || existing.endDate || startDate;
      const startTime = updateDto.startTime || existing.startTime;
      const endTime = updateDto.endTime || existing.endTime;

      const start = moment(startDate).startOf('day');
      const end = moment(endDate).endOf('day');

      const matchAppointments: any = {
        coachId: new Types.ObjectId(_id),
        startDateTime: { $gte: start.toDate(), $lte: end.toDate() },
        status: { $ne: AppointmentStatus.CANCELLED },
      };

      const appointments = await this.appointmentModel
        .find(matchAppointments)
        .lean();

      const conflict = appointments.find((appt) => {
        const apptDate = moment(appt.startDateTime).format('YYYY-MM-DD');
        const isSameDay =
          moment(startDate).isSame(appt.startDateTime, 'day') ||
          moment(endDate).isSame(appt.startDateTime, 'day') ||
          (moment(startDate).isBefore(appt.startDateTime) &&
            moment(endDate).isAfter(appt.startDateTime));

        if (!isSameDay) return false;

        // Only compare time if time block is specified
        if (startTime && endTime) {
          const apptStart = moment(`${apptDate}T${appt.startTime}`);
          const apptEnd = moment(`${apptDate}T${appt.endTime}`);
          const blockStart = moment(`${apptDate}T${startTime}`);
          const blockEnd = moment(`${apptDate}T${endTime}`);

          return blockStart.isBefore(apptEnd) && blockEnd.isAfter(apptStart);
        }

        // Full-day block overlaps any appointment on same day
        return true;
      });

      if (conflict) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.CAN_NOT_ADD_BLOCK_OFF_TIME);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.CAN_NOT_ADD_BLOCK_OFF_TIME,
          error: ErrorMessages[langCode]?.CAN_NOT_ADD_BLOCK_OFF_TIME,
        });
      }

      // No conflict: update the block time
      const updated = await this.blockTimeModel.findOneAndUpdate(
        { _id: updateDto.id },
        { $set: updateDto },
        { new: true },
      );

      if (!updated) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_UPDATE_BLOCK_TIME);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.BLOCK_TIME_NOT_FOUND,
          error: ErrorMessages[langCode]?.BLOCK_TIME_NOT_FOUND,
        });
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_UPDATE_BLOCK_TIME, error);
      throw error;
    }
  }

  /**
   * @description Function to get coches list for appointment
   * @param loginUser
   * @returns
   */
  async getCoachesListForAppointment(loginUser: ILoginUserData) {
    try {
      const langCode = loginUser.langCode;
      const { roleNames, companyId, coachId } = loginUser;

      // If coachId is provided
      if (coachId) {
        const coach = await this.userModel
          .findOne({ _id: coachId, isDeleted: false })
          .select('firstName lastName bio meetingLink profileImageUrl')
          .lean()
          .exec();

        if (!coach) {
          this.logger.log(LogMessages.APPOINTMENT_SERVICE.COACH_NOT_FOUND);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.COACH_NOT_FOUND,
            error: ErrorMessages[langCode]?.COACH_NOT_FOUND,
          });
        }

        // Apply presigned URL if image exists
        if (coach.profileImageUrl) {
          coach.profileImageUrl = await this.s3Service.getPresignedUrl(
            coach.profileImageUrl,
          );
        }

        return [coach];
      }

      // Else get coaches by roles
      const coachRole = await this.userService.getRoleId(Roles.COACH);

      const roleObjectIds = [coachRole?._id]
        .filter(Boolean)
        .map((id) => new Types.ObjectId(id.toString()));

      if (!roleObjectIds.length) return [];

      const matchCondition = {
        isDeleted: false,
        isActive: true,
        companyId: new Types.ObjectId(companyId),
        roles: { $in: roleObjectIds },
      };

      const coaches = await this.userModel
        .aggregate([
          { $match: matchCondition },
          {
            $lookup: {
              from: 'global_codes',
              localField: 'category',
              foreignField: '_id',
              as: 'categoryDetails',
            },
          },
          {
            $unwind: {
              path: '$categoryDetails',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $project: {
              _id: 1,
              timezone: 1,
              name: { $concat: ['$firstName', ' ', '$lastName'] },
              bio: '$bio',
              meetingLink: '$meetingLink',
              profileImageUrl: '$profileImageUrl',
              category: {
                _id: '$categoryDetails._id',
                name: '$categoryDetails.name',
                description: '$categoryDetails.description',
              },
            },
          },
        ])
        .exec();

      // Add presigned URL to each coach profile
      for (const coach of coaches) {
        if (coach.profileImageUrl) {
          coach.profileImageUrl = await this.s3Service.getPresignedUrl(
            coach.profileImageUrl,
          );
        }
      }

      return coaches;
    } catch (error) {
      this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_GET_COACHES_LIST, error);
      throw error;
    }
  }

  /**
   * @description Function to get appointment types
   * @param loginUser
   * @returns
   */
  async getAppointmentTypes(
  loginUser: ILoginUserData,
  getCoachAppointmentDto:GetCoachAppointmentDto
) {
  try {
    const { companyId } = loginUser;
    const { coachId } = getCoachAppointmentDto;
    
    // Build match condition
    const matchCondition: any = {
      isDeleted: false,
      isActive: true,
      companyId: new Types.ObjectId(companyId),
      coachId: new Types.ObjectId(coachId) 
    };

    return this.appointmentTypeModel.find(matchCondition);
  } catch (error) {
    this.logger.error(
      LogMessages.APPOINTMENT_SERVICE.FAILED_TO_GET_APPOINTMENT_TYPES,
      error,
    );
    throw error;
  }
}

  /**
   * @description Function to get available slots
   * @param getDto
   * @param loginUser
   * @returns
   */
    async getAvailableSlots(getDto: GetSlotsDto, loginUser: ILoginUserData) {
  try {
      const { langCode, timezone: userTimezone } = loginUser;
    const { coachId, startDate, appointmentTypeId } = getDto;

    // === Step 1: Get coach timezone ===
    const coachDoc = await this.userModel.findById(coachId).lean();
      if (!coachDoc) {
        return {};
      }
    const coachTimezone = coachDoc.timezone;

    // === Step 2: Define user's selected day boundaries ===
      const userSelectedDateStart = moment
        .tz(startDate, userTimezone)
        .startOf('day');
    const userSelectedDateEnd = userSelectedDateStart.clone().endOf('day');
    const userDayStartUTC = userSelectedDateStart.clone().utc().toDate();
    const userDayEndUTC = userSelectedDateEnd.clone().utc().toDate();

      // === Step 3: Determine which coach dates overlap with user's selected day ===
      const coachDateStart = userSelectedDateStart
        .clone()
        .tz(coachTimezone)
        .format('YYYY-MM-DD');
      const coachDateEnd = userSelectedDateEnd
        .clone()
        .tz(coachTimezone)
        .format('YYYY-MM-DD');
 
      const coachDatesToCheck = [coachDateStart];
      if (coachDateStart !== coachDateEnd) {
        coachDatesToCheck.push(coachDateEnd);
      }

    // === Step 4: Fetch coach weekly availability ===
    const availabilityDoc = await this.weeklyAvailabilityModel
    .findOne({ 
          coachId: new Types.ObjectId(coachId),
     })
     .lean();

      if (!availabilityDoc || !availabilityDoc.availability) {
      return {};
      }

    // === Step 4b: Determine slot duration ===
    let slotDurationMinutes = 15;
    if (appointmentTypeId) {
      const appointmentTypeDoc = await this.appointmentTypeModel.findById(appointmentTypeId).lean();
      if (appointmentTypeDoc?.duration) slotDurationMinutes = appointmentTypeDoc.duration;
    }

    // Round up current time in USER timezone
    const nowInUserTz = moment.tz(userTimezone);
      const roundedNowInUserTz = nowInUserTz
        .clone()
        .add(
          slotDurationMinutes - (nowInUserTz.minute() % slotDurationMinutes),
          'minutes',
        )
      .startOf('minute');

    // === Step 5: Fetch block times & appointments first ===
    type BlockInterval = { start: moment.Moment; end: moment.Moment };
    const blockedIntervals: BlockInterval[] = [];

    const blockTimes = await this.blockTimeModel.find({
      isDeleted: false,
      $or: [
        {
          type: { $in: [BlockTimeType.SINGLE_DAY, BlockTimeType.MULTI_DAY] },
          startDate: { $lt: userDayEndUTC },
          endDate: { $gt: userDayStartUTC },
        },
        {
          type: BlockTimeType.RECURRING,
          startDate: { $lte: userDayEndUTC },
          endDate: { $gte: userDayStartUTC },
            // We'll filter recurring by day later
        },
      ],
    });

    for (const bt of blockTimes) {
        if (
          bt.type === BlockTimeType.SINGLE_DAY ||
          bt.type === BlockTimeType.MULTI_DAY
        ) {
          const start = moment.utc(bt.startDate).tz(coachTimezone);
          const end = moment.utc(bt.endDate).tz(coachTimezone);
          blockedIntervals.push({ start, end });
      } else if (bt.type === BlockTimeType.RECURRING) {
          // For recurring, check against each coach date we're considering
        for (const coachDate of coachDatesToCheck) {
          const dateInCoachTz = moment.tz(coachDate, coachTimezone);
          const dayOfWeek = dateInCoachTz.format('dddd');
 
            if (!bt.recurringDays || !bt.recurringDays.includes(dayOfWeek))
              continue;

          const blockStartTz = moment.utc(bt.startDate).tz(coachTimezone);
          const blockEndTz = moment.utc(bt.endDate).tz(coachTimezone);

            let start = dateInCoachTz.clone().set({
              hour: blockStartTz.hour(),
              minute: blockStartTz.minute(),
            });
            let end = dateInCoachTz.clone().set({
              hour: blockEndTz.hour(),
              minute: blockEndTz.minute(),
            });
 
            if (end.isBefore(start)) {
              end.add(1, 'day');
            }

          const coachDayStart = dateInCoachTz.clone().startOf('day');
            const coachDayEnd = coachDayStart.clone().endOf('day');
 
          if (start.isBefore(coachDayStart)) start = coachDayStart;
          if (end.isAfter(coachDayEnd)) end = coachDayEnd;

            if (start.isBefore(end)) {
              blockedIntervals.push({ start, end });
            }
        }
      }
    }

    // === Step 6: Fetch appointments — in COACH timezone ===
    const appointments = await this.appointmentModel.find({
      coachId: new Types.ObjectId(coachId),
      isDeleted: false,
        status: {
          $nin: [AppointmentStatus.CANCELLED, AppointmentStatus.COMPLETED],
        },
      startDateTime: { $lt: userDayEndUTC },
      endDateTime: { $gt: userDayStartUTC },
    });

      const appointmentIntervals: BlockInterval[] = appointments.map(
        (appt: any) => ({
      start: moment.utc(appt.startDateTime).tz(coachTimezone),
      end: moment.utc(appt.endDateTime).tz(coachTimezone),
        }),
      );

      const allBlockedIntervals = [
        ...blockedIntervals,
        ...appointmentIntervals,
      ];

    // === Step 7: Generate candidate slots respecting blocks ===
    const allCandidateSlots: moment.Moment[] = [];

    for (const coachDate of coachDatesToCheck) {
      const dateInCoachTz = moment.tz(coachDate, coachTimezone);
      const dayOfWeek = dateInCoachTz.format('dddd');
      const coachDayAvailability = availabilityDoc.availability.find(a => a.day === dayOfWeek && a.isAvailable);
      if (!coachDayAvailability) continue;

      const timeStart = moment.tz(coachDayAvailability.startTime, 'HH:mm', coachTimezone);
      const timeEnd = moment.tz(coachDayAvailability.endTime, 'HH:mm', coachTimezone);

      let start = dateInCoachTz.clone().set({ hour: timeStart.hour(), minute: timeStart.minute() });
      let end = dateInCoachTz.clone().set({ hour: timeEnd.hour(), minute: timeEnd.minute() });

      if (timeEnd.isBefore(timeStart)) end.add(1, 'day'); // cross midnight

      // Clamp to day
      const coachDayStart = dateInCoachTz.clone().startOf('day');
      const coachDayEnd = dateInCoachTz.clone().endOf('day');
      if (start.isBefore(coachDayStart)) start = coachDayStart;
      if (end.isAfter(coachDayEnd)) end = coachDayEnd;
      if (!start.isBefore(end)) continue;

      let current = start.clone();
        while (current.isBefore(end)) {
          const slotEnd = current.clone().add(slotDurationMinutes, 'minutes');
        
          // Skip this slot if the full duration does not fit
          if (slotEnd.isAfter(end)) {
            break; // not enough time for a full slot
          }
        
          // Skip if overlapping blocked interval
          const overlappingBlock = allBlockedIntervals.find(
            (b) => current.isBefore(b.end) && slotEnd.isAfter(b.start)
          );
          if (overlappingBlock) {
            current = overlappingBlock.end.clone(); // move to end of block
            continue;
          }
        
          // Check if within user's selected day
          const slotInUserTz = current.clone().tz(userTimezone);
          if (
            slotInUserTz.isSameOrAfter(userSelectedDateStart) &&
            slotInUserTz.isSameOrBefore(userSelectedDateEnd)
          ) {
            allCandidateSlots.push(current.clone());
          }
        
          current.add(slotDurationMinutes, 'minutes');
        }
    }

    // === Step 7: Filter by current time ===
    const availableSlotsInUserTz = allCandidateSlots
      .filter(slot => slot.clone().tz(userTimezone).isSameOrAfter(roundedNowInUserTz))
      .map(slot => slot.clone().tz(userTimezone).format('YYYY-MM-DD HH:mm'));

    // === Step 8: Group by USER's local date ===
    const slotsByUserDate: Record<string, string[]> = {};

    for (const slotStr of availableSlotsInUserTz) {
        const slotInUserTz = moment.tz(
          slotStr,
          'YYYY-MM-DD HH:mm',
          userTimezone,
        );
 
      const userDate = slotInUserTz.format('YYYY-MM-DD');
        const displayTime = slotInUserTz.format('HH:mm'); // or 'hh:mm A'
 
        if (!slotsByUserDate[userDate]) {
          slotsByUserDate[userDate] = [];
        }
      slotsByUserDate[userDate].push(displayTime);
    }

    return slotsByUserDate;

  } catch (error) {
      this.logger.error(
        LogMessages.APPOINTMENT_SERVICE.FAILED_TO_CREATE_SLOT,
        error,
      );
    throw error;
  }
}
  //Format the slot data in time slot format , remvoing the date from every timeslot and making it comman as a key
  private formatSlotsByDate(slots: string[]) {
    const result: Record<string, string[]> = {};

    slots.forEach(slot => {
      const [date, time] = slot.split(' ');
      if (!result[date]) {
        result[date] = [];
      }
      result[date].push(time);
    });

    return { date: result };
  }

  /**
   * @description Function to book appointment
   * @param dto
   * @returns
   */
  async bookAppointment(bookAppointmentDto: BookAppointmentDto, loginUser: ILoginUserData) {
    try {
      const { _id, langCode, companyId, timezone } = loginUser;
      const {
        assessmentId,
        appointmentTypeId,
        coachId,
        date,
        startTime,
        endTime,
        notes,
        cardToken,
      } = bookAppointmentDto;

      // Combine date and time into a moment in user's timezone
      const appointmentStart = moment.tz(`${date} ${startTime}`, 'YYYY-MM-DD HH:mm', timezone);
      const appointmentEnd = moment.tz(`${date} ${endTime}`, 'YYYY-MM-DD HH:mm', timezone);
      const dayName = appointmentStart.format('dddd');
      const now = moment.tz(timezone);

      if (appointmentStart.isSameOrBefore(now)) { //it means if appointmentStart datetime is before the current date (UTC)
        this.logger.warn(LogMessages?.APPOINTMENT_SERVICE?.CANNOT_BOOK_PAST_APPOINTMENT);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.CANNOT_BOOK_PAST_APPOINTMENT,
          error: ErrorMessages[langCode]?.CANNOT_BOOK_PAST_APPOINTMENT,
        });
      }

      // Convert start/end to UTC before querying MongoDB
      const appointmentStartUTC = appointmentStart.clone().utc().toDate();
      const appointmentEndUTC   = appointmentEnd.clone().utc().toDate();

      //Check if client is available for this day or not
      const coachAvailability = await this.weeklyAvailabilityModel
        .findOne({ coachId: new Types.ObjectId(coachId) })
        .lean();
      const dayAvailability = coachAvailability?.availability?.find(
        (a) => a.day === dayName && a.isAvailable,
      );
      if (!dayAvailability) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.COACH_NOT_AVAILABLE_THIS_DAY);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.COACH_NOT_AVAILABLE_THIS_DAY,
          error: ErrorMessages[langCode]?.COACH_NOT_AVAILABLE_THIS_DAY,
        });
      }


      //Check if user already have a pending booking for this assessment
      const checkPendingBooking = await this.appointmentModel.findOne({
        assessmentId: new Types.ObjectId(assessmentId),
        appointmentTypeId: new Types.ObjectId(appointmentTypeId),
        clientId: new Types.ObjectId(loginUser._id),
        isDeleted: false,
        status: {
          $nin: [AppointmentStatus.CANCELLED, AppointmentStatus.COMPLETED],
        },
        paymentStatus: {
          $nin: [PaymentStatus.FAILED],
        },
      });
      if (checkPendingBooking) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.USER_ALREADY_HAS_PENDING_BOOKING);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.USER_ALREADY_HAS_PENDING_BOOKING,
        });
      }

      //Check if user already have any other appointment scheudle for same time (irrespective of assessment  or coach)
      const checkOverlapBooking = await this.appointmentModel.findOne({
        clientId: new Types.ObjectId(loginUser._id),
        isDeleted: false,
        status: {
          $nin: [AppointmentStatus.CANCELLED, AppointmentStatus.COMPLETED],
        },
        paymentStatus: {
          $nin: [PaymentStatus.FAILED],
        },
        startDateTime: {
          $gt: appointmentStartUTC, 
          $lt: appointmentEndUTC,
        },
      });
      if (checkOverlapBooking && checkOverlapBooking.startDateTime < appointmentEndUTC) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.ANOTHER_APPOINTMENT_ALREADY_BOOKED)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.ANOTHER_APPOINTMENT_ALREADY_BOOKED,
        });
      }

      //Check if any apppointment with this date time alrady scheudle for coach by anyone 
      const slotAlreadyBooked = await this.appointmentModel.findOne({
        coachId: new Types.ObjectId(coachId),
        startDateTime: {
          $gt: appointmentStartUTC,
          $lt: appointmentEndUTC,
        },
        status: { $ne: AppointmentStatus.CANCELLED },
        paymentStatus: {
          $nin: [PaymentStatus.FAILED],
        },
        isDeleted:false,
      });
      if (slotAlreadyBooked) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.TIME_SLOT_ALREADY_BOOKED)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.TIME_SLOT_ALREADY_BOOKED,
          error: ErrorMessages[langCode]?.TIME_SLOT_ALREADY_BOOKED,
        });
      }

         // Save appointment
      let saveAppointmentData = {
        assessmentId: new Types.ObjectId(assessmentId),
        appointmentTypeId: new Types.ObjectId(appointmentTypeId),
        coachId: new Types.ObjectId(coachId),
        clientId: new Types.ObjectId(_id),
        startDateTime: appointmentStartUTC,
        endDateTime: appointmentEndUTC,
        startTime, //need to remvoe in next update
        endTime, //need to remvoe in next update
        notes,
        paymentStatus: PaymentStatus.NOT_APPLICABLE,
        status: AppointmentStatus.UPCOMING,
        createdBy: new Types.ObjectId(_id),
      }
   
      //check if appointment type is free or paid
      let appointmentTypeData = await this.appointmentTypeModel.findOne({
        _id: new Types.ObjectId(appointmentTypeId),
        isDeleted: false,
        isActive: true,
      });
      if(appointmentTypeData && appointmentTypeData.isPaid && appointmentTypeData.price > 0){
          saveAppointmentData.paymentStatus = PaymentStatus.PENDING;
          if(!cardToken || cardToken==""){
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: ErrorMessages[langCode]?.CARD_TOKEN_IS_REQUIRED,
            });
        }
      }   
      const newAppointment = new this.appointmentModel(saveAppointmentData);
      const data = await newAppointment.save();

      // If It is paid appointment , generate payment link
      if(appointmentTypeData && appointmentTypeData.isPaid && appointmentTypeData.price>0){
        if(!cardToken || cardToken==""){
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: ErrorMessages[langCode]?.CARD_TOKEN_IS_REQUIRED,
            });
        }
          let paymentData = {
            cardToken: cardToken,
            amount: appointmentTypeData.price,
            currency: 'usd',
            appointmentId: data._id,
            description: `Payment for appointment booking - ${data._id}`,
          }
          const paymentResponse = await this.handlePaymentForPaidAppointments(paymentData, loginUser);
          if (paymentResponse?.success) {
            await this.appointmentModel.findByIdAndUpdate(data._id, {
              paymentStatus: PaymentStatus.SUCCEEDED,
            });
          } else {
            await this.appointmentModel.findByIdAndUpdate(data._id, {
              paymentStatus: PaymentStatus.FAILED,
            });
            // You can also log or notify the user here
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: ErrorMessages[langCode]?.PAYMENT_FAILED_APPOINTMENT_NOT_BOOKED,
            });
          }
        
      }

      // Send notification to coach
      const notificationData: CreateNotificationDto = {
        sentBy: new Types.ObjectId(loginUser._id),
        sentTo: new Types.ObjectId(coachId),
        notificationType: NotificationType.APPOINTMNET,
        title: `New appointment is booked by ${loginUser.firstName} ${loginUser.lastName}`,
        description: `${loginUser.firstName} ${loginUser.lastName} has booked an appointment.`,
        icon: IconType.INFO,
      };
      this.notificationService.sendNotification(notificationData);

      const coachData = await this.userService.getByAttribute({
        _id: coachId,
      });

      // // Fetch assessment name if assessmentId is provided
      let assessmentName = '';
      if (assessmentId) {
        const assessment = await this.appointmentModel.db
          .collection('assessments')
          .findOne({ _id: new Types.ObjectId(assessmentId) });
        assessmentName = assessment?.title || '';
      }
      const companyData = await this.companyModel.findById({
        _id: new Types.ObjectId(companyId),
      });

    // Prepare shared mail data
    const userFullName = `${loginUser?.firstName ?? ''} ${loginUser?.lastName ?? ''}`.trim();
    const coachFullName = `${coachData?.firstName ?? ''} ${coachData?.lastName ?? ''}`.trim();

    // appointment times in both timezones
    const clientAppointmentStart = appointmentStart.clone().tz(timezone);
    const clientAppointmentEnd = appointmentEnd.clone().tz(timezone);
    const coachTimezone = coachData?.timezone || 'UTC';
    const coachAppointmentStart = appointmentStart.clone().tz(coachTimezone);
    const coachAppointmentEnd = appointmentEnd.clone().tz(coachTimezone);

      // Shared mail data (company info etc.)
      const baseMailData = {
        assessment_name: assessmentName?.[langCode] ?? '',
        company_name: companyData?.companyName ?? process.env.COMPANY_NAME,
        street_address: companyData?.address?.streetAddress || '',
        city: companyData?.address?.city || '',
        state: companyData?.address?.state || '',
        zip_code: companyData?.address?.zipcode || '',
        country: companyData?.address?.country || '',
        phone: companyData?.primaryContact?.primaryMobileNumber || '',
        meeting_url: coachData?.meetingLink || process.env.LOGIN_URL,
        appointmentStartUTC:appointmentStartUTC.toISOString(),
        appointmentEndUTC:appointmentEndUTC?.toISOString(),
      };

      // timezone strings
      const clientOffset = clientAppointmentStart.format('Z');
      const clientFullTimezone = `${timezone} (UTC${clientOffset})`;

      const coachOffset = coachAppointmentStart.format('Z');
      const coachFullTimezone = `${coachTimezone} (UTC${coachOffset})`;

      // Send email to the client
      const clientMailData = {
        ...baseMailData,
        user_name: userFullName,
        coach_name: coachFullName,
        email: loginUser?.email ?? '', 
        appointment_date: clientAppointmentStart.format('MM-DD-YYYY'),
        appointment_time: `${clientAppointmentStart.format('hh:mm A')} - ${clientAppointmentEnd.format('hh:mm A')}`,
        timezone: clientFullTimezone,
        appointmentStartDate:appointmentStartUTC?.toISOString()?.replace(/[-:]/g, "").split(".")[0] + "Z",
        appointmentEndDate:appointmentEndUTC?.toISOString()?.replace(/[-:]/g, "").split(".")[0] + "Z",
        userType:Roles.CLIENT
      };
      if(clientMailData?.email!=""){
          this.emailService.sendMailTemplate(
            clientMailData,
            EmailEnums.BOOK_APPOINTMENT,
            EmailTemplates.BOOK_APPOINTMENT,
          );
      }
      // Send email to the coach
      const coachMailData = {
        ...baseMailData,
        user_name: coachFullName,
        coach_name: userFullName, // Reverse so coach sees the client's name
        email: coachData?.email ?? '',
        appointment_date: coachAppointmentStart.format('MM-DD-YYYY'),
        appointment_time: `${coachAppointmentStart.format('hh:mm A')} - ${coachAppointmentEnd.format('hh:mm A')}`,
        timezone: coachFullTimezone,
        userType:Roles.COACH
      };
      if(coachMailData?.email!=""){
        this.emailService.sendMailTemplate(
        coachMailData,
        EmailEnums.BOOK_APPOINTMENT,
        EmailTemplates.BOOK_APPOINTMENT,
      );
      }


      // Create an event on google calendar for the appointment
      if (coachData?.googleCalendarSyncEnabled && coachData?.googleCalendarTokens?.access_token && coachData?.googleCalendarTokens.refresh_token) {
        const calendarEvent: any = {
          calendarId: coachData.googleCalendarId,
          summary: `${assessmentName?.[langCode]} - Appointment!`,
          description: `Appointment scheduled with ${userFullName} for assessment ${assessmentName?.[langCode]}.`,
          start: {
            dateTime: appointmentStartUTC.toISOString(),
            timeZone: timezone,
          },
          end: {
            dateTime: appointmentEndUTC.toISOString(),
            timeZone: timezone,
          },
            organizer: {
              email: coachData?.googleCalendarUserInfo?.email,
              displayName: coachFullName,
            },
          attendees: [
            {
              email: loginUser?.email,
              displayName: `${loginUser?.firstName} ${loginUser?.lastName}`,
              responseStatus:`accepted`,
            }
          ],
          location: coachData.meetingLink || '', 
        };
        let expiryDateValue:any = coachData?.googleCalendarTokens?.expiry_date || '';
        // If expiryDate is  number (Unix timestamp), convert to Date
        if (typeof expiryDateValue === 'number') {
          expiryDateValue = new Date(expiryDateValue);
        }
        const createEventPayload = {
          calendarId: coachData.googleCalendarId || 'primary', // Use 'primary' if no calendarId is provided
          accessToken: coachData.googleCalendarTokens?.access_token || '',
          refreshToken: coachData.googleCalendarTokens?.refresh_token || '',
          expiryDate: expiryDateValue,
          eventDetails: calendarEvent,
        }
        const eventResp =  await this.googleCalendarService.createEvent(createEventPayload);
        if(eventResp){  
          //save calander event response in the appointment table
          await this.appointmentModel.findByIdAndUpdate({ _id: data._id }, {googleCalendarEvent: eventResp}, {new: true});
        }
      }

      return data;
    } catch (error) {
      this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_CREATE_APPOINTMENT, error);
      throw error;
    }
  }

 async handlePaymentForPaidAppointments(paymentData: any, loginUser: ILoginUserData) {
  const { langCode, _id } = loginUser;
  const { currency, description, amount, cardToken, appointmentId } = paymentData;

  try {
    // Step 1: Attempt charge
    const charge: any = await this.stripeService.chargeCustomer(
      loginUser,
      parseFloat((amount * 100).toFixed(2)), // Convert to cents
      currency,
      cardToken,
      description,
    );

    const isSuccess = charge && charge.status === PaymentStatus.SUCCEEDED;

    // Step 2: Save payment history
    const paymentHistory = new this.paymentHistory({
      userId: new Types.ObjectId(_id),
      appointmentId,
      paymentFor:PaymentFor.APPOINTMENT,
      amount,
      stripePaymentIntentId: charge?.id || '',
      paymentDate: new Date(),
      metaData: charge,
      status: isSuccess ? PaymentStatus.SUCCEEDED : PaymentStatus.FAILED,
    });

    await paymentHistory.save();

    // Step 3: Handle success/failure responses
    if (!isSuccess) {
      this.logger.log(LogMessages.APPOINTMENT_SERVICE.STRIPE_PAYMENT_FAILED);
      return { success: false, status: PaymentStatus.FAILED };
    }

    return { success: true, status: PaymentStatus.SUCCEEDED };
  } catch (error) {
    this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_PAY_FOR_APPOINTMENT, error);

    // Step 4: Log failed payment attempt
    await this.paymentHistory.create({
      userId: new Types.ObjectId(_id),
      appointmentId,
      paymentFor: PaymentFor.APPOINTMENT,
      amount,
      stripePaymentIntentId: '',
      paymentDate: new Date(),
      metaData: { error: error.message },
      status: PaymentStatus.FAILED,
    });

    return { success: false, status: PaymentStatus.FAILED };
  }
}


  /**
   * @description Function to get appointments list
   * @param query
   * @returns
   */
  async  getAppointmentsList(
    query: GetAppointmentsDto,
    loginUser: ILoginUserData,
  ) {
    try {
      const {
        coachId,
        status,
        search,
        page = 1,
        limit = 10,
        sortField = 'date',
        sortOrder = 'asc',
        pagination = true,
      } = query;

      const skip = (page - 1) * limit;
      const sortDirection = sortOrder === 'asc' ? 1 : -1;

      const match: any = {
        paymentStatus: { $nin: [PaymentStatus.FAILED, PaymentStatus.PENDING] }
      };
      const { roleNames } = loginUser;

      //Role-based filtering
      if (roleNames.includes(Roles.CLIENT)) {
        const getTeamData = await this.teamService.getMyTeams(loginUser);
        const teamIds = getTeamData.map((t) => t.teamId).filter(Boolean);

        match.$or = [
          { clientId: new Types.ObjectId(loginUser._id) },
          { teamId: { $in: teamIds } },
        ];
      } else if (
        roleNames.includes(Roles.COACH) ||
        roleNames.includes(Roles.ADMIN)
      ) {
        match.coachId = new Types.ObjectId(loginUser._id);
      }

      if (coachId) {
        match.coachId = new Types.ObjectId(coachId);
      }

      const now = new Date();

      //Status conditions
      if (status === AppointmentStatus.PENDING) {
        match.$and = [
          { status: AppointmentStatus.UPCOMING },
          { startDateTime: { $lte: now } },
        ];
      } else if (status === AppointmentStatus.UPCOMING) {
        match.$and = [{ status: status }, { startDateTime: { $gte: now } }];
      } else if (status) {
        match.status = status;
      }

      //Month filter
      if (query.month) {
        const [year, month] = query.month.split('-').map(Number);
        const from = new Date(year, month - 1, 1);
        const to = new Date(year, month, 0, 23, 59, 59, 999);

        match.startDateTime = {
          $gte: from,
          $lte: to,
        };
      }

      const matchSearch: any = search
        ? {
            $or: [
              { 'clientDetails.firstName': { $regex: search, $options: 'i' } },
              { 'clientDetails.lastName': { $regex: search, $options: 'i' } },
              { 'coachDetails.firstName': { $regex: search, $options: 'i' } },
              { 'coachDetails.lastName': { $regex: search, $options: 'i' } },
            ],
          }
        : {};

      const basePipeline: any[] = [
        { $match: match },

        //Client details (only active clients)
        {
          $lookup: {
            from: 'users',
            let: { clientId: '$clientId' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$_id', '$$clientId'] },
                      { $eq: ['$isDeleted', false] },
                    ],
                  },
                },
              },
              {
                $project: {
                  firstName: 1,
                  lastName: 1,
                  profileImageUrl: 1,
                },
              },
            ],
            as: 'clientDetails',
          },
        },
        {
          $unwind: {
            path: '$clientDetails',
            preserveNullAndEmptyArrays: true,
          },
        },

        //Coach details
        {
          $lookup: {
            from: 'users',
            localField: 'coachId',
            foreignField: '_id',
            as: 'coachDetails',
          },
        },
        {
          $unwind: {
            path: '$coachDetails',
            preserveNullAndEmptyArrays: true,
          },
        },

        //Assessment details
        {
          $lookup: {
            from: 'assessments',
            localField: 'assessmentId',
            foreignField: '_id',
            as: 'assessmentDetail',
          },
        },
        {
          $unwind: {
            path: '$assessmentDetail',
            preserveNullAndEmptyArrays: true,
          },
        },

        //Team details
        {
          $lookup: {
            from: 'teams',
            localField: 'teamId',
            foreignField: '_id',
            as: 'teamDetail',
          },
        },
        {
          $unwind: {
            path: '$teamDetail',
            preserveNullAndEmptyArrays: true,
          },
        },

        //Appointment type
        {
          $lookup: {
            from: 'appointment_types',
            localField: 'appointmentTypeId',
            foreignField: '_id',
            as: 'appointmentTypeDetail',
          },
        },
        {
          $unwind: {
            path: '$appointmentTypeDetail',
            preserveNullAndEmptyArrays: true,
          },
        },

        ...(search ? [{ $match: matchSearch }] : []),
        { $sort: { [sortField]: sortDirection } },
      ];

      if (pagination) {
        basePipeline.push({ $skip: skip }, { $limit: limit });
      }

      //Adjust status dynamically
      basePipeline.push({
        $addFields: {
          status: {
            $cond: {
              if: {
                $and: [
                  { $eq: ['$status', 'upcoming'] },
                  { $lte: ['$startDateTime', now] },
                ],
              },
              then: 'pending',
              else: '$status',
            },
          },
        },
      });

      //Final projection
      basePipeline.push({
        $project: {
          _id: 1,
          coachId: 1,
          clientId: 1,
          startTime: 1,
          endTime: 1,
          status: 1,
          notes: 1,
          teamId: 1,
          createdAt: 1,
          updatedAt: 1,
          startDateTime: 1,
          endDateTime: 1,
          appointmentTypeId: 1,
          isTeamAppointment: 1,
          assessmentId: 1,
          clientDetails: {
            firstName: '$clientDetails.firstName',
            lastName: '$clientDetails.lastName',
            profileImageUrl: '$clientDetails.profileImageUrl',
          },
          teamDetail: {
            teamName: '$teamDetail.name',
          },
          coachDetails: {
            firstName: '$coachDetails.firstName',
            lastName: '$coachDetails.lastName',
            profileImageUrl: '$coachDetails.profileImageUrl',
          },
          assessmentDetail: {
            title: '$assessmentDetail.title',
            price: '$assessmentDetail.price',
            description: '$assessmentDetail.description',
            thumbnail: '$assessmentDetail.thumbnail',
          },
          appointmentTypeDetail: {
            name: '$appointmentTypeDetail.name',
            description: '$appointmentTypeDetail.description',
            duration: '$appointmentTypeDetail.duration',
          },
        },
      });

      const [result, totalResult] = await Promise.all([
        this.appointmentModel.aggregate(basePipeline),
        pagination
          ? this.appointmentModel.aggregate([
              ...basePipeline.slice(
                0,
                basePipeline.findIndex((p) => Object.keys(p)[0] === '$sort'),
              ),
              { $count: 'total' },
            ])
          : [{ total: null }],
      ]);

      const total = totalResult.length > 0 ? totalResult[0].total : null;

      //Presigned URL for profile images
      for (let i = 0; i < result.length; i++) {
        const clientImage = result[i]?.clientDetails?.profileImageUrl;
        const coachImage = result[i]?.coachDetails?.profileImageUrl;

        if (clientImage) {
          result[i].clientDetails.profileImageUrl =
            await this.s3Service.getPresignedUrl(clientImage);
        }

        if (coachImage) {
          result[i].coachDetails.profileImageUrl =
            await this.s3Service.getPresignedUrl(coachImage);
        }
      }

      return pagination
        ? {
            result,
            total,
            page,
            limit,
          }
        : {
            result,
          };
    } catch (error) {
      this.logger.error(
        LogMessages.APPOINTMENT_SERVICE.FAILED_TO_GET_LIST_APPOINTMENT,
        error,
      );
      throw error;
    }
  }



  /**
   * @description Function to mark appointment as complete
   * @param getDto
   * @param loginUser
   * @returns
   */
  async markAsCompleteAppointment(getDto: GetDto, loginUser: ILoginUserData) {
    try {
      const { roleNames, langCode, companyId } = loginUser;

      // Fetch the appointment
      const appointmentExist = await this.appointmentModel.findById(getDto.id);
      if (!appointmentExist) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.APPOINTMENT_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.APPOINTMENT_NOT_FOUND,
          error: ErrorMessages[langCode]?.APPOINTMENT_NOT_FOUND,
        });
      }
      // Check time difference
      const now = new Date();
      const startDateTime = new Date(appointmentExist.startDateTime);

      if (startDateTime > now) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.APPOINTMENT_NOT_STARTED_YET);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.APPOINTMENT_NOT_STARTED_YET,
          error: ErrorMessages[langCode]?.APPOINTMENT_NOT_STARTED_YET,
        });
      }
      const appointment = await this.appointmentModel.findOneAndUpdate(
        { _id: getDto.id },
        { $set: { status: AppointmentStatus.COMPLETED } },
        { new: true },
      );
      if (!appointment) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.APPOINTMENT_NOT_UPDATED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.APPOINTMENT_NOT_FOUND,
          error: ErrorMessages[langCode]?.APPOINTMENT_NOT_FOUND,
        });
      }

      // Fetch coach data
      const coachData = await this.userService.getByAttribute({
        _id: appointment.coachId,
      });

      // Format appointment time
      const appointmentTime =
        appointment.startTime && appointment.endTime
          ? `${appointment.startTime} - ${appointment.endTime}`
          : '';

      // Fetch client data
      const clientData = await this.userService.getByAttribute({
        _id: appointment.clientId,
      });
      // Fetched company
      const companyData = await this.companyModel.findById({
        _id: new Types.ObjectId(companyId),
      });

      //Email data
      const mailData = {
        user_name: `${clientData?.firstName || ''} ${clientData?.lastName || ''}`,
        email: clientData?.email || '',
        coach_name: `${coachData?.firstName || ''} ${coachData?.lastName || ''}`,
        appointment_date: appointment.startDateTime
          ? moment(appointment.startDateTime).format('YYYY-MM-DD')
          : '',
        appointment_time: appointmentTime,
        completed_by: `${loginUser.firstName} ${loginUser.lastName}`,
        dashboardUrl: coachData?.meetingLink || '',
        company_name: companyData?.companyName ?? process.env.COMPANY_NAME,
        street_address: companyData?.address?.streetAddress || '',
        city: companyData?.address?.city || '',
        state: companyData?.address?.state || '',
        zip_code: companyData?.address?.zipcode || '',
        country: companyData?.address?.country || '',
        phone: companyData?.primaryContact?.primaryMobileNumber || '',
      };

      this.emailService.sendMailTemplate(
        mailData,
        EmailEnums.COMPLETE_APPOINTMENT,
        EmailTemplates.COMPLETE_APPOINTMENT,
      );

      return true;
    } catch (error) {
      this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_MARK_AS_COMPLETE_APPOINTMENT, error);
      throw error;
    }
  }

  /**
   * @description Function to cancel appointment
   * @param cancelDto
   * @param loginUser
   * @returns
   */
  async cancelAppointment(
    cancelDto: CancelAppointmentDto,
    loginUser: ILoginUserData,
  ) {
    try {
      const { _id, companyId, langCode, timezone ,roleNames} = loginUser;
      // Fetch the appointment
      // const appointment = await this.appointmentModel.findById(cancelDto.id);
     const appointmentData = await this.appointmentModel.aggregate([
      {
        $match: { _id: new Types.ObjectId(cancelDto.id) }
      },
      {
        $lookup: {
          from: "teams",
          localField: "teamId",
          foreignField: "_id",
          as: "teamDetail"
        }
      },
      {
        $unwind: {
          path: "$teamDetail",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: "team_members",
          localField: "teamDetail._id",
          foreignField: "teamId",
          as: "teamMembers",
          pipeline: [
            {
              $lookup: {
                from: "users",
                localField: "userId",
                foreignField: "_id",
                as: "user"
              }
            },
            { $unwind: "$user" },
            {
              $project: {
                _id: 1,
                userId: "$user._id",   // overwrite with userId
                email: "$user.email",  // flatten email
                timezone:"$user.timezone"
              }
            }
          ]
        }
      },
      {
        $project: {
          _id: 1,
          appointmentTypeId:1,
          assessmentId:1,
          startDateTime:1,
          endDateTime:1,
          isTeamAppointment:1,
          coachId:1,
          clientId:1,
          status:1,
          googleCalendarEvent:1,
          "teamDetail._id": 1,
          "teamDetail.name": 1,
          "teamDetail.description": 1,
          teamMembers: 1
        }
      }
    ]);

    const appointment = appointmentData?.[0] ;
      if (!appointment) {
        this.logger.log(LogMessages.APPOINTMENT_SERVICE.APPOINTMENT_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.APPOINTMENT_NOT_FOUND,
          error: ErrorMessages[langCode]?.APPOINTMENT_NOT_FOUND,
        });
      }
      if(appointment?.isTeamAppointment){
        //check if user is a client or coach/admin
        if(roleNames.includes(Roles.CLIENT)){
           throw new RpcException({
            statusCode: StatusCodeEnum.UNAUTHORIZED,
            message: ErrorMessages[langCode]?.CANNOT_CANCEL_TEAM_APPOINTMENT,
        });
        }
      }

      // // Update status to CANCELLED
      await this.appointmentModel.findOneAndUpdate(
        { _id: cancelDto.id },
        {
          $set: {
            reason: cancelDto.reason,
            status: AppointmentStatus.CANCELLED,
            canceledBy:new Types.ObjectId(_id) // canceled by login user
          },
        },

        { new: true },
      );

      // // // Fetched company
      const companyData = await this.companyModel.findById({
        _id: new Types.ObjectId(companyId),
      });

      // Fetch both coach and client data for email
    // --- Decide who to notify (important!) ---
    let recipientUser: any; // the user who should receive the email
    let coachData: any;     // always fetch coach for Google Calendar

    if (appointment.isTeamAppointment) {
    // Team appointment → notify all team members
    coachData = await this.userService.getByAttribute({ _id: appointment.coachId });
    } else {
      // Non-team → need to decide
      coachData = await this.userService.getByAttribute({ _id: appointment.coachId });
      if (appointment.coachId.toString() === loginUser._id.toString()) {
        // Coach cancelled → notify client
        recipientUser = await this.userService.getByAttribute({ _id: appointment.clientId });
      } else {
        // Client cancelled → notify coach
        recipientUser = coachData;
      }
    }
   
    if (appointment.isTeamAppointment) {
      for (const member of appointment.teamMembers) {
        if (!member?.email) continue;

        const memberTz = member?.timezone || timezone || "UTC";
        const start = moment(appointment.startDateTime).tz(memberTz);
        const end = moment(appointment.endDateTime).tz(memberTz);
        const appointmentDateTime = `${start.format("MM-DD-YYYY")} at ${start.format("hh:mm A")} - ${end.format("hh:mm A")} ${memberTz} (UTC${start.format("Z")})`;

        const mailData = {
          user_name: `${loginUser.firstName} ${loginUser.lastName}`,
          email: member.email,
          coach_name: `${coachData?.firstName || ""} ${coachData?.lastName || ""}`,
          appointment_date: start.format("YYYY-MM-DD"),
          appointment_time: appointmentDateTime,
          cancelled_by: `${loginUser.firstName} ${loginUser.lastName}`,
          company_name: companyData?.companyName ?? process.env.COMPANY_NAME,
          street_address: companyData?.address?.streetAddress || "",
          city: companyData?.address?.city || "",
          state: companyData?.address?.state || "",
          zip_code: companyData?.address?.zipcode || "",
          country: companyData?.address?.country || "",
          phone: companyData?.primaryContact?.primaryMobileNumber || "",
        };

        await this.emailQueue.addToQueue(
          EmailTemplates.CANCEL_APPOINTMENT,
          mailData,
          member.email,
          EmailEnums.CANCEL_APPOINTMENT
        );
      }
    } else if (recipientUser?.email) {
        // Non-team appointment → single recipient
        const userTz = recipientUser?.timezone || timezone || "UTC";
        const start = moment(appointment.startDateTime).tz(userTz);
        const end = moment(appointment.endDateTime).tz(userTz);
        const appointmentDateTime = `${start.format("MM-DD-YYYY")} at ${start.format("hh:mm A")} - ${end.format("hh:mm A")} ${userTz} (UTC${start.format("Z")})`;

        const mailData = {
          user_name: `${loginUser.firstName} ${loginUser.lastName}`,
          email: recipientUser.email,
          coach_name: `${coachData?.firstName || ""} ${coachData?.lastName || ""}`,
          appointment_date: start.format("YYYY-MM-DD"),
          appointment_time: appointmentDateTime,
          cancelled_by: `${loginUser.firstName} ${loginUser.lastName}`,
          company_name: companyData?.companyName ?? process.env.COMPANY_NAME,
          street_address: companyData?.address?.streetAddress || "",
          city: companyData?.address?.city || "",
          state: companyData?.address?.state || "",
          zip_code: companyData?.address?.zipcode || "",
          country: companyData?.address?.country || "",
          phone: companyData?.primaryContact?.primaryMobileNumber || "",
        };

        await this.emailQueue.addToQueue(
          EmailTemplates.CANCEL_APPOINTMENT,
          mailData,
          recipientUser.email,
          EmailEnums.CANCEL_APPOINTMENT
        );
    }

    //cancel appointment from google calendar from coach/admin
    
    if (coachData?.googleCalendarTokens?.access_token && coachData?.googleCalendarTokens?.refresh_token) { 
      try{
          const expiryDate = coachData.googleCalendarTokens.expiry_date
          ? new Date(coachData.googleCalendarTokens.expiry_date)
          : new Date(); 
          await this.googleCalendarService.cancelEvent({
            calendarId: coachData.googleCalendarId || 'primary',
            eventId:appointment?.googleCalendarEvent?.id,
            accessToken: coachData.googleCalendarTokens.access_token,
            refreshToken: coachData.googleCalendarTokens.refresh_token,
            expiryDate: new Date(expiryDate),
          })
      }catch(e){
            this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_CANCEL_EVENT_IN_CALENDAR);}
            return true;
        }
    }
    catch (error) {
      this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_CANCEL_APPOINTMENT, error);
      throw error;
    }
  }

  /**
   * @description Function to get appointment
   * @param getDto
   * @param loginUser
   * @returns
   */
  async getAppointment(getDto: GetDto, loginUser: ILoginUserData) {
    try {
      const matchCondition: any = {
        _id: new Types.ObjectId(getDto.id),
        isDeleted: false,
      };
      const basePipeline: any[] = [
        { $match: matchCondition },
        {
          $lookup: {
            from: 'users',
            localField: 'clientId',
            foreignField: '_id',
            as: 'clientDetails',
          },
        },
        {
          $unwind: {
            path: '$clientDetails',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'coachId',
            foreignField: '_id',
            as: 'coachDetails',
          },
        },
        {
          $unwind: {
            path: '$coachDetails',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'assessments',
            localField: 'assessmentId',
            foreignField: '_id',
            as: 'assessmentDetail',
          },
        },
        {
          $unwind: {
            path: '$assessmentDetail',
            preserveNullAndEmptyArrays: true,
          },
        },
         {
          $lookup: {
            from: 'teams',
            localField: 'teamId',
            foreignField: '_id',
            as: 'teamDetails',
          },
        },
        {
          $unwind: {
            path: '$teamDetails',
            preserveNullAndEmptyArrays: true,
          },
        },
        
        {
          $lookup: {
            from: 'appointment_types',
            localField: 'appointmentTypeId',
            foreignField: '_id',
            as: 'appointmentTypeDetail',
          },
        },
        {
          $unwind: {
            path: '$appointmentTypeDetail',
            preserveNullAndEmptyArrays: true,
          },
        },
      ];

      const now = new Date();
      // Add dynamic status adjustment based on current date
      basePipeline.push({
        $addFields: {
          status: {
            $cond: {
              if: {
                $and: [
                  { $eq: ['$status', 'upcoming'] },
                  { $lte: ['$startDateTime', now] },
                ],
              },
              then: 'pending',
              else: '$status',
            },
          },
        },
      });
      // Project final fields
      basePipeline.push({
        $project: {
          _id: 1,
          coachId: 1,
          clientId: 1,
          startTime: 1,
          endTime: 1,
          status: 1,
          notes: 1,
          createdAt: 1,
          updatedAt: 1,
          startDateTime: 1,
          endDateTime: 1,
          appointmentTypeId: 1,
          assessmentId: 1,
          teamId:1,
          isTeamAppointment:1,
          reason: 1,
          clientDetails: {
            firstName: '$clientDetails.firstName',
            lastName: '$clientDetails.lastName',
            email: '$clientDetails.email',
            profileImageUrl: '$clientDetails.profileImageUrl',
          },
          teamDetail: {
            teamName: '$teamDetails.name',
          },
          coachDetails: {
            firstName: '$coachDetails.firstName',
            lastName: '$coachDetails.lastName',
            meetingLink: '$coachDetails.meetingLink',
            email: '$coachDetails.email',
            profileImageUrl: '$coachDetails.profileImageUrl',
          },
          assessmentDetail: {
            title: '$assessmentDetail.title',
            price: '$assessmentDetail.price',
            description: '$assessmentDetail.description',
            thumbnail: '$assessmentDetail.thumbnail',
          },
          appointmentTypeDetail: {
            name: '$appointmentTypeDetail.name',
            description: '$appointmentTypeDetail.description',
            duration: '$appointmentTypeDetail.duration',
          },
        },
      });

      const [result] = await this.appointmentModel.aggregate(basePipeline);

      if (!result) {
        this.logger.error(LogMessages.APPOINTMENT_SERVICE.APPOINTMENT_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[loginUser.langCode]?.APPOINTMENT_NOT_FOUND,
          error: ErrorMessages[loginUser.langCode]?.APPOINTMENT_NOT_FOUND,
        });
      }
      // Helper to update a field with presigned URL if present
      const updatePresignedUrl = async (obj: any, field: string) => {
        if (obj?.[field]) {
          obj[field] = await this.s3Service.getPresignedUrl(obj[field]);
        }
      };

      await Promise.all([
        updatePresignedUrl(result.assessmentDetail,'thumbnail'),
        updatePresignedUrl(result.clientDetails,'profileImageUrl'),
        updatePresignedUrl(result.coachDetails,'profileImageUrl'),
      ]);

      return result;
    } catch (error) {
      this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_GET_APPOINTMENT, error);
      throw error;
    }
  }

   /* Get google calendar events */
  async getGoogleCalendarEvents(calendarEventDto:CalendarEventDto, loginUser: ILoginUserData): Promise<any> {
   try{
    const { _id , langCode} = loginUser;
    const {startDate, endDate} = calendarEventDto;
    
    // Get user clanderId and accessToken
    let userDetail = await this.userService.findUserById(_id)
    if (!userDetail) {
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.USER_NOT_FOUND,
      });
    }

    let events:any= [];
    if(userDetail?.googleCalendarSyncEnabled){
        const calendarId = userDetail?.googleCalendarId || 'primary';
        const accessToken = userDetail?.googleCalendarTokens?.access_token;
        const refreshToken = userDetail?.googleCalendarTokens?.refresh_token;
        const tokenExpiry = userDetail?.googleCalendarTokens?.expiry_date;
        if (!accessToken || !refreshToken || !tokenExpiry) {
          this.logger.log(LogMessages.USER_SERVICE.GOOGLE_ACCESS_TOKEN_NOT_FOUND);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.GOOGLE_ACCESS_TOKEN_NOT_FOUND,
          });
        } else {
          const eventData = {
            calendarId: calendarId,
            accessToken: accessToken,
            refreshToken: refreshToken,
            expiryDate: new Date(tokenExpiry),
            startDate: startDate ? new Date(startDate) : moment().startOf('month').toDate(),
            endDate: endDate ? new Date(endDate) : moment().endOf('month').toDate(),
          };
          try{
            events = await this.googleCalendarService.getEvents(eventData);
            if (Array.isArray(events) && events.length > 0) {
              events = events.map((event: any) => ({
                _id: event.id,
                htmlLink: event.htmlLink || '',
                title: event?.summary || 'HWH Appointment',
                description: event?.description || '',
                eventType: event.eventType || 'google-calendar',
                startDateTime: event.start?.dateTime,
                endDateTime: event.end?.dateTime,
              }));
            }
             
          }catch(error) {
            events = [];
          }
        }
    }
      //fetch appointment list
      let appointment = await this.getAppointmentListForCalendar(calendarEventDto, loginUser);
      let allEvents = [];
      if (appointment && appointment.length > 0 && events && events.length > 0) {
        const googleEventIdsToSkip = appointment
          .filter((appt: any) => appt.eventType === 'hwh-appointment' && appt.googleCalendarEvent && appt.googleCalendarEvent.id)
          .map((appt: any) => appt.googleCalendarEvent.id);

        events = events.filter((event: any) => !googleEventIdsToSkip.includes(event._id));
      }
      if(appointment && appointment.length > 0) {
        allEvents = events.concat(appointment);
      }else{
        allEvents = events;
      }
      return allEvents
   }catch(error) {
      this.logger.error(LogMessages?.APPOINTMENT_SERVICE?.FAILED_TO_GET_GOOGLE_CALENDAR_EVENTS, error);
      throw error;
    } 
  
  }

  async getAppointmentListForCalendar(query: any,loginUser: ILoginUserData) : Promise<any> {
    try {
      const {
        coachId,
        status,
      } = query;
      const match: any = {};
      const { roleNames } = loginUser;

      if (roleNames.includes(Roles.CLIENT)) {
        // get the teams of the client 
        const getTeamIds = await this.teamService.getMyTeams(loginUser);
        const teamIds = getTeamIds.map((t) => t.teamId).filter(Boolean);
        match.$or = [
          { clientId: new Types.ObjectId(loginUser._id) },
          { teamId: { $in: teamIds } },
        ];
       
      } else if (
        roleNames.includes(Roles.COACH) ||
        roleNames.includes(Roles.ADMIN)
      ) {
        // if login user is coach or subcoach of the team
        const getTeamIds = await this.teamService.getTeamsForCoachOrSubcoach(loginUser);
        const teamIds = getTeamIds.map((t) => t._id).filter(Boolean);
        match.$or = [
          { coachId: new Types.ObjectId(loginUser._id) },
          { teamId: { $in: teamIds } },
        ];
      }
      if (coachId) {
        match.coachId = new Types.ObjectId(coachId);
      }
      const now = new Date();
      if (status === AppointmentStatus.PENDING) {
        match.$and = [
          { status: AppointmentStatus.UPCOMING },
          { startDateTime: { $lte: now } },
        ];
      } else if (status === AppointmentStatus.UPCOMING) {
        match.$and = [{ status: status }, { startDateTime: { $gte: now } }];
      } else if (status) {
        match.status = status;
      }
      // Handle month filter get year and month
      if (query.month) {
        const [year, month] = query.month.split('-').map(Number);
        const from = new Date(year, month - 1, 1);
        const to = new Date(year, month, 0, 23, 59, 59, 999); // End of the month

        match.startDateTime = {
          $gte: from,
          $lte: to,
        };
      }

      const basePipeline: any[] = [
        { $match: match },
        {
          $lookup: {
            from: 'assessments',
            localField: 'assessmentId',
            foreignField: '_id',
            as: 'assessmentDetail',
          },
        },
        {
          $unwind: {
            path: '$assessmentDetail',
            preserveNullAndEmptyArrays: true,
          },
        },
        {$addFields: {
          eventType:'hwh-appointment',
        }}
      ];
      
       // Add dynamic status adjustment based on current date
      basePipeline.push({
        $addFields: {
          status: {
            $cond: {
              if: {
                $and: [
                  { $eq: ['$status', 'upcoming'] },
                  { $lte: ['$startDateTime', now] },
                ],
              },
              then: 'pending',
              else: '$status',
            },
          },
        },
      });

      // Project final fields
      basePipeline.push({
        $project: {
          _id: 1,
          coachId: 1,
          status:1,
          startDateTime: 1,
          endDateTime: 1,
          eventType: 1,
          title: '$assessmentDetail.title.en',
          description: '$assessmentDetail.description.en',
          googleCalendarEvent:1
        },
      });


      const result = await this.appointmentModel.aggregate(basePipeline);
      return result;
    } catch (error) {
      this.logger.error(LogMessages?.APPOINTMENT_SERVICE?.FAILED_TO_GET_LIST_APPOINTMENT, error);
      throw error;
    }
  }

  /* Team Appoitnment Booking */
  
  /**
   * @description Function to book appointment
   * @param dto
   * @returns
   */
 async bookTeamAppointment(
  bookTeamAppointmentDto: BookTeamAppointmentDto,
  loginUser: ILoginUserData,
) {
  try {
    const { _id, langCode, companyId, firstName, lastName, email } = loginUser;
    const {
      teamId,
      appointmentTypeId,
      date,
      startTime,
      endTime,
      notes,
      meetingUrl,
      timezone,
    } = bookTeamAppointmentDto;

    // Validate appointment date
    const { appointmentStart, appointmentEnd } = this.appointmentHelperService.getAppointmentTimes(
      date,
      startTime,
      endTime,
      timezone,
    );

    await this.appointmentHelperService.validateAppointmentNotInPast(appointmentStart, timezone, langCode);
    await this.appointmentHelperService.checkCoachConflicts(_id, appointmentStart, appointmentEnd, langCode);
    await this.appointmentHelperService.checkTeamConflicts(teamId, appointmentStart, appointmentEnd, langCode);
    await this.appointmentHelperService.checkGoogleCalendarConflicts(loginUser, appointmentStart, appointmentEnd, langCode);

    // Get team details
    const teamDetails = await this.teamService.getTeamListForAppointment(teamId);
    if (!teamDetails) {
      this.logger.log(LogMessages?.APPOINTMENT_SERVICE?.TEAM_NOT_FOUND);
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.TEAM_NOT_FOUND,
      });
    }

    // Save appointment
    const newAppointment = await this.appointmentHelperService.saveAppointment({
      appointmentTypeId,
      coachId: _id,
      teamId,
      companyId,
      appointmentStart,
      appointmentEnd,
      startTime,
      endTime,
      notes,
      meetingUrl,
    });

    // Prepare common mail data
    const baseMailData = this.appointmentHelperService.prepareMailData(
      date,
      startTime,
      endTime,
      meetingUrl,
      teamDetails?.name,
      timezone,
      firstName,
      lastName,
      appointmentStart,
      appointmentEnd,
    );

    // Send notifications
    await this.appointmentHelperService.sendCoachEmail(baseMailData, email);
    await this.appointmentHelperService.sendTeamEmails(baseMailData, teamDetails, timezone);
    // Send email if subCoach exists
    if (teamDetails.subCoach && teamDetails.subCoach.email) {
      let subCoachEmailData = {...baseMailData};
      subCoachEmailData.coachName = `${teamDetails.subCoach.firstName} ${teamDetails.subCoach.lastName}`;
      await this.appointmentHelperService.sendSubCoachEmail(subCoachEmailData, teamDetails.subCoach.email, teamDetails, teamDetails?.subCoach?.timezone);
    }
  
 

    // Create Google Calendar Event
    await this.appointmentHelperService.createGoogleCalendarEvent(loginUser, teamDetails, {
      notes,
      meetingUrl,
      firstName,
      lastName,
      appointmentStart,
      appointmentEnd,
      newAppointmentId: newAppointment._id,
    });

    return true;
  } catch (error) {
    this.logger.error(LogMessages.APPOINTMENT_SERVICE.FAILED_TO_CREATE_APPOINTMENT, error);
    throw error;
  }
}

  
}
