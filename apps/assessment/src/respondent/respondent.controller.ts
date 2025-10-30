import { Controller, UsePipes, UseGuards } from '@nestjs/common';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import { RespondentService } from './respondent.service';
import { createRespondent, deleteRespondentSchema, getRespondentList, updateRespondent, updateRespondentStatus} from './validations/respondent.validation';
import { HasRoles, IContext, JoiValidationPipe, JwtAuthGuard, Pagination, PaginationParams, ResponseMessages, RoleGuard, Roles, sendResponse } from '@app/common';
import { CreateRespondentDto, DeleteRespondentDto, GetRespondentListDto, UpdateRespondentDto, UpdateRespondentStatusDto } from './dto/respondent.dto';
@Controller('respondent')
@UseGuards(JwtAuthGuard, RoleGuard)

export class RespondentController {
  constructor(private readonly respondentService: RespondentService) { }

  @HasRoles(Roles.ADMIN, Roles.COACH,Roles.CLIENT)
  @MessagePattern('respondent-list')
  @UsePipes(new JoiValidationPipe(getRespondentList))
  async getRespondentList(@Payload() getRespondentListDto: GetRespondentListDto, @Pagination() pagination: PaginationParams, @Ctx() context: IContext) {
    const langCode = context?.user?.langCode;
    let result = await this.respondentService.getRespondentList(getRespondentListDto, pagination, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.RESPONDENT_LIST_FOUND_SUCCESS,
      result,
    );
  }
    @HasRoles(Roles.ADMIN)
    @MessagePattern('create-respondent')
    @UsePipes(new JoiValidationPipe(createRespondent))
    async createRespondent(
      @Payload() creatRespondentDto: CreateRespondentDto,
      @Ctx() context: IContext,
    ) {
      const langCode = context?.user?.langCode;
      await this.respondentService.createRespondent(creatRespondentDto, context?.user);
      return sendResponse(
        true,
        ResponseMessages[langCode]?.RESPONDENT_CREATED_SUCCESS,
      );
    }

    @HasRoles(Roles.ADMIN)
    @MessagePattern('update-respondent')
    @UsePipes(new JoiValidationPipe(updateRespondent))
    async updateRespondent(
      @Payload() updateRespondentDto: UpdateRespondentDto,
      @Ctx() context: IContext,
    ) {
      const langCode = context?.user?.langCode;
      await this.respondentService.updateRespondent(updateRespondentDto, context?.user);
      return sendResponse(
        true,
        ResponseMessages[langCode]?.RESPONDENT_UPDATED_SUCCESS,
      );
    }

    @HasRoles(Roles.ADMIN)
    @MessagePattern('update-respondent-status')
    @UsePipes(new JoiValidationPipe(updateRespondentStatus))
    async updateRespondentStatus(
      @Payload() updateRespondentStatusDto: UpdateRespondentStatusDto,
      @Ctx() context: IContext,
    ) {
      const langCode = context?.user?.langCode;

      await this.respondentService.updateRespondentStatus(
        updateRespondentStatusDto,
        context?.user,
      );

      // Pick message based on isActive value
      const message = updateRespondentStatusDto.isActive
        ? ResponseMessages[langCode]?.RESPONDENT_ACTIVATED_SUCCESS
        : ResponseMessages[langCode]?.RESPONDENT_DEACTIVATED_SUCCESS;

      return sendResponse(true, message);
    }

@HasRoles(Roles.ADMIN)
@MessagePattern('delete-respondent')
@UsePipes(new JoiValidationPipe(deleteRespondentSchema))
async deleteRespondent(
  @Payload() deleteRespondentDto: DeleteRespondentDto,
  @Ctx() context: IContext,
) {
  const langCode = context?.user?.langCode;

  await this.respondentService.deleteRespondent(
    deleteRespondentDto,
    context?.user,
  );

  return sendResponse(
    true,
    ResponseMessages[langCode]?.RESPONDENT_DELETED_SUCCESS,
  );
}


 
}
