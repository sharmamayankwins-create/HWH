import { Controller, UsePipes, UseGuards } from '@nestjs/common';
import { TeamService } from './team.service';
import {
  AssignCoachToTeamDto,
  CreateOrgDto,
  CreateTeamDto,
  ShareAssessmentDto,
  TeamDetailDto,
  TeamListDto,
  TeamMemberDeleteDto,
  UpdateTeamAssessmentDto,
  UpdateTeamDto,
} from './dto/team.dto';
import {
  Ctx,
  MessagePattern,
  Payload,
} from '@nestjs/microservices';
import {
  sendResponse,
  ResponseMessages,
  JoiValidationPipe,
  IContext,
  JwtAuthGuard,
  Pagination,
  PaginationParams,
  RoleGuard,
  Roles,
  HasRoles
} from '@app/common';
import {
  assigneCoachToTeamSchema,
  createOrgSchema,
  createTeamSchema,
  deleteTeamMemberSchema,
  getTeamDetailSchema,
  getTeamListSchema,
  shareAssessmentSchema,
  updateTeamAssessmentSchema,
  updateTeamSchema,
} from './validations/team.validation';


@Controller()
@UseGuards(JwtAuthGuard , RoleGuard)
export class TeamController {
  /**
   * Initializes the TeamController with the required TeamService.
   * @param teamService Service for team-related operations.
   */
  constructor(
    private readonly teamService: TeamService,
  ) {}

  /**
   * Creates a new organization.
   * @param createOrgDto Data transfer object containing organization details.
   * @param context Context containing user information.
   * @returns Response indicating success or failure of the operation.
   */
  
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('create-org')
  @UsePipes(new JoiValidationPipe(createOrgSchema))
  async createOrganization(
    @Payload() createOrgDto: CreateOrgDto,
    @Ctx() context: IContext,
  ) {
    try {
      const langCode = context?.user.langCode;
      await this.teamService.createOrganization(createOrgDto, context?.user);
      return sendResponse(true, ResponseMessages[langCode]?.ORG_CREATED_SUCCESS);
    } catch (error) {
      throw error;
    }
  }
  
  /**
   * Retrieves a list of organizations.
   * @param context Context containing user information.
   * @returns Response containing the list of organizations.
   */
  @HasRoles(Roles.ADMIN, Roles.COACH, Roles.CLIENT)
  @MessagePattern('list-orgs')
  async getOrganizationList(@Ctx() context: IContext,
  ) {
    try {
      const langCode = context?.user.langCode;
      const result = await this.teamService.getOrganizationList(context?.user);
      return sendResponse(true, ResponseMessages[langCode]?.ORG_FOUND_SUCCESS, result);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Retrieves a list of teams.
   * @param teamListDto Data transfer object containing team list filters.
   * @param pagination Pagination parameters for the team list.
   * @param context Context containing user information.
   * @returns Response containing the list of teams.
   */
  @HasRoles(Roles.ADMIN, Roles.COACH, Roles.CLIENT)
  @MessagePattern('list-teams')
  @UsePipes(new JoiValidationPipe(getTeamListSchema))
  async getTeamList(
    @Payload() teamListDto: TeamListDto,
    @Pagination() pagination :PaginationParams,
    @Ctx() context: IContext,
  ) {
    try {
      const langCode = context?.user.langCode;
      let result = await this.teamService.getTeamList(teamListDto, pagination, context?.user);
      return sendResponse(true, ResponseMessages[langCode]?.TEAM_LIST_FOUND_SUCCESS, result);
    } catch (error) {
      throw error;
    }
  }
  
  /**
   * Creates a new team.
   * @param createTeamDto Data transfer object containing team details.
   * @param context Context containing user information.
   * @returns Response indicating success or failure of the operation.
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('create-team')
  @UsePipes(new JoiValidationPipe(createTeamSchema))
  async create(
    @Payload() createTeamDto: CreateTeamDto,
    @Ctx() context: IContext,
  ) {
    try {
      const langCode = context?.user.langCode;
      await this.teamService.createTeam(createTeamDto, context?.user);
      return sendResponse(true, ResponseMessages[langCode]?.TEAM_CREATED_SUCCESS);
    } catch (error) {
      throw error;
    }
  }


  /**
   * Updates a team.
   * @param updateTeamDto Data transfer object containing updated team details.
   * @param context Context containing user information.
   * @returns Response indicating success or failure of the operation.
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('update-team')
  @UsePipes(new JoiValidationPipe(updateTeamSchema))
  async upateTeam(
    @Payload() updateTeamDto: UpdateTeamDto,
    @Ctx() context: IContext,
  ) {
    try {
      const langCode = context?.user.langCode;
      await this.teamService.updateTeam(updateTeamDto, context?.user);
      return sendResponse(true, ResponseMessages[langCode]?.TEAM_UPDATED_SUCCESSFULLY);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Retrieves details of a specific team.
   * @param teamDetailDto Data transfer object containing team details.
   * @param context Context containing user information.
   * @returns Response containing the team details.
   */
  @HasRoles(Roles.ADMIN, Roles.COACH, Roles.CLIENT)
  @MessagePattern('team-detail')
  @UsePipes(new JoiValidationPipe(getTeamDetailSchema))
  async getTeamDetail(
    @Payload() teamDetailDto: TeamDetailDto,
    @Ctx() context: IContext,
  ) {
    try {
      const langCode = context?.user.langCode;
      let result = await this.teamService.getTeamDetail(teamDetailDto, context?.user);
      return sendResponse(true, ResponseMessages[langCode]?.TEAM_LIST_FOUND_SUCCESS, result);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Deletes a team.
   * @param teamDetailDto Data transfer object containing team details.
   * @param context Context containing user information.
   * @returns Response indicating success or failure of the operation.
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('delete-team')
  @UsePipes(new JoiValidationPipe(getTeamDetailSchema))
  async deleteTeam(
    @Payload() teamDetailDto: TeamDetailDto,
    @Ctx() context: IContext,
  ) {
    try {
      const langCode = context?.user.langCode;
      await this.teamService.deleteTeam(teamDetailDto, context?.user);
      return sendResponse(true, ResponseMessages[langCode]?.TEAM_DELETED_SUCCESS);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Deletes a team member.
   * @param teamMemberDeleteDto Data transfer object containing team member details.
   * @param context Context containing user information.
   * @returns Response indicating success or failure of the operation.
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('delete-team-member')
  @UsePipes(new JoiValidationPipe(deleteTeamMemberSchema))
  async deleteTeamMember(
    @Payload() teamMemberDeleteDto: TeamMemberDeleteDto,
    @Ctx() context: IContext,
  ) {
    try {
      const langCode = context?.user.langCode;
      await this.teamService.deleteTeamMember(teamMemberDeleteDto, context?.user);
      return sendResponse(true, ResponseMessages[langCode]?.TEAM_MEMEBER_DELETED_SUCCESS);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Shares an assessment with a team.
   * @param shareAssessmentDto Data transfer object containing assessment details.
   * @param context Context containing user information.
   * @returns Response indicating success or failure of the operation.
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('share-assessment')
  @UsePipes(new JoiValidationPipe(shareAssessmentSchema))
  async shareAssessment(
    @Payload() shareAssessmentDto: ShareAssessmentDto,
    @Ctx() context: IContext,
  ) {
    try {
      const langCode = context?.user.langCode;
      await this.teamService.shareAssessment(shareAssessmentDto, context?.user);
      return sendResponse(true, ResponseMessages[langCode]?.ASSESSMENT_SHARED_SUCCESS);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Assigns a coach to a team.
   * @param assignCoachToTeamDto Data transfer object containing coach assignment details.
   * @param context Context containing user information.
   * @returns Response indicating success or failure of the operation.
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('assign-coach-to-team')
  @UsePipes(new JoiValidationPipe(assigneCoachToTeamSchema))
  async assigneCoachToTeamSchema(
    @Payload() assignCoachToTeamDto: AssignCoachToTeamDto,
    @Ctx() context: IContext,
  ) {
    try {
      const langCode = context?.user.langCode;
      await this.teamService.assigneCoachToTeam(assignCoachToTeamDto, context?.user);
      let message = ResponseMessages[langCode]?.COACH_ASSIGNED_TO_TEAM_SUCCESS;
      if(assignCoachToTeamDto.coachType === 'subcoach'){
          message = ResponseMessages[langCode]?.SUBCOACH_ASSIGNED_TO_TEAM_SUCCESS;
        if(assignCoachToTeamDto.coachId ==""){
          message = ResponseMessages[langCode]?.SUBCOACH_UNASSIGNED_FROM_TEAM_SUCCESS;
        }
      }
      return sendResponse(true, message);
    } catch (error) {
      throw error;
    }
  }
  
  /**
   * Updates a team's assessment details.
   * @param updateTeamAssessmentDto Data transfer object containing updated team assessment details.
   * @param context Context containing user information.
   * @returns Response indicating success or failure of the operation.
   */
  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('update-team-assessment')
  @UsePipes(new JoiValidationPipe(updateTeamAssessmentSchema)) 
  async updateTeamAssessment(
    @Payload() updateTeamAssessmentDto: UpdateTeamAssessmentDto, 
    @Ctx() context: IContext,
  ) {
    try {
      const langCode = context?.user.langCode;
      await this.teamService.updateTeamAssessment(updateTeamAssessmentDto, context?.user);
      return sendResponse(true, ResponseMessages[langCode]?.TEAM_ASSESSMENT_UPDATED_SUCCESSFULLY);
    } catch (error) {
      throw error;
    }
  }
}
