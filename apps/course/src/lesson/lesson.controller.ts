import { Controller, UsePipes, UseGuards } from '@nestjs/common';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import { LessonService } from './lesson.service';
import {
  CreateLessonDto,
  DeleteLessonDto,
  GetLessonDetailDto,
  GetLessonListDto,
  UpdateLessonDto
} from './dto/lesson.dto';
import {
  createLesson,
  deleteLesson,
  getLessonDetail,
  getLessonList,
  updateLesson
} from './validations/lesson.validation';
import { 
  HasRoles, 
  IContext, 
  JoiValidationPipe, 
  JwtAuthGuard, 
  Pagination, 
  PaginationParams, 
  ResponseMessages, 
  RoleGuard, 
  Roles, 
  sendResponse 
} from '@app/common';

@Controller('lesson')
@UseGuards(JwtAuthGuard, RoleGuard)
export class LessonController {
  constructor(private readonly lessonService: LessonService) {}

  @HasRoles(Roles.ADMIN)
  @MessagePattern('lesson-list')
  @UsePipes(new JoiValidationPipe(getLessonList))
  async getLessonList(
    @Payload() getLessonListDto: GetLessonListDto,
    @Pagination() pagination: PaginationParams,
    @Ctx() context: IContext
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.lessonService.getLessonList(
      getLessonListDto,
      pagination,
      context?.user
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.LESSON_LIST_FOUND,
      result,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('get-lesson-detail')
  @UsePipes(new JoiValidationPipe(getLessonDetail))
  async getLessonDetailById(
    @Payload() getLessonDetailDto: GetLessonDetailDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.lessonService.getLessonDetailById(
      getLessonDetailDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.LESSON_FOUND_SUCCESS,
      result,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('create-lesson')
  @UsePipes(new JoiValidationPipe(createLesson))
  async createLesson(
    @Payload() createLessonDto: CreateLessonDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.lessonService.createLesson(createLessonDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.LESSON_CREATED_SUCCESS,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-lesson')
  @UsePipes(new JoiValidationPipe(updateLesson))
  async updateLesson(
    @Payload() updateLessonDto: UpdateLessonDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.lessonService.updateLesson(updateLessonDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.LESSON_UPDATED_SUCCESS,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('delete-lesson')
  @UsePipes(new JoiValidationPipe(deleteLesson))
  async deleteLesson(
    @Payload() deleteLessonDto: DeleteLessonDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.lessonService.deleteLesson(deleteLessonDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.LESSON_DELETED_SUCCESS,
    );
  }
}