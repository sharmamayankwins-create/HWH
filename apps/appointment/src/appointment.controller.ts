import { Controller, UseGuards, UsePipes } from '@nestjs/common';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import { AppointmentService } from './appointment.service';
import {
  HasRoles,
  IContext,
  JoiValidationPipe,
  JwtAuthGuard,
  ResponseMessages,
  RoleGuard,
  Roles,
  sendResponse,
} from '@app/common';
import {
  BookAppointmentSchema,
  bookTeamAppointmentSchema,
  cancelAppointmentSchema,
  CreateBlockTimeValidation,
  createWeeklyAvailabilitySchema,
  GetAppointmentSchema,
  getByIdSchema,
  GetSlotsSchema,
  removeSchema,
  searchDtoSchema,
  UpdateBlockTimeSchema,
} from './validations/appointment.validation';
import {
  BookAppointmentDto,
  BookTeamAppointmentDto,
  CancelAppointmentDto,
  CreateBlockTimeDto,
  CreateWeeklyAvailabilityDto,
  GetAppointmentsDto,
  GetCoachAppointmentDto,
  GetDto,
  GetSlotsDto,
  RemoveDto,
  SearchDto,
  UpdateBlockTimeDto,
} from './dto/appointment.dto';
import { CalendarEventDto } from './dto/calendar.dto';
import { calendarEventsSchema } from './validations/calendar.validation';

@Controller()
@UseGuards(JwtAuthGuard, RoleGuard)
export class AppointmentController {
  constructor(private readonly appointmentService: AppointmentService) {}

  /**
   * @description Function to save update weekly availability
   * @param createDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('save-weekly-availability')
  @UsePipes(new JoiValidationPipe(createWeeklyAvailabilitySchema))
  async createWeeklyAvailability(
    @Payload() createDto: CreateWeeklyAvailabilityDto,
    @Ctx() context: IContext,
  ) {
    const { user :{_id,langCode} } = context;
  
    await this.appointmentService.createWeeklyAvailability(
      _id,
      createDto.availability,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.WEEKLY_AVAILABILITY_SAVED,
    );
  }


  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('get-weekly-availability')
  async getWeeklyAvailability(@Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;
    const availability = await this.appointmentService.getWeeklyAvailability(
      user._id,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_WEEKLY_AVAILABILITY_SUCCESS,
      availability,
    );
  }

  /*
   * @description Function to create block time
   * @param payload
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('create-block-time')
  @UsePipes(new JoiValidationPipe(CreateBlockTimeValidation))
  async createBlockTime(
    @Payload() createBlockTimeDto: CreateBlockTimeDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.appointmentService.createBlockTime(createBlockTimeDto, user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.CREATE_BLOCK_TIME_SUCCESS,
    );
  }

  /**
   * @description Function to get block times
   * @param query
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('list-block-times')
  @UsePipes(new JoiValidationPipe(searchDtoSchema))
  async getAllBlockTimes(
    @Payload()
    query: SearchDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    const result = await this.appointmentService.getAllBlockTimes(query, user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.GET_BLOCK_TIME_SUCCESS,
      result,
    );
  }

  /**
   * @description Function to remove block time
   * @param removeDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('delete-block-time')
  @UsePipes(new JoiValidationPipe(removeSchema))
  async deleteBlockTime(
    @Payload() removeDto: RemoveDto,
    @Ctx() context: IContext,
  ) {
      const { user } = context;
      const langCode = user.langCode;
      await this.appointmentService.deleteBlockTime(removeDto, user);
      return sendResponse(
        true,
        ResponseMessages[langCode]?.REMOVE_BLOCK_TIME_SUCCESS,
      );
  }

  /**
   * @description Function to get block time
   * @param getDto
   * @param context
   * @returns
   */
 @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('get-block-time')
  @UsePipes(new JoiValidationPipe(getByIdSchema))
  async getBlockTime(@Payload() getDto: GetDto, @Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;
    const availability = await this.appointmentService.getBlockTime(
      getDto,
      user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.GET_BLOCK_TIME_SUCCESS,
      availability,
    );
  }

  /**
   * @description Function to update block time
   * @param updateDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('update-block-time')
  @UsePipes(new JoiValidationPipe(UpdateBlockTimeSchema))
  async update(
    @Payload() updateDto: UpdateBlockTimeDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.appointmentService.updateBlockTime(updateDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.BLOCK_TIME_UPDATED);
  }

  /**
   * @description Function to get coches list
   * @param context
   * @returns
   */
  @HasRoles(Roles.CLIENT)
  @MessagePattern('get-coaches-for-appointment')
  async getCoachesListForAppointment (@Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;
    const data =
      await this.appointmentService.getCoachesListForAppointment (user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_COACHES_SUCCESS,
      data,
    );
  }

  /**
   * @description Function to get appointment types
   * @param context
   * @returns
   */
  @HasRoles(Roles.CLIENT, Roles.ADMIN, Roles.COACH)
@MessagePattern('get-appointment-types')
async getAppointmentTypes(
  @Ctx() context: IContext,
  @Payload('body') getCoachAppointmentDto:GetCoachAppointmentDto 
) {
  const { user } = context;
  const langCode = user.langCode;
  const data = await this.appointmentService.getAppointmentTypes(user, getCoachAppointmentDto);

  return sendResponse(
    true,
    ResponseMessages[langCode]?.APPOINTMENT_TYPE_LIST,
    data,
  );
}


  /**
   * @description Function to get available slots
   * @param getDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.CLIENT)
  @MessagePattern('get-available-slots')
  @UsePipes(new JoiValidationPipe(GetSlotsSchema))
  async getAvailableSlots(
    @Payload() getDto: GetSlotsDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    const data = await this.appointmentService.getAvailableSlots(getDto, user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.AVAILABLE_SLOTS_LIST,
      data,
    );
  }

  /**
   * @description Function to book appointment
   * @param dto
   * @returns
   */
  @HasRoles(Roles.CLIENT)
  @MessagePattern('book-appointment')
  @UsePipes(new JoiValidationPipe(BookAppointmentSchema))
  async bookAppointment(
    @Payload()
    bookAppointmentDto: BookAppointmentDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.appointmentService.bookAppointment(bookAppointmentDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.APPOINTMENT_BOOKED);
  }

  /**
   * @description Function to get appointment details
   * @param query
   * @returns
   */
  @HasRoles(Roles.ADMIN, Roles.COACH,Roles.CLIENT)
  @MessagePattern('get-appointments-list')
  @UsePipes(new JoiValidationPipe(GetAppointmentSchema))
  async getAppointmentsList(
    @Payload()
    query: GetAppointmentsDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    const data = await this.appointmentService.getAppointmentsList(query, user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.APPOINTMENTS_LIST,
      data,
    );
  }



  /**
   * @description Function to mark appointment as complete
   * @param getDto
   * @param context
   * @returns
   */
    @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('mark-as-complete')
  @UsePipes(new JoiValidationPipe(getByIdSchema))
  async markAsCompleteAppointment(
    @Payload() getDto: GetDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.appointmentService.markAsCompleteAppointment(getDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.MARK_AS_COMPLETED);
  }

  /**
   * @description Function to cancel appointment
   * @param cancelDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('cancel-appointment')
  @UsePipes(new JoiValidationPipe(cancelAppointmentSchema))
  async cancelAppointment(
    @Payload() cancelDto: CancelAppointmentDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.appointmentService.cancelAppointment(cancelDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.CANCEL_APPOINTMENT);
  }

  /**
   * @description Function to get appointment
   * @param getDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('get-appointment')
  @UsePipes(new JoiValidationPipe(getByIdSchema))
  async getAppointment(@Payload() getDto: GetDto, @Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;
    const data = await this.appointmentService.getAppointment(getDto, user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.APPOINTMENT_FETCHED,
      data,
    );
  }

  @UseGuards(JwtAuthGuard, RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH, Roles.CLIENT)
  @MessagePattern('google-calendar-events')
  @UsePipes(new JoiValidationPipe(calendarEventsSchema))
  async getGoogleCalendarEvents(@Payload() calendarEventDto: CalendarEventDto, @Ctx() context: IContext) {
    const { user } = context;
    const { langCode } = user;
    const result = await this.appointmentService.getGoogleCalendarEvents(calendarEventDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.GOOGLE_CALENDAR_EVENTS_FETCHED, result);
  }


  
  /**
   * @description Function to book appointment
   * @param dto
   * @returns
   */
  @HasRoles(Roles.COACH, Roles.ADMIN)
  @MessagePattern('book-team-appointment')
  @UsePipes(new JoiValidationPipe(bookTeamAppointmentSchema))
  async bookTeamAppointment(
    @Payload()
    bookAppointmentDto: BookTeamAppointmentDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const langCode = user.langCode;
    await this.appointmentService.bookTeamAppointment(bookAppointmentDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.APPOINTMENT_BOOKED);
  }

  


 
}
