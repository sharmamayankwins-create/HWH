import { Injectable } from '@nestjs/common';
import {
  CreateFaqDto,
  RemoveDto,
  SearchDto,
  UpdateFaqDto,
} from './dto/faq.dto';
import { Model, Types } from 'mongoose';
import {
  AppLogger,
  ErrorMessages,
  FAQ,
  FAQDocument,
  ILoginUserData,
  LogMessages,
  StatusCodeEnum,
} from '@app/common';
import { InjectModel } from '@nestjs/mongoose';
import { RpcException } from '@nestjs/microservices';

@Injectable()
export class FaqService {
  private readonly logger: AppLogger;
  constructor(
  @InjectModel(FAQ.name) private faqModel: Model<FAQDocument>,
  private readonly loggerService: AppLogger,
  ) {
      this.logger = this.loggerService.withContext(FaqService.name);
    }

  /**
   * @description Function to create faq
   * @param createFaqDto
   * @param loginUser
   * @returns
   */
  async create(createFaqDto: CreateFaqDto, loginUser: ILoginUserData) {
    try {
      const { userId, companyId } = loginUser;
      const {question, answer,category} = createFaqDto
      let faqData  = {
        question,
        answer,
        category: new Types.ObjectId(category),
        createdBy:new Types.ObjectId(userId),
        companyId: new Types.ObjectId(companyId)
      }
      return await new this.faqModel(faqData).save();
    } catch (error) {
      this.logger.error(LogMessages.FAQ_SERVICE.FAILED_TO_CREATE_FAQ, error);
      throw error;
    }
  }

  /**
   * @description Function to get faq by attribute
   * @param attributes
   * @returns
   */
  async getByAttribute(attributes: object): Promise<FAQ | null> {
    return this.faqModel.findOne(attributes).exec();
  }

  /**
   * @description Function to update faq
   * @param updateDto
   * @param loginUser
   * @returns
   */
  async update(updateDto: UpdateFaqDto, loginUser: ILoginUserData) {
    try {
      const {langCode, _id} = loginUser;
      const {id, category, question, answer, isActive} = updateDto;
      const isExist: FAQ | null = await this.getByAttribute({
        _id: id,
        isDeleted: false,
      });
      if (!isExist) {
        this.logger.log(LogMessages?.FAQ_SERVICE?.FAQ_NOT_FOUND)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAQ_NOT_FOUND,
        });
      }
      let updateFaqData:any = {
        updatedBy : new Types.ObjectId(_id),
        category: new Types.ObjectId(category),
      }
      if(question && question?.trim()!=""){
        updateFaqData.question = question
      }
      if(answer && answer?.trim()!=""){
          updateFaqData.answer = answer
      }
      if(isActive ==true || isActive==false){
        updateFaqData.isActive = isActive
      }
      await this.faqModel.findOneAndUpdate(
        { _id:  id},
        { $set: updateFaqData },
        { new: true },
      );
      return true;
    } catch (error) {
      this.logger.error(LogMessages.FAQ_SERVICE.FAILED_TO_UPDATE_FAQ, error);
      throw error;
    }
  }

  /**
   * @description Function to remove faq
   * @param removeDto
   * @param loginUser
   * @returns
   */
  async remove(
    removeDto: RemoveDto,
    loginUser: ILoginUserData,
  ): Promise<FAQ | string> {
    try {
      const data = await this.faqModel.findOneAndUpdate(
        { _id: removeDto.id },
        {
          $set: {
            isDeleted: true,
            updatedBy: new Types.ObjectId(loginUser?._id),
          },
        },
        { new: true },
      );
      return data as FAQ;
    } catch (error) {
      this.logger.error(LogMessages.FAQ_SERVICE.FAILED_TO_REMOVE_FAQ, error);
      throw error;
    }
  }

  /**
   * @description Function to get list of faq
   * @param searchDto
   * @returns
   */
  async list(searchDto: SearchDto) {
    try {
      const {
        page = 1,
        search,
        sortField = 'updatedAt',
        sortOrder = 'desc',
        limit = 10,
        categoryId,
      } = searchDto;

      const skip = (page - 1) * limit;
      const sortDirection = sortOrder === 'asc' ? 1 : -1;
      const matchSearch: any = {};

      // Apply search filters if `search` is provided
      if (search) {
        matchSearch.$or = [
          { question: { $regex: search, $options: 'i' } },
          { categoryName: { $regex: search, $options: 'i' } },
        ];
      }

      let matchCondition: any = {};
      matchCondition.isDeleted = false;

      // Apply category filter if provided
      if (categoryId) {
        matchCondition.category = new Types.ObjectId(categoryId);
      }
      const aggregationPipeline: any = [
        { $match: { ...matchCondition, ...matchSearch } },
        {
          $lookup: {
            from: 'global_codes', // Collection name
            localField: 'category',
            foreignField: '_id',
            as: 'categoryDetails',
          },
        },
        {
          $set: {
            category: {
              $ifNull: [{ $arrayElemAt: ['$categoryDetails._id', 0] }, null],
            },
            categoryName: {
              $ifNull: [{ $arrayElemAt: ['$categoryDetails.name', 0] }, null],
            },
          },
        },
        {
          $project: {
            categoryDetails: 0,
          },
        },
        {
          $set: {
            sortFieldLower: { $toLower: `$${sortField}` }, // Convert sort field to lowercase
          },
        },
        { $sort: { sortFieldLower: sortDirection } },
        { $skip: skip },
        { $limit: limit },
      ];

      // Get paginated coach
      const result = await this.faqModel.aggregate(aggregationPipeline);

      // Get total count
      const totalPipeline: any = [
        { $match: { ...matchCondition, ...matchSearch } },
        { $count: 'total' },
      ];
      const totalResult = await this.faqModel.aggregate(totalPipeline);
      const total = totalResult.length > 0 ? totalResult[0].total : 0;

      return { result, total, page, limit };
    } catch (error) {
      this.logger.error(LogMessages.FAQ_SERVICE.FAILED_TO_GET_FAQ, error);
      throw error;
    }
  }

  /**
   * @description Function to get all faq
   * @returns
   */
  async allFaq() {
    try {
      const result = await this.faqModel.aggregate([
        {
          $match: { isDeleted: false, isActive: true }, // Filter active and non-deleted FAQs
        },
        {
          $lookup: {
            from: 'global_codes', // Assuming 'globalcodes' is the collection name for categories
            localField: 'category',
            foreignField: '_id',
            as: 'categoryDetails',
          },
        },
        {
          $unwind: '$categoryDetails', // Extract category details
        },
        {
          $group: {
            _id: '$categoryDetails.value', // Group by category name
            faqs: {
              $push: {
                _id: '$_id',
                question: '$question',
                answer: '$answer',
                companyId: '$companyId',
              },
            },
          },
        },
      ]);

      // Convert result array into an object where keys are category names
      const groupedFAQs = result.reduce((acc, category) => {
        acc[category._id] = category.faqs;
        return acc;
      }, {});

      return groupedFAQs;
    } catch (error) {
      this.logger.error(LogMessages.FAQ_SERVICE.FAILED_TO_GET_ALL_FAQ,error);
      throw error;
    }
  }
}
