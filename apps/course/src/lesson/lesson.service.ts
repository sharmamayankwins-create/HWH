import {
  Lesson,
  LessonDocument,
  Course,
  CourseDocument,
  GoogleTranslateService,
  StatusCodeEnum,
  ErrorMessages,
  ILoginUserData,
  Common,
  PaginationParams,
  AppLogger,
} from '@app/common';
import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  CreateLessonDto,
  DeleteLessonDto,
  GetLessonDetailDto,
  GetLessonListDto,
  UpdateLessonDto,
} from './dto/lesson.dto';

@Injectable()
export class LessonService {
  private readonly logger: AppLogger;
  
  constructor(
    @InjectModel(Lesson.name)
    private lessonModel: Model<LessonDocument>,
    @InjectModel(Course.name)
    private courseModel: Model<CourseDocument>,
    private readonly translationService: GoogleTranslateService,
    private readonly loggerService: AppLogger,
  ) {
    this.logger = this.loggerService.withContext(LessonService.name);
  }

  async getLessonList(
    getLessonListDto: GetLessonListDto,
    pagination: PaginationParams | null,
    loginUser: ILoginUserData,
  ): Promise<{
    page?: number;
    limit?: number;
    total: number;
    result: Lesson[];
  }> {
    try {
      const { courseId, search } = getLessonListDto;

      const matchSearch = search && search !== ''
        ? {
            $or: [
              { 'name.en': { $regex: search, $options: 'i' } },
              { 'name.es': { $regex: search, $options: 'i' } },
            ],
          }
        : {};

      const matchCondition: any = {
        courseId: new Types.ObjectId(courseId),
        isDeleted: false,
        ...matchSearch,
      };

      let {
        page,
        limit,
        sortField = 'createdAt',
        sortOrder = 'desc',
      } = pagination || {};

      const sortObj: any = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

      const total = await this.lessonModel.countDocuments(matchCondition);

      let result;
      if (pagination && page != null && limit != null) {
        const skip = (page - 1) * limit;
        result = await this.lessonModel
          .find(matchCondition)
          .sort(sortObj)
          .skip(skip)
          .limit(limit);
        return { result, total, page, limit };
      } else {
        result = await this.lessonModel.find(matchCondition).sort(sortObj);
        return { result, total: result.length };
      }
    } catch (error) {
      this.logger.error('Failed to get lesson list', error);
      throw error;
    }
  }

  async getLessonDetailById(
    getLessonDetailDto: GetLessonDetailDto,
    loginUser: ILoginUserData,
  ): Promise<Lesson | null> {
    try {
      const { id } = getLessonDetailDto;
      const { langCode } = loginUser;

      const lesson = await this.lessonModel.findOne({
        _id: new Types.ObjectId(id),
        isDeleted: false,
      });

      if (!lesson) {
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.LESSON_NOT_FOUND || 'Lesson not found',
        });
      }

      return lesson;
    } catch (error) {
      this.logger.error('Failed to get lesson detail', error);
      throw error;
    }
  }

  async createLesson(
    createLessonDto: CreateLessonDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { courseId, name } = createLessonDto;
      const { langCode, userId, companyId } = loginUser;
      const targetLang = langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      // Check if course exists
      const course = await this.courseModel.findOne({
        _id: new Types.ObjectId(courseId),
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      });

      if (!course) {
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.COURSE_NOT_FOUND || 'Course not found',
        });
      }

      // Check if lesson with same name already exists in the course
      const existingLesson = await this.lessonModel.findOne({
        courseId: new Types.ObjectId(courseId),
        [`name.${langCode}`]: name.trim(),
        isDeleted: false,
      });

      if (existingLesson) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.LESSON_ALREADY_EXISTS,
        });
      }

      const translatedFields = await this.translationService.translateJson(
        { name },
        targetLang,
      );

      const lessonData = {
        courseId: new Types.ObjectId(courseId),
        name: {
          [langCode]: name.trim(),
          [targetLang]: translatedFields.name,
        },
        createdBy: new Types.ObjectId(userId),
      };

      const newLesson = new this.lessonModel(lessonData);
      const result = await newLesson.save();

      if (!result) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_CREATE_LESSON || 'Failed to create lesson',
        });
      }

      return true;
    } catch (error) {
      this.logger.error('Failed to create lesson', error);
      throw error;
    }
  }

  async updateLesson(
    updateLessonDto: UpdateLessonDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { id, name } = updateLessonDto;
      const { langCode, userId } = loginUser;

      const targetLang = langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      const existingLesson = await this.lessonModel.findOne({
        _id: id,
        isDeleted: false,
      });

      if (!existingLesson) {
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.LESSON_NOT_FOUND || 'Lesson not found',
        });
      }

      let lessonData: any = {
        updatedBy: new Types.ObjectId(userId),
      };

      if (name && name !== existingLesson.name[langCode]) {
        // Check if lesson with same name already exists in the course
        const duplicateLesson = await this.lessonModel.findOne({
          courseId: existingLesson.courseId,
          [`name.${langCode}`]: name.trim(),
          _id: { $ne: new Types.ObjectId(id) },
          isDeleted: false,
        });

        if (duplicateLesson) {
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.LESSON_ALREADY_EXISTS,
          });
        }

        const translatedFields = await this.translationService.translateJson(
          { name },
          targetLang,
        );
        lessonData.name = {
          [langCode]: name.trim(),
          [targetLang]: translatedFields.name,
        };
      }

      const result = await this.lessonModel.findOneAndUpdate(
        { _id: id },
        { $set: lessonData },
        { new: true },
      );

      if (!result) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_LESSON || 'Failed to update lesson',
        });
      }

      return true;
    } catch (error) {
      this.logger.error('Failed to update lesson', error);
      throw error;
    }
  }

  async deleteLesson(
    deleteLessonDto: DeleteLessonDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { id } = deleteLessonDto;
      const { langCode, userId } = loginUser;

      const result = await this.lessonModel.findOneAndUpdate(
        {
          _id: id,
          isDeleted: false,
        },
        { 
          $set: { 
            isDeleted: true,
            updatedBy: new Types.ObjectId(userId),
          } 
        },
        { new: true },
      );

      if (!result) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_DELETE_LESSON || 'Failed to delete lesson',
        });
      }

      return true;
    } catch (error) {
      this.logger.error('Failed to delete lesson', error);
      throw error;
    }
  }
}