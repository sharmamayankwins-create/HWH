import {
  AssignCoachToTeamDto,
  CoachTypeEnum,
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
  StatusCodeEnum,
  ILoginUserData,
  Team,
  TeamDocument,
  TeamMember,
  TeamMemberDocument,
  ErrorMessages,
  Organization,
  OrganizationDocument,
  PaginationParams,
  TeamAssessmentDocument,
  TeamAssessment,
  S3Service,
  Roles,
  EmailService,
  EmailEnums,
  EmailTemplates,
  AppLogger,
  LogMessages,
  NotificationMessageType,
  NotificationType,
  IconType,
  UserDocument,
  User,
} from '@app/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Injectable } from '@nestjs/common';
import { Connection, Model, Types } from 'mongoose';
import { RpcException } from '@nestjs/microservices';
import { IAddMember } from './interface/team.interface';
import { UserService } from '../user.service';
import { NotificationService } from 'apps/general/src/notification/notification.service';
import { CreateNotificationDto } from 'apps/general/src/notification/dto/notification.dto';
import { format } from 'date-fns';


@Injectable()
export class TeamService {
  private readonly logger: AppLogger;
  constructor(
    @InjectModel(Team.name) private teamModel: Model<TeamDocument>,
    @InjectModel(TeamMember.name)
    private teamMemberModel: Model<TeamMemberDocument>,
    @InjectModel(Organization.name)
    private organizationModel: Model<OrganizationDocument>,
    @InjectModel(TeamAssessment.name)
    private teamAssessmentModel: Model<TeamAssessmentDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private readonly s3Service: S3Service,
    private readonly emailService: EmailService,
    private readonly userService: UserService,
    private readonly loggerService: AppLogger,
    private readonly notificationService: NotificationService,
  ) {
    this.logger = this.loggerService.withContext(TeamService.name);
  }
  /**
   * Checks if the login user is a contact person in any team.
   * @param loginUser - The currently logged-in user's data.
   * @returns Promise<boolean> - True if user is a contact person in any team, else false.
   */
  async isUserContactPerson(loginUser: ILoginUserData): Promise<boolean> {
    const { _id } = loginUser;
    const exists = await this.teamMemberModel.exists({
      userId: new Types.ObjectId(_id),
      isContactPerson: true,
      isDeleted: false,
      isActive: true,
    });
    return !!exists;
  }

  /**
   * @description Function to create an organization
   * @param createOrgDto - Organization name
   * @returns Promise<boolean>
   */
  async createOrganization(
    createOrgDto: CreateOrgDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { name, sponsorName, sponsorEmail } = createOrgDto;
      const { _id, companyId, langCode } = loginUser;

      // Check if organization with the same name exists in the company
      const existingOrg = await this.organizationModel
        .findOne({
          name,
          companyId: new Types.ObjectId(companyId),
          isDeleted: { $ne: true },
        })
        .lean();

      if (existingOrg) {
        this.logger.log(LogMessages.TEAM_SERVICE.ORG_NAME_ALREADY_EXIST);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.ORG_NAME_ALREADY_EXIST,
        });
      }

      // Create the organization entry
      const orgData = {
        name,
        sponsorName,
        sponsorEmail,
        companyId: new Types.ObjectId(companyId),
        createdBy: new Types.ObjectId(_id),
      };

      const createdOrg = await this.organizationModel.create(orgData);
      if (!createdOrg) {
        this.logger.log(LogMessages.TEAM_SERVICE.FAILED_TO_CREATE_ORG);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_CREATE_ORG,
        });
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_CREATE_ORG)
      throw error;
    }
  }

  /**
   * @description Function to get the list of organizations for a company
   * @param loginUser - Logged in user data
   * @returns Promise<Organization[]>
   */
  async getOrganizationList(
    loginUser: ILoginUserData,
  ): Promise<Organization[]> {
    const { companyId } = loginUser;
    try {
      const organizations = await this.organizationModel
        .find(
          {
            companyId: new Types.ObjectId(companyId),
            isDeleted: { $ne: true },
            isActive: true,
          },
          { name: 1, sponsorEmail: 1, sponsorName: 1, _id: 1 },
        )
        .lean();

      return organizations;
    } catch (error) {
      this.logger.log(LogMessages.TEAM_SERVICE.FAILED_TO_GET_ORGANIZATION_LIST);
      throw error;
    }
  }
  /**
   * @description Function to create a team
   * @param createTeamDto
   * @param loginUser
   * @returns
   */
  async createTeam(
    createTeamDto: CreateTeamDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    const { _id, companyId, langCode , firstName, lastName} = loginUser;
    const { name, orgId, teamMembers , subCoachId} = createTeamDto;
    try {
      // Check if a team with the same name exists in the same organization
      const existingTeam = await this.teamModel
        .findOne({
          name,
          companyId: new Types.ObjectId(companyId),
          orgId: new Types.ObjectId(orgId),
          isDeleted: { $ne: true },
        })
        .lean();

      if (existingTeam) {
        this.logger.log(LogMessages.TEAM_SERVICE.TEAM_NAME_ALREADY_EXIST);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.TEAM_NAME_ALREADY_EXIST,
        });
      }
      // Check if subcoachId is provided and is validId
      let subCoachExists;
      if(subCoachId && subCoachId != ''){
        subCoachExists = await this.userModel.findOne({_id: new Types.ObjectId(subCoachId), isDeleted:false}).select('firstName lastName email').lean();
        if(!subCoachExists){
            throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.INVLAID_SUBCOACH_ID,
          });
        }
      }

      // check if subcoach is provided and is not == coachId
      if(_id.toString() === subCoachId){
        this.logger.log(LogMessages?.TEAM_SERVICE?.SUBCOACH_CANNOT_BE_SAME_AS_COACH);
         throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.SUBCOACH_CANNOT_BE_SAME_AS_COACH,
          });
      }

      // Create the team entry
        const teamData:any= {
          name,
          companyId: new Types.ObjectId(companyId),
          orgId: new Types.ObjectId(orgId),
          createdBy: new Types.ObjectId(_id),
          coachId: new Types.ObjectId(_id),
        };
        if(subCoachId && subCoachId != ''){
          teamData.subCoachId = new Types.ObjectId(subCoachId);
        }

        const createdTeam = await this.teamModel.create([teamData]);
        const team = createdTeam[0];

        if (!team) {
          this.logger.log(LogMessages.TEAM_SERVICE.FAILED_TO_CREATE_TEAM);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.FAILED_TO_CREATE_TEAM,
          });
        }

        // Prepare team members array, only add if not already present (isDeleted: false)
        const teamMembersArray: IAddMember[] = [];
        for (const member of teamMembers) {
          const exists = await this.teamMemberModel
            .findOne({
              userId: new Types.ObjectId(member.userId),
              teamId: team._id as Types.ObjectId,
              isDeleted: false,
            })
            .lean();

          if (!exists) {
            teamMembersArray.push({
              userId: new Types.ObjectId(member.userId),
              teamId: team._id as Types.ObjectId,
              isContactPerson: member?.isContactPerson || false,
            });
          }
        }
        if (teamMembersArray.length > 0) {
          const addTeamMember = await this.teamMemberModel.insertMany(
            teamMembersArray
          );
          if (!addTeamMember) {
            this.logger.log(LogMessages.TEAM_SERVICE.FAILED_TO_ADD_TEAM_MEMBER);
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: ErrorMessages[langCode]?.FAILED_TO_ADD_TEAM_MEMBER,
            });
          }
        }

        if(subCoachId && subCoachId != ''){
          // If subcoach is assigned, send email
          let mailData = {
            userName : subCoachExists?.firstName + ' ' + subCoachExists?.lastName,
            email: subCoachExists.email,
            coachName : firstName + ' ' + lastName,
            teamName:name
          }
          this.emailService.sendMailTemplate(
          mailData,
          EmailEnums.SUBCOACH_ASSIGNED_TO_TEAM,
          EmailTemplates.SUBCOACH_ASSIGNED_TO_TEAM,
        );
        }
        return true;

    } catch (error) {
      this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_CREATE_TEAM, error);
      throw error;
    }
  }
  /**
   * @description Function to create a team
   * @param updateTeamDto
   * @param loginUser
   * @returns
   */
  async updateTeam(
    updateTeamDto: UpdateTeamDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    const { companyId, langCode } = loginUser;
    const { id, name,  sponsorName, sponsorEmail,teamMembers, subCoachId } = updateTeamDto;
    try {
      //check if team exists
      const team = await this.teamModel.findOne({
        _id: new Types.ObjectId(id),
        companyId: new Types.ObjectId(companyId),
        isDeleted: { $ne: true },
      }).lean();
    
      if (!team) {
        this.logger.log(LogMessages.TEAM_SERVICE.TEAM_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.TEAM_NOT_FOUND,
        });
      }

      // Update sponsorName and sponsorEmail in the organization if provided
      if (sponsorName || sponsorEmail) {
        await this.organizationModel.updateOne(
          { _id: new Types.ObjectId(team.orgId) },
          {
            ...(sponsorName && { sponsorName }),
            ...(sponsorEmail && { sponsorEmail }),
          }
        );
      }
      // Check if a team with the update name exists in the same organization
      const existingTeam = await this.teamModel
        .findOne({
          name,
          companyId: new Types.ObjectId(companyId),
          _id: { $ne: new Types.ObjectId(id) },
          isDeleted: { $ne: true },
        })
        .lean();

      if (existingTeam) {
        this.logger.log(LogMessages.TEAM_SERVICE.TEAM_NAME_ALREADY_EXIST);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.TEAM_NAME_ALREADY_EXIST,
        });
      }

      //Update team details
      let updateObj: any = { name };

      if (subCoachId && subCoachId !== '') {
        // Check if subcoach is not same as the coachId
        if (team?.coachId?.toString() === subCoachId) {
          this.logger.log(LogMessages?.TEAM_SERVICE?.SUBCOACH_CANNOT_BE_SAME_AS_COACH);
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[langCode]?.SUBCOACH_CANNOT_BE_SAME_AS_COACH,
          });
        }
        // Update with new subCoachId
        updateObj = {
          name,
          subCoachId: new Types.ObjectId(subCoachId),
        };
      } else if (subCoachId === '') {
        // Use $unset to completely remove the field
        updateObj = {
          name,
          $unset: { subCoachId: 1 },
        };
      }

      const updateTeam = await this.teamModel.findOneAndUpdate(
        { _id: new Types.ObjectId(id) },
        updateObj,
        { new: true },
      );
      if (!updateTeam) {
        this.logger.log(LogMessages.TEAM_SERVICE.FAILED_TO_UPDATE_TEAM);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_TEAM,
        });
      }

      //Check if there is any active teamassessment (ie team assessment endDate is not passed) for the team
      const activeAssessment = await this.teamAssessmentModel
        .findOne({
          teamId: new Types.ObjectId(id),
          isDeleted: { $ne: true },
          endDate: { $gte: new Date() },
        })
        .lean();

      // Prepare team members array, only add if not already present (isDeleted: false)
   
      if(teamMembers && teamMembers.length>0){
        const teamMembersArray: IAddMember[] = [];
        const newUserIds: Types.ObjectId[] = [];
  
        for (const member of teamMembers) {
          const exists = await this.teamMemberModel
          .findOne({
            userId: new Types.ObjectId(member.userId),
            teamId: new Types.ObjectId(id),
            isDeleted: false,
          })
          .lean();
  
          if (!exists) {
            const memberData: IAddMember = {
              userId: new Types.ObjectId(member.userId),
              teamId: new Types.ObjectId(id),
              isContactPerson: member.isContactPerson,
            };
            // If there is an active assessment, add its _id to teamAssessmentIds ,for auto assigning the shared assessmwnt with new members
            if (activeAssessment && activeAssessment._id) {
              memberData.teamAssessmentIds = [
                new Types.ObjectId(activeAssessment._id.toString()),
              ];
            }
            teamMembersArray.push(memberData);
            newUserIds.push(new Types.ObjectId(member.userId));
          }
        }
  
        // Fetch emails of new members only
        let emails: string[] = [];
        if (newUserIds.length > 0) {
          const users = await this.userModel.find(
            { _id: { $in: newUserIds } },
            { email: 1 }
          ).lean();
  
          emails = users.map(u => u.email).filter(Boolean);
        }
  
        if (teamMembersArray.length > 0) {
        try {
          const addTeamMember = await this.teamMemberModel.insertMany(
            teamMembersArray);
          if (!addTeamMember) {
            this.logger.log(LogMessages.TEAM_SERVICE.FAILED_TO_ADD_TEAM_MEMBER);
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: ErrorMessages[langCode]?.FAILED_TO_ADD_TEAM_MEMBER,
            });
          }
  
            // Enrich member info for logging or return (optional)
            const enrichedMembers = await this.teamMemberModel.aggregate([
              {
                $match: {
                  teamId: new Types.ObjectId(id),
                  userId: { $in: teamMembersArray.map((m) => m.userId) },
                  isDeleted: false,
                },
              },
              {
                $lookup: {
                  from: 'users',
                  localField: 'userId',
                  foreignField: '_id',
                  as: 'userInfo',
                },
              },
              { $unwind: '$userInfo' },
              {
                $lookup: {
                  from: 'teams',
                  localField: 'teamId',
                  foreignField: '_id',
                  as: 'team',
                },
              },
              { $unwind: { path: '$team', preserveNullAndEmptyArrays: true } },
              {
                $lookup: {
              from: 'organizations',
              localField: 'team.orgId',
              foreignField: '_id',
              as: 'organization',
                },
              },
              { $unwind: { path: '$organization', preserveNullAndEmptyArrays: true } },
              {
                $lookup: {
              from: 'team_assessments',
              localField: 'teamAssessmentIds',
              foreignField: '_id',
              as: 'teamAssessment',
                },
              },
              { $unwind: { path: '$teamAssessment', preserveNullAndEmptyArrays: true } },
              {
                $lookup: {
              from: 'assessments',
              localField: 'teamAssessment.assessmentId',
              foreignField: '_id',
              as: 'assessment',
                },
              },
              { $unwind: { path: '$assessment', preserveNullAndEmptyArrays: true } },
              {
                $project: {
                  _id: 1,
                  userId: 1,
                  isContactPerson: 1,
                  'userInfo.firstName': 1,
                  'userInfo.lastName': 1,
                  'userInfo.email': 1,
                  email: '$user.email',
                  assessmentName: '$assessment.title',
                  teamName: '$team.name',
                  orgName: '$organization.name',
                },
              },
            ]);
            emails = enrichedMembers.map(member => member.userInfo?.email).filter(Boolean);
            // Format start and end dates
            const startDate = activeAssessment?.startDate
            ? format(new Date(activeAssessment.startDate.toString()), 'EEE, MMM dd, yyyy')
            : '';

            const endDate = activeAssessment?.endDate
              ? format(new Date(activeAssessment.endDate.toString()), 'EEE, MMM dd, yyyy')
              : '';


            // 7. Send email notifications
            if (activeAssessment?._id && emails.length > 0) {
              const company = await this.userService.getCompanyById(companyId.toString());
            
              const enrichedMember = enrichedMembers[0]; 
            
              const mailData = {
                assessmentName: enrichedMember?.assessmentName?.[langCode] || enrichedMember?.assessmentName || '',
                teamName: enrichedMember?.teamName || '',
                orgName: enrichedMember?.orgName || '',
                email: emails,
                startDate: startDate,
                endDate: endDate,
                company_name: company?.companyName ?? process.env.COMPANY_NAME ?? '',
                street_address: company?.address?.streetAddress || '',
                city: company?.address?.city || '',
                primaryEmail : company?.primaryContact?.primaryEmail || '',
                state: company?.address?.state || '',
                zip_code: company?.address?.zipcode || '',
                country: company?.address?.country || '',
                phone: company?.primaryContact?.primaryMobileNumber || '',
                company_email: company?.primaryContact?.primaryEmail || '',
                login_url: process.env.LOGIN_URL || '',
              };
              // Send email to new members
              await this.emailService.sendMailTemplate(
                mailData,
                EmailEnums.TEAM_ASSESSMENT_INVITATION,
                EmailTemplates.TEAM_ASSESSMENT_INVITATION
              );
            }
          } catch (err) {
            this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_UPDATE_TEAM, err);
            throw err;
          }
        }
      }

      // If subcaoch has been changed, send email notification //TODO
      if(subCoachId && subCoachId!="" && team?.subCoachId?.toString() !== subCoachId) {
          const teamData = await this.teamModel.aggregate([
          {
            $match: {
              _id: new Types.ObjectId(id),
              companyId: new Types.ObjectId(companyId),
              isDeleted: { $ne: true },
            },
          },
          {
            $lookup: {
              from: 'users', 
              localField: 'coachId',
              foreignField: '_id',
              as: 'coach',
            },
          },
          {
            $unwind: {
              path: '$coach',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $lookup: {
              from: 'users',
              localField: 'subCoachId',
              foreignField: '_id',
              as: 'subCoach',
            },
          },
          {
            $unwind: {
              path: '$subCoach',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $project: {
              _id: 1,
              name: 1,
              companyId: 1,
              coachId: 1,
              subCoachId: 1,
              'coach.firstName': 1,
              'coach.lastName': 1,
              'coach.email': 1,
              'subCoach.firstName': 1,
              'subCoach.lastName': 1,
              'subCoach.email': 1,
            },
          },
        ]);

        let team = teamData?.[0];
        const mailData = {
          userName : team?.subCoach?.firstName + ' ' + team?.subCoach?.lastName,
          email: team?.subCoach?.email,
          coachName : team?.coach?.firstName + ' ' + team?.coach?.lastName,
          teamName:name
        }
         this.emailService.sendMailTemplate(
            mailData,
            EmailEnums.SUBCOACH_ASSIGNED_TO_TEAM,
            EmailTemplates.SUBCOACH_ASSIGNED_TO_TEAM,
         );
      }
    
      return true;
    } catch (error) {
      this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_UPDATE_TEAM,error);
      throw error;
    }
  }

  /**
   * Retrieves a paginated and optionally filtered list of teams for the logged-in.
   *
   * @param getTeamListDto - Data transfer object containing search parameters for filtering categories.
   * @param pagination - Pagination and sorting parameters including page, limit, sortField, and sortOrder.
   * @param loginUser - The currently logged-in user's data, including companyId and language code.
   * @returns A promise that resolves to an object containing:
   * @throws Throws an error if the operation fails.
   */
  async getTeamList(
    teamListDto: TeamListDto,
    pagination: PaginationParams | null,
    loginUser: ILoginUserData,
  ): Promise<{
    page?: number;
    limit?: number;
    total: number;
    result: TeamDocument[];
  }> {
    try {
      const { _id, companyId, roleNames } = loginUser;
      const { search, orgId } = teamListDto;

      const matchSearch =
        search && search !== ''
          ? {
              $or: [{ name: { $regex: search, $options: 'i' } }],
            }
          : {};

      const matchCondition: any = {
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
        ...matchSearch,
      };
      if (orgId && orgId != '') {
        matchCondition.orgId = new Types.ObjectId(orgId);
      }

      if (roleNames && roleNames.includes(Roles.COACH)) {
        //search where they are assigned as coach or subcoach
        matchCondition.$or = [
          { coachId: new Types.ObjectId(_id) },
          { subCoachId: new Types.ObjectId(_id) },
        ];

      } 
      else if (roleNames && roleNames.includes(Roles.CLIENT)) {
        // If user is a member, find teams where they are a member
        const teamMember = await this.teamMemberModel
          .find({
            userId: new Types.ObjectId(_id),
            isDeleted: false,
            isActive: true,
          })
          .lean();

        if (teamMember.length > 0) {
          matchCondition._id = { $in: teamMember.map((tm) => tm.teamId) };
        } else {
          // If no team member found, return empty result
          return { result: [], total: 0 };
        }
      }

      // Determine pagination parameters
      let {
        page,
        limit,
        sortField = 'createdAt',
        sortOrder = 'desc',
      } = pagination || {};
      const sortObj = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

      // Aggregation pipeline to fetch teams with organization, coach, member count, and assessments
      const aggregation: any[] = [
        { $match: matchCondition },
        { $sort: sortObj },
        // Lookup organization details
        {
          $lookup: {
            from: 'organizations',
            localField: 'orgId',
            foreignField: '_id',
            as: 'organization',
          },
        },
        {
          $unwind: {
            path: '$organization',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $addFields: {
            organizationName: '$organization.name',
            sponsorName:'$organization.sponsorName',
            sponsorEmail:'$organization.sponsorEmail',
          },
        },
        // Lookup coach user info
        {
          $lookup: {
            from: 'users',
            localField: 'coachId',
            foreignField: '_id',
            as: 'coachInfo',
          },
        },
        {
          $addFields: {
            coachName: {
              $cond: [
                { $gt: [{ $size: '$coachInfo' }, 0] },
                {
                  $concat: [
                    {
                      $ifNull: [
                        { $arrayElemAt: ['$coachInfo.firstName', 0] },
                        '',
                      ],
                    },
                    ' ',
                    {
                      $ifNull: [
                        { $arrayElemAt: ['$coachInfo.lastName', 0] },
                        '',
                      ],
                    },
                  ],
                },
                '',
              ],
            },
          },
        },
        // Lookup sub coach user info
        {
          $lookup: {
            from: 'users',
            localField: 'subCoachId',
            foreignField: '_id',
            as: 'subCoachInfo',
          },
        },
        {
          $addFields: {
            subCoachName: {
              $cond: [
                { $gt: [{ $size: '$subCoachInfo' }, 0] },
                {
                  $concat: [
                    {
                      $ifNull: [
                        { $arrayElemAt: ['$subCoachInfo.firstName', 0] },
                        '',
                      ],
                    },
                    ' ',
                    {
                      $ifNull: [
                        { $arrayElemAt: ['$subCoachInfo.lastName', 0] },
                        '',
                      ],
                    },
                  ],
                },
                '',
              ],
            },
          },
        },
        // Lookup team members for each team
        {
          $lookup: {
            from: 'team_members',
            let: { teamId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$teamId', '$$teamId'] },
                      { $eq: ['$isDeleted', false] },
                      { $eq: ['$isActive', true] },
                    ],
                  },
                },
              },
            ],
            as: 'teamMembers',
          },
        },
        {
          $addFields: {
            teamMemberCount: { $size: '$teamMembers' },
          },
        },
        // Lookup team assessments and their assessment info
        {
          $lookup: {
            from: 'team_assessments',
            let: { teamId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$teamId', '$$teamId'] },
                      { $eq: ['$isDeleted', false] },
                    ],
                  },
                },
              },
              // Lookup assessment details for each team assessment
              {
                $lookup: {
                  from: 'assessments',
                  localField: 'assessmentId',
                  foreignField: '_id',
                  as: 'assessmentInfo',
                },
              },
              // Unwind assessmentInfo array
              {
                $unwind: {
                  path: '$assessmentInfo',
                  preserveNullAndEmptyArrays: true,
                },
              },
              // Add assessmentName field
              {
                $addFields: {
                  assessmentName: '$assessmentInfo.title',
                },
              },
            ],
            as: 'teamAssessments',
          },
        },
        // Remove organization and teamMembers arrays from output
        {
          $project: {
            organization: 0,
            teamMembers: 0,
            coachInfo: 0,
            assessmentInfo: 0,
            subCoachInfo: 0,
          },
        },
      ];

      // If pagination is requested, use $facet for paginated result and total count
      if (pagination && page != null && limit != null) {
        const skip = page && limit ? (page - 1) * limit : 0;
        aggregation.push({
          $facet: {
            result: [{ $skip: skip }, { $limit: limit }],
            total: [{ $count: 'count' }],
          },
        });

        // After aggregation, extract result, total, and add page/limit
        const resultAggregation = await this.teamModel.aggregate(aggregation);
        const facetResult = resultAggregation[0] || {};
        const result = facetResult.result || [];
        const total = facetResult.total?.[0]?.count || 0;

        return {
          result,
          page: page ?? 1,
          limit: limit ?? 0,
          total,
        };
      } else {
        // If no pagination, group all results and count
        aggregation.push({
          $group: {
            _id: null,
            result: { $push: '$$ROOT' },
            total: { $sum: 1 },
          },
        });
      }
      const resultAggregation = await this.teamModel.aggregate(aggregation);
      const total = resultAggregation[0]?.total || 0;
      const result = resultAggregation[0]?.result || [];
      return {
        result,
        total,
      };
    } catch (error) {
      this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_GET_TEAMS, error);
      throw error;
    }
  }
  /**
   * Retrieves a detail of team
   *
   * @param teamDetailDto - Data transfer object containing teamId to fetch team Detail.
   * @param loginUser - The currently logged-in user's data, including companyId and language code.
   * @returns A promise that resolves to an object containing:
   * @throws Throws an error if the operation fails.
   */
  async getTeamDetail(
    teamDetailDto: TeamDetailDto,
    loginUser: ILoginUserData,
  ): Promise<{
    result: TeamDocument[];
  }> {
    try {
      const { langCode } = loginUser;
      const { teamId } = teamDetailDto;

      const matchCondition: any = {
        _id: new Types.ObjectId(teamId),
        isDeleted: false,
      };

      const aggregation: any[] = [
        { $match: matchCondition },
        {
          $lookup: {
            from: 'organizations',
            localField: 'orgId',
            foreignField: '_id',
            as: 'organization',
          },
        },
        {
          $unwind: {
            path: '$organization',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $addFields: {
            organizationName: '$organization.name',
            sponsorName: '$organization.sponsorName',
            sponsorEmail: '$organization.sponsorEmail',
          },
        },
         {
          $lookup: {
            from: 'users',
            localField: 'coachId',
            foreignField: '_id',
            as: 'coachInfo',
          },
        },
        {
          $unwind: {
            path: '$coachInfo',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $addFields: {
            coachName: {
              $cond: [
                { $ne: ['$coachInfo', null] },
                {
                  $concat: [
                    { $ifNull: ['$coachInfo.firstName', ''] },
                    ' ',
                    { $ifNull: ['$coachInfo.lastName', ''] },
                  ],
                },
                '',
              ],
            },
            coachEmail: {
              $cond: [
                { $ne: ['$coachInfo', null] },
                { $ifNull: ['$coachInfo.email', ''] },
                '',
              ],
            },
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'subCoachId',
            foreignField: '_id',
            as: 'subCoachInfo',
          },
        },
        {
          $unwind: {
            path: '$subCoachInfo',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $addFields: {
            subCoachName: {
              $cond: [
                { $ne: ['$subCoachInfo', null] },
                {
                  $concat: [
                    { $ifNull: ['$subCoachInfo.firstName', ''] },
                    ' ',
                    { $ifNull: ['$subCoachInfo.lastName', ''] },
                  ],
                },
                '',
              ],
            },
            subCoachEmail: {
              $cond: [
                { $ne: ['$subCoachInfo', null] },
                { $ifNull: ['$subCoachInfo.email', ''] },
                '',
              ],
            },
          },
        },
        {
          $lookup: {
            from: 'team_members',
            let: { teamId: '$_id' },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ['$teamId', '$$teamId'] },
                      { $eq: ['$isDeleted', false] },
                      { $eq: ['$isActive', true] },
                    ],
                  },
                },
              },
              {
                $lookup: {
                  from: 'users',
                  let: { userId: '$userId' },
                  pipeline: [
                    {
                      $match: {
                        $expr: {
                          $and: [
                            { $eq: ['$_id', '$$userId'] },
                            { $eq: ['$isDeleted', false] },
                          ],
                        },
                      },
                    },
                  ],
                  as: 'userInfo',
                },
              },
              {
                $unwind: {
                  path: '$userInfo',
                  preserveNullAndEmptyArrays: false,
                },
              },
              {
                $addFields: {
                  firstName: '$userInfo.firstName',
                  lastName: '$userInfo.lastName',
                  email: '$userInfo.email',
                  profileImageUrl: '$userInfo.profileImageUrl',
                },
              },
              {
                $project: {
                  userInfo: 0,
                },
              },
            ],
            as: 'teamMembers',
          },
        },
        {$project:{
          subCoachInfo:0,
        }}
      ];
      const result = await this.teamModel.aggregate(aggregation);
      if (!result.length) {
        this.logger.log(LogMessages.TEAM_SERVICE.FAILED_TO_FETCH_TEAM_DETAIL);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_FETCH_TEAM_DETAIL,
        });
      }
      for (let i = 0; i < result[0]?.teamMembers?.length; i++) {
        if (
          result[0]?.teamMembers[i].profileImageUrl &&
          result[0]?.teamMembers[i].profileImageUrl !== ''
        ) {
          const preSignedUrl = await this.s3Service.getPresignedUrl(
            result[0]?.teamMembers[i].profileImageUrl,
          );
          result[0].teamMembers[i].profileImageUrl = preSignedUrl;
        }
      }
      return result[0];
    } catch (error) {
      this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_GET_TEAM_DETAIL, error);
      throw error;
    }
  }

  /**
   * @description Function to delete a team (soft delete)
   * @param teamId - The ID of the team to delete
   * @param loginUser - The currently logged-in user's data
   * @returns Promise<boolean>
   */
  async deleteTeam(
    teamDetailDto: TeamDetailDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    const { companyId, langCode } = loginUser;
    const { teamId } = teamDetailDto;
    try {
      // Find the team by ID and company, ensure it's not already deleted
      const team = await this.teamModel.findOne({
        _id: new Types.ObjectId(teamId),
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      });

      if (!team) {
        this.logger.log(LogMessages.TEAM_SERVICE.TEAM_NOT_FOUND);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.TEAM_NOT_FOUND,
        });
      }

      // Soft delete the team
      const updateResult = await this.teamModel.updateOne(
        { _id: new Types.ObjectId(teamId) },
        { $set: { isDeleted: true } },
      );

      if (updateResult.modifiedCount === 0) {
        this.logger.log(LogMessages.TEAM_SERVICE.FAILED_TO_DELETE_TEAM);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_DELETE_TEAM,
        });
      }

      return true;
    } catch (error) {
      this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_DELETE_TEAM, error);
      throw error;
    }
  }
  async deleteTeamMember(
    teamMemberDeleteDto: TeamMemberDeleteDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    const { companyId, langCode } = loginUser;
    const { teamId, userId } = teamMemberDeleteDto;
    try {
      const teamMember = await this.teamMemberModel.findOne({
        teamId: new Types.ObjectId(teamId),
        userId: new Types.ObjectId(userId),
        isDeleted: false,
      });

      if (teamMember?.isContactPerson) {
        this.logger.log(LogMessages.TEAM_SERVICE.CANNOT_DELETE_CONTACT_PERSON);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.CANNOT_DELETE_CONTACT_PERSON,
        });
      }
      const updateResult = await this.teamMemberModel.findOneAndUpdate(
        {
          teamId: new Types.ObjectId(teamId),
          userId: new Types.ObjectId(userId),
          isDeleted: false,
        },
        { $set: { isDeleted: true } },
        { new: true },
      );

      if (!updateResult) {
        this.logger.log(LogMessages.TEAM_SERVICE.FAILED_TO_DELETE_TEAM_MEMBER);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_DELETE_TEAM_MEMBER,
        });
      }
     
      try {
        // 1. Get removed user's details (optional, for validation/logging)
        const removedUser = await this.userService.findByAttribute({ userId: new Types.ObjectId(userId) });

        // 2. Get the team name
        const team = await this.teamModel.findById(new Types.ObjectId(teamId)); // Make sure this returns the name
        const teamName = team?.name || 'the team';

        // 3. Send notification to the removed user
        const notificationData: CreateNotificationDto = {
          sentBy: new Types.ObjectId(loginUser._id),
          sentTo: new Types.ObjectId(userId),
          notificationType: NotificationType.TEAM,
          title: NotificationMessageType.TEAM_MEMBER_REMOVED,
          description: `You have been removed from the team (${teamName}) by ${loginUser.firstName} ${loginUser.lastName}.`,
          icon: IconType.WARNING,
        };

        await this.notificationService.sendNotification(notificationData);
      } catch (notifyErr) {
        this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_SEND_TEAM_REMOVAL, notifyErr);
      }


      return true;
    } catch (error) {
      this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_DELETE_TEAM_MEMBER, error);
      throw error;
    }
  }

  /**
   * @description Function to assign an assessment to a team
   * @param shareAssessmentDto
   * @param loginUser
   * @returns
   */
  async shareAssessment(
    shareAssessmentDto: ShareAssessmentDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    const { langCode } = loginUser;
    const { teamId, assessmentId, startDate, endDate } = shareAssessmentDto;

    try {
      // Step 1: Check if there's already an active assessment for this team
      const existingAssessment = await this.teamAssessmentModel
        .findOne({
          teamId: new Types.ObjectId(teamId),
          assessmentId: new Types.ObjectId(assessmentId),
          endDate: { $gte: new Date() },
          isDeleted: { $ne: true },
        })
        .lean();

      if (existingAssessment) {
        this.logger.log(LogMessages.TEAM_SERVICE.TEAM_ALREADY_HAS_ACTIVE_ASSESSMENT);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.TEAM_ALREADY_HAS_ACTIVE_ASSESSMENT,
        });
      }

      // Step 2: Create the new assessment
      const teamData = {
        teamId: new Types.ObjectId(teamId),
        assessmentId: new Types.ObjectId(assessmentId),
        startDate: startDate,
        endDate: endDate,
      };
      
      const createdAssessments = await this.teamAssessmentModel.create(
        [teamData]
      );
      const createdTeamAssessment = createdAssessments[0];
      const teamAssessmentId = createdTeamAssessment?._id;

      if (!teamAssessmentId) {
        this.logger.log(LogMessages.TEAM_SERVICE.FAILED_TO_CREATE_TEAM_ASSESSMENT);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message:
            ErrorMessages[langCode]?.FAILED_TO_CREATE_TEAM_ASSESSMENT
        });
      }

      // Step 3: Update all valid team members with the new assessment ID
      const updateResult = await this.teamMemberModel.updateMany(
        {
          teamId: new Types.ObjectId(teamId),
          isDeleted: false,
          isActive: true,
        },
        {
          $addToSet: {
            teamAssessmentIds: new Types.ObjectId(
              createdTeamAssessment._id as string,
            ),
          },
        },
      );
      if (!updateResult.modifiedCount) {
        this.logger.log(LogMessages.TEAM_SERVICE.FAILED_TO_SHARE_ASSESSMENT_TO_MEMBERS)
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message:
            ErrorMessages[langCode]?.FAILED_TO_SHARE_ASSESSMENT_TO_MEMBERS,
        });
      }

      // Get all team members who have been assigned this assessment
      const teamMembers = await this.teamMemberModel.aggregate([
        {
          $match: {
        teamAssessmentIds: { $in: [new Types.ObjectId(teamAssessmentId as string)] },
        isDeleted: false,
        isActive: true,
        teamId: new Types.ObjectId(teamId),
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'userId',
            foreignField: '_id',
            as: 'user',
          },
        },
        { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'teams',
            localField: 'teamId',
            foreignField: '_id',
            as: 'team',
          },
        },
        { $unwind: { path: '$team', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
        from: 'organizations',
        localField: 'team.orgId',
        foreignField: '_id',
        as: 'organization',
          },
        },
        { $unwind: { path: '$organization', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
        from: 'team_assessments',
        localField: 'teamAssessmentIds',
        foreignField: '_id',
        as: 'teamAssessment',
          },
        },
        { $unwind: { path: '$teamAssessment', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
        from: 'assessments',
        localField: 'teamAssessment.assessmentId',
        foreignField: '_id',
        as: 'assessment',
          },
        },
        { $unwind: { path: '$assessment', preserveNullAndEmptyArrays: true } },
        {
          $project: {
        userId: 1,
        email: '$user.email',
        assessmentName: '$assessment.title',
        teamName: '$team.name',
        orgName: '$organization.name',
          },
        },
      ]);

      const company = await this.userService.getCompanyById(
        loginUser.companyId?.toString(),
      );
     
      // Send notifications to each team member
      for (const member of teamMembers) {
        if (!member?.userId || member.userId.toString() === loginUser._id.toString()) continue;

        const notificationData: CreateNotificationDto = {
          sentBy: new Types.ObjectId(loginUser._id), // Who shared the assessment
          sentTo: new Types.ObjectId(member.userId), // Team member receiving the notification
          notificationType: NotificationType.ASSESSMENT, // Use your appropriate enum
          title: NotificationMessageType.TEAM_ASSESSMENT_INVITATION,
          description: `You have been assigned an assessment for "${member.teamName}" team.`,
          icon: IconType.INFO,
        };

        this.notificationService.sendNotification(notificationData);
      }

      // Extract all emails into an array
      const emails = teamMembers.map((member) => member.email).filter(Boolean);
      if (emails.length > 0) {
        //send Email
        const mailData = {
          assessmentName: teamMembers[0]?.assessmentName?.[langCode],
          teamName: teamMembers[0]?.teamName,
          email: emails, //aaray of emails,
          orgName: teamMembers[0]?.orgName,
          startDate: startDate,
          endDate: endDate,
          company_name: company?.companyName ?? process.env.COMPANY_NAME,
          street_address: company?.address?.streetAddress || '',
          city: company?.address?.city || '',
          state: company?.address?.state || '',
          zip_code: company?.address?.zipcode || '',
          country: company?.address?.country || '',
          phone: company?.primaryContact?.primaryMobileNumber || '',
          company_email: company?.primaryContact?.primaryEmail || '',
          login_url: process.env.LOGIN_URL,
        };
        this.emailService.sendMailTemplate(
          mailData,
          EmailEnums.TEAM_ASSESSMENT_INVITATION,
          EmailTemplates.TEAM_ASSESSMENT_INVITATION,
        );
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_SHARE_ASSESSMENT_TO_MEMBERS, error);
      throw error;
    } 
  }

  /**
   * Allows admin to update the startDate and endDate of a team assessment.
   * @param teamAssessmentId - The ID of the team assessment to update
   * @param startDate - The new start date
   * @param endDate - The new end date
   * @param loginUser - The currently logged-in user's data
   * @returns Promise<boolean>
   */
  async updateTeamAssessment(
    teamAssessmentDto: UpdateTeamAssessmentDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    const { langCode } = loginUser;
    const { teamAssessmentId, startDate, endDate } = teamAssessmentDto;
    try {
      const teamAssessment = await this.teamAssessmentModel
        .findOne({
          _id: new Types.ObjectId(teamAssessmentId),
          isDeleted: { $ne: true },
          endDate: { $gte: new Date() },
        })
        .lean();

      if (!teamAssessment) {
        this.logger.log(LogMessages.TEAM_SERVICE.TEAM_ASSESSMENT_UPDATE_NOT_ALLOWED);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.TEAM_ASSESSMENT_UPDATE_NOT_ALLOWED,
        });
      }

      const updateResult = await this.teamAssessmentModel.updateOne(
        { _id: new Types.ObjectId(teamAssessmentId), isDeleted: { $ne: true } },
        { $set: {
           startDate: startDate,
           endDate: endDate,
        } },
      );
      if (updateResult.modifiedCount === 0) {
        this.logger.log(LogMessages.TEAM_SERVICE.FAILED_TO_UPDATE_TEAM_ASSESSMENT);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.FAILED_TO_UPDATE_TEAM_ASSESSMENT,
        });
      }
      return true;
    } catch (error) {
      this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_UPDATE_TEAM_ASSESSMENT, error);
      throw error;
    }
  }

  /**
   * @description Function to assign a coach to a team
   * @param AssignCoachToTeamDto
   * @param loginUser
   * @returns
   */
 async assigneCoachToTeam(
  assignCoachToTeamDto: AssignCoachToTeamDto,
  loginUser: ILoginUserData,
): Promise<boolean> {
  const { companyId, langCode } = loginUser;
  const { teamId, coachId, coachType } = assignCoachToTeamDto;

  try {
    const updateObj: any = {};
    const unsetObj: any = {};

    if (coachType === CoachTypeEnum.COACH) {
      if (!coachId || coachId.trim() === '') {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.COACHID_IS_REQUIRED,
        });
      }
      updateObj.coachId = new Types.ObjectId(coachId);
      updateObj.coachAssignedAt = new Date();
    } 
    else if (coachType === CoachTypeEnum.SUBCOACH) {
      if (coachId && coachId.trim() !== '') {
        updateObj.subCoachId = new Types.ObjectId(coachId);
        updateObj.subCoachAssignedAt = new Date();
      } else {
        // Unset subCoach fields if blank
        unsetObj.subCoachId = '';
        unsetObj.subCoachAssignedAt = '';
      }
    }
    const updateResult = await this.teamModel.updateOne(
      {
        _id: new Types.ObjectId(teamId),
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      },
      {
        ...(Object.keys(updateObj).length ? { $set: updateObj } : {}),
        ...(Object.keys(unsetObj).length ? { $unset: unsetObj } : {}),
      },
    );

    if (updateResult.modifiedCount === 0) {
      this.logger.log(LogMessages.TEAM_SERVICE.FAILED_TO_ASSIGN_COACH);
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[langCode]?.FAILED_TO_ASSIGN_COACH,
      });
    }

    //  Only send notification when a valid coachId exists
    if (coachId && coachId.trim() !== '') {
      const team = await this.teamModel.findById(teamId, { name: 1 });
      const notificationData: CreateNotificationDto = {
        sentBy: new Types.ObjectId(loginUser._id),
        sentTo: new Types.ObjectId(coachId),
        notificationType: NotificationType.TEAM,
        title: NotificationMessageType.TEAM_MEMBER_REMOVED,
        description: `You have been assigned as a ${coachType=="subcoach"?"co-coach":coachType} to the team "${team?.name}" by ${loginUser.firstName} ${loginUser.lastName}.`,
        icon: IconType.WARNING,
      };

      await this.notificationService.sendNotification(notificationData);
    }

 
    // send Email to the assigned subcoach 
    if(coachType === CoachTypeEnum.SUBCOACH && coachId && coachId.trim() !== ''){
      const teamData = await this.teamModel.aggregate([
        {
          $match: {
            _id: new Types.ObjectId(teamId),
            companyId: new Types.ObjectId(companyId),
            isDeleted: { $ne: true },
          },
        },
        {
          $lookup: {
            from: 'users', 
            localField: 'coachId',
            foreignField: '_id',
            as: 'coach',
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'subCoachId',
            foreignField: '_id',
            as: 'subCoach',
          },
        },
        {
          $unwind: {
            path: '$coach',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $unwind: {
            path: '$subCoach',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            _id: 1,
            name: 1,
            companyId: 1,
            coachId: 1,
            subCoachId: 1,
            'coach.firstName': 1,
            'coach.lastName': 1,
            'coach.email': 1,
            'subCoach.firstName': 1,
            'subCoach.lastName': 1,
            'subCoach.email': 1,
          },
        },
      ]);
      const team = teamData?.[0];
      const mailData = {
          userName : team?.subCoach?.firstName + ' ' + team?.subCoach?.lastName,
          email: team?.subCoach?.email,
          coachName : team?.coach?.firstName + ' ' + team?.coach?.lastName,
          teamName: team?.name,
        }
         this.emailService.sendMailTemplate(
            mailData,
            EmailEnums.SUBCOACH_ASSIGNED_TO_TEAM,
            EmailTemplates.SUBCOACH_ASSIGNED_TO_TEAM,
         );
    }

    return true;
  } catch (error) {
    this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_ASSIGN_COACH, error);
    throw error;
  }
  }


  /**
   * This api return the list of asseesmetents which has been shared with the user and are in active starte (ie the endDate is not yet passed)
   * It also check if the assesment has been started by the user or not.
   */
  async getUserTeamAssessmentList(
    search: string,
    userId: string,
  ): Promise<TeamMemberDocument[]> {
    const now = new Date();
    const aggregation:any = [
      {
      $match: {
        userId: new Types.ObjectId(userId),
        isDeleted: false,
        isActive: true,
      },
      },
      {
      $unwind: {
        path: '$teamAssessmentIds',
        // preserveNullAndEmptyArrays: false,// donot need the data where teamAsssessmentid is not present
      },
      },
      // Lookup team_assessments for each teamAssessmentId
      {
      $lookup: {
        from: 'team_assessments',
        localField: 'teamAssessmentIds',
        foreignField: '_id',
        as: 'teamAssessment',
      },
      },
      {
      $unwind: {
        path: '$teamAssessment',
        preserveNullAndEmptyArrays: false,
      },
      },
      {
      $match: {
        'teamAssessment.isDeleted': { $ne: true },
        'teamAssessment.startDate': { $lte: now },
        'teamAssessment.endDate': { $gte: now },
      },
      },
      // Lookup team details
      {
      $lookup: {
        from: 'teams',
        localField: 'teamId',
        foreignField: '_id',
        as: 'team',
      },
      },
      {
      $unwind: {
        path: '$team',
        preserveNullAndEmptyArrays: true,
      },
      },
      {
        $match: {
          $and: [
            { team: { $ne: null } },
            { 'team.isDeleted': { $ne: true } }
          ]
        }
      },
      // Lookup assessment details
      {
      $lookup: {
        from: 'assessments',
        localField: 'teamAssessment.assessmentId',
        foreignField: '_id',
        as: 'assessment',
      },
      },
      {
      $unwind: {
        path: '$assessment',
        preserveNullAndEmptyArrays: true,
      },
      },
      // Count total questions in the assessment
      {
      $lookup: {
        from: 'assessment_questions',
        let: { assessmentId: '$assessment._id' },
        pipeline: [
        {
          $match: {
          $expr: {
            $and: [
            { $eq: ['$assessmentId', '$$assessmentId'] },
            { $eq: ['$isDeleted', false] },
            ],
          },
          },
        },
        {
          $count: 'totalQuestions',
        },
        ],
        as: 'assessmentQuestionsCount',
      },
      },
      {
      $addFields: {
        totalQuestions: {
        $ifNull: [
          { $arrayElemAt: ['$assessmentQuestionsCount.totalQuestions', 0] },
          0,
        ],
        },
      },
      },
      // Lookup user_assessments to check if assessment is started or completed
      {
      $lookup: {
        from: 'user_assessments',
        let: {
        userId: '$userId',
        assessmentId: '$teamAssessment.assessmentId',
        teamAssessmentId: '$teamAssessment._id',
        },
        pipeline: [
        {
          $match: {
          $expr: {
            $and: [
            { $eq: ['$userId', '$$userId'] },
            { $eq: ['$assessmentId', '$$assessmentId'] },
            { $eq: ['$teamAssessmentId', '$$teamAssessmentId'] },
            ],
          },
          },
        },
        {
          $project: {
          status: 1,
          },
        },
        ],
        as: 'userAssessment',
      },
      },
      // Only include if userAssessment is empty (not started) or status is not 'completed'
      {
      $match: {
        $or: [
        { userAssessment: { $eq: [] } },
        {
          'userAssessment.status': { $ne: 'completed' },
        },
        ],
      },
      },
      // Calculate isAssessmentStarted based on userAssessment status
      {
      $addFields: {
        isAssessmentStarted: {
        $cond: [
          {
          $gt: [
            {
            $size: {
              $filter: {
              input: '$userAssessment',
              as: 'ua',
              cond: { $ne: ['$$ua.status', 'completed'] },
              },
            },
            },
            0,
          ],
          },
          true,
          false,
        ],
        },
      },
      },

      {
      $project: {
        _id: '$assessment._id',
        companyId: '$assessment.companyId',
        title: '$assessment.title',
        description: '$assessment.description',
        price: '$assessment.price',
        thumbnail: '$assessment.thumbnail',
        status: '$assessment.status',
        isActive: '$assessment.isActive',
        isAssessmentStarted: 1,
        teamName: '$team.name',
        isTeamAssessment: { $literal: true },
        teamAssessmentId: '$teamAssessment._id',
        totalQuestions: 1,
        createdAt:'$updatedAt', // updated is added in assessment - for sorting data of teamAssessment
        assessmentStartDate: '$teamAssessment.startDate',
        assessmentEndDate: '$teamAssessment.endDate',
      },
      },
    ];
    if (search && search?.trim() !== '') {
      aggregation.push({
        $match: {
          $or: [
        { 'assessment.title.en': { $regex: search, $options: 'i' } },
        { 'assessment.title.es': { $regex: search, $options: 'i' } },
          ],
        },
      });
    }
    const result = await this.teamMemberModel.aggregate(aggregation);
    return result;
  }

  async getTotalTeamCount(loginUser: ILoginUserData): Promise<number|null> {
  try {
    const { _id, roleNames, langCode} = loginUser;
    // Allow only Admins
    if (roleNames.includes(Roles.CLIENT)) {
      return 0;
    }
    let matchCondition: any = {
      isDeleted: false,
    }
    if(roleNames.includes(Roles.COACH)) {
      matchCondition.coachId = new Types.ObjectId(_id);
    }
    
    const result = await this.teamModel.aggregate([
      {
        $match: matchCondition
      },
      {
        $count: 'total',
      },
    ]);

    return result?.[0]?.total || 0;
  } catch (error) {
    this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_GET_TOTAL_TEAM_COUNT, error);
    throw error;
  }
  }

  /*Get Team List (for team appointment) */
 async getTeamListForAppointment(teamId: string): Promise<any> {
  try {
    const teamData = await this.teamModel.aggregate([
      {
        $match: {
          _id: new Types.ObjectId(teamId),
          isDeleted: false,
        },
      },
      // Get members
      {
        $lookup: {
          from: 'team_members',
          localField: '_id',
          foreignField: 'teamId',
          as: 'members',
        },
      },
      { $unwind: { path: '$members', preserveNullAndEmptyArrays: true } },

      // Get user info for each member
      {
        $lookup: {
          from: 'users',
          localField: 'members.userId',
          foreignField: '_id',
          as: 'userInfo',
        },
      },
      { $unwind: { path: '$userInfo', preserveNullAndEmptyArrays: true } },

      // Group back to form members array
      {
        $group: {
          _id: '$_id',
          name: { $first: '$name' },
          coachId: { $first: '$coachId' },
          subCoachId: { $first: '$subCoachId' },
          members: {
            $push: {
              userId: '$members.userId',
              email: '$userInfo.email',
              firstName: '$userInfo.firstName',
              lastName: '$userInfo.lastName',
              timezone: '$userInfo.timezone',
            },
          },
        },
      },

      // Lookup for coach info
      {
        $lookup: {
          from: 'users',
          localField: 'coachId',
          foreignField: '_id',
          as: 'coachInfo',
        },
      },
      { $unwind: { path: '$coachInfo', preserveNullAndEmptyArrays: true } },

      // Lookup for sub-coach info
      {
        $lookup: {
          from: 'users',
          localField: 'subCoachId',
          foreignField: '_id',
          as: 'subCoachInfo',
        },
      },
      { $unwind: { path: '$subCoachInfo', preserveNullAndEmptyArrays: true } },

      // Add readable fields for coach and subCoach
      {
        $addFields: {
          coach: {
            name: {
              $concat: [
                { $ifNull: ['$coachInfo.firstName', ''] },
                ' ',
                { $ifNull: ['$coachInfo.lastName', ''] },
              ],
            },
            email: { $ifNull: ['$coachInfo.email', ''] },
            
          },
          subCoach: {
            name: {
              $concat: [
                { $ifNull: ['$subCoachInfo.firstName', ''] },
                ' ',
                { $ifNull: ['$subCoachInfo.lastName', ''] },
              ],
            },
            email: { $ifNull: ['$subCoachInfo.email', ''] },
            timezone: { $ifNull: ['$subCoachInfo.timezone', null] },
          },
        },
      },

      // Clean up optional fields
      {
        $project: {
          coachInfo: 0,
          subCoachInfo: 0,
        },
      },
    ]);

    if (!teamData || teamData.length === 0) return null;

    return teamData[0];
  } catch (error) {
    this.logger.error(LogMessages.TEAM_SERVICE.FAILED_TO_GET_TEAMS, error);
    throw error;
  }
}


 async getMyTeams(loginUser: ILoginUserData) {
  try {
     const {_id} = loginUser
    const teams = await this.teamMemberModel.find(
      { userId: new Types.ObjectId(_id), isDeleted: false, isActive: true },
      { teamId: 1 }
    ).exec();

    return teams;
  } catch (error) {
    this.logger.error(
      LogMessages.TEAM_SERVICE.FAILED_TO_GET_TEAMS,
      error,
    );
    throw error;
  }
  }
 async getTeamsForCoachOrSubcoach(loginUser: ILoginUserData) {
  try {
      const {_id} = loginUser
      const userObjectId = new Types.ObjectId(_id);
      const teams = await this.teamModel.find({
        isDeleted: false,
        $or: [
          { coachId: userObjectId },
          { subCoachId: userObjectId },
        ],
      }).lean();
      return teams;
  } catch (error) {
    this.logger.error(
      LogMessages.TEAM_SERVICE.FAILED_TO_GET_TEAMS,
      error,
    );
    throw error;
  }
  }
}
  
