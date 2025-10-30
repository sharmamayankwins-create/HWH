import { Injectable } from '@nestjs/common';
import { CreateAppointmentTypeDto, GetAppointmentTypeDto,  ListAssessmentTypeDto, RemoveDto, UpdateAppointmentTypeDto } from './dto/appointment-type.dto';
import {
  StatusCodeEnum,
  ErrorMessages,
  ILoginUserData,
  AppLogger,
  AppointmentType,
  AppointmentTypeDocument,
  LogMessages,
  Roles,
  PaginationParams
} from '@app/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RpcException } from '@nestjs/microservices';
import { UpdateCouponStatusDto } from 'apps/general/src/coupon/dto/coupon.dto';

@Injectable()
export class AppointmentTypeService {
    private readonly logger: AppLogger;
    constructor(
      @InjectModel(AppointmentType.name)
      private appointmentTypeModel: Model<AppointmentTypeDocument>,
      private readonly loggerService: AppLogger,
    ) {
        this.logger = this.loggerService.withContext(AppointmentTypeService.name);
      }

      // Create Appointment Type
   async createAppointmentType(
    createAppointmentTypeDto: CreateAppointmentTypeDto,
    loginUser: ILoginUserData,
  ): Promise<AppointmentType> {
    try {
      const { _id: userId, langCode, companyId } = loginUser;
    
      // Deconstruct DTO fields 
      const {
        name,
        description,
        duration,
        price,
        isPaid,
      } = createAppointmentTypeDto;
    
      // Duplicate check -> coach specific and company specific, case-insensitive
      const existingType = await this.appointmentTypeModel.findOne({
        name:{ $regex: `^${name}$`, $options: 'i' },
        coachId: new Types.ObjectId(userId),
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      });
    
      if (existingType) {
        this.logger.log(LogMessages.APPOINTMENT_TYPE_SERVICE.APPOINTMENT_TYPE_ALREADY_EXISTS);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.APPOINTMENT_TYPE_ALREADY_EXISTS,
        });
      }
    
      // Create the record (we assume validated DTO contains correct values)
      const newAppointmentType = new this.appointmentTypeModel({
        name: name.trim(),
        description,
        duration,
        price: isPaid ? price : 0, 
        isPaid,
        companyId: new Types.ObjectId(companyId),
        coachId: new Types.ObjectId(userId),
        createdBy: new Types.ObjectId(userId),
      });
    
      const saved = await newAppointmentType.save();
      return saved;
    } catch (error) {
      this.logger.error(
        LogMessages.APPOINTMENT_TYPE_SERVICE.FAILED_TO_CREATE_APPOINTMENT_TYPE,
        error,
      );
      throw error;
    }
  }

// List Appointment Types
async listAppointmentTypes(
  listAppointmentTypesDto: ListAssessmentTypeDto,
  pagination: PaginationParams,
  loginUser: ILoginUserData,
) {
  try {
    const { search } = listAppointmentTypesDto;
    const { _id: userId } = loginUser;

    const { page, limit, sortField = 'createdAt', sortOrder = 'desc' } = pagination;
    const shouldPaginate = page !== null && limit !== null;

    const skip = shouldPaginate ? (page - 1) * limit : 0;

    const matchCondition: any = {
      isDeleted: false,
      coachId: new Types.ObjectId(userId),
    };

    // Optional search filter
    if (search?.trim()) {
      const trimmedSearch = search.trim();
      const searchNumber = Number(trimmedSearch);
      const lowerSearch = trimmedSearch.toLowerCase();

      const orConditions: any[] = [
        { name: { $regex: trimmedSearch, $options: 'i' } },
        { description: { $regex: trimmedSearch, $options: 'i' } },
      ];

      if (!isNaN(searchNumber)) {
        orConditions.push({ duration: searchNumber });
        orConditions.push({ price: searchNumber });
      }

      if (['true', 'paid'].includes(lowerSearch)) {
        orConditions.push({ isPaid: true });
      } else if (['false', 'free'].includes(lowerSearch)) {
        orConditions.push({ isPaid: false });
      }
      matchCondition.$or = orConditions;
    }

    // Sorting
    const sortStage = {
      [sortField]: sortOrder === 'desc' ? -1 : 1,
    };

    // Base Query
    const pipeline: any[] = [
      { $match: matchCondition },
      {
        $project: {
          _id: 1,
          name: 1,
          description: 1,
          duration: 1,
          price: 1,
          isPaid: 1,
          isActive:1,
          createdAt: 1,
          updatedAt: 1,
        },
      },
      { $sort: sortStage } //  Sorting applied here
    ];

    if (shouldPaginate) {
      pipeline.push({
        $facet: {
          data: [
            { $skip: skip },
            { $limit: limit },
          ],
          totalCount: [{ $count: "count" }],
        },
      });

      const result = await this.appointmentTypeModel.aggregate(pipeline);
      const data = result[0]?.data || [];
      const total = result[0]?.totalCount[0]?.count || 0;

      return {
        result: data,
        total,
        page,
        limit,
      };
    }

    // No Pagination: return all results
    const data = await this.appointmentTypeModel.aggregate(pipeline);

    return {
      result: data,
      total: data.length,
    };
  } catch (error) {
    this.logger.error(
      LogMessages.APPOINTMENT_TYPE_SERVICE.FAILED_TO_FETCHED_APPOINTMENT_TYPE,
      error,
    );
    throw error;
  }
}

  // Get AppointmentType By Id
  async getAppointmentTypeById(
    getAppointmentTypeDto: GetAppointmentTypeDto,
    loginUser: ILoginUserData,
  ): Promise<AppointmentType> {
    try {
      const { id } = getAppointmentTypeDto;
      const { langCode } = loginUser;
    
      // Convert id to ObjectId and check companyId
      const appointmentType = await this.appointmentTypeModel.findOne({
        _id: new Types.ObjectId(id),
        isDeleted: false,
      });
    
      if (!appointmentType) {
        this.logger.error(LogMessages.APPOINTMENT_TYPE_SERVICE.APPOINTMENT_TYPE_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.APPOINTMENT_TYPE_NOT_FOUND, 
        });
      }
    
      return appointmentType;
    } catch (error) {
      this.logger.error(LogMessages.APPOINTMENT_TYPE_SERVICE.FAILED_TO_UPDATE_APPOINTMENT_TYPE);
      throw error;
    }
  }

  // Update apppointment type 
  async updateAppointmentType(
    updateAppointmentTypeDto: UpdateAppointmentTypeDto,
    loginUser: ILoginUserData,
  ): Promise<AppointmentType> {
    try {
      const { id, ...updateData } = updateAppointmentTypeDto;
      const { _id: userId, langCode } = loginUser;
      const { name } = updateData;
    
      //  Validate that appointment type exists and is not deleted
      const existingAppointmentType = await this.appointmentTypeModel.findOne({
        _id: id,
        coachId: new Types.ObjectId(userId),
        isDeleted: false,
      });
    
      if (!existingAppointmentType) {
        this.logger.error(LogMessages.APPOINTMENT_TYPE_SERVICE.APPOINTMENT_TYPE_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.APPOINTMENT_TYPE_NOT_FOUND,
        });
      }
    
      //  Duplicate name check (case-insensitive)
      if (name?.trim()) {
        const duplicateAppointmentType = await this.appointmentTypeModel.findOne({
          _id: { $ne: id },
          coachId: new Types.ObjectId(userId),
          isDeleted: false,
          name: { $regex: `^${name.trim()}$`, $options: 'i' },
        });
      
        if (duplicateAppointmentType) {
          this.logger.error(LogMessages.APPOINTMENT_TYPE_SERVICE.APPOINTMENT_TYPE_ALREADY_EXISTS);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message:
              ErrorMessages[langCode]?.APPOINTMENT_TYPE_ALREADY_EXISTS
          });
        }
      }
    
      // If isPaid = false → set price = 0
      if (
        Object.prototype.hasOwnProperty.call(updateData, 'isPaid') &&
        updateData.isPaid === false
      ) {
        updateData.price = 0;
      }

      // Proceed to update
      const updatedAppointmentType = await this.appointmentTypeModel.findOneAndUpdate(
        { _id: id },
        {
          $set: {
            ...updateData,
            updatedBy: userId,
          },
        },
        { new: true, runValidators: true },
      );
    
      if (!updatedAppointmentType) {
        this.logger.error(
          LogMessages.APPOINTMENT_TYPE_SERVICE.FAILED_TO_UPDATE_APPOINTMENT_TYPE,
        );
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_APPOINTMENT_TYPE,
        });
      }
    
      return updatedAppointmentType;
    } catch (error) {
      this.logger.error(
        LogMessages.APPOINTMENT_TYPE_SERVICE.FAILED_TO_UPDATE_APPOINTMENT_TYPE,
        error,
      );
      throw error;
    }
  }

  // Soft Delete
  async deleteAppointmentType(
  removeDto: RemoveDto,
  loginUser: ILoginUserData, 
): Promise<boolean> {
  try {
    const { id } = removeDto;
    const { _id: userId, langCode } = loginUser;

    //Find appointment type
    const existingAppointmentType = await this.appointmentTypeModel.findOne({
      _id: new Types.ObjectId(id),
      coachId: new Types.ObjectId(userId),
      isDeleted: false,
    });

    if (!existingAppointmentType) {
      this.logger.log(LogMessages.APPOINTMENT_TYPE_SERVICE.APPOINTMENT_TYPE_NOT_FOUND);
      throw new RpcException({
        statusCode: StatusCodeEnum.NOT_FOUND,
        message: ErrorMessages[langCode]?.APPOINTMENT_TYPE_NOT_FOUND,
      });
    }

    // Soft delete
    const result = await this.appointmentTypeModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), isDeleted: false },
      {
        $set: {
          isDeleted: true,
          updatedBy: userId,
        },
      },
      { new: true },
    );

    if (!result) {
      this.logger.log(LogMessages.APPOINTMENT_TYPE_SERVICE.FAILED_TO_DELETE_APPOINTMENT_TYPE);
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.FAILED_TO_DELETE_APPOINTMENT_TYPE,
      });
    }

    return true;
  } catch (error) {
    this.logger.error(
      LogMessages.APPOINTMENT_TYPE_SERVICE.FAILED_TO_DELETE_APPOINTMENT_TYPE,
      error,
    );
    throw error;
  }
}

  // Update Status (active/inactive)
  async updateStatus(
  updateCouponStatusDto: UpdateCouponStatusDto,
  loginUser: ILoginUserData,
): Promise<boolean> {
  try {
    const { id, isActive } = updateCouponStatusDto;
    const { _id: userId, langCode } = loginUser;

    // Find appointment type
    const existingAppointmentType = await this.appointmentTypeModel.findOne({
      _id: new Types.ObjectId(id),
      coachId: new Types.ObjectId(userId),
      isDeleted: false,
    });
    if (!existingAppointmentType) {
      this.logger.log(LogMessages.APPOINTMENT_TYPE_SERVICE.APPOINTMENT_TYPE_NOT_FOUND);
      throw new RpcException({
        statusCode: StatusCodeEnum.NOT_FOUND,
        message: ErrorMessages[langCode]?.APPOINTMENT_TYPE_NOT_FOUND,
      });
      
    }

    //  Skip if same status
    if (existingAppointmentType.isActive === isActive) {
      this.logger.log(LogMessages.APPOINTMENT_TYPE_SERVICE.APPOINTMENT_TYPE_STATUS_ALREADY_SET);
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.APPOINTMENT_TYPE_STATUS_ALREADY_SET,
      });
    }

    //  Update status
    const updatedAppointmentType = await this.appointmentTypeModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id) },
      {
        $set: {
          isActive,
          updatedBy: new Types.ObjectId(userId),
        },
      },
      { new: true, runValidators: true },
    );

    if (!updatedAppointmentType) {
      this.logger.log(LogMessages.APPOINTMENT_TYPE_SERVICE.FAILED_TO_UPDATE_APPOINTMENT_TYPE);
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.APPOINTMENT_TYPE_UPDATE_FAILED,
      });
    }

    return true;
  } catch (error) {
    this.logger.error(
      LogMessages.APPOINTMENT_TYPE_SERVICE.FAILED_TO_UPDATE_APPOINTMENT_TYPE,
      error,
    );
    throw error;
  }
}


    /**
     * Retrieves a single appointment type matching the provided attributes.
     * - Returns the first matching appointment type or null if no match is found.
     * @param attributes - An object containing the fields to match
     * @returns The matched appointment type document or null
     */
    async getByAttribute(attributes: object): Promise<AppointmentType | null> {
      return this.appointmentTypeModel.findOne(attributes).exec();
    }
}
