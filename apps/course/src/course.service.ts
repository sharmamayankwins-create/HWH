import {
  Course,
  CourseDocument,
  GoogleTranslateService,
  StatusCodeEnum,
  ErrorMessages,
  ILoginUserData,
  Common,
  PaginationParams,
  AppLogger,
  S3Service,
} from '@app/common';
import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  CreateCourseDto,
  DeleteCourseDto,
  GetCourseDetailDto,
  GetCourseListDto,
  UpdateCourseDto,
} from './dto/course.dto';

@Injectable()
export class CourseService {
  private readonly logger: AppLogger;
  
  constructor(
    @InjectModel(Course.name)
    private courseModel: Model<CourseDocument>,
    private readonly translationService: GoogleTranslateService,
    private readonly loggerService: AppLogger,
    private readonly s3Service: S3Service,
  ) {
    this.logger = this.loggerService.withContext(CourseService.name);
  }

  async getCourseList(
    getCourseListDto: GetCourseListDto,
    pagination: PaginationParams | null,
    loginUser: ILoginUserData,
  ): Promise<{
    page?: number;
    limit?: number;
    total: number;
    result: Course[];
  }> {
    try {
      const { companyId } = loginUser;
      const { search, type } = getCourseListDto;

      const matchSearch = search && search !== ''
        ? {
            $or: [
              { 'title.en': { $regex: search, $options: 'i' } },
              { 'title.es': { $regex: search, $options: 'i' } },
              { 'description.en': { $regex: search, $options: 'i' } },
              { 'description.es': { $regex: search, $options: 'i' } },
            ],
          }
        : {};

      const matchCondition: any = {
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
        ...matchSearch,
      };

      if (type && type !== '') {
        matchCondition.type = type;
      }

      let {
        page,
        limit,
        sortField = 'createdAt',
        sortOrder = 'desc',
      } = pagination || {};

      const sortObj: any = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

      const total = await this.courseModel.countDocuments(matchCondition);

      let result;
      if (pagination && page != null && limit != null) {
        const skip = (page - 1) * limit;
        result = await this.courseModel
          .find(matchCondition)
          .sort(sortObj)
          .skip(skip)
          .limit(limit);
        return { result, total, page, limit };
      } else {
        result = await this.courseModel.find(matchCondition).sort(sortObj);
        return { result, total: result.length };
      }
    } catch (error) {
      this.logger.error('Failed to get course list', error);
      throw error;
    }
  }

  async getCourseDetailById(
    getCourseDetailDto: GetCourseDetailDto,
    loginUser: ILoginUserData,
  ): Promise<Course | null> {
    try {
      const { id } = getCourseDetailDto;
      const { langCode, companyId } = loginUser;

      const course = await this.courseModel.findOne({
        _id: new Types.ObjectId(id),
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      });

      if (!course) {
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.COURSE_NOT_FOUND,
        });
      }

      if (course && course.image !== '') {
        course.image = await this.s3Service.getPresignedUrl(course.image);
      }

      return course;
    } catch (error) {
      this.logger.error('Failed to get course detail', error);
      throw error;
    }
  }

  async createCourse(
    createCourseDto: CreateCourseDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { title, price, description, image, type = 'draft' } = createCourseDto;
      const { langCode, companyId, userId } = loginUser;
      const targetLang = langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      const toTranslate: Record<string, string> = {
        title: title || '',
        description: description || '',
      };
      const translatedFields = await this.translationService.translateJson(
        toTranslate,
        targetLang,
      );

      const courseData = {
        companyId: new Types.ObjectId(companyId),
        title: {
          [langCode]: title,
          [targetLang]: translatedFields.title,
        },
        price,
        description: {
          [langCode]: description,
          [targetLang]: translatedFields.description,
        },
        type,
        createdBy: new Types.ObjectId(userId),
        ...(image && { image }),
      };

      const newCourse = new this.courseModel(courseData);
      const result = await newCourse.save();

      if (!result) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_CREATE_COURSE || 'Failed to create course',
        });
      }

      return true;
    } catch (error) {
      this.logger.error('Failed to create course', error);
      throw error;
    }
  }

  async updateCourse(
    updateCourseDto: UpdateCourseDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { id, title, price, description, image, type } = updateCourseDto;
      const { langCode, companyId, userId } = loginUser;

      const targetLang = langCode === Common.DEFAULT_LANG ? Common.SPANISH : Common.DEFAULT_LANG;

      const existingCourse = await this.courseModel.findOne({
        _id: id,
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      });

      if (!existingCourse) {
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[langCode]?.COURSE_NOT_FOUND || 'Course not found',
        });
      }

      let translatedFields: Record<string, string> = {};
      const toTranslate: Record<string, string> = {};

      if (title && title !== existingCourse.title[langCode]) {
        toTranslate.title = title;
      }
      if (description && description !== existingCourse.description[langCode]) {
        toTranslate.description = description;
      }

      if (Object.keys(toTranslate).length > 0) {
        translatedFields = await this.translationService.translateJson(
          toTranslate,
          targetLang,
        );
      }

      const courseData: any = {
        ...(title && {
          title: {
            [langCode]: title,
            [targetLang]: translatedFields.title || existingCourse.title[targetLang],
          },
        }),
        ...(description && {
          description: {
            [langCode]: description,
            [targetLang]: translatedFields.description || existingCourse.description[targetLang],
          },
        }),
        ...(price !== undefined && { price }),
        ...(image !== undefined && { image }),
        ...(type && { type }),
        updatedBy: new Types.ObjectId(userId),
      };

      const result = await this.courseModel.findOneAndUpdate(
        { _id: id },
        { $set: courseData },
        { new: true },
      );

      if (!result) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_COURSE || 'Failed to update course',
        });
      }

      return true;
    } catch (error) {
      this.logger.error('Failed to update course', error);
      throw error;
    }
  }

  async deleteCourse(
    deleteCourseDto: DeleteCourseDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { id } = deleteCourseDto;
      const { langCode, userId } = loginUser;

      const result = await this.courseModel.findOneAndUpdate(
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
          message: ErrorMessages[langCode]?.FAILED_TO_DELETE_COURSE || 'Failed to delete course',
        });
      }

      return true;
    } catch (error) {
      this.logger.error('Failed to delete course', error);
      throw error;
    }
  }
}