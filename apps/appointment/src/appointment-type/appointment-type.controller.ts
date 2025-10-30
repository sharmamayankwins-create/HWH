import { Controller, UsePipes,UseGuards} from '@nestjs/common';
import { AppointmentTypeService } from './appointment-type.service';
import { CreateAppointmentTypeDto, GetAppointmentTypeDto, ListAssessmentTypeDto, RemoveDto, UpdateAppointmentTypeDto, UpdateAppointmentTypeStatusDto } from './dto/appointment-type.dto';
import {
  IContext,
  JoiValidationPipe,
  ResponseMessages,
  sendResponse,
  HasRoles,
  Roles,
  JwtAuthGuard,
  RoleGuard,
  PaginationParams,
  Pagination,

} from '@app/common';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import {CreateAppointmentTypeSchema, GetAppointmentTypeSchema, ListAssessmentTypeSchema, removeSchema, updateAppointmentTypeSchema, updateAppointmentTypeStatus,} from './validations/appointment-type.validation';

@Controller('appointment-type')
@UseGuards(JwtAuthGuard, RoleGuard)
export class AppointmentTypeController {
  constructor(private readonly appointmentTypeService: AppointmentTypeService) {}
 
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('listing-appointment-types')
  @UsePipes(new JoiValidationPipe(ListAssessmentTypeSchema))
  async listAppointmentTypes(
    @Payload() listAppointmentTypesDto: ListAssessmentTypeDto,
    @Pagination() pagination: PaginationParams,
  @Ctx() context: IContext,
) {

  const langCode = context?.user?.langCode;
  const result = await this.appointmentTypeService.listAppointmentTypes(
    listAppointmentTypesDto,
    pagination,
    context?.user,
  );
  return sendResponse(
    true,
    ResponseMessages[langCode]?.LIST_APPOINTMENT_TYPES_SUCCESS,
    result,
  );
}

  @HasRoles(Roles.ADMIN,Roles.COACH) 
  @MessagePattern('create-appointment-type')
  @UsePipes(new JoiValidationPipe(CreateAppointmentTypeSchema))
  async create(
    @Payload() createAppointmentTypeDto: CreateAppointmentTypeDto,
    @Ctx() context: IContext,
  ) {
    try {
    const langCode = context?.user?.langCode;
    await this.appointmentTypeService.createAppointmentType(createAppointmentTypeDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.CREATE_APPOINTMENT_TYPE_SUCCESS,
    );
   } catch (error) {
      throw error;
    }
  }


  // Get specific appointment typeupdateAppointmentTypeSchema
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('get-appointment-type')
    @UsePipes(new JoiValidationPipe(GetAppointmentTypeSchema))
  async getAppointmentType(
    @Payload() getAppointmentTypeDto: GetAppointmentTypeDto,
    @Ctx() context: IContext,
  ) {
    try {
     const langCode = context?.user?.langCode;
      const appointmentType = await this.appointmentTypeService.getAppointmentTypeById(
        getAppointmentTypeDto,
        context?.user, 
      );

      return sendResponse(
        true,
        ResponseMessages[langCode]?.GET_APPOINTMENT_TYPE_SUCCESS,
        appointmentType,
      );
    } catch (error) {
      throw error;
    }
  }


  // Update appointment type
  @HasRoles(Roles.COACH,Roles.ADMIN)
  @MessagePattern('update-appointment-type')
  @UsePipes(new JoiValidationPipe(updateAppointmentTypeSchema))
  async update(
    @Payload()  updateAppointmentTypeDto: UpdateAppointmentTypeDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
   await this.appointmentTypeService.updateAppointmentType(
      updateAppointmentTypeDto,
      context?.user,
    );

    return sendResponse(
      true,
      ResponseMessages[langCode]?.UPDATE_APPOINTMENT_TYPE_SUCCESS,
      
    );
  }


  // Delete appointment type (soft delete)
  @HasRoles(Roles.COACH,Roles.ADMIN)
  @MessagePattern('delete-appointment-type')
  @UsePipes(new JoiValidationPipe(removeSchema))
  async deleteAppointmentType(
     @Payload() removeDto: RemoveDto,
        @Ctx() context: IContext,
      ) {
    const langCode = context?.user?.langCode;
    await this.appointmentTypeService.deleteAppointmentType(
      removeDto,
      context?.user
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.DELETE_APPOINTMENT_TYPE_SUCCESS,
    );
  }

  @HasRoles(Roles.COACH,Roles.ADMIN)
    @MessagePattern('update-appointment-type-status')
    @UsePipes(new JoiValidationPipe(updateAppointmentTypeStatus))
    async toggleStatus(
      @Payload() updateAppointmentTypeStatusDto: UpdateAppointmentTypeStatusDto,
      @Ctx() context: IContext,
    ) {
      const langCode = context?.user?.langCode;
      const { isActive } = updateAppointmentTypeStatusDto;
      await this.appointmentTypeService.updateStatus(updateAppointmentTypeStatusDto, context?.user);
      return sendResponse(
        true,
        isActive
          ? ResponseMessages[langCode]?.APPOINTMENT_TYPES_ACTIVATED
          : ResponseMessages[langCode]?.APPOINTMENT_TYPES_DEACTIVATED,
      );
    }
  
}
