import { Controller, UsePipes, UseGuards } from '@nestjs/common';
import { ClientsService } from './clients.service';
import {
  CreateClientDto,
  RemoveClientDto,
  UpdateClientDto,
  GetClientDto,
  SearchDto,
  GetByEmailForAssessmentDto,
  ValidateClientEmailForTeamDto,
  LinkClientsWithTeamDto,
} from './dto/client.dto';
import {
  Ctx,
  MessagePattern,
  Payload,
  RpcException,
} from '@nestjs/microservices';
import {
  sendResponse,
  ResponseMessages,
  ErrorMessages,
  JoiValidationPipe,
  User,
  StatusCodeEnum,
  EmailService,
  EmailTemplates,
  JwtAuthGuard,
  EmailEnums,
  Roles,
  IContext,
  getLanguageCode,
  RoleGuard,
  HasRoles,
} from '@app/common';
import {
  createClientSchema,
  getClientSchema,
  removeClientSchema,
  updateClientSchema,
  updateClientStatusSchema,
  assignCoachSchema,
  getByEmailForAssessmentSchema,
  validateClientEmailForTeamSchema,
  linkCLientsWithTeamSchema,
  searchDtoSchema,
} from './validations/client.validation';
import { Types } from 'mongoose';
import {
  IconType,
  NotificationType,
} from 'libs/common/src/enums/Notification';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { CreateNotificationDto } from 'apps/general/src/notification/dto/notification.dto';
import { removeSchema } from '../validation/user.validation';
import { UserService } from '../user.service';
@Controller('clients')
@UseGuards(JwtAuthGuard,RoleGuard)
export class ClientsController {
  constructor(
    private readonly clientsService: ClientsService,
    private readonly emailService: EmailService,
    private readonly notificationService: NotificationService,
    private readonly userService: UserService,
  ) {}

  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('create-client')
  @UsePipes(new JoiValidationPipe(createClientSchema))
  async create(
    @Payload() createClientDto: CreateClientDto,
    @Ctx() context: IContext,
  ) {
    try {
      const { user } = context;
      const langCode = user.langCode;
      const client = await this.clientsService.createNewClient(
        createClientDto,
        user,
      );
      return sendResponse(
        true,
        ResponseMessages[langCode].ADD_CLIENT_SUCCESS,
        client,
      );
    } catch (error) {
      throw error;
    }
  }

  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('update-client')
  @UsePipes(new JoiValidationPipe(updateClientSchema))
  async update(
    @Payload() updateClientDto: UpdateClientDto,
    @Ctx() context: IContext,
  ) {
    try {
      const { user } = context;
        const langCode = user.langCode;
      await this.clientsService.updateClientInfo(updateClientDto, user);
      return sendResponse(
        true,
        ResponseMessages[langCode].UPDATE_CLIENT_SUCCESS,
      );
    } catch (error) {
      throw error;
    }
  }

  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('remove-client')
  @UsePipes(new JoiValidationPipe(removeClientSchema))
  async remove(
    @Payload() removeClientDto: RemoveClientDto,
    @Ctx() context: IContext,
  ) {
    try {
      const { user } = context;
      const langCode = user.langCode;

      // Fetch the client details
      const existingUser: User | null =
        await this.clientsService.getByAttribute({
          _id: removeClientDto.id,
          isDeleted: false,
        });

      if (!existingUser) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode].CLIENT_NOT_FOUND,
          error: ErrorMessages[langCode].CLIENT_NOT_FOUND,
        });
      }

      // Perform client removal
      await this.clientsService.remove(removeClientDto, user);
      const company = await this.userService.getCompanyById(
        existingUser.companyId?.toString(),
      );
      // Send email to the client
      const mailData = {
        name: `${existingUser.firstName} ${existingUser.lastName}`,
        email: existingUser.email,
        company_name: company.companyName ?? process.env.COMPANY_NAME,
        street_address: company?.address?.streetAddress || "",
        city: company?.address?.city || "",
        state: company?.address?.state || "",
        zip_code: company?.address?.zipcode || "",
        country: company?.address?.country || "",
        phone: company?.primaryContact?.primaryMobileNumber || "",
        company_email: company?.primaryContact?.primaryEmail || "",
        user_type: Roles.CLIENT,
      };
      this.emailService.sendMailTemplate(
        mailData,
        EmailEnums.REMOVE,
        EmailTemplates.REMOVE,
      );
      // Notify the coach if exists
      if (existingUser.coachId) {
        const coach = await this.clientsService.getByAttribute({
          _id: existingUser.coachId,
          isDeleted: false,
        });

        if (coach && coach.id != context.user._id) {
          this.notifyCoach(existingUser, coach, EmailEnums.REMOVED);

          // Send notification to coach
          const coachNotificationData: CreateNotificationDto = {
            sentBy: new Types.ObjectId(context.user._id),
            sentTo: new Types.ObjectId(coach._id),
            notificationType: NotificationType.CLIENT,
            title: 'Client Account Removed',
            description: `Your client, ${existingUser.firstName} ${existingUser.lastName}, has been removed.`,
            icon: IconType.ALERT,
          };
          this.notificationService.sendNotification(coachNotificationData);
        }
      }

      return sendResponse(
        true,
        ResponseMessages[langCode].REMOVE_CLIENT_SUCCESS,
      );
    } catch (error) {
      throw error;
    }
  }

  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('update-client-status')
  @UsePipes(new JoiValidationPipe(updateClientStatusSchema))
  async toggleStatus(
    @Payload() { id, isActive }: { id: string; isActive: boolean },
    @Ctx() context: IContext,
  ) {
    try {
      const { user } = context;
      const { firstName, lastName,langCode } = user;
      // Fetch client details
      const client = await this.clientsService.getByAttribute({
        _id: id,
        isDeleted: false,
      });

      if (!client) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode].CLIENT_NOT_FOUND,
          error: ErrorMessages[langCode].CLIENT_NOT_FOUND,
        });
      }

      // Update client status
      await this.clientsService.update(
        {
          id,
          isActive,
          updatedBy: new Types.ObjectId(user?._id),
        },
        user,
      );

      // Send status update email to client
      this.sendStatusEmail(client, isActive);

      // Notify the coach if exists
      if (client.coachId) {
        const coach = await this.clientsService.getByAttribute({
          _id: client.coachId,
          isDeleted: false,
        });

        if (coach && coach.id != user._id) {
          this.notifyCoach(
            client,
            coach,
            isActive ? EmailEnums.ACTIVATED : EmailEnums.DEACTIVATED,
          );
          // Prepare notification data for the coach
          const notificationData: CreateNotificationDto = {
            sentBy: new Types.ObjectId(user._id), 
            sentTo: new Types.ObjectId(client.coachId), 
            notificationType: NotificationType.CLIENT,
            title: isActive
              ? 'Client Account Activated'
              : 'Client Account Deactivated',
            description: isActive
              ? `Your client ${client.firstName} ${client.lastName}, has been reactivated by ${firstName} ${lastName}`
              : `Your client ${client.firstName} ${client.lastName}, has been deactivated by ${firstName} ${lastName}`,
            icon: isActive ? IconType.SUCCESS : IconType.ALERT,
          };
          this.notificationService.sendNotification(notificationData);
        }
      }

      return sendResponse(
        true,
        isActive
          ? ResponseMessages[langCode].CLIENT_ACTIVATED
          : ResponseMessages[langCode].CLIENT_DEACTIVATED,
      );
    } catch (error) {
      throw error;
    }
  }

  // Helper function to send status update email to the client
  private async sendStatusEmail(client: User, isActive: boolean) {
    try {
      const company = await this.userService.getCompanyById(
        client.companyId.toString(),
      );
      const mailData = {
        name: `${client.firstName} ${client.lastName}`,
        email: client.email,
        login_url: process.env.LOGIN_URL,
        company_name: company?.companyName || process.env.COMPANY_NAME,
        street_address: company?.address?.streetAddress || "",
        city: company?.address?.city || "",
        state: company?.address?.state || "",
        zip_code: company?.address?.zipcode || "",
        country: company?.address?.country || "",
        phone: company?.primaryContact?.primaryMobileNumber || "",
        company_email: company?.primaryContact?.primaryEmail || "",
      };

      await this.emailService.sendMailTemplate(
        mailData,
        isActive ? EmailEnums.ACTIVE : EmailEnums.DEACTIVE,
        isActive ? EmailTemplates.ACTIVE : EmailTemplates.DEACTIVE,
      );
    } catch (error) {
      throw error;
    }
  }

  // Helper function to notify the coach
  private async notifyCoach(client: User, coach: User, status: string) {
    try {
      const company = await this.userService.getCompanyById(
        coach.companyId?.toString(),
      );

      const mailData = {
        coach_name: `${coach.firstName} ${coach.lastName}`,
        client_name: `${client.firstName} ${client.lastName}`,
        client_email: client.email,
        email: coach.email,
        status,
        company_name: company.companyName ?? process.env.COMPANY_NAME,
        street_address: company?.address?.streetAddress || "",
        city: company?.address?.city || "",
        state: company?.address?.state || "",
        zip_code: company?.address?.zipcode || "",
        country: company?.address?.country || "",
        phone: company?.primaryContact?.primaryMobileNumber || "",
        company_email: company?.primaryContact?.primaryEmail || "",
      };

      this.emailService.sendMailTemplate(
        mailData,
        EmailEnums.CLIENT_STATUS_UPDATE,
        EmailTemplates.INFORM_COACH,
      );
    } catch (error) {
      throw error;
    }
  }

  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('get-client')
  @UsePipes(new JoiValidationPipe(getClientSchema))
  async getClientInfo(
    @Payload() getClientDto: GetClientDto,
    @Ctx() context: IContext,
  ) {
    try {
      const { user } = context;
      const { langCode } = user;
      const client = await this.clientsService.getByAttribute({
        _id: getClientDto.id,
        isDeleted: false,
      });
      if (!client) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode].CLIENT_NOT_FOUND,
          error: ErrorMessages[langCode].CLIENT_NOT_FOUND,
        });
      }
      return sendResponse(
        true,
        ResponseMessages[langCode].FETCH_CLIENT_SUCCESS,
        client,
      );
    } catch (error) {
      throw error;
    }
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('assign-coach')
  @UsePipes(new JoiValidationPipe(assignCoachSchema))
  async assignCoach(
    @Payload() updateClientDto: UpdateClientDto,
    @Ctx() context: IContext,
  ) {
    try {
      const { user } = context;
      const {langCode} = user;
      const { id, coachId } = updateClientDto;

      // Get RoleId of the Coach
      const roleId = await this.clientsService.getRoleId(Roles.COACH);

      // Fetch client and coach in parallel
      const [client, coach] = await Promise.all([
        this.clientsService.getByAttribute({ _id: id, isDeleted: false }),
        this.clientsService.getByAttribute({
          _id: coachId,
          roles:{$in:[roleId]},
          isDeleted: false,
        }),
      ]);

      if (!client || !coach) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: client
            ? ErrorMessages[langCode].COACH_NOT_FOUND
            : ErrorMessages[langCode].CLIENT_NOT_FOUND,
          error: client
            ? ErrorMessages[langCode].COACH_NOT_FOUND
            : ErrorMessages[langCode].CLIENT_NOT_FOUND,
        });
      }

      let data: any = updateClientDto;
      // Convert IDs to ObjectId
      if (typeof coachId === 'string') {
        data.coachId = new Types.ObjectId(coachId);
      }
      data.updatedBy = data.coachAssignedBy = new Types.ObjectId(user?._id);
      // Prepare and send emails
      const clientName = `${client.firstName} ${client.lastName}`;
      const coachName = `${coach.firstName} ${coach.lastName}`;
      const company = await this.userService.getCompanyById(
        user.companyId?.toString(),
      );
      this.emailService.sendMailTemplate(
        {
          client_name: clientName,
          coach_name: coachName,
          coach_email: coach.email,
          coach_phone: coach?.contactDetails?.phoneNumber,
          email: client.email,
          clinet_phone: client.phone,
          company_name: company.companyName ?? process.env.COMPANY_NAME,
          street_address: company?.address?.streetAddress || "",
          city: company?.address?.city || "",
          state: company?.address?.state || "",
          zip_code: company?.address?.zipcode || "",
          country: company?.address?.country || "",
          phone: company?.primaryContact?.primaryMobileNumber || "",
        },
        EmailEnums.COACH_ASSIGNED,
        EmailTemplates.COACH_ASSIGNED,
      );
      this.emailService.sendMailTemplate(
        {
          client_name: clientName,
          coach_name: coachName.trim(),
          client_email: client.email,
          client_phone: client?.contactDetails?.phoneNumber,
          email: coach.email,
          company_name: company.companyName ?? process.env.COMPANY_NAME,
          street_address: company?.address?.streetAddress || "",
          city: company?.address?.city || "",
          state: company?.address?.state || "",
          zip_code: company?.address?.zipcode || "",
          country: company?.address?.country || "",
          phone: company?.primaryContact?.primaryMobileNumber || "",
        },
        EmailEnums.CLIENT_ASSIGNED,
        EmailTemplates.CLIENT_ASSIGNED,
      );
      await this.clientsService.update(data, user);

      // **Send Notification to Client**
      const clientNotificationData: CreateNotificationDto = {
        sentBy: new Types.ObjectId(user._id),
        sentTo: new Types.ObjectId(client._id),
        notificationType: NotificationType.CLIENT,
        title: 'Coach Assigned',
        description: `You have been assigned a coach ${coachName}. Please feel free to reach out to them for further assistance.`,
        icon: IconType.SUCCESS,
      };
      this.notificationService.sendNotification(clientNotificationData);

      if (coach && coach.id != user._id) {
        // **Send Notification to Coach**
        const coachNotificationData: CreateNotificationDto = {
          sentBy: new Types.ObjectId(user._id),
          sentTo: new Types.ObjectId(coach._id),
          notificationType: NotificationType.CLIENT,
          title: 'New Client Assigned',
          description: `You have been assigned a new client ${clientName}. Please reach out to your client to introduce yourself.`,
          icon: IconType.SUCCESS,
        };

        this.notificationService.sendNotification(coachNotificationData);
      }
      return sendResponse(
        true,
        ResponseMessages[langCode].COACH_ASSIGNED_SUCCESS,
      );
    } catch (error) {
      throw error;
    }
  }

  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('list-clients')
  @UsePipes(new JoiValidationPipe(searchDtoSchema))
  async listClients(
    @Payload('body')
    searchDto: SearchDto,
    @Ctx() context: IContext,
  ) {
    try {
      const { user } = context;
      const {langCode} = user;
      const clients = await this.clientsService.listClients(
        searchDto,
        user, // login user
      );
      return sendResponse(
        true,
        ResponseMessages[langCode].FETCH_CLIENTS_SUCCESS,
        clients,
      );
    } catch (error) {
      throw error;
    }
  }

  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('list-all-clients')
  async listBasicClients(@Ctx() context: IContext) {
    try {
      const { user } = context;
      const {langCode} = user;
      const clients = await this.clientsService.listAllClients(user);
      return sendResponse(
        true,
        ResponseMessages[langCode].FETCH_CLIENTS_SUCCESS,
        clients,
      );
    } catch (error) {
      throw error;
    }
  }

  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('upload-csv')
  async uploadCsv(@Payload('body') csvDataFile: any, @Ctx() context: IContext) {
    try {
      const { user } = context;
      const { langCode } = user;
      if (!csvDataFile?.files || csvDataFile.files.length !== 1) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode].MAX_LIMIT,
          error: ErrorMessages[langCode].MAX_LIMIT,
        });
      }

      const file = csvDataFile.files[0];
      const isForceUpload =
        csvDataFile.isForceUpload === 'true' || csvDataFile.isForceUpload === true;

      if (!file || !file.buffer) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode].INVALID_FILE_DATA_RECIEVED,
        });
      }

      const data = await this.clientsService.saveCSVData(
        file,
        user,
        isForceUpload,
      );

      if (!data || data.status === false) {
        return sendResponse(false, data?.message || 'Validation failed', {
          errors: data?.errors || [],
          previewData: data?.previewData || [],
        });
      }

      const { status, ...rest } = data;
      return sendResponse(
        true,
        ResponseMessages[langCode].UPLOAD_CSV_SUCCESS,
        rest
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * @description Function to get user by email
   * @param userDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('get-client-by-email')
  @UsePipes(new JoiValidationPipe(getByEmailForAssessmentSchema))
  async getUserByEmail(
    @Payload() userDto: GetByEmailForAssessmentDto,
    @Ctx() context: IContext,
  ) {
    try {
      const { assessmentId } = userDto;
      const { user } = context;
      const { _id, roleNames ,langCode} = user;
      const data =
        await this.clientsService.getUserByEmailForAssessment(userDto);
      if (
        data &&
        data.assessmentId &&
        assessmentId === data.assessmentId.toString()
      ) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode].ASSESSMENT_ALREADY_PURCHASED_BY_USER,
        });
      }
      if (!data || data.length === 0) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ResponseMessages[langCode].EMAIL_NOT_REGISTER_WITH_HWH,
        });
      } else if (!data.roleNames.includes(Roles.CLIENT)) {
        const message = `EMAIL_ASSOCIATE_WITH_${data.roleNames[0].toUpperCase()}`;
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode][message],
        });
      } else if (
        roleNames.includes(Roles.COACH) &&
        data.coachId &&
        data?.coachId?.toString() != _id
      ) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode].CLIENT_ASSOCIATE_WITH_OTHER_COACH,
        });
      }
      return sendResponse(
        true,
        ResponseMessages[langCode].FETCH_CLIENT_SUCCESS,
        data || {},
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * @description Function to get user by email
   * @param userDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('validate-client-email-for-team')
  @UsePipes(new JoiValidationPipe(validateClientEmailForTeamSchema))
  async validateClientEmailForTeam(
    @Payload() userDto: ValidateClientEmailForTeamDto,
    @Ctx() context: IContext,
  ) {
    try {
      const { user } = context;
      const {langCode} = user;
      const data = await this.clientsService.validateClientEmailForTeam(
        userDto,
        user,
      );
      return sendResponse(
        true,
        ResponseMessages[langCode].FETCH_CLIENT_SUCCESS,
        data || {},
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * @description Function to link clients with team
   * @param userDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.COACH)
  @UseGuards(JwtAuthGuard)
  @MessagePattern('link-clients-with-team')
  @UsePipes(new JoiValidationPipe(linkCLientsWithTeamSchema))
  async linkCLientsWithTeam(
    @Payload() userDto: LinkClientsWithTeamDto,
    @Ctx() context: IContext,
  ) {
    try {
      const { user } = context;
      const {langCode} =user;
      const data = await this.clientsService.linkClientsWithTeam(userDto, user);
      return sendResponse(
        true,
        ResponseMessages[langCode].CLIENTS_LINK_WITH_TEAM_SUCCESS,
        data || {},
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * @description Function to remove client from team
   * @param userDto
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.COACH)
  @UseGuards(JwtAuthGuard)
  @MessagePattern('remove-client-from-team')
  @UsePipes(new JoiValidationPipe(removeSchema))
  async removeCLientFromTeam(
    @Payload() removeClientDto: RemoveClientDto,
    @Ctx() context: IContext,
  ) {
    try {
      const { user } = context;
      const {langCode} = user;
        
        await Promise.all([
        getLanguageCode(user),
        this.clientsService.removeClientFromTeam(removeClientDto, user),
      ]);
      return sendResponse(
        true,
        ResponseMessages[langCode].REMOVE_CLIENT_FROM_TEAM,
      );
    } catch (error) {
      throw error;
    }
  }
  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('check-client-email-exists')
  async checkClientEmailExists(@Payload() data: any, @Ctx() context: IContext) {
    try {
      const email = data?.body?.email;
      if (!email) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: 'Email is required in body',
        });
      }

      const { user } = context;

      const result = await this.clientsService.checkClientEmailExists(
        email,
        user,
      );

      return sendResponse(true, result.message, { status: result.status, data:result?.data || null });
    } catch (error) {
      throw error;
    }
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('migrate-old-user-data')
  async migrateClientData(
    @Payload('body') files: any,
    @Ctx() context: IContext,
  ) {
    try {
      const { user } = context;
      const langCode = user.langCode
      //Call Service to add the Clients in user table
      const data = await this.clientsService.migrateClientData(user);
      if (!data || data.status === false) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: data?.message || 'Validation failed',
          error: data?.errors || [],
        });
      }

      return sendResponse(
        true,
        ResponseMessages[langCode].UPLOAD_CSV_SUCCESS,
        data,
      );
    } catch (error) {
      throw error;
    }
  }
}
