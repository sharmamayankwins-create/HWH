import { Controller, UsePipes, UseGuards } from '@nestjs/common';
import { CoachService } from './coach.service';
import {
  CreateCoachDto,
  RemoveCoachDto,
  UpdateCoachDto,
  GetCoachDto,
  SearchDto,
} from './dto/coach.dto';
import {
  sendResponse,
  ResponseMessages,
  JoiValidationPipe,
  ErrorMessages,
  StatusCodeEnum,
  JwtAuthGuard,
  IContext,
  RoleGuard,
  HasRoles,
  Roles,
} from '@app/common';
import {
  Ctx,
  MessagePattern,
  Payload,
  RpcException,
} from '@nestjs/microservices';
import {
  createCoachSchema,
  getCoachSchema,
  removeCoachSchema,
  searchDtoSchema,
  updateCoachSchema,
  updateCoachStatusSchema,
} from './validations/coach.validation';

@Controller('coach')
@UseGuards(JwtAuthGuard,RoleGuard)
export class CoachController {
  constructor(private readonly coachService: CoachService) {}

  /**
   * @description Function to create coach
   * @param createCoachDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('create-coach')
  @UsePipes(new JoiValidationPipe(createCoachSchema))
  async create(
    @Payload() createCoachDto: CreateCoachDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.coachService.create(createCoachDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.ADD_COACH_SUCCESS);
  }

  /**
   * @description Function to update coach
   * @param updateCoachDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-coach')
  @UsePipes(new JoiValidationPipe(updateCoachSchema))
  async update(
    @Payload() updateCoachDto: UpdateCoachDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.coachService.update(updateCoachDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.UPDATE_COACH_SUCCESS);
  }

  /**
   * @description Function to remove coach
   * @param removeCoachDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('remove-coach')
  @UsePipes(new JoiValidationPipe(removeCoachSchema))
  async remove(
    @Payload() removeCoachDto: RemoveCoachDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.coachService.remove(removeCoachDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.REMOVE_COACH_SUCCESS);
  }

  /**
   * @description Function to update staus of coach
   * @param param0
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-coach-status')
  @UsePipes(new JoiValidationPipe(updateCoachStatusSchema))
  async toggleStatus(
    @Payload() { id, isActive }: { id: string; isActive: boolean },
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.coachService.update({ id, isActive }, user);
    this.coachService.sendAccountUpdateMail(id,user);
    return sendResponse(
      true,
      isActive
        ? ResponseMessages[langCode]?.COACH_ACTIVATED
        : ResponseMessages[langCode]?.COACH_DEACTIVATED,
    );
  }

  /**
   * @description Function to get coach information
   * @param getCoachDto
   * @param context
   * @returns
   */

  @HasRoles(Roles.ADMIN)
  @MessagePattern('get-coach')
  @UsePipes(new JoiValidationPipe(getCoachSchema))
  async getCoachInfo(
    @Payload() getCoachDto: GetCoachDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    const coach = await this.coachService.getByAttribute({
      _id: getCoachDto.id,
      isDeleted: false,
    });
    if (!coach) {
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.COACH_NOT_FOUND,
      });
    }
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_COACHES_SUCCESS,
      coach,
    );
  }

  /**
   * @description Function to get list of coaches
   * @param searchDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('list-coach')
  @UsePipes(new JoiValidationPipe(searchDtoSchema))
  async listCoachs(
    @Payload('body') searchDto: SearchDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    const coachs = await this.coachService.list(searchDto);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_COACHES_SUCCESS,
      coachs,
    );
  }

  /**
   * @description Function to get all coaches list for dropdowns
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('all-coach')
  async listAllCoachs(@Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;    
    const coachs = await this.coachService.getAll(user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_COACHES_SUCCESS,
      coachs,
    );
  }
}
