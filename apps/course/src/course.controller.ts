import { Controller, UsePipes, UseGuards } from '@nestjs/common';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import { CourseService } from './course.service';
import { 
  CreateCourseDto, 
  DeleteCourseDto, 
  GetCourseDetailDto, 
  GetCourseListDto, 
  UpdateCourseDto 
} from './dto/course.dto';
import { 
  createCourse, 
  deleteCourse, 
  getCourseDetail, 
  getCourseList, 
  updateCourse 
} from './validations/course.validation';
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

@Controller('course')
@UseGuards(JwtAuthGuard, RoleGuard)
export class CourseController {
  constructor(private readonly courseService: CourseService) {}

  @HasRoles(Roles.ADMIN)
  @MessagePattern('course-list')
  @UsePipes(new JoiValidationPipe(getCourseList))
  async getCourseList(
    @Payload() getCourseListDto: GetCourseListDto,
    @Pagination() pagination: PaginationParams,
    @Ctx() context: IContext
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.courseService.getCourseList(
      getCourseListDto,
      pagination,
      context?.user
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.COURSE_LIST_FOUND,
      result,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('get-course-detail')
  @UsePipes(new JoiValidationPipe(getCourseDetail))
  async getCourseDetailById(
    @Payload() getCourseDetailDto: GetCourseDetailDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.courseService.getCourseDetailById(
      getCourseDetailDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.COURSE_FOUND_SUCCESS,
      result,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('create-course')
  @UsePipes(new JoiValidationPipe(createCourse))
  async createCourse(
    @Payload() createCourseDto: CreateCourseDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.courseService.createCourse(createCourseDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.COURSE_CREATED_SUCCESS,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-course')
  @UsePipes(new JoiValidationPipe(updateCourse))
  async updateCourse(
    @Payload() updateCourseDto: UpdateCourseDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.courseService.updateCourse(updateCourseDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.COURSE_UPDATED_SUCCESS,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('delete-course')
  @UsePipes(new JoiValidationPipe(deleteCourse))
  async deleteCourse(
    @Payload() deleteCourseDto: DeleteCourseDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.courseService.deleteCourse(deleteCourseDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.COURSE_DELETED_SUCCESS,
    );
  }
}