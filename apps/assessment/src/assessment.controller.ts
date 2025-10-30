import { Controller, UsePipes, UseGuards } from '@nestjs/common';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import { AssessmentService } from './assessment.service';
import {
  sendResponse,
  ResponseMessages,
  JoiValidationPipe,
  JwtAuthGuard,
  IContext,
  AssessmentStatus,
  Pagination,
  PaginationParams,
  RoleGuard,
  Roles,
  HasRoles,
  Public,
  Common,
} from '@app/common';
import {
  createQuestion,
  deleteQuestion,
  editQuestion,
  questionsList,
  createAssessment,
  deleteAssessment,
  saveAnswer,
  takeAssessmentQuestionList,
  updateAssessment,
  updateAssessmentStatus,
  copyAssessment,
  dragDrop,
  addUserToAssessment,
  assessmentUserList,
  updateTimeRange,
  listAssesment,
  sendInviteToRespondent,
  receivedInvitation,
  getSentInvitation,
  getShareAssessmentQuestionList,
  saveInviteesAnswer,
  getGuestShareAssessmentQuestionList,
  saveGuestInviteesAnswer,
} from './validation/assessment.validation';
import {
  AddUserToAssessmentDto,
  CopyAssessmentDto,
  CreateAssessmentDto,
  CreateQuestionDto,
  DeleteAssessmentDto,
  DeleteQuestionDto,
  DragDropDto,
  GetUsersOfAssessmentDto,
  GuestSharedAssessmentQuestionListDto,
  ListAssessmentDto,
  QuestionListDto,
  ReceivedInvitationsDto,
  SaveAnswerDto,
  SaveGuestInviteesAnswerDto,
  SaveInviteesAnswerDto,
  SendInviteToRespondentDto,
  SentInvitationsDto,
  SharedAssessmentQuestionListDto,
  TakeAssessmentQuestionListDto,
  UpdateAssessmentDto,
  UpdateAssessmentStatustDto,
  UpdateQuestionDto,
  UpdateTimeRangeDto,
  ValidateInviteDto,
} from './dto/assessment.dto';
@Controller()
@UseGuards(JwtAuthGuard, RoleGuard)
/**
 * Handles the `get-category` message pattern to retrieve a specific assessment category by its ID.
 * @param getAssessmentCategoryDto - Data transfer object containing the ID of the category to retrieve.
 * @param context - The message context, which contains metadata from JwtAuthGuard, including user details.
 * @returns A structured response containing the category details or an error message if the category is not found.
 */
export class AssessmentController {
  constructor(private readonly assessmentService: AssessmentService) {}

  /**
   * @description Function to get assessmentType (360_core or hoilistic or 360_leadership)
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('assessment-types')
  async getAssessmentsType(@Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;
    const data =
      await this.assessmentService.getAssessmentsTypes(user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.ASSESSMENT_TYPE_FOUND_SUCCESS,
      data,
    );
  }

  @HasRoles(Roles.ADMIN,Roles.CLIENT,Roles.COACH)
  @MessagePattern('list')
  @UsePipes(new JoiValidationPipe(listAssesment))
  async listAssessments(@Payload() listAssessmentDto: ListAssessmentDto, @Ctx() context: IContext) {
    const langCode = context?.user?.langCode;
    const clients = await this.assessmentService.listAssessment(
      listAssessmentDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_ASSESSMENT_SUCCESS,
      clients,
    );
  }

  @HasRoles(Roles.ADMIN,Roles.CLIENT,Roles.COACH)
  @MessagePattern('list-all')
  @UsePipes(new JoiValidationPipe(listAssesment))
  async listAssessmentsAll(@Payload() listAssessmentDto: ListAssessmentDto, @Ctx() context: IContext) {
    const langCode = context?.user?.langCode;
    const clients = await this.assessmentService.listAssessmentAll(
      listAssessmentDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_ASSESSMENT_SUCCESS,
      clients,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('create')
  @UsePipes(new JoiValidationPipe(createAssessment))
  async createAssessment(
    @Payload() createAssessmentDto: CreateAssessmentDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.assessmentService.create(createAssessmentDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.ASESSMENT_CREATED_SUCCESS,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('update')
  @UsePipes(new JoiValidationPipe(updateAssessment))
  async update(
    @Payload() updateAssessmentDto: UpdateAssessmentDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.assessmentService.update(updateAssessmentDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.ASSESSMENT_UPDATE_SUCCESS,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-status')
  @UsePipes(new JoiValidationPipe(updateAssessmentStatus))
  async updateStatus(
    @Payload() updateAssessmentStatusDto: UpdateAssessmentStatustDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const { status } = updateAssessmentStatusDto;
    await this.assessmentService.updateStatus(
      updateAssessmentStatusDto,
      context?.user,
    );
    let message = ResponseMessages[langCode]?.STATUS_UPDATED_SUCCESS;
    if (status == AssessmentStatus.DRAFT) {
      message = ResponseMessages[langCode]?.SAVED_AS_DRAFT;
    } else if (status == AssessmentStatus.PUBLISHED) {
      message = ResponseMessages[langCode]?.PUBLISHED_SUCCESS;
    }
    return sendResponse(true, message);
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('delete')
  @UsePipes(new JoiValidationPipe(deleteAssessment))
  async delete(
    @Payload() deleteAssessmentDto: DeleteAssessmentDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.assessmentService.delete(deleteAssessmentDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.ASSESSMENT_DELETE_SUCCESS,
    );
  }

  @HasRoles(Roles.ADMIN, Roles.COACH)
  @MessagePattern('question-list')
  @UsePipes(new JoiValidationPipe(questionsList))
  async getQuestionList(
    @Payload() questionList: QuestionListDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    let result = await this.assessmentService.getQuestionList(
      questionList,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.QUESTION_LIST_SUCCESS,
      result,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('create-question')
  @UsePipes(new JoiValidationPipe(createQuestion))
  async createQuestion(
    @Payload() createQuestionDto: CreateQuestionDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.assessmentService.createQuestion(
      createQuestionDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.QUESTION_CREATED_SUCCESS,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('edit-question')
  @UsePipes(new JoiValidationPipe(editQuestion))
  async editQuestion(
    @Payload() updateQuestionDto: UpdateQuestionDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.assessmentService.editQuestion(updateQuestionDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.QUES_UPDATED_SUCCESSFULLY,
    );
  }

  //Delete question/dimension/category of particular assessment
  @HasRoles(Roles.ADMIN)
  @MessagePattern('delete-question')
  @UsePipes(new JoiValidationPipe(deleteQuestion))
  async deleteQuestion(
    @Payload() deleteQuestionDto: DeleteQuestionDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.assessmentService.deleteQuestion(
      deleteQuestionDto,
      context?.user,
    );
    let message: string ;
    if (deleteQuestionDto.categoryId && deleteQuestionDto.dimensionId && deleteQuestionDto.questionId) {
      message = ResponseMessages[langCode]?.QUES_DELETED_SUCCESSFULLY;
    } else if (deleteQuestionDto.categoryId && deleteQuestionDto.dimensionId) {
      message = ResponseMessages[langCode]?.DIMENSIONS_DELETED_SUCCESS;
    } else if (deleteQuestionDto.categoryId) {
      message = ResponseMessages[langCode]?.CATEGORY_DELETED_SUCCESS;
    } else {
      message = ResponseMessages[langCode]?.DELETED_SUCCESSFULLY;
    }
    return sendResponse(true, message);
  }

  //Copy Questions
  @HasRoles(Roles.ADMIN)
  @MessagePattern('copy-assessment')
  @UsePipes(new JoiValidationPipe(copyAssessment))
  async copyAssessment(
    @Payload() copyAssessmentDto: CopyAssessmentDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.assessmentService.copyAssessment(
      copyAssessmentDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.ASSESSMENT_COPIED_SUCCESSFULLY,
    );
  }

  //Drag and Drop Questions/Dimesions and Category
  @HasRoles(Roles.ADMIN)
  @MessagePattern('drag-drop')
  @UsePipes(new JoiValidationPipe(dragDrop))
  async dragDrop(
    @Payload() dragDropDto: DragDropDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.assessmentService.dragDrop(
      dragDropDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.DRAGGED_SUCCESS,
      result,
    );
  }

  /**
   * Listens to the `take-assessment-questions` event to retrieve the list of questions for taking an assessment.
   * @param takeAssessmentQuestionDto - Data transfer object containing the details for fetching assessment questions.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with the list of questions or an error message.
   */
  @HasRoles(Roles.ADMIN,Roles.CLIENT, Roles.COACH)
  @MessagePattern('take-assessment-questions')
  @UsePipes(new JoiValidationPipe(takeAssessmentQuestionList))
  async takeAssessmentQuestionList(
    @Payload() takeAssessmentQuestionDto: TakeAssessmentQuestionListDto,
    @Ctx() context: any,
  ) {
    const langCode = context?.user?.langCode;
    let result = await this.assessmentService.takeAssessmentQuestionList(
      takeAssessmentQuestionDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_ASSESSMENT_SUCCESS,
      result,
    );
  }

  
  /**
   * Listens to the `save-answer` event to save answers for an assessment.
   * @param saveAnswerDto - Data transfer object containing the answers to be saved.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with success or failure message.
   */
  @HasRoles(Roles.ADMIN,Roles.CLIENT, Roles.COACH)
  @MessagePattern('save-answer')
  @UsePipes(new JoiValidationPipe(saveAnswer))
  async saveAnswer(
    @Payload() saveAnswerDto: SaveAnswerDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.assessmentService.saveAnswer(
      saveAnswerDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.ANSWERS_SAVED_SUCCESS,
      result,
    );
  }

  /**
   * Listens to the `add-user-to-assessment` event to add a user to an assessment.
   * @param addUserToAssessmentDto - Data transfer object containing the details of the user and assessment.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with success or failure message.
   */
  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('add-user-to-assessment')
  @UsePipes(new JoiValidationPipe(addUserToAssessment))
  async addUserToAssessment(
    @Payload() addUserToAssessmentDto: AddUserToAssessmentDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.assessmentService.addUserToAssessment(
      addUserToAssessmentDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.USER_ADDED_SUCCESS,
      result,
    );
  }

  /**
   * Listens to the `assessment-user-list` event to retrieve a list of users associated with an assessment.
   * @param getUsersOfAssessmentDto - Data transfer object containing the assessment ID and other filters.
   * @param pagination - Pagination parameters for the user list.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with the list of users or an error message.
   */
  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('assessment-user-list')
  @UsePipes(new JoiValidationPipe(assessmentUserList))
  async getUserToAssessment(
    @Payload() getUsersOfAssessmentDto: GetUsersOfAssessmentDto,
    @Pagination() pagination: PaginationParams,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.assessmentService.assessmentUserList(
      getUsersOfAssessmentDto,
      pagination,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.USER_ADDED_SUCCESS,
      result,
    );
  }

  /**
   * Listens to the `update-time-range` event to update the time range for an assessment.
   * @param updateTimeRangeDto - Data transfer object for updating the time range.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with a success or failure message.
   */
  @HasRoles(Roles.ADMIN,Roles.COACH)
  @MessagePattern('update-time-range')
  @UsePipes(new JoiValidationPipe(updateTimeRange))
  async updateTimeRange(
    @Payload() updateTimeRangeDto: UpdateTimeRangeDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.assessmentService.updateTimeRange(
      updateTimeRangeDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.TIME_RANGE_UPDATED_SUCCESS,
    );
  }

  /**
   * @description Function to get assessments list for appointment
   * @param context
   * @returns
   */
  @HasRoles(Roles.ADMIN,Roles.COACH, Roles.CLIENT)
  @MessagePattern('get-assessments-list-for-appointment')
  async getAssessmentsListForAppointment(@Ctx() context: IContext) {
    const { user } = context;
    const langCode = user.langCode;
    const data =
      await this.assessmentService.getAssessmentsListForAppointment(user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.FETCH_ASSESSMENT_SUCCESS,
      data,
    );
  }

  @HasRoles(Roles.COACH, Roles.CLIENT, Roles.ADMIN)
  @MessagePattern('send-invite') // send invite to respondent
  @UsePipes(new JoiValidationPipe(sendInviteToRespondent))
  async sendInviteToRespondent(
    @Payload() sendInviteToRespondentDto: SendInviteToRespondentDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.assessmentService.sendInviteToRespondent(
      sendInviteToRespondentDto,
      context?.user,
    );
    return sendResponse(
      result.status,
      result.message,
    );
  }


  @HasRoles(Roles.ADMIN, Roles.COACH,Roles.CLIENT)
  @MessagePattern('get-sent-invitations') // send invite to respondent
  @UsePipes(new JoiValidationPipe(getSentInvitation))
  async getSentInvitations(@Payload() sentInvitationDto: SentInvitationsDto, @Pagination() pagination: PaginationParams, @Ctx() context: IContext) {
    const langCode = context?.user?.langCode;
    const invitations = await this.assessmentService.getSentInvitations(
      sentInvitationDto,
      pagination,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.INVITAIONS_FETCH_SUCCESS,
      invitations,
    );
  }

  @HasRoles(Roles.CLIENT)
  @MessagePattern('get-received-invitations') // send invite to respondent
  @UsePipes(new JoiValidationPipe(receivedInvitation))
  async getReceivedInvitations(@Payload() receivedInvitationDto: ReceivedInvitationsDto,  @Pagination() pagination: PaginationParams, @Ctx() context: IContext) {
    const langCode = context?.user?.langCode;
    const invitations = await this.assessmentService.getReceivedInvitations(
      receivedInvitationDto,
      pagination,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.INVITAIONS_FETCH_SUCCESS,
      invitations,
    );
  }

  /**
   This api is to get the list of question for the assesmsent which is being shared to take by some user(respondents uses this api)
   */
  @HasRoles(Roles.ADMIN,Roles.CLIENT, Roles.COACH)
  @MessagePattern('get-shared-assessment-questions')
  @UsePipes(new JoiValidationPipe(getShareAssessmentQuestionList))
  async takeSharedAssessmentQuestionList(
    @Payload() sharedAssessmentQuestionDto: SharedAssessmentQuestionListDto,
    @Ctx() context: any,
  ) {
    const langCode = context?.user?.langCode;
    let result = await this.assessmentService.getSharedAssessmentQuestionList(
      sharedAssessmentQuestionDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.QUESTION_LIST_SUCCESS,
      result,
    );
  }

    
  /**
   * Listens to the `save-answer` event to save answers for an assessment.
   * @param saveInviteeAnswerDto - Data transfer object containing the answers to be saved.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with success or failure message.
   */
  @HasRoles(Roles.CLIENT)
  @MessagePattern('save-invitees-answer')
  @UsePipes(new JoiValidationPipe(saveInviteesAnswer))
  async saveInviteesAnswer(
    @Payload() saveInviteesAnswerDto: SaveInviteesAnswerDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.assessmentService.saveInviteesAnswer(
      saveInviteesAnswerDto,
      {loginUser: context?.user},
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.ANSWERS_SAVED_SUCCESS,
      result,
    );
  }

    /**********Api without login & role / For guest users*******/
  @MessagePattern('validate-invitaion-link') // validate the invite link
  @Public()
  async validateInvitaitonLink(
    @Payload('body') validateInviteDto: ValidateInviteDto,
  ) {
    const result = await this.assessmentService.validateInvitationLink(
      validateInviteDto,
    );
    return sendResponse(
      true,
      ResponseMessages["en"]?.INVITAION_FETCHED_SUCCESS,
      result,
    );
  }

  @MessagePattern('get-shared-assessment-questions-guest')
  @Public()
  @UsePipes(new JoiValidationPipe(getGuestShareAssessmentQuestionList))
  async takeSharedAssessmentQuestionListGuest(
    @Payload() sharedAssessmentQuestionDto: GuestSharedAssessmentQuestionListDto,
    @Ctx() context: any,
  ) {
    const result = await this.assessmentService.getSharedAssessmentQuestionList(
      sharedAssessmentQuestionDto,
      null, // no loginUser
    );
    return sendResponse(true,  ResponseMessages["en"]?.QUESTION_LIST_SUCCESS, result);
  }

  @MessagePattern('save-guest-invitees-answer')
  @Public()
  @UsePipes(new JoiValidationPipe(saveGuestInviteesAnswer))
  async saveGuestInviteesAnswer(
    @Payload() saveGuestInviteesAnswerDto: SaveGuestInviteesAnswerDto,
  ) {
    const langCode = Common.DEFAULT_LANG
    const result = await this.assessmentService.saveInviteesAnswer(
      saveGuestInviteesAnswerDto,
      { email: saveGuestInviteesAnswerDto?.email },
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.ANSWERS_SAVED_SUCCESS,
      result,
    );
  }
}
