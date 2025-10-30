import { Controller, UseGuards, UsePipes } from '@nestjs/common';
import { UserService } from './user.service';
import { UpdateCompanyDto } from './dto/company.dto';
import {
  GoogleCalendarService,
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
  getUserProfileSchema,
  updateCompanySchema,
} from './validation/company.validation';
import {
  changePasswordSchema,
  createTestimony,
  getProfessionalDetailByTypeSchema,
  getProfessionalDetailsSchema,
  professionalDetailsSchema,
  removeCertificateImageSchema,
  removeSchema,
  timezoneSchema,
  updateProfessionalDetailsSchema,
  updateProfileSchema,
  updateTestimony,
} from './validation/user.validation';
import {
  ChangePasswordDto,
  CreateProfessionalDetailsDto,
  createTestimonyDto,
  deleteTestimonyDto,
  GetDetailByTypeDto,
  GetDto,
  removeCertificateImageDto,
  RemoveDto,
  SearchDto,
  TimezoneDto,
  UpdateProfessionalDetailsDto,
  UpdateProfileDto,
  updateTestimonyDto,
} from './dto/profile.dto';
import { Types } from 'mongoose';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import {calendarEventsSchema } from '../../appointment/src/validations/calendar.validation';
import { CalendarEventDto } from './dto/calendar-event.dto';

@Controller()
export class UserController {
  constructor(private readonly userService: UserService, private readonly googleCalendarService: GoogleCalendarService) { }


/*This function is used in JWT AuthGaurd to get the user's detail */
  @MessagePattern('getAuthenticatedUserDetail')
  async getUserById(@Payload() payload: { id: string }): Promise<any> {
    return await this.userService.getAuthenticatedUserData(payload.id);
  }

  /**
   * @description Function to get company details
   * @param context
   * @returns
   */
  
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN)
  @MessagePattern('get-company')
  async getCompany(@Ctx() context: IContext) {
    const { user } = context;
    const { langCode, companyId } = user;
    const company = await this.userService.getCompanyById(
      companyId.toString(),
);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_COMPANY_SUCCESS,
      company,
    );
  }

  /**
   * @description Function to update company details
   * @param companyData
   * @param context
   * @returns*/

  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-company')
  @UsePipes(new JoiValidationPipe(updateCompanySchema))
  async update(
    @Payload() companyData: UpdateCompanyDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const { langCode } = user;
    await this.userService.updateCompany(companyData, user);
    return sendResponse(true, ResponseMessages[langCode]?.COMPANY_UPDATED);
  }


  /**
   * @description Function to get user profile
   * @param context
   * @returns
   */

  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN,Roles.COACH,Roles.CLIENT)
  @MessagePattern('get-profile')
  @UsePipes(new JoiValidationPipe(getUserProfileSchema))
  async getProfile(@Payload() getDto: GetDto, @Ctx() context: IContext) {
    const { user } = context;
    const { langCode } = user;
    const data = await this.userService.getUserProfile(getDto.id || user?._id);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.GET_PROFILE_DATA_SUCCESS,
      data,
    );
  }

  /**
   * @description Function to add professional details
   * @param data
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('add-professional-details')
  @UsePipes(new JoiValidationPipe(professionalDetailsSchema))
  async addProfessionalDetails(
    @Payload() data: CreateProfessionalDetailsDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const { langCode } = user;
    data.userId = new Types.ObjectId(user._id);
    await this.userService.addProfessionalDetails(data, langCode);
    if (data.type === 'hwhExperience') {
      return sendResponse(
        true,
        ResponseMessages[langCode]?.HWH_EXPERIENCE_DETAIL_ADDED,
      );
    }
    const message = `${data.type.toUpperCase()}_DETAIL_ADDED`;
    return sendResponse(true, ResponseMessages[langCode][message]);
  }

  /**
   * @description Function to update professional details
   * @param data
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('update-professional-details')
  @UsePipes(new JoiValidationPipe(updateProfessionalDetailsSchema))
  async updateProfessionalDetails(
    @Payload() data: UpdateProfessionalDetailsDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const { langCode } = user;
    data.userId = new Types.ObjectId(user._id);
    await this.userService.updateProfessionalDetails(data, user);
    if (data.type === 'hwhExperience') {
      return sendResponse(
        true,
        ResponseMessages[langCode]?.HWH_EXPERIENCE_DETAIL_UPDATED,
      );
    }
    const message = `${(data.type ?? '').toUpperCase()}_DETAIL_UPDATED`;
    return sendResponse(true, ResponseMessages[langCode][message]);
  }

  /**
   * @description Function to get professional details
   * @param removeDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('remove-professional-details')
  @UsePipes(new JoiValidationPipe(removeSchema))
  async removeProfessionalDetails(
    @Payload() removeDto: RemoveDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const {langCode} = user;
    const data = await this.userService.removeProfessionalDetails(
      removeDto,
      user,
    );
    if (data.type === 'hwhExperience') {
      return sendResponse(
        true,
        ResponseMessages[langCode]?.HWH_EXPERIENCE_REMOVE_SUCCESS,
      );
    }
    const message = `${(data.type ?? '').toUpperCase()}_REMOVE_SUCCESS`;
    return sendResponse(true, ResponseMessages[langCode][message]);
  }

  /**
   * @description Function to get professional details
   * @param getDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('get-professional-detail')
  @UsePipes(new JoiValidationPipe(getProfessionalDetailsSchema))
  async getProfessionalDetail(
    @Payload() getDto: GetDto,
    @Ctx() context: IContext, 
  ) {
    const { user } = context;
    const {langCode} = user;
    const data = await this.userService.getProfessionalDetail(getDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.DETAIL_FEATCHED, data);
  }

  /**
   * @description Function to change password
   * @param changePasswordDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN,Roles.COACH,Roles.CLIENT)
  @MessagePattern('change-password')
  @UsePipes(new JoiValidationPipe(changePasswordSchema))
  async changePassword(
    @Payload() changePasswordDto: ChangePasswordDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const {langCode} = user;
    await this.userService.changePassword(changePasswordDto, user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.PASSWORD_CHANGED_SUCCESSFULLY,
    );
  }

  /**
   * @description Function to get profile info
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH,Roles.CLIENT)
  @MessagePattern('get-profile-info')
  async getProfileInfo(@Ctx() context: IContext) {
    const { user } = context;
    const {langCode} = user;
    const objectId = new Types.ObjectId(user?._id);
    const data = await this.userService.getByAttribute({ _id: objectId });
    return sendResponse(
      true,
      ResponseMessages[langCode]?.GET_PROFILE_DATA_SUCCESS,
      data,
    );
  }

  /**
   * @description Function to update profile info
   * @param updateDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH,Roles.CLIENT)
  @MessagePattern('update-profile-info')
  @UsePipes(new JoiValidationPipe(updateProfileSchema))
  async updateProfileInfo(
    @Payload() updateDto: UpdateProfileDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const {langCode} = user;
    await this.userService.update(updateDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.PROFILE_UPDATED);
  }

  /**
   * @description Function to get professional details by type
   * @param getDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('get-detail-by-type')
  @UsePipes(new JoiValidationPipe(getProfessionalDetailByTypeSchema))
  async getProfessionalDetailByType(
    @Payload() getDto: GetDetailByTypeDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const {langCode} = user;
    const data = await this.userService.getProfessionalDetailByType(
      getDto,
      user,
    );
    return sendResponse(true, ResponseMessages[langCode]?.DETAIL_FEATCHED, data);
  }

  /**
   * @description Function to remove image
   * @param removeDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('remove-certificate-image')
  @UsePipes(new JoiValidationPipe(removeCertificateImageSchema))
  async removeCertificateImage(
    @Payload() removeDto: removeCertificateImageDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const {langCode} = user;
    await this.userService.removeCertificateImage(removeDto, user);
    return sendResponse(true, ResponseMessages[langCode]?.REMOVE_SUCCESS);
  }

  //Create
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('create-testimony')
  @UsePipes(new JoiValidationPipe(createTestimony))
  async createTestimony(
    @Payload() data: createTestimonyDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const {langCode} = user;
    await this.userService.createTestimony(data, user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.TESTIMONY_ADDED_SUCCESS,
    );
  }

  //Update
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('update-testimony')
  @UsePipes(new JoiValidationPipe(updateTestimony))
  async updateTestimony(
    @Payload() data: updateTestimonyDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const {langCode} = user;
    await this.userService.updateTestimony(data);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.TESTIMONY_UPDATED_SUCCESS,
    );
  }
  //Update
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH,Roles.CLIENT)
  @MessagePattern('list-testimony')
  async listClients(
    @Payload('body') data: SearchDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const {langCode} = user;
    const result = await this.userService.listTestimony(data, user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.TESTIMONY_LIST_FOUND_SUCCESS,
      result,
    );
  }
  //delete
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('delete-testimony')
  async deleteTestimony(
    @Payload('body') data: deleteTestimonyDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const {langCode} = user;
    await this.userService.deleteTestimony(data);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.TESTIMONY_DELETED_SUCCESS,
    );
  }

  /**
   * @description Function to remove image
   * @param removeDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH,Roles.CLIENT)
  @MessagePattern('remove-profile-image')
  @UsePipes(new JoiValidationPipe(removeSchema))
  async removeProfofileImage(
    @Payload() removeDto: RemoveDto,
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const {langCode} = user;
    await this.userService.removeProfileImage(removeDto,user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.PROFILE_IMAGE_REMOVE_SUCCESS,
    );
  }

  /**
   * @description Function to update timezone
   * @param removeDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @HasRoles(Roles.ADMIN, Roles.COACH,Roles.CLIENT)
  @MessagePattern('disconnect-google-calendar')
  async disconnectGoogleCalendar(
    @Ctx() context: IContext,
  ) {
    const { user } = context;
    const {langCode} = user;
    await this.userService.disconnectGoogleCalendar(user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.GOOGLE_CALENDAR_DISCONNECTED_SUCCESS,
    );
  }

  /**
   * @description Function to update timezone
   * @param updateTimeZoneDto
   * @param context
   * @returns
   */
  @UseGuards(JwtAuthGuard,RoleGuard)
  @MessagePattern('update-timezone')
  @UsePipes(new JoiValidationPipe(timezoneSchema))
  async updateTimezone(@Payload() timezoneDto: TimezoneDto,@Ctx() context: IContext) {
    const { user } = context;
    const { langCode } = user;
    await this.userService.updateTimezone(timezoneDto,user);
    return sendResponse(true, ResponseMessages[langCode]?.TIMEZONE_UPDATED_SUCCESSFULLY);
  }
}
