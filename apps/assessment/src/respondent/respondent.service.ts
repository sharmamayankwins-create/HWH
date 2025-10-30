import {
  AssessmentCategory,
  ILoginUserData,
  PaginationParams,
  LogMessages,
  AppLogger,
  RespondentType,
  RespondentTypeDocument,
  StatusCodeEnum,
  ErrorMessages,
} from '@app/common';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  CreateRespondentDto,
  DeleteRespondentDto,
  GetRespondentListDto,
  UpdateRespondentDto,
  UpdateRespondentStatusDto,
} from './dto/respondent.dto';
import { RpcException } from '@nestjs/microservices';

@Injectable()
export class RespondentService {
  private readonly logger: AppLogger;
  constructor(
    @InjectModel(RespondentType.name)
    private respondentTypeModel: Model<RespondentTypeDocument>,
    private readonly loggerService: AppLogger,
  ) {
      this.logger = this.loggerService.withContext(RespondentService.name);
    }

async getRespondentList(
  getRespondentListDto: GetRespondentListDto,
  pagination: PaginationParams | null,
  loginUser: ILoginUserData,
): Promise<{
  page?: number;
  limit?: number;
  total: number;
  result: AssessmentCategory[];
}> {
  try {
    const { companyId } = loginUser;
    const { search } = getRespondentListDto;

    // 🔍 Search condition
    const matchCondition: any = {
      companyId: new Types.ObjectId(companyId),
      isDeleted: false,
      ...(search
        ? { name: { $regex: search.trim(), $options: 'i' } }
        : {}),
    };

    //Pagination + sorting
    let {
      page = 1,
      limit = 10,
      sortField = 'sortOrder',
      sortOrder = 'asc',
    } = pagination || {};

      page = Math.max(1, page ?? 1);
      limit = Math.max(1, limit ?? 10);

    const sortObj = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

    // Aggregation with $facet for total + result
    const pipeline:any = [
      { $match: matchCondition },
      { $sort: sortObj },
      {
        $facet: {
          metadata: [{ $count: 'total' }],
          data: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
              $project: {
                _id: 1,
                name: 1,
                value: 1,
                isActive:1,
                createdAt: 1,
                updatedAt: 1,
              },
            },
          ],
        },
      },
      {
        $project: {
          result: '$data',
          total: { $ifNull: [{ $arrayElemAt: ['$metadata.total', 0] }, 0] },
        },
      },
    ];

    const [response] = await this.respondentTypeModel.aggregate(pipeline);

    return {
      result: response?.result || [],
      total: response?.total || 0,
      page,
      limit,
    };
  } catch (error) {
    this.logger.error(
      LogMessages.RESPONDENT_SERVICE.FAILED_TO_GET_RESPONDENT_LIST,
      error,
    );
    throw error;
  }
}

async createRespondent(
  createRespondentDto: CreateRespondentDto,
  loginUser: ILoginUserData,
): Promise<boolean> {
  try {
    const { name, value } = createRespondentDto;
    const { companyId, langCode } = loginUser;

    // Check if respondent already exists by name or value
    const existingRespondent = await this.respondentTypeModel.findOne({
      companyId: new Types.ObjectId(companyId),
      isDeleted: false,
      $or: [{ name: name }, { value: value }],
    });

    if (existingRespondent) {
      this.logger.log(
        LogMessages.RESPONDENT_SERVICE?.RESPONDENT_ALREADY_EXISTS,
      );
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.RESPONDENT_ALREADY_EXISTS,
      });
    }

    // Prepare data
    const respondentData = {
      companyId: new Types.ObjectId(companyId),
      name,
      value,
      isDeleted: false,
    };

    // Save
    const newRespondent = new this.respondentTypeModel(respondentData);
    const result = await newRespondent.save();

    if (!result) {
      this.logger.log(
        LogMessages.RESPONDENT_SERVICE.FAILED_TO_CREATE_RESPONDENT,
      );
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.FAILED_TO_CREATE_RESPONDENT,
      });
    }

    return true;
  } catch (error) {
    this.logger.error(
      LogMessages.RESPONDENT_SERVICE.FAILED_TO_CREATE_RESPONDENT,
      error,
    );
    throw error;
  }
}

async updateRespondent(
  updateRespondentDto: UpdateRespondentDto,
  loginUser: ILoginUserData,
): Promise<boolean> {
  try {
    const { id, name, value } = updateRespondentDto;
    const { companyId, langCode } = loginUser;

    // Check if another respondent with same name or value exists
    if (name || value) {
      const conflict = await this.respondentTypeModel.findOne({
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
        _id: { $ne: new Types.ObjectId(id) }, 
        $or: [
          ...(name ? [{ name }] : []),
          ...(value ? [{ value }] : []),
        ],
      });

      if (conflict) {
        this.logger.log(
          LogMessages.RESPONDENT_SERVICE?.RESPONDENT_ALREADY_EXISTS,
        );
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.RESPONDENT_ALREADY_EXISTS,
        });
      }
    }

    // Update respondent
    const updated = await this.respondentTypeModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(id),
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      },
      { $set: { ...(name && { name }), ...(value && { value }) } },
      { new: true },
    );

    if (!updated) {
      this.logger.log(
        LogMessages.RESPONDENT_SERVICE?.FAILED_TO_UPDATE_RESPONDENT,
      );
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_RESPONDENT,
      });
    }

    return true;
  } catch (error) {
    this.logger.error(
      LogMessages.RESPONDENT_SERVICE.FAILED_TO_UPDATE_RESPONDENT,
      error,
    );
    throw error;
  }
}

async updateRespondentStatus(
  updateRespondentStatusDto: UpdateRespondentStatusDto,
  loginUser: ILoginUserData,
): Promise<boolean> {
  try {
    const { id, isActive } = updateRespondentStatusDto;
    const { companyId, langCode } = loginUser;

    // Update respondent
    const updated = await this.respondentTypeModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(id),
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      },
      { $set: { isActive } },
      { new: true },
    );

    if (!updated) {
      this.logger.log(
        LogMessages.RESPONDENT_SERVICE?.FAILED_TO_UPDATE_STATUS,
      );
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_RESPONDENT_STATUS,
      });
    }

    return true;
  } catch (error) {
    this.logger.error(
      LogMessages.RESPONDENT_SERVICE?.FAILED_TO_UPDATE_STATUS,
      error,
    );
    throw error;
  }
}
async deleteRespondent(
  deleteRespondentDto: DeleteRespondentDto,
  loginUser: ILoginUserData,
): Promise<boolean> {
  try {
    const { id } = deleteRespondentDto;
    const { companyId, langCode } = loginUser;

    const respondent = await this.respondentTypeModel.findOne({
      _id:id,
      companyId: new Types.ObjectId(companyId),
      isDeleted: false,
    });

    if (!respondent) {
      this.logger.log(LogMessages.RESPONDENT_SERVICE?.RESPONDENT_NOT_FOUND);
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.RESPONDENT_NOT_FOUND,
      });
    }

    respondent.isDeleted = true;
    await respondent.save();

    return true;
  } catch (error) {
    this.logger.error(
      LogMessages.RESPONDENT_SERVICE?.FAILED_TO_DELETE_RESPONDENT,
      error,
    );
    throw error;
  }
}






}
