import { Injectable } from '@nestjs/common';
import { AggregateReportDetailDto, IndividualReportDetailDto, ReportListDto } from './dto/report.dto';
import { InjectModel } from '@nestjs/mongoose';
import {
  AppLogger,
  Assessment,
  AssessmentDocument,
  AssessmentQuestion,
  AssessmentQuestionDocument,
  Common,
  Company,
  CompanyDocument,
  ErrorMessages,
  ILoginUserData,
  LogMessages,
  PaginationParams,
  PdfService,
  QuestionItem,
  ReportType,
  Roles,
  S3Service,
  SharedAssessment,
  SharedAssessmentDocument,
  SharedAssessmentResponse,
  SharedAssessmentResponseDocument,
  StatusCodeEnum,
  Team,
  TeamAssessment,
  TeamAssessmentDocument,
  TeamDocument,
  User,
  UserAssessment,
  UserAssessmentDocument,
  UserAssessmentResponse,
  UserAssessmentResponseDocument,
  UserAssessmentStatus,
  UserDocument,
} from '@app/common';
import { isValidObjectId, Model, PipelineStage, Types } from 'mongoose';
import { GetReportGraphDataDto } from 'apps/general/src/dashborad/dto/dashborad.dto';
import { AssessmentService } from '../assessment.service';
import { RpcException } from '@nestjs/microservices';
import moment from 'moment';

@Injectable()
export class ReportService {
  private readonly logger: AppLogger;
  constructor(
    private readonly s3Service: S3Service,
    @InjectModel(UserAssessment.name)
    private userAssessmentModel: Model<UserAssessmentDocument>,
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,
    @InjectModel(TeamAssessment.name)
    private teamAssessmentModel: Model<TeamAssessmentDocument>,
    @InjectModel(UserAssessmentResponse.name)
    private userAssessmentResponseModel: Model<UserAssessmentResponseDocument>,
    @InjectModel(AssessmentQuestion.name)
    private assessmentQuestionModel: Model<AssessmentQuestionDocument>,
    @InjectModel(Company.name) 
    private companyModel: Model<CompanyDocument>,    
    @InjectModel(SharedAssessment.name)
    private sharedAssessmentModel: Model<SharedAssessmentDocument>,   
    @InjectModel(SharedAssessmentResponse.name)
    private sharedAssessmentResponseModel: Model<SharedAssessmentResponseDocument>,   
    @InjectModel(Team.name)
    private teamModel: Model<TeamDocument>,   

    private readonly pdfService: PdfService,
    private readonly loggerService: AppLogger,
    private readonly assessmentService: AssessmentService,
    
  ) {
      this.logger = this.loggerService.withContext(ReportService.name);
    }

//   /**
//    * @description Function to get list of reports
//    * @param ReportListDTO
//    * @param loginUser
//    * @returns
//    */
//  async getReportList(data: ReportListDto, pagination: PaginationParams, loginUser: ILoginUserData) {
//   try {
//     const { _id, roleNames } = loginUser;
//     const {
//       userId,
//       startDate,
//       endDate,
//       search,
//       is360DegreeAssessment
     
//     } = data;

//     const { page = 1,
//       sortField = 'createdAt',
//       sortOrder = 'desc',
//       limit = 10
//     } = pagination;

//     // Pagination & sorting setup
//     const pageNum = Number(page) || 1;
//     const limitNum = Number(limit) || 10;
//     const skip = (pageNum - 1) * limitNum;
//     const sort = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

//     // Base condition: only completed & not deleted reports
//     const matchCondition: any = {
//       isDeleted: false,
//       is360DegreeAssessment:{$ne:true}
//     };

//     if(is360DegreeAssessment){
//         matchCondition.is360DegreeAssessment = true;
//         matchCondition.expiresAt = {$lte: new Date()}
//     }else{
//       matchCondition.status =  UserAssessmentStatus.COMPLETED;
//     }

//     /**
//      * Role-based access control:
//      * - CLIENT → can only see own reports
//      * - COACH → can only see reports of assigned clients
//      * - ADMIN/OTHERS → can see all reports
//      */
//     if (roleNames.includes(Roles.CLIENT)) {
//       matchCondition.userId = new Types.ObjectId(_id);

//     } else if (roleNames.includes(Roles.COACH)) {
//       const userIds = await this.userModel.find(
//         { coachId: new Types.ObjectId(_id), isDeleted: false },
//         { _id: 1 }
//       );
//       matchCondition.userId =
//         userIds.length > 0 ? { $in: userIds.map((u) => u._id) } : { $in: [] };
//     }
//     // ADMIN → no extra restriction, they can see all users

//     /**
//      * If specific userId is passed in request:
//      * - CLIENT → only if it's his own id
//      * - COACH → allowed (but still restricted to their clients above)
//      * - ADMIN → allowed for anyone
//      */
//     if (userId && isValidObjectId(userId)) {
//       const userObjId = new Types.ObjectId(userId);

//       if (
//         (roleNames.includes(Roles.CLIENT) && _id.toString() === userObjId.toString()) ||
//         roleNames.includes(Roles.COACH) ||
//         roleNames.includes(Roles.ADMIN)
//       ) {
//         matchCondition.userId = userObjId;
//       }
//       // else → ignore the userId filter silently (prevents data leakage)
//     }

//     // Date filter (only if both startDate & endDate provided)
//     if (startDate && endDate) {
//       matchCondition.completedAt = {
//         $gte: new Date(startDate),
//         $lte: new Date(endDate),
//       };
//     }

//     // Aggregation base pipeline
//     const basePipeline = [
//       { $match: matchCondition },
//       {
//         $lookup: {
//           from: 'users',
//           localField: 'userId',
//           foreignField: '_id',
//           as: 'user',
//         },
//       },
//       { $unwind: { path: '$user'} },
//       {
//         $lookup: {
//           from: 'assessments',
//           localField: 'assessmentId',
//           foreignField: '_id',
//           as: 'assessment',
//         },
//       },
//       { $unwind: { path: '$assessment', preserveNullAndEmptyArrays: true } },
//       {
//         $lookup: {
//           from: 'team_assessments',
//           localField: 'teamAssessmentId',
//           foreignField: '_id',
//           as: 'teamAssessment',
//         },
//       },
//       { $unwind: { path: '$teamAssessment', preserveNullAndEmptyArrays: true } },
//       {
//         $lookup: {
//           from: 'teams',
//           localField: 'teamAssessment.teamId',
//           foreignField: '_id',
//           as: 'team',
//         },
//       },
//       { $unwind: { path: '$team', preserveNullAndEmptyArrays: true } },
//       {
//         $project: {
//           _id: 1,
//           status: 1,
//           userId: 1,
//           assessmentId: 1,
//           averageScore: 1,
//           startedAt: 1,
//           completedAt: 1,
//           createdAt: 1,
//           attemptNumber: 1,
//           updatedAt: 1,
//           firstName: '$user.firstName',
//           lastName: '$user.lastName',
//           profileImageUrl: '$user.profileImageUrl',
//           assessmentTitle: '$assessment.title',
//           reportUrl: '$reportUrl',
//           timeToComplete: {
//             $cond: {
//               if: { $and: ['$startedAt', '$completedAt'] },
//               then: { $subtract: ['$completedAt', '$startedAt'] },
//               else: null,
//             },
//           },
//           teamName: '$team.name',
//           teamId: '$team._id',
//         },
//       },
//     ];

//     // Search filter
//     const searchMatch = search
//       ? {
//           $match: {
//             $or: [
//               { 'assessmentTitle.en': { $regex: search, $options: 'i' } },
//               { 'assessmentTitle.es': { $regex: search, $options: 'i' } },
//               { firstName: { $regex: search, $options: 'i' } },
//               { lastName: { $regex: search, $options: 'i' } },
//             ],
//           },
//         }
//       : null;

//     // Query for paginated data
//     const dataPipeline: any = [...basePipeline];
//     if (searchMatch) dataPipeline.push(searchMatch);
//     dataPipeline.push({ $sort: sort }, { $skip: skip }, { $limit: limitNum });

//     const result = await this.userAssessmentModel.aggregate(dataPipeline);

//     // Resolve S3 signed URLs for profile & reports
//     await Promise.all(
//       result.map(async (item) => {
//         if (item?.reportUrl) {
//           item.reportUrl = await this.s3Service.getPresignedUrl(item.reportUrl);
//         }
//         if (item?.profileImageUrl) {
//           item.profileImageUrl = await this.s3Service.getPresignedUrl(item.profileImageUrl);
//         }
//       })
//     );

//     // Query for total count (without pagination)
//     const countPipeline: any = [...basePipeline];
//     if (searchMatch) countPipeline.push(searchMatch);
//     countPipeline.push({ $count: 'total' });

//     const totalResult = await this.userAssessmentModel.aggregate(countPipeline);
//     const total = totalResult.length > 0 ? totalResult[0].total : 0;

//     return {
//       result,
//       total,
//       page: pageNum,
//       limit: limitNum,
//     };
//   } catch (error) {
//     this.logger.error(LogMessages.REPORT_SERVICE.FAILED_TO_GET_REPORT_LIST, error);
//     throw error;
//   }
//  }

/**
 * @description Function to get list of reports
 * @param ReportListDTO
 * @param loginUser
 * @returns
 */
async getReportList(
  data: ReportListDto,
  pagination: PaginationParams,
  loginUser: ILoginUserData
) {
  try {
    const { _id, roleNames } = loginUser;
    const {
      userId,
      startDate,
      endDate,
      search,
      is360DegreeAssessment
    } = data;

    const { page = 1, sortField = 'createdAt', sortOrder = 'desc', limit = 10 } = pagination;

    // Pagination & sorting setup
    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 10;
    const skip = (pageNum - 1) * limitNum;
    const sort = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

    // Base condition: only completed & not deleted reports
    const matchCondition: any = {
      isDeleted: false,
      is360DegreeAssessment: { $ne: true }, // default: exclude 360
    };

    if (is360DegreeAssessment) {
      matchCondition.is360DegreeAssessment = true;
      matchCondition.expiresAt = { $lte: new Date() };
    } else {
      matchCondition.status = UserAssessmentStatus.COMPLETED;
    }

    /**
     * Role-based access control:
     * - CLIENT → can only see own reports
     * - COACH → can only see reports of assigned clients
     * - ADMIN/OTHERS → can see all reports
     */
    if (roleNames.includes(Roles.CLIENT)) {
      matchCondition.userId = new Types.ObjectId(_id);
    } else if (roleNames.includes(Roles.COACH)) {
      const userIds = await this.userModel.find(
        { coachId: new Types.ObjectId(_id), isDeleted: false },
        { _id: 1 }
      );
      matchCondition.userId =
        userIds.length > 0 ? { $in: userIds.map((u) => u._id) } : { $in: [] };
    }

    /**
     * If specific userId is passed in request:
     * - CLIENT → only if it's his own id
     * - COACH → allowed (but still restricted to their clients above)
     * - ADMIN → allowed for anyone
     */
    if (userId && isValidObjectId(userId)) {
      const userObjId = new Types.ObjectId(userId);
      if (
        (roleNames.includes(Roles.CLIENT) && _id.toString() === userObjId.toString()) ||
        roleNames.includes(Roles.COACH) ||
        roleNames.includes(Roles.ADMIN)
      ) {
        matchCondition.userId = userObjId;
      }
    }

    // Date filter (only if both startDate & endDate provided)
    if (startDate && endDate) {
      matchCondition.completedAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    // Aggregation base pipeline
    const basePipeline: any[] = [
      { $match: matchCondition },

      // Lookup for user
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: { path: '$user' } },

      // Lookup for assessment
      {
        $lookup: {
          from: 'assessments',
          localField: 'assessmentId',
          foreignField: '_id',
          as: 'assessment',
        },
      },
      { $unwind: { path: '$assessment', preserveNullAndEmptyArrays: true } },

      // Lookup for teamAssessment & team
      {
        $lookup: {
          from: 'team_assessments',
          localField: 'teamAssessmentId',
          foreignField: '_id',
          as: 'teamAssessment',
        },
      },
      { $unwind: { path: '$teamAssessment', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'teams',
          localField: 'teamAssessment.teamId',
          foreignField: '_id',
          as: 'team',
        },
      },
      { $unwind: { path: '$team', preserveNullAndEmptyArrays: true } },
    ];

    // If 360-degree assessment, lookup sharedAssessments and filter by completion
    if (is360DegreeAssessment) {
      basePipeline.push({
        $lookup: {
          from: 'shared_assessments', // replace with actual collection
          localField: '_id', // userAssessment _id
          foreignField: 'userAssessmentId',
          as: 'sharedAssessments',
        },
      });

      // Keep only if at least one team member completed
      basePipeline.push({
        $match: {
          $or: [
            { 'sharedAssessments.status': UserAssessmentStatus.COMPLETED }
          ]
        }
      });
    }

    // Project required fields
    basePipeline.push({
      $project: {
        _id: 1,
        status: 1,
        userId: 1,
        assessmentId: 1,
        averageScore: 1,
        startedAt: 1,
        completedAt: 1,
        createdAt: 1,
        attemptNumber: 1,
        updatedAt: 1,
        firstName: '$user.firstName',
        lastName: '$user.lastName',
        profileImageUrl: '$user.profileImageUrl',
        assessmentTitle: '$assessment.title',
        reportUrl: '$reportUrl',
        timeToComplete: {
          $cond: {
            if: { $and: ['$startedAt', '$completedAt'] },
            then: { $subtract: ['$completedAt', '$startedAt'] },
            else: null,
          },
        },
        teamName: '$team.name',
        teamId: '$team._id',
      },
    });

    // Search filter
    const searchMatch = search
      ? {
          $match: {
            $or: [
              { 'assessmentTitle.en': { $regex: search, $options: 'i' } },
              { 'assessmentTitle.es': { $regex: search, $options: 'i' } },
              { firstName: { $regex: search, $options: 'i' } },
              { lastName: { $regex: search, $options: 'i' } },
            ],
          },
        }
      : null;

    // Query for paginated data
    const dataPipeline: any[] = [...basePipeline];
    if (searchMatch) dataPipeline.push(searchMatch);
    dataPipeline.push({ $sort: sort }, { $skip: skip }, { $limit: limitNum });

    const result = await this.userAssessmentModel.aggregate(dataPipeline);

    // Resolve S3 signed URLs for profile & reports
    await Promise.all(
      result.map(async (item) => {
        if (item?.reportUrl) {
          item.reportUrl = await this.s3Service.getPresignedUrl(item.reportUrl);
        }
        if (item?.profileImageUrl) {
          item.profileImageUrl = await this.s3Service.getPresignedUrl(item.profileImageUrl);
        }
      })
    );

    // Query for total count (without pagination)
    const countPipeline: any = [...basePipeline];
    if (searchMatch) countPipeline.push(searchMatch);
    countPipeline.push({ $count: 'total' });

    const totalResult = await this.userAssessmentModel.aggregate(countPipeline);
    const total = totalResult.length > 0 ? totalResult[0].total : 0;

    return {
      result,
      total,
      page: pageNum,
      limit: limitNum,
    };
  } catch (error) {
    this.logger.error(LogMessages.REPORT_SERVICE.FAILED_TO_GET_REPORT_LIST, error);
    throw error;
  }
}


  /**
   * @description get list of all the reports for aggregate report
   * @param ReportListDTO
   * @param loginUser
   * @returns
   */
  async getAggregateReportList(reportListDto: ReportListDto, pagination: PaginationParams, loginUser: ILoginUserData):
    Promise<{
      page?: number;
      limit?: number;
      total: number;
      result: any[];
    }> {
      try {
      const {teamId,search, startDate, endDate} = reportListDto;
      const {_id, roleNames} = loginUser;

      // Determine pagination parameters
      let {
        page,
        limit,
        sortField = 'teamAssessment.startDate',
        sortOrder = 'desc',
      } = pagination || {};

      // Determin sorting parameters
      const sortObj = {};
      if(sortField === 'startDate') {
        sortObj['assessmentStartDate'] = sortOrder === 'asc' ? 1 : -1;
      }else if(sortField === 'endDate') {
        sortObj['assessmentEndDate'] = sortOrder === 'asc' ? 1 : -1; 
      }else if(sortField === 'teamName') {
        sortObj['teamName'] = sortOrder === 'asc' ? 1 : -1;
      }else if(sortField === 'assessmentName') {
        sortObj['assessmentName.en'] = sortOrder === 'asc' ? 1 : -1; 
      }else if(sortField === 'coachName') {
        sortObj['coachName'] = sortOrder === 'asc' ? 1 : -1;
      }else if(sortField === 'orgName') {
        sortObj['orgName'] = sortOrder === 'asc' ? 1 : -1; 
      }else if(sortField === 'totalMembers') {
        sortObj['totalMembers'] = sortOrder === 'asc' ? 1 : -1;
      }else if(sortField=='createdAt'){
         sortObj['assessmentStartDate'] = sortOrder === 'asc' ? 1 : -1; 
      }

    
      // Match Filter
      const matchCondition: any = {
        isDeleted: false,
        status: UserAssessmentStatus.COMPLETED,
        isTeamAssessment: true,
      };

        /**
       * Role-based access control:
       * - COACH → can only see reports of assigned clients
       * - ADMIN/OTHERS → can see all reports
       */
      if (roleNames.includes(Roles.COACH)) {
        const userObjectId = new Types.ObjectId(_id);

        const result = await this.teamModel.aggregate([
          {
            $match: {
              isDeleted: false,
              $or: [
                { coachId: userObjectId },
                { subCoachId: userObjectId },
              ],
            },
          },
          {
            $lookup: {
              from: 'team_assessments',
              localField: '_id',
              foreignField: 'teamId',
              as: 'assessments',
            },
          },
          { $unwind: '$assessments' },
          { $replaceRoot: { newRoot: '$assessments' } },
          { $project: { _id: 1 } },
        ]);

        const ids = result.map(r => r._id);

        matchCondition.teamAssessmentId =
          ids.length > 0 ? { $in: ids } : { $in: [] };
      }

      // Aggregate Pipline
      const basePipeline = [
        {
          $match: matchCondition,
        },
        {
          $lookup: {
            from: 'team_assessments',
            localField: 'teamAssessmentId',
            foreignField: '_id',
            as: 'teamAssessment',
          },
        },
        {
          $unwind: {
            path: '$teamAssessment',
            // preserveNullAndEmptyArrays: true, // dont need this as we need only completed assessments that have teamAssessmentId
          },
        },
        {
          $lookup: {
            from: 'teams',
            localField: 'teamAssessment.teamId',
            foreignField: '_id',
            as: 'teamDetail',
          },
        },
        {
          $unwind: {
            path: '$teamDetail',
            preserveNullAndEmptyArrays: true,
          },
        },
        // Filter by teamId if provided
        ...(teamId
          ? [
          {
            $match: {
              'teamDetail._id': new Types.ObjectId(teamId),
            },
          },
        ]
        : []),
        // Lookup coach detail from user table using coachId from teamDetail
        {
          $lookup: {
            from: 'users',
            localField: 'teamDetail.coachId',
            foreignField: '_id',
            as: 'coachDetail',
          },
        },
        {
          $unwind: {
            path: '$coachDetail',
            preserveNullAndEmptyArrays: true,
          },
        },
        // Lookup subcaoch detail from user table using coachId from teamDetail
        {
          $lookup: {
            from: 'users',
            localField: 'teamDetail.subCoachId',
            foreignField: '_id',
            as: 'subCoachDetail',
          },
        },
        {
          $unwind: {
            path: '$subCoachDetail',
            preserveNullAndEmptyArrays: true,
          },
        },
        // Lookup organization detail from organizations table using orgId from teamDetail
        {
          $lookup: {
            from: 'organizations',
            localField: 'teamDetail.orgId',
            foreignField: '_id',
            as: 'organizationDetail',
          },
        },
        {
          $unwind: {
            path: '$organizationDetail',
            preserveNullAndEmptyArrays: true,
          },
        },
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
        {
          $lookup: {
          from: 'team_members',
          let: { teamAssessmentId: '$teamAssessment._id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $in: ['$$teamAssessmentId', '$teamAssessmentIds'] },
                    { $eq: ['$isDeleted', false] },
                  ],
                },
              },
            },
            { $count: 'totalMembers' },
          ],
          as: 'teamMembersCount',
            },
        },
        {
          $addFields: {
            totalMembers: {
              $ifNull: [{ $arrayElemAt: ['$teamMembersCount.totalMembers', 0] }, 0],
            },
          },
        },
        {
          $project: {
            teamMembersCount: 0,
          },
        },
          ...(startDate && endDate
      ? [
          {
            $match: {
              $or: [
                {
                  'teamAssessment.startDate': {
                    $gte: new Date(startDate),
                    $lte: new Date(endDate),
                  },
                },
                {
                  'teamAssessment.endDate': {
                    $gte: new Date(startDate),
                    $lte: new Date(endDate),
                  },
                },
              ],
            },
          },
        ]
        : []),
        {
          $match: {
            'teamAssessment.endDate': { $lte: new Date() },
          },
        },
        {
          $group: {
          _id: '$teamAssessmentId',
          doc: { $first: '$$ROOT' },
          },
        },
        {
          $replaceRoot: { newRoot: '$doc' },
        },
        {
          $project:{
            _id: 0,
            teamAssessmentId: '$teamAssessment._id',
            teamId: '$teamAssessment.teamId',
            teamName: '$teamDetail.name',
            orgId: '$teamDetail.orgId',
            orgName: '$organizationDetail.name',
            assessmentId: '$teamAssessment.assessmentId',
            assessmentName: '$assessment.title',
            assessmentStartDate: '$teamAssessment.startDate',
            assessmentEndDate: '$teamAssessment.endDate',
            coachId: '$teamDetail.coachId',
            coachName: {$concat: ['$coachDetail.firstName', ' ', '$coachDetail.lastName']},
            subCoachId: '$teamDetail.subCoachId',
            subCoachName: {$concat: ['$subCoachDetail.firstName', ' ', '$subCoachDetail.lastName']},
            totalMembers: 1,
            reportUrl:'$teamAssessment.reportUrl',
            resportGeneratedAt:'$teamAssessment.resportGeneratedAt',
        },
        },
        {
          $sort: sortObj,
        },
      ];

      // Determin Search conditons
      const searchMatch = search
        ? {
        $or: [
          { 'assessmentName.en': { $regex: search, $options: 'i' } },
          { 'assessmentName.es': { $regex: search, $options: 'i' } },
          { 'teamName': { $regex: search, $options: 'i' } },
          { 'orgName': { $regex: search, $options: 'i' } },
          { 'coachName': { $regex: search, $options: 'i' } },
          { 'subCoachName': { $regex: search, $options: 'i' } },
        ],
          }
        : null;
      const aggregatePipeline:any = [...basePipeline];
      if (searchMatch) {
        aggregatePipeline.push({ $match: searchMatch });
      }
  
      //Set response parameters
      let response: { result: any[]; total: number; page?: number; limit?: number } = { result: [], total: 0 };
       // If pagination is requested, use $facet for paginated result and total count
      if (pagination && page != null && limit != null) {
        const skip = page && limit ? (page - 1) * limit : 0;
        aggregatePipeline.push({
          $facet: {
            result: [{ $skip: skip }, { $limit: limit }],
            total: [{ $count: 'count' }],
          },
        });

        // After aggregation, extract result, total, and add page/limit
        const resultAggregation = await this.userAssessmentModel.aggregate(aggregatePipeline);
        const facetResult = resultAggregation[0] || {};
        const result = facetResult.result || [];
        const total = facetResult.total?.[0]?.count || 0;

        response  ={
          result,
          page: page ?? 1,
          limit: limit ?? 0,
          total,
        }

      } 
      else {
        // If no pagination, group all results and count
        aggregatePipeline.push({
          $group: {
            _id: null,
            result: { $push: '$$ROOT' },
            total: { $sum: 1 },
          },
        });
          const resultAggregation = await this.userAssessmentModel.aggregate(aggregatePipeline);
          const total = resultAggregation[0]?.total || 0;
          const result = resultAggregation[0]?.result || [];
          response= {
            result,
            total,
          };
      }

      // Get the presigned Url for the reports
      if (response.result.length > 0) {
        for (const item of response.result) {
          if (item?.reportUrl && item.reportUrl !== "") {
            item.reportUrl = await this.s3Service.getPresignedUrl(item.reportUrl);
          }
        }
      }
      return response;
      } catch (error) {
        this.logger.error(LogMessages.REPORT_SERVICE.FAILED_TO_GET_AGGREGATE_REPORT_LIST, error);
      throw error;
    }
  }

  /**
   * @description Get detailed report data for a given teamAssessmentId
   * @param teamAssessmentId
   * @returns
   */
  async getReportDetail(
    reportDetailDto: AggregateReportDetailDto,
    pagination: PaginationParams,
  ): Promise<{ result: any[]; total: number; page?: number; limit?: number }> {
    try {
      let response: { result: any[]; total: number; page?: number; limit?: number } = {
        result: [],
        total: 0,
      };
      const { teamAssessmentId, startDate, endDate, search } = reportDetailDto;

      // Determine pagination parameters
      let {
        page,
        limit,
        sortField = 'createdAt',
        sortOrder = 'desc',
      } = pagination || {};

      const sortObj = { [sortField]: sortOrder === 'asc' ? 1 : -1 };
     
      const matchFilter: any = {
        isDeleted: false,
        teamAssessmentId: new Types.ObjectId(teamAssessmentId),
      };


      if (startDate && endDate) {
        matchFilter.$or = [
          {
            startedAt: {
              $gte: new Date(startDate),
              $lte: new Date(endDate),
            },
          },
          {
            completedAt: {
              $gte: new Date(startDate),
              $lte: new Date(endDate),
            },
          },
        ];
      }
      const aggregatePipeline: any = [
         { $match: matchFilter },
        {
          $lookup: {
            from: 'users',
            localField: 'userId',
            foreignField: '_id',
            as: 'user',
          },
        },
        {
          $unwind: {
            path: '$user',
            preserveNullAndEmptyArrays: true,
          },
        },
        // Add this match after user unwind
        ...(search && search!=""
        ? [
            {
              $match: {
                $or: [
                  { 'user.firstName': { $regex: search, $options: 'i' } },
                  { 'user.lastName': { $regex: search, $options: 'i' } },
                ],
              },
            },
          ]
        : []),
        {
          $lookup: {
            from: 'assessments',
            localField: 'assessmentId',
            foreignField: '_id',
            as: 'assessmentDetail',
          },
        },
        {
          $unwind: {
            path: '$assessmentDetail',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'team_assessments',
            localField: 'teamAssessmentId',
            foreignField: '_id',
            as: 'teamAssessment',
          },
        },
        {
          $unwind: {
            path: '$teamAssessment',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $lookup: {
            from: 'teams',
            localField: 'teamAssessment.teamId',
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
        { $sort: sortObj },
        {
          $project: {
            _id: 1,
            userId: 1,
            teamAssessmentId: 1,
            assessmentId: 1,
            startedAt: 1,
            completedAt: 1,
            firstName: '$user.firstName',
            lastName: '$user.lastName',
            profileImageUrl: '$user.profileImageUrl',
            assessmentTitle: '$assessment.title',
            reportUrl: '$reportUrl',
            timeToComplete: {
              $cond: {
                if: { $and: ['$startedAt', '$completedAt'] },
                then: { $subtract: ['$completedAt', '$startedAt'] },
                else: null,
              },
            },
            teamName: '$team.name',
            teamId: '$team._id',
          },
        },
      ];
      // If pagination is requested, use $facet for paginated result and total count
      if (pagination && page != null && limit != null) {
        const skip = page && limit ? (page - 1) * limit : 0;
        aggregatePipeline.push({
          $facet: {
            result: [{ $skip: skip }, { $limit: limit }],
            total: [{ $count: 'count' }],
          },
        });

        // After aggregation, extract result, total, and add page/limit
        const resultAggregation = await this.userAssessmentModel.aggregate(aggregatePipeline);
        const facetResult = resultAggregation[0] || {};
        const result = facetResult.result || [];
        const total = facetResult.total?.[0]?.count || 0;
        response = {
          result,
          page: page ?? 1,
          limit: limit ?? 0,
          total,
        };
      } else {
        // If no pagination, group all results and count
        aggregatePipeline.push({
          $group: {
            _id: null,
            result: { $push: '$$ROOT' },
            total: { $sum: 1 },
          },
        });
        const resultAggregation = await this.userAssessmentModel.aggregate(aggregatePipeline);
        const total = resultAggregation[0]?.total || 0;
        const result = resultAggregation[0]?.result || [];
        response = {
          result,
          total,
        };
      }

      if (response.result.length > 0) {
        await Promise.all(
          response.result.map(async (item) => {
        if (item?.reportUrl && item.reportUrl.length > 0) {
          item.reportUrl = await this.s3Service.getPresignedUrl(item.reportUrl);
        }
        if (item?.profileImageUrl) {
          item.profileImageUrl = await this.s3Service.getPresignedUrl(item.profileImageUrl);
        }
          })
        );
      }

      return response;
    } catch (error) {
      this.logger.error(LogMessages.REPORT_SERVICE.FAILED_TO_GET_REPORT_DETAIL, error);
      throw error;
    }
  }

  async getTotalReportCount(loginUser: ILoginUserData): Promise<number> {
    try {
      const { _id } = loginUser;
      const result = await this.userAssessmentModel.aggregate([
        {
          $facet: {
            individualReports: [
              {
                $match: {
                  isDeleted: false,
                  status: UserAssessmentStatus.COMPLETED,
                  userId: new Types.ObjectId(_id)
                },
              },
              { $count: 'count' },
            ],
          },
        },
      ]);

      const individualCount = result?.[0]?.individualReports?.[0]?.count || 0;

      return individualCount

    } catch (error) {
      this.logger.error(LogMessages.REPORT_SERVICE.FAILED_TO_GET_TOTAL_REPORT_COUNT, error);
      throw error;
    }
  }

  async getReportGraphData(getReportGraphData: GetReportGraphDataDto, loginUser: ILoginUserData): Promise<{ month: number; monthName: string, count: number }[]> {
    try {
      let { year } = getReportGraphData;
      if(year && typeof year === 'string') {
        year = parseInt(year);
      }
      const { _id, roleNames } = loginUser;
      if (!year) {
        year = new Date().getFullYear();
      }
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth(); // 0-based, Jan = 0

      let endMonth = 11; // Default: December (0-based)
      if (year == currentYear) {
        endMonth = currentMonth;
      }

      // Set endDate to the last millisecond of the last relevant month
      const endDate = new Date(year, endMonth + 1, 0, 23, 59, 59, 999);

      const matchCondition: any = {
        isDeleted: false,
        status: UserAssessmentStatus.COMPLETED,
        completedAt: {
          $gte: new Date(`${year}-01-01T00:00:00.000Z`),
          $lte: endDate,
        },
      };

      if (roleNames.includes(Roles.CLIENT)) {
        matchCondition.userId = new Types.ObjectId(_id);
      } else if (roleNames.includes(Roles.COACH)) {
        const userIds = await this.userModel.find(
          { coachId: new Types.ObjectId(_id), isDeleted: false },
          { projection: { _id: 1 } }
        );
        if (userIds.length > 0) {
          matchCondition.userId = { $in: userIds.map((u) => u._id) };
        }else{
          matchCondition.userId = { $in: [] }; // No users, ensure no results
        }
      }
      const pipeline: any = [
        { $match: matchCondition },
        {
          $group: {
            _id: { $month: '$completedAt' },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            month: '$_id',
            count: 1,
            _id: 0,
          },
        },
        { $sort: { month: 1 } },
      ];

      const result = await this.userAssessmentModel.aggregate(pipeline);
  

      // Ensure all months are present (1-12), fill missing with 0
      const countsByMonth: { [key: number]: number } = {};
      result.forEach((item) => {
        countsByMonth[item.month] = item.count;
      });

      const monthNames = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
      ];

      // For current year, only include months up to the current month
      // For other years, include all 12 months
      const monthsToInclude = (year === currentYear) ? currentMonth + 1 : 12;

      const monthlyCounts = Array.from({ length: monthsToInclude }, (_, i) => ({
        month: i + 1,
        monthName: monthNames[i],
        count: countsByMonth[i + 1] || 0,
      }));

      return monthlyCounts;

    } catch (error) {
      this.logger.error(LogMessages.REPORT_SERVICE.FAILED_TO_GET_REPORT_DATA, error);
      throw error;
    }
  }
  
  async createAggregateReportCron(): Promise<any> {
    try {
      const now = new Date();
      const teamAssessments = await this.teamAssessmentModel.aggregate([
      {
        $match: {
        isDeleted: false,
        endDate: { $lt: now },
        $or: [
          { reportUrl: { $exists: false } },
          { reportUrl: "" }
        ]
        }
      },
      {
        $lookup: {
        from: 'teams',
        localField: 'teamId',
        foreignField: '_id',
        as: 'team'
        }
      },
      {
        $unwind: {
        path: '$team',
        preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
        from: 'organizations',
        localField: 'team.orgId',
        foreignField: '_id',
        as: 'organization'
        }
      },
      {
        $unwind: {
        path: '$organization',
        preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
        from: 'assessments',
        localField: 'assessmentId',
        foreignField: '_id',
        as: 'assessment'
        }
      },
      {
        $unwind: {
        path: '$assessment',
        preserveNullAndEmptyArrays: true
        }
      },
      {
        $addFields: {
        teamName: '$team.name',
        orgName: '$organization.name',
        assessmentName: '$assessment.title'
        }
      }
      ]);
      if (!teamAssessments.length) {
        return {message:ErrorMessages[Common.DEFAULT_LANG].NO_TEAM_REPORT_TO_GENERATE}
      }

      // Loop through all team assessments and generate PDF for each
      let responseData: any = []
      // Get company detail and skip logo
      const companyDetail = await this.companyModel.findOne({ isDeleted: false }).lean();
     for (const teamAssessment of teamAssessments) {
      try {
        const teamDetail = {
          teamName: teamAssessment.teamName,
          orgName: teamAssessment.orgName,
        };

        const assessmentDetail = {
          assessmentName: teamAssessment?.assessmentName,
        };

        const [
          categoryScoreCardData,
          questionScoreCardData,
          otherUserScoreByDimension,
          wellnessMatrixData,
        ] = await Promise.all([
          this.getCategoryScoreCardData(teamAssessment),
          this.getQuestionScoreCardData(teamAssessment),
          this.getOtherUserAverageScoreByDimension(teamAssessment),
          this.getWellnessMatrix(teamAssessment),
        ]);

        const mergedData = await this.mergeCategoryAndQuestionData(
          categoryScoreCardData,
          questionScoreCardData,
          otherUserScoreByDimension,
        );

        const pdfData = {
          companyDetail: {
            companyName: companyDetail?.companyName,
            address: companyDetail?.address,
            primaryContact: companyDetail?.primaryContact,
            companyLogo: (companyDetail?.pdfConfig as { companyLogo?: string })?.companyLogo,
            pdfConfig: companyDetail?.pdfConfig,
          },
          teamDetail,
          assessmentDetail,
          wellnessMatrixData,
          categoryData: mergedData?.categories,
          reportType: ReportType.GROUP,
        };

        const reportData = await this.pdfService.generatePdf(pdfData);

        if (reportData?.reportUrlKey && reportData?.reportUrlKey !== '') {
          await this.teamAssessmentModel.findOneAndUpdate(
            { _id: teamAssessment._id },
            {
              $set: {
                reportUrl: reportData.reportUrlKey,
                reportGeneratedAt: new Date(),
              },
            },
            { new: true },
          );
        }

        responseData.push(reportData);
      } catch (error) {
        this.logger.error(LogMessages.REPORT_SERVICE.FAILED_TO_GENERATE_REPORT_FOR_ASSESSMENT, teamAssessment?._id);
      }
    }
      return responseData;
    } catch (error) {
      this.logger.error(LogMessages.REPORT_SERVICE.CREATE_AGGREGATE_REPORT_CRON_FAILURE, error);
      throw error;
    }
  }

  async getCategoryScoreCardData(teamAssessment: any): Promise<any> {
    const completedUserAssessments = await this.userAssessmentModel.find({
      teamAssessmentId: teamAssessment._id,
      status: UserAssessmentStatus.COMPLETED,
      isDeleted: false,
    }, { _id: 1, userId: 1 });

    if (!completedUserAssessments.length) {
      return { categories: [], totalDimensions: 0 };
    }
    const userAssessmentIds = completedUserAssessments.map(ua => ua._id);

    const userResponses = await this.userAssessmentResponseModel.aggregate([
      {
        $match: {
          userAssessmentId: { $in: userAssessmentIds },
          isDeleted: false,
        }
      },
      {
        $group: {
          _id: {
            categoryId: '$categoryId',
            dimensionId: '$dimensionId',
          },
          averageScore: { $avg: '$score' },
        }
      },
      {
        $lookup: {
          from: 'assessment_categories',
          localField: '_id.categoryId',
          foreignField: '_id',
          as: 'category',
        }
      },
      {
        $unwind: {
          path: '$category',
          preserveNullAndEmptyArrays: true,
        }
      },
      {
        $addFields: {
          dimension: {
            $arrayElemAt: [
              {
                $filter: {
                  input: '$category.dimensions',
                  as: 'dim',
                  cond: { $eq: ['$$dim._id', '$_id.dimensionId'] }
                }
              },
              0
            ]
          }
        }
      },
      {
        $project: {
          categoryId: '$_id.categoryId',
          categoryName: '$category.category',
          colorCode: '$category.colorCode',
          sortOrder: '$category.sortOrder',
          dimensionId: '$_id.dimensionId',
          dimensionSortOrder:'$dimension.sortOrder',
          dimensionName: '$dimension.name',
          dimensionMeasure: '$dimension.measures',
          dimensionIndicationContent: '$dimension.aggregateReport',
          averageScore: { $round: ['$averageScore', 2] },
          _id: 0,
        }
      },
      {
        $sort: { sortOrder: 1 }
      }
    ]);

      interface Dimension {
        dimensionId: string;
        dimensionName: string;
        dimensionMeasure: any; // adjust type if needed
        dimensionIndicationContent: any; // adjust type if needed
        averageScore: number;
        dimensionSortOrder:number;
      }
 

      interface Category {
        categoryId: string;
        categoryName: string;
        colorCode: string;
        sortOrder: number;
        dimensions: Dimension[];
      }
      const grouped: Record<string, Category> = {};
    // const grouped = {};
    for (const item of userResponses) {
      if (!grouped[item.categoryId]) {
        grouped[item.categoryId] = {
          categoryId: item.categoryId,
          categoryName: item.categoryName,
          colorCode: item.colorCode,
          sortOrder: item.sortOrder,
          dimensions: [],
        };
      }
      grouped[item.categoryId].dimensions.push({
        dimensionId: item.dimensionId,
        dimensionSortOrder:item.dimensionSortOrder,
        dimensionName: item.dimensionName,
        dimensionMeasure: item.dimensionMeasure,
        dimensionIndicationContent: item.dimensionIndicationContent,
        averageScore: item.averageScore,
      });
    }

    //  Sort dimensions by dimensionId or any field you prefer
    for (const category of Object.values(grouped)) {
      category.dimensions.sort((a, b) => {
        // Sort by dimensionId as ObjectId string or numeric field, adjust if needed
        if (a.dimensionSortOrder < b.dimensionSortOrder) return -1;
        if (a.dimensionSortOrder > b.dimensionSortOrder) return 1;
        return 0;
      });
    }

    // Final sorted categories by sortOrder
    const categories = Object.values(grouped).sort(
      (a, b) => a.sortOrder - b.sortOrder
    );

    return {
      categories,
      totalDimensions: userResponses.length,
    };



  }
  async getQuestionScoreCardData(teamAssessment: any): Promise<any> {
    // 1. Get all completed user assessments for the team assessment
    const completedUserAssessments = await this.userAssessmentModel.find(
      {
        teamAssessmentId: teamAssessment._id,
        status: UserAssessmentStatus.COMPLETED,
        isDeleted: false,
      },
      { _id: 1, userId: 1 }
    );

    if (!completedUserAssessments.length) {
      return { categories: [], totalQuestions: 0 };
    }

    const userAssessmentIds = completedUserAssessments.map(ua => ua._id);

    const userResponses = await this.userAssessmentResponseModel.aggregate([
      {
        $match: {
          userAssessmentId: { $in: userAssessmentIds },
          isDeleted: false,
        }
      },
      {
        $lookup: {
          from: 'assessment_questions',
          localField: 'questionId',
          foreignField: '_id',
          as: 'questionDetail'
        }
      },
      {$sort:{'questionDetail.questionSortOrder': 1 }},
      {
        $unwind: {
          path: '$questionDetail',
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $project: {
          userId: 1,
          userAssessmentId: 1,
          questionId: 1,
          answerId: 1,
          score: 1,
          assessmentId: 1,
          categoryId: 1,
          dimensionId: 1,
          questionDetail: {
            _id: '$questionDetail._id',
            question: '$questionDetail.question',
            answerOptions: '$questionDetail.answerOptions',
            isReverseScoring: '$questionDetail.isReverseScoring'
          }
        }
      }
      ,
      // Group by questionId and answerId to count how many users selected each answer option for each question
      {
        $group: {
          _id: {
            questionId: '$questionId',
            answerId: '$answerId',
            dimensionId: '$dimensionId',
          },
          count: { $sum: 1 },
          questionText: { $first: '$questionDetail.question' },
          isReverseScoring: { $first: '$questionDetail.isReverseScoring' },
          answerOptions: { $first: '$questionDetail.answerOptions' },
          categoryId: { $first: '$categoryId' },
          dimensionId: { $first: '$dimensionId' },
        }
      },
      // // Group by question to collect all answer options and their counts
      {
        $group: {
          _id: {
            questionId: '$_id.questionId',
            dimensionId: '$_id.dimensionId',
            questionText: '$questionText',
            isReverseScoring: '$isReverseScoring',
            answerOptions: '$answerOptions',
            categoryId: '$categoryId',
          },
          answers: {
            $push: {
              answerId: '$_id.answerId',
              count: '$count'
            }
          },
          totalResponses: { $sum: '$count' }
        }
      },
      // Project the final structure with count and percentage for each answer option
      {
        $project: {
          questionId: '$_id.questionId',
          dimensionId: '$_id.dimensionId',
          questionText: '$_id.questionText',
          isReverseScoring: '$_id.isReverseScoring',
          answerOptions: {
            $map: {
              input: '$_id.answerOptions',
              as: 'option',
              in: {
                $mergeObjects: [
                  '$$option',
                  {
                    count: {
                      $let: {
                        vars: {
                          found: {
                            $arrayElemAt: [
                              {
                                $filter: {
                                  input: '$answers',
                                  as: 'ans',
                                  cond: { $eq: ['$$ans.answerId', '$$option._id'] }
                                }
                              },
                              0
                            ]
                          }
                        },
                        in: { $ifNull: ['$$found.count', 0] }
                      }
                    },
                    percentage: {
                      $let: {
                        vars: {
                          found: {
                            $arrayElemAt: [
                              {
                                $filter: {
                                  input: '$answers',
                                  as: 'ans',
                                  cond: { $eq: ['$$ans.answerId', '$$option._id'] }
                                }
                              },
                              0
                            ]
                          }
                        },
                        in: {
                          $cond: [
                            { $eq: ['$totalResponses', 0] },
                            0,
                            {
                              $multiply: [
                                { $divide: [{ $ifNull: ['$$found.count', 0] }, '$totalResponses'] },
                                100
                              ]
                            }
                          ]
                        }
                      }
                    }
                  }
                ]
              }
            }
          },
          categoryId: '$_id.categoryId',
          totalResponses: 1,
          _id: 0
        }
      },
      // Group by dimensionId to group questions under each dimension
      {
        $group: {
          _id: '$dimensionId',
          questions: {
            $push: {
              questionId: '$questionId',
              questionText: '$questionText',
              isReverseScoring: '$isReverseScoring',
              answerOptions: '$answerOptions',
              categoryId: '$categoryId',
              totalResponses: '$totalResponses'
            }
          }
        }
      },
      {
        $project: {
          dimensionId: '$_id',
          questions: 1,
          _id: 0
        }
      }
    ]);


    return userResponses;
  }
  async getOtherUserAverageScoreByDimension(teamAssessment: any): Promise<any> {
    // 1. Get all userIds of current team members for this teamAssessment
    const teamAssessmentData = await this.userAssessmentModel.find({
      teamAssessmentId: teamAssessment._id,
      isDeleted: false,
      isActive: true,
    }, { projection: { _id: 1 } })
    const currentAssessmentIds = teamAssessmentData.map(m => m._id);

    // 2. Find all user assessments for the same assessmentId, attemptNumber 1, not in team members
    const externalUserAssessments = await this.userAssessmentModel.find({
      assessmentId: teamAssessment.assessmentId,
      _id:{$nin:currentAssessmentIds},
      attemptNumber: 1,
      status: UserAssessmentStatus.COMPLETED,
      isDeleted: false,
    }, { _id: 1 });

    const externalUserAssessmentIds = externalUserAssessments.map(ua => ua._id);
    if (!externalUserAssessmentIds.length) {
      return { dimensions: [] };
    }

    // 3. Aggregate responses, group by dimensionId, get average score
    const dimensionScores = await this.userAssessmentResponseModel.aggregate([
      {
        $match: {
          userAssessmentId: { $in: externalUserAssessmentIds },
          isDeleted: false,
        }
      },
      {
        $group: {
          _id: '$dimensionId',
          averageScore: { $avg: '$score' },
        }
      },
      {
        $lookup: {
          from: 'assessment_dimensions',
          localField: '_id',
          foreignField: '_id',
          as: 'dimension',
        }
      },
      { $unwind: { path: '$dimension', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          dimensionId: '$_id',
          averageScore: { $round: ['$averageScore', 2] },
          _id: 0,
        }
      },
      { $sort: { dimensionName: 1 } }
    ]);
    return {
      dimensions: dimensionScores,
    };
  }

  async mergeCategoryAndQuestionData(categoryScoreCardData, questionScoreCardData, otherUserScoreByDimension): Promise<any> {
    // Convert questionScoreCardData to a map for quick lookup
    const questionMap = new Map();
    questionScoreCardData?.forEach(entry => {
      questionMap.set(entry.dimensionId.toString(), entry.questions);
    });

    // Convert otherUserScoreByDimension to a map for quick lookup
    const otherScoreMap = new Map();
    if (otherUserScoreByDimension && Array.isArray(otherUserScoreByDimension.dimensions)) {
      otherUserScoreByDimension.dimensions?.forEach(dim => {
        otherScoreMap.set(dim.dimensionId?.toString(), dim.averageScore);
      });
    }

    // Iterate through categories and dimensions to merge questions and other users' average score
    categoryScoreCardData?.categories?.forEach(category => {
      category.dimensions?.forEach(dimension => {
        const questions = questionMap.get(dimension?.dimensionId?.toString());
        if (questions) {
          dimension.questions = questions; // Add questions to the dimension
        }
        // Add other users' average score if available
        const otherAvg = otherScoreMap.get(dimension?.dimensionId?.toString());
        if (typeof otherAvg === 'number') {
          dimension.otherAverageScore = otherAvg;
        } else {
          dimension.otherAverageScore = null;
        }
      });
    });

    return categoryScoreCardData; // now updated with questions and other users' average score inside dimensions
  }

  async getWellnessMatrix(teamAssessment: any): Promise<any> {
    const wellnessQuestions = [
      { key: 'morale', text: 'I am miserable.' },
      { key: 'health_status', text: 'In general, I am in excellent health.' },
      { key: 'respect_&_inclusion', text: 'I am treated with respect at work.' },
      { key: 'burnout', text: 'I am frequently overwhelmed by near crippling stress.' },
      { key: 'turnover_intention', text: 'I intend to stay with my current employer.' },
    ];

    // 1. Find question IDs for these texts
    const questions = await this.assessmentQuestionModel.find({
      assessmentId: teamAssessment.assessmentId,
      isDeleted: false,
      $or: wellnessQuestions.map(q => ({ 'question.en': q.text }))
    });
    const questionIdMap = {};
    questions.forEach(q => {
      const found = wellnessQuestions.find(wq => wq.text === q.question.en);
      if (found) questionIdMap[found.key] = q._id;
    });

    // 2. Team user assessments
    const completedUserAssessments = await this.userAssessmentModel.find({
      teamAssessmentId: teamAssessment._id,
      status: UserAssessmentStatus.COMPLETED,
      isDeleted: false,
    }, { _id: 1 });
    const userAssessmentIds = completedUserAssessments.map(ua => ua._id);

    // 3. Team scores
    const teamScores = await this.userAssessmentResponseModel.aggregate([
      {
        $match: {
          userAssessmentId: { $in: userAssessmentIds },
          questionId: { $in: Object.values(questionIdMap) },
          isDeleted: false,
        }
      },
      {
        $group: {
          _id: '$questionId',
          avgScore: { $avg: '$score' },
          count: { $sum: 1 }
        }
      }
    ]);
    const teamScoreMap = {};
    teamScores.forEach(s => {
      // const key = Object.keys(questionIdMap).find(k => String(questionIdMap[k]) === String(s._id));
      const key = Object.entries(questionIdMap).find(([_, v]) => String(v) === String(s._id))?.[0];
      if (key) teamScoreMap[key] = { avgScore: Math.round(s.avgScore), count: s.count };
    });

    // 4. Other user assessments
    const otherUserAssessments = await this.userAssessmentModel.find({
      assessmentId: teamAssessment.assessmentId,
      _id: { $nin: userAssessmentIds },
      status: UserAssessmentStatus.COMPLETED,
      isDeleted: false,
      attemptNumber: 1
    }, { _id: 1 });
    const otherUserAssessmentIds = otherUserAssessments.map(ua => ua._id);

    // 5. Other scores
    let otherScoreMap = {};
    if (otherUserAssessmentIds.length > 0) {
      const otherScores = await this.userAssessmentResponseModel.aggregate([
        {
          $match: {
            userAssessmentId: { $in: otherUserAssessmentIds },
            questionId: { $in: Object.values(questionIdMap) },
            isDeleted: false,
          }
        },
        {
          $group: {
            _id: '$questionId',
            avgScore: { $avg: '$score' },
            count: { $sum: 1 }
          }
        }
      ]);
      otherScores.forEach(s => {
        const key = Object.keys(questionIdMap).find(k => String(questionIdMap[k]) === String(s._id));
        if (key) otherScoreMap[key] = { avgScore: Math.round(s.avgScore), count: s.count };
      });
    }

    // 6. Return result
    return {
      kpi: {
        groupMemberCount: userAssessmentIds.length,
        otherMemberCount: otherUserAssessmentIds.length
      },
      questions: wellnessQuestions.map(q => ({
        key: q.key,
        question: q.text,
        team: teamScoreMap[q.key] || { avgScore: null, count: 0 },
        others: otherScoreMap[q.key] || { avgScore: null, count: 0 }
      }))
    };
  }

  async generateAggregateReportManually(dto: AggregateReportDetailDto, loginUser: ILoginUserData): Promise<any> {
    const { teamAssessmentId } = dto;
   try {
      const now = new Date();
      const teamAssessments = await this.teamAssessmentModel.aggregate([
      {
        $match: {
        isDeleted: false,
        endDate: { $lt: now },
        _id: new Types.ObjectId(teamAssessmentId)
        }
      },
      {
        $lookup: {
        from: 'teams',
        localField: 'teamId',
        foreignField: '_id',
        as: 'team'
        }
      },
      {
        $unwind: {
        path: '$team',
        preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
        from: 'organizations',
        localField: 'team.orgId',
        foreignField: '_id',
        as: 'organization'
        }
      },
      {
        $unwind: {
        path: '$organization',
        preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
        from: 'assessments',
        localField: 'assessmentId',
        foreignField: '_id',
        as: 'assessment'
        }
      },
      {
        $unwind: {
        path: '$assessment',
        preserveNullAndEmptyArrays: true
        }
      },
      {
        $addFields: {
        teamName: '$team.name',
        orgName: '$organization.name',
        assessmentName: '$assessment.title'
        }
      }
      ]);
      if (!teamAssessments.length) {
        return true;
      }

      // Loop through all team assessments and generate PDF for each
      let responseData: any = []
      // Get company detail and skip logo
      const companyDetail = await this.companyModel.findOne({ isDeleted: false }).lean();
      for (const teamAssessment of teamAssessments) {
        const  teamDetail = {teamName:teamAssessment.teamName, orgName:teamAssessment.orgName}
        const  assessmentDetail = {assessmentName:teamAssessment?.assessmentName}
        const [categoryScoreCardData, questionScoreCardData, otherUserScoreByDimension, wellnessMatrixData] = await Promise.all([
          this.getCategoryScoreCardData(teamAssessment),
          this.getQuestionScoreCardData(teamAssessment),
          this.getOtherUserAverageScoreByDimension(teamAssessment),
          this.getWellnessMatrix(teamAssessment)
        ]);
        const mergedData = await this.mergeCategoryAndQuestionData(categoryScoreCardData, questionScoreCardData, otherUserScoreByDimension);
       
        let pdfData = {
          companyDetail:{
            companyName:companyDetail?.companyName,
            address:companyDetail?.address,
            primaryContact:companyDetail?.primaryContact,
            companyLogo: (companyDetail?.pdfConfig as { companyLogo?: string })?.companyLogo,
            pdfConfig:companyDetail?.pdfConfig
          },
          teamDetail,
          assessmentDetail,
          wellnessMatrixData,
          categoryData: mergedData?.categories,
          reportType: ReportType.GROUP
        }
        // Call your PDF generation function here
        const reportData = await this.pdfService.generatePdf(pdfData);
        if(reportData?.reportUrlKey && reportData?.reportUrlKey!=""){
            //update the TeamAssessment table with report Url
            await this.teamAssessmentModel.findOneAndUpdate(
              {_id:teamAssessment._id},
              {$set:{reportUrl:reportData.reportUrlKey, reportGeneratedAt:new Date()}},{new:true}
            )
        }

        responseData.push(reportData);
      }

      return responseData;
    } catch (error) {
      this.logger.error(LogMessages.REPORT_SERVICE.CREATE_AGGREGATE_REPORT_CRON_FAILURE, error);
      throw error;
    }
  }
  async generateIndividualReportManually(indvReportDto: IndividualReportDetailDto, loginUser: ILoginUserData): Promise<any> {
    const { userAssessmentId } = indvReportDto;
    try {
      // Get user assessment details
      const userAssessment = await this.userAssessmentModel.aggregate([
        { $match: {
          _id: new Types.ObjectId(userAssessmentId),
          isDeleted: false,
          status: UserAssessmentStatus.COMPLETED
        }},
        {
          $lookup: {
            from: 'users',
            localField: 'userId',
            foreignField: '_id',
            as: 'userDetail'
          }
        },
        {
          $unwind: {
            path: '$userDetail',
            preserveNullAndEmptyArrays: true
          }
        },
        {
          $lookup: {
            from: 'assessments',
            localField: 'assessmentId',
            foreignField: '_id',
            as: 'assessmentDetail'
          }
        },
        {
          $unwind: {
            path: '$assessmentDetail',
            preserveNullAndEmptyArrays: true
          }
        },
        {
          $project: {
            _id: 1,
            userId: 1,
            assessmentId: 1,
            teamAssessmentId: 1,
            startedAt: 1,
            completedAt: 1,
            averageScore: 1,
            attemptNumber: 1,
            assessmentDetail: 1,
            firstName: '$userDetail.firstName',
            coachId: '$userDetail.coachId',
            lastName: '$userDetail.lastName',
            email: '$userDetail.email',
            companyId: '$userDetail.companyId',
            roleNames: '$userDetail.roleNames',
          }
        }
      ]);
      const assessment = userAssessment[0];
      if (!assessment) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: 'User assessment not found or not completed.'
        });
      }
      // Prepare data for report generation
      const reportData = {
        userAssessmentId:userAssessmentId,
        assessmentId: assessment.assessmentId,
        userId: assessment.userId,
        companyId: assessment?.companyId?.toString(),
        firstName: assessment.firstName,
        lastName: assessment.lastName,
        assessmentName: assessment.assessmentDetail?.title,
        completedAt: assessment.completedAt,
      };

      // Determine which user context to use for report generation
      let userContext: ILoginUserData;
      if (String(loginUser._id) === String(reportData.userId)) {
        userContext = loginUser;
      } else {
        // Build user context from userDetail (assessment)
        userContext = {
          _id: assessment.userId,
          email: assessment.email,
          firstName: assessment.firstName,
          lastName: assessment.lastName,
          companyId: assessment.companyId,
          coachId: assessment.coachId,
          roleNames: assessment.roleNames,
          langCode: loginUser.langCode,
        } as ILoginUserData;
      }
      // Call generateReportofAssessment and return its result
      const reportResult = await this.assessmentService.generateReportofAssessment(reportData, userContext, true);
      if (reportResult) { 
       let update = await this.userAssessmentModel.findOneAndUpdate(
          {
            _id: new Types.ObjectId(userAssessmentId),
          },
          {
            $set: { reportUrl: reportResult?.reportDetail?.reportUrlKey },
          },
        );
        return reportResult?.reportDetail;
      }
       
      return true;
    } catch (error) {
      this.logger.error(LogMessages.REPORT_SERVICE.CREATE_AGGREGATE_REPORT_CRON_FAILURE, error);
      throw error;
    }
  }
  

  /***************Generate 360 Degree Assessment ***************/
  async generate360DegreeReport(
  data: any,
  loginUser: ILoginUserData,
  isManualGeneration: boolean = false,
  ): Promise<any> {
  try {
    // Get company detail and skip logo
    const {langCode} = loginUser
    const [userAssessmentData, respondentSummary, selfData, sharedData, selfOpenEnded, sharedOpenEnded,selfQuestionScore,sharedQuestionScore,scoreComparision,companyDetail] = await Promise.all([
      await this.userAssessmentModel.findOne({_id:new Types.ObjectId(data.userAssessmentId)}),
      this.getRespondentResponseSummary(data, loginUser),
      this.getSelfAssessmentData(data.userAssessmentId),
      this.getSharedAssessmentData(data.userAssessmentId),
      this.getSelfOpenEndedResponses(data.userAssessmentId),
      this.getSharedOpenEndedResponses(data.userAssessmentId),
      this.getSelfQuestionScore(data.userAssessmentId),
      this.getSharedQuestionScores(data.userAssessmentId),
      this.getScoreComparisionOverTime(data.userAssessmentId, loginUser),
      await this.companyModel.findOne({ isDeleted: false }).lean()
    ]);
    const senderDetail = respondentSummary?.[0]?.sentBy;
    const assessmentDetail = respondentSummary?.[0]?.assessment
    const expiresAt:any = userAssessmentData?.expiresAt;
    const day = moment(expiresAt).date();
    const monthYear = moment(expiresAt).format('MMM YYYY'); // e.g., "Sep 2025"

    // Helper for ordinal
    const ordinal = (d: number) => {
      if (d > 3 && d < 21) return 'th';
      switch (d % 10) {
        case 1: return 'st';
        case 2: return 'nd';
        case 3: return 'rd';
        default: return 'th';
      }
    };

    const completionDate = `${day}${ordinal(day)} ${monthYear}`;
    // const completionDate = expiresAt ? moment(expiresAt).format('DD MMM YYYY') : '';

    const respondentTypes = respondentSummary.map(r => r.respondentTypeName);
    if(!respondentTypes.length){
        // throw error message no respondent found for this report hence can't generate report
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.NO_RESPONDENT_TYPE_FOR_THIS_ASSESSMENT,
        });
   
    }
    if(!sharedData.length){
      // throw error message that no one has taken completed the assessment
       throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.NO_INVITEE_COMPLETED_ASSESSMENT,
        });
    }
 
    const { otherDimensions, leadershipDimensions, strengthData } = this.merge360Data(
      selfData,
      sharedData,
      respondentTypes
    );
     
  
    // Merge self + shared open-ended answers per question
    const combined = [...selfOpenEnded, ...sharedOpenEnded];
    const openEndedMap: Record<string, any> = {};
    for (const q of combined) {
      if (!openEndedMap[q.questionId]) {
        openEndedMap[q.questionId] = {
          questionId: q.questionId,
          questionText: q.questionText,
          answers: []
        };
      }
      // add all answers into the same bucket
      openEndedMap[q.questionId].answers.push(...q.answers);
    }
    const openEndedQuestions = Object.values(openEndedMap);

    // get Question List with Average rating and graph data
    let questionData = this.mergeSelfAndSharedQuestionScore(selfQuestionScore, sharedQuestionScore)


    let pdfData = {
       companyDetail: {
            companyName: companyDetail?.companyName,
            address: companyDetail?.address,
            primaryContact: companyDetail?.primaryContact,
            companyLogo: (companyDetail?.pdfConfig as { companyLogo?: string })?.companyLogo,
            pdfConfig: companyDetail?.pdfConfig,
      },
      sharedAssessmentDetail:{
        respondentSummary,
        otherDimensions,
        leadershipDimensions,
        strengthData,
        openEndedQuestions,
        senderDetail,
        assessmentDetail,
        questionData,
        scoreComparision,
        completionDate
      },
      reportType: ReportType.SHARED_360_DEGREE
    }
    const reportData = await this.pdfService.generatePdf(pdfData);
    console.log(scoreComparision.leadershipCompetency)
    if(reportData && reportData.reportUrlKey){
        // update the report Url in the userAssessmentTable
        const update = await this.userAssessmentModel.updateOne(
                { _id: data?.userAssessmentId },
                { $set: { reportUrl: reportData?.reportUrlKey } },
          );
          if(!update){
             this.logger.error(LogMessages.ASSESSMENT_SERVICE?.FAILED_TO_SAVE_GENERATED_REPORT);
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: ErrorMessages[langCode]?.FAILED_TO_SAVE_GENERATED_REPORT,
            });
          }
    }
    return reportData;
  } catch (error) {
    this.logger.error(LogMessages.ASSESSMENT_SERVICE.FAILED_TO_GENERATE_REPORT, error);
    throw error;
  }
  }
  private async getRespondentResponseSummary(data:any, loginUser:ILoginUserData){
    try{
      const {userAssessmentId} = data;
      const {langCode} = data;
      const respondentPipeline = [
      {
        $match: {
          userAssessmentId: new Types.ObjectId(userAssessmentId),
          isDeleted: false,
          isActive: true,
        },
      },
      // Lookup for sentBy user
      {
        $lookup: {
          from: "users",
          localField: "sentBy",
          foreignField: "_id",
          as: "sentByUser",
        },
      },
      { $unwind: { path: "$sentByUser", preserveNullAndEmptyArrays: true } },

      // Lookup for assessment
      {
        $lookup: {
          from: "assessments",
          localField: "assessmentId",
          foreignField: "_id",
          as: "assessmentData",
        },
      },
      { $unwind: { path: "$assessmentData", preserveNullAndEmptyArrays: true } },

      // Lookup respondent type
      {
        $lookup: {
          from: "respondent_types",
          localField: "respondentType",
          foreignField: "_id",
          as: "respondentTypeData",
        },
      },
      { $unwind: "$respondentTypeData" },

      // Now group
      {
        $group: {
          _id: "$respondentType",
          respondentTypeName: { $first: "$respondentTypeData.name" },
          sentBy: { $first: "$sentByUser" },
          assessment: { $first: "$assessmentData" },
          totalNominated: { $sum: 1 },
          totalCompleted: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
          },
        },
      },

      // Compute response rate
      {
        $project: {
          _id: 0,
          respondentTypeId: "$_id",
          respondentTypeName: 1,
          totalNominated: 1,
          totalCompleted: 1,
          responseRate: {
            $concat: [
              {
                $toString: {
                  $cond: [
                    { $eq: ["$totalNominated", 0] },
                    0,
                    {
                      $round: [
                        {
                          $multiply: [
                            { $divide: ["$totalCompleted", "$totalNominated"] },
                            100,
                          ],
                        },
                        0,
                      ],
                    },
                  ],
                },
              },
              "%",
            ],
          },
          sentBy: {
            _id: "$sentBy._id",
            firstName: "$sentBy.firstName",
            lastName: "$sentBy.lastName",
            email: "$sentBy.email",
          },
          assessment: {
            _id: "$assessment._id",
            title: "$assessment.title",
          },
        },
      },
    ];

    const result = await this.sharedAssessmentModel.aggregate(respondentPipeline);
     if(!result){
        this.logger.error(LogMessages.ASSESSMENT_SERVICE?.UNABLE_TO_FETCH_RESPONDENT_SUMMARY);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.UNABLE_TO_FETCH_RESPONDENT_SUMMARY,
        });
     }
    return result;
    }catch(err){
      this.logger.error(LogMessages.ASSESSMENT_SERVICE?.UNABLE_TO_FETCH_RESPONDENT_SUMMARY);
      throw err
    }
  }
  private async getSelfAssessmentData(userAssessmentId: string) { 
    try {
      const result = await this.userAssessmentModel.aggregate([
        // Match the specific self-assessment
        { 
          $match: { 
            _id: new Types.ObjectId(userAssessmentId), 
            status: UserAssessmentStatus.COMPLETED, 
            isDeleted: false 
          } 
        },

        // Lookup responses
        {
          $lookup: {
            from: 'user_assessment_responses',
            localField: '_id',
            foreignField: 'userAssessmentId',
            as: 'responses',
          },
        },
        { $unwind: '$responses' },
        { 
          $match: { 
            'responses.isDeleted': false, 
            'responses.isActive': true, 
            'responses.score': { $gt: 0 } 
          } 
        },

        // Lookup dimension details from assessment_categories
        {
          $lookup: {
            from: 'assessment_categories',
            let: { dimensionId: '$responses.dimensionId' },
            pipeline: [
              { $unwind: '$dimensions' },
              { 
                $match: { 
                  $expr: { $eq: ['$dimensions._id', '$$dimensionId'] } 
                } 
              },
              {
                $project: {
                  dimensionId: '$dimensions._id',
                  dimensionName: '$dimensions.name.en',
                  isLeadershipDimension: '$dimensions.isLeadershipDimension',
                  growthArea: '$dimensions.growthArea',
                  strengthArea: '$dimensions.strengthArea',
                  gapArea: '$dimensions.gapArea',
                  sortOrder: '$dimensions.sortOrder', //  Added sortOrder
                },
              },
            ],
            as: 'dimensionData',
          },
        },
        { $unwind: '$dimensionData' },

        // Group by dimensionName and calculate average Self score
        {
          $group: {
            _id: '$dimensionData.dimensionName',
            isLeadershipDimension: { $first: '$dimensionData.isLeadershipDimension' },
            Self: { $avg: '$responses.score' },
            growthArea: { $first: '$dimensionData.growthArea' },
            strengthArea: { $first: '$dimensionData.strengthArea' },
            gapArea: { $first: '$dimensionData.gapArea' },
            sortOrder: { $first: '$dimensionData.sortOrder' }, //  Include sortOrder in group
          },
        },

        // Sort by sortOrder (ascending)
        {
          $sort: { sortOrder: 1 } //  Sorting here
        },

        // Format output
        {
          $project: {
            _id: 0,
            dimensionName: '$_id',
            isLeadershipDimension: 1,
            Self: 1,
            growthArea: 1,
            strengthArea: 1,
            gapArea: 1,
            sortOrder: 1, // optional to keep or remove in final output
          },
        },
      ]);

      return result;
    } catch (err) {
      throw err;
    }
  }
  private async getSharedAssessmentData(userAssessmentId: string) { 
    try {
      const result = await this.sharedAssessmentModel.aggregate([
        // Match specific shared assessment
        { 
          $match: { 
            userAssessmentId: new Types.ObjectId(userAssessmentId), 
            isDeleted: false, 
            status: UserAssessmentStatus.COMPLETED 
          } 
        },

        // Lookup shared assessment responses
        {
          $lookup: {
            from: 'shared_assessment_responses',
            localField: '_id',
            foreignField: 'sharedAssessmentId',
            as: 'responses',
          },
        },
        { $unwind: '$responses' },
        { 
          $match: { 
            'responses.isDeleted': false, 
            'responses.isActive': true, 
            'responses.score': { $gt: 0 } 
          } 
        },

        // Lookup respondent type details
        {
          $lookup: {
            from: 'respondent_types',
            localField: 'respondentType',
            foreignField: '_id',
            as: 'respondentTypeData',
          },
        },
        { $unwind: '$respondentTypeData' },

        // Lookup dimension details from assessment_categories
        {
          $lookup: {
            from: 'assessment_categories',
            let: { dimensionId: '$responses.dimensionId' },
            pipeline: [
              { $unwind: '$dimensions' },
              { 
                $match: { 
                  $expr: { $eq: ['$dimensions._id', '$$dimensionId'] } 
                } 
              },
              {
                $project: {
                  dimensionId: '$dimensions._id',
                  dimensionName: '$dimensions.name.en',
                  isLeadershipDimension: '$dimensions.isLeadershipDimension',
                  growthArea: '$dimensions.growthArea',
                  strengthArea: '$dimensions.strengthArea',
                  gapArea: '$dimensions.gapArea',
                  sortOrder: '$dimensions.sortOrder', //  added sortOrder
                },
              },
            ],
            as: 'dimensionData',
          },
        },
        { $unwind: '$dimensionData' },

        // Group by dimension + respondent type to get average score
        {
          $group: {
            _id: {
              dimensionName: '$dimensionData.dimensionName',
              respondentType: '$respondentTypeData.name',
            },
            isLeadershipDimension: { $first: '$dimensionData.isLeadershipDimension' },
            avgScore: { $avg: '$responses.score' },
            growthArea: { $first: '$dimensionData.growthArea' },
            strengthArea: { $first: '$dimensionData.strengthArea' },
            gapArea: { $first: '$dimensionData.gapArea' },
            sortOrder: { $first: '$dimensionData.sortOrder' }, //  keep sortOrder
          },
        },

        // Group by dimension to push all respondent scores together
        {
          $group: {
            _id: '$_id.dimensionName',
            isLeadershipDimension: { $first: '$isLeadershipDimension' },
            growthArea: { $first: '$growthArea' },
            strengthArea: { $first: '$strengthArea' },
            gapArea: { $first: '$gapArea' },
            sortOrder: { $first: '$sortOrder' }, //  keep sortOrder at this level too
            scores: {
              $push: {
                respondentType: '$_id.respondentType',
                avgScore: '$avgScore',
              },
            },
          },
        },

        // Sort by sortOrder
        {
          $sort: { sortOrder: 1 } //  sorting stage
        },

        // Format output
        {
          $project: {
            _id: 0,
            dimensionName: '$_id',
            isLeadershipDimension: 1,
            growthArea: 1,
            strengthArea: 1,
            gapArea: 1,
            sortOrder: 1, 
            scores: 1,
          },
        },
      ]);

      return result;
    } catch (err) {
      throw err;
    }
  }
  private merge360Data(selfData: any[], sharedData: any[], respondentTypes: string[]) {
    const otherDimensions: any[] = [];
    const leadershipDimensions: any[] = [];
    const strengthData: any[] = [];

    // Helper function to safely build the combined row
    const buildRow = (
      dimName: string,
      selfScore: number | null,
      sharedScores: any[],
      isLeadershipDimension: boolean,
      strengthArea: string = '',
      growthArea: string = '',
      gapArea: string = ''
    ) => {
      const row: any = { dimensionName: dimName };

      // Add Self score if present
      row.Self = selfScore != null && selfScore > 0 ? +selfScore.toFixed(1) : null;

      let total = 0;
      let count = 0;

      if (row.Self != null) {
        total += row.Self;
        count++;
      }

      // Add respondent scores dynamically
      respondentTypes.forEach(type => {
        const scoreObj = sharedScores.find(s => s.respondentType === type);
        const score = scoreObj?.avgScore && scoreObj.avgScore > 0 ? scoreObj.avgScore : null;
        row[type] = score != null ? +score.toFixed(1) : null;

        if (score != null) {
          total += score;
          count++;
        }
      });

      // Calculate overall average
      row.OverallAvg = count > 0 ? +(total / count).toFixed(1) : null;

      // Push to strengthData with areas
      strengthData.push({
        ...row,
        strengthArea,
        growthArea,
        gapArea,
      });

      // Push to leadership or other dimensions (without areas)
      if (isLeadershipDimension) leadershipDimensions.push(row);
      else otherDimensions.push(row);
    };

    // Unified map for all dimensions
    const allDimensions = new Map<string, any>();

    // Add Self data first (if exists)
    selfData?.forEach(dim => {
      const key = dim.dimensionName?.trim() || dim._id;
      allDimensions.set(key, {
        dimensionName: dim.dimensionName || key,
        Self: dim.Self ?? null,
        isLeadershipDimension: !!dim.isLeadershipDimension,
        sharedScores: [],
        strengthArea: dim.strengthArea || '',
        growthArea: dim.growthArea || '',
        gapArea: dim.gapArea || ''
      });
    });

    // Merge Shared data
    sharedData?.forEach(dim => {
      const key = dim.dimensionName?.trim() || dim._id;
      const existing = allDimensions.get(key) || {
        dimensionName: dim.dimensionName || key,
        Self: null,
        isLeadershipDimension: !!dim.isLeadershipDimension,
        sharedScores: [],
        strengthArea: dim.strengthArea || '',
        growthArea: dim.growthArea || '',
        gapArea: dim.gapArea || ''
      };

      existing.sharedScores = dim.scores || [];
      existing.isLeadershipDimension = existing.isLeadershipDimension || !!dim.isLeadershipDimension;

      // Prefer Self areas if present, else take from Shared
      existing.strengthArea = existing.strengthArea || dim.strengthArea || '';
      existing.growthArea = existing.growthArea || dim.growthArea || '';
      existing.gapArea = existing.gapArea || dim.gapArea || '';

      allDimensions.set(key, existing);
    });

    // Build final arrays
    allDimensions.forEach(dim => {
      buildRow(
        dim.dimensionName,
        dim.Self,
        dim.sharedScores,
        dim.isLeadershipDimension,
        dim.strengthArea,
        dim.growthArea,
        dim.gapArea
      );
    });
    return { otherDimensions, leadershipDimensions, strengthData };
  }
  private async getSelfOpenEndedResponses(userAssessmentId: string) {
  try {
    const pipeline = [
      {
        $match: {
          _id: new Types.ObjectId(userAssessmentId),
          status: UserAssessmentStatus.COMPLETED,
          isDeleted: false
        }
      },
      {
        $lookup: {
          from: "user_assessment_responses",
          localField: "_id",
          foreignField: "userAssessmentId",
          as: "responses"
        }
      },
      { $unwind: "$responses" },
      {
        $match: {
          "responses.isDeleted": false,
          "responses.isActive": true,
          "responses.answer": { $exists: true, $ne: "" } // only text answers
        }
      },
      {
        $lookup: {
          from: "assessment_questions",
          localField: "responses.questionId",
          foreignField: "_id",
          as: "questionData"
        }
      },
      { $unwind: "$questionData" },
      {
        $group: {
          _id: "$responses.questionId",
          questionText: { $first: "$questionData.question.en" },
          answers: {
            $push: {
              respondentType: "Self",
              answer: "$responses.answer"
            }
          }
        }
      },
      {
        $project: {
          _id: 0,
          questionId: "$_id",
          questionText: 1,
          answers: 1
        }
      }
    ];

    return await this.userAssessmentModel.aggregate(pipeline);
  } catch (err) {
    this.logger.error("FAILED_TO_FETCH_SELF_OPEN_ENDED", err);
    throw err;
  }
  }
  private async getSharedOpenEndedResponses(userAssessmentId: string) {
    try {
      const pipeline = [
        {
          $match: {
            userAssessmentId: new Types.ObjectId(userAssessmentId),
            isDeleted: false,
            status: "completed"
          }
        },
        {
          $lookup: {
            from: "shared_assessment_responses",
            localField: "_id",
            foreignField: "sharedAssessmentId",
            as: "responses"
          }
        },
        { $unwind: "$responses" },
        {
          $match: {
            "responses.isDeleted": false,
            "responses.isActive": true,
            "responses.answer": { $exists: true, $ne: "" }
          }
        },
        {
          $lookup: {
            from: "respondent_types",
            localField: "respondentType",
            foreignField: "_id",
            as: "respondentTypeData"
          }
        },
        { $unwind: "$respondentTypeData" },
        {
          $lookup: {
            from: "assessment_questions",
            localField: "responses.questionId",
            foreignField: "_id",
            as: "questionData"
          }
        },
        { $unwind: "$questionData" },
        {
          $group: {
            _id: "$responses.questionId",
            questionText: { $first: "$questionData.question.en" },
            answers: {
              $push: {
                respondentType: "$respondentTypeData.name",
                answer: "$responses.answer"
              }
            }
          }
        },
        {
          $project: {
            _id: 0,
            questionId: "$_id",
            questionText: 1,
            answers: 1
          }
        }
      ];

      return await this.sharedAssessmentModel.aggregate(pipeline);
    } catch (err) {
      this.logger.error("FAILED_TO_FETCH_SHARED_OPEN_ENDED", err);
      throw err;
    }
  }  
  private async getSelfQuestionScore(userAssessmentId: string) {
    try {
      const pipeline: PipelineStage[] = [
        {
          $match: {
            userAssessmentId: new Types.ObjectId(userAssessmentId),
            isDeleted: false,
            score: { $ne: null },
          },
        },
        {
          $lookup: {
            from: 'assessment_questions',
            localField: 'questionId',
            foreignField: '_id',
            as: 'question',
          },
        },
        { $unwind: '$question' },
        {
          $lookup: {
            from: 'assessment_categories',
            localField: 'categoryId',
            foreignField: '_id',
            as: 'category',
          },
        },
        { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
        //  Unwind the dimensions array to find matching dimensionId
        { $unwind: { path: '$category.dimensions', preserveNullAndEmptyArrays: true } },
        {
          $match: {
            $expr: {
              $eq: ['$category.dimensions._id', '$dimensionId'], // match the right dimension
            },
          },
        },
        {
          $group: {
            _id: '$questionId',
            questionText: { $first: '$question.question.en' },
            dimensionId: { $first: '$dimensionId' },
            dimensionName: { $first: '$category.dimensions.name.en' }, //  fetch dimension name
            dimensionSortOrder: { $first: '$category.dimensions.sortOrder' }, // include sortOrder
            categoryId: { $first: '$categoryId' },
            categoryName: { $first: '$category.category.en' }, //  optional - include category name too
            responses: {
              $push: {
                respondentName: 'Self',
                score: '$score',
              },
            },
            highScore: { $max: '$score' },
            lowScore: { $min: '$score' },
            averageScore: { $avg: '$score' },
          },
        },
        {
          $project: {
            _id: 0,
            questionId: '$_id',
            questionText: 1,
            categoryId: 1,
            categoryName: 1,
            dimensionId: 1,
            dimensionSortOrder: 1, 
            dimensionName: 1,
            respondentTypes: [
              {
                respondentType: 'Self',
                highScore: '$highScore',
                lowScore: '$lowScore',
                averageScore: { $round: ['$averageScore', 2] },
                responses: '$responses',
              },
            ],
          },
        },
       // Sort by dimension first, then question order
      { $sort: { 'dimensionSortOrder': 1, 'questionSortOrder': 1 } }
      ];

      const result = await this.userAssessmentResponseModel.aggregate(pipeline);
      return result;
    } catch (err) {
      this.logger.error('FAILED_TO_FETCH_SELF_QUESTION_SCORE', err);
      throw err;
    }
  }
  private async getSharedQuestionScores(userAssessmentId: string) {
  try {
    const pipeline: PipelineStage[] = [
      { $match: { isDeleted: false, score: { $exists: true, $ne: null } } },
      {
        $lookup: {
          from: 'shared_assessments',
          localField: 'sharedAssessmentId',
          foreignField: '_id',
          as: 'sharedAssessment',
        },
      },
      { $unwind: '$sharedAssessment' },
      {
        $match: {
          'sharedAssessment.userAssessmentId': new Types.ObjectId(userAssessmentId),
          'sharedAssessment.status': 'completed',
          'sharedAssessment.isDeleted': false,
        },
      },
      {
        $lookup: {
          from: 'respondent_types',
          localField: 'sharedAssessment.respondentType',
          foreignField: '_id',
          as: 'respondentType',
        },
      },
      { $unwind: '$respondentType' },
      {
        $lookup: {
          from: 'assessment_questions',
          localField: 'questionId',
          foreignField: '_id',
          as: 'question',
        },
      },
      { $unwind: '$question' },
      //  Lookup category to get dimension info
      {
        $lookup: {
          from: 'assessment_categories',
          localField: 'question.categoryId',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      { $unwind: { path: '$category.dimensions', preserveNullAndEmptyArrays: true } },
      {
        $match: {
          $expr: { $eq: ['$category.dimensions._id', '$question.dimensionId'] },
        },
      },
      {
        $group: {
          _id: {
            questionId: '$questionId',
            questionSortOrder: '$question.questionSortOrder',
            questionText: '$question.question.en',
            respondentType: '$respondentType.name',
            dimensionName: '$category.dimensions.name.en', //  dimension name
            dimensionSortOrder: '$category.dimensions.sortOrder',
            isLeadershipDimension: '$category.dimensions.isLeadershipDimension', // optional
          },
          responses: { $push: { respondentName: '$sharedAssessment.respondentName', score: '$score' } },
          highScore: { $max: '$score' },
          lowScore: { $min: '$score' },
          averageScore: { $avg: '$score' },
        },
      },
      {
        $group: {
          _id: { questionId: '$_id.questionId', 
            questionSortOrder: '$_id.questionSortOrder', 
            questionText: '$_id.questionText',
            dimensionName: '$_id.dimensionName',
            isLeadershipDimension: '$_id.isLeadershipDimension',
             dimensionSortOrder: '$_id.dimensionSortOrder', 
           },
          respondentTypes: {
            $push: {
              respondentType: '$_id.respondentType',
              highScore: '$highScore',
              lowScore: '$lowScore',
              averageScore: { $round: ['$averageScore', 2] },
              responses: '$responses',
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          questionText: '$_id.questionText',
          dimensionName: '$_id.dimensionName', //  include in output
          dimensionSortOrder: '$_id.dimensionSortOrder', 
          isLeadershipDimension: '$_id.isLeadershipDimension', // optional
          respondentTypes: 1,
        },
      },
      // Sort by dimension first, then question order
      { $sort: { 'dimensionSortOrder': 1, '_id.questionSortOrder': 1 } },
    ];

    return await this.sharedAssessmentResponseModel.aggregate(pipeline);
  } catch (err) {
    this.logger.error('FAILED_TO_FETCH_SHARED_QUESTION_SCORES', err);
    throw err;
  }
  }

  private mergeSelfAndSharedQuestionScore(
    selfQuestionScore: QuestionItem[],
    sharedQuestionScore: QuestionItem[]
  ) {
    // Grouped by dimensionName
    const dimensionMap = new Map<string, { dimensionName: string; isLeadershipDimension?: boolean; dimensionSortOrder?: number; questions: QuestionItem[] }>();

    // Helper to add questions to the map
    const addQuestions = (questions: QuestionItem[]) => {
      for (const q of questions) {
        const dimKey = q.dimensionName || 'Unknown';
        const existingDim = dimensionMap.get(dimKey);

        if (!existingDim) {
          // Create new dimension entry
          dimensionMap.set(dimKey, {
            dimensionName: dimKey,
            isLeadershipDimension: q.isLeadershipDimension,
            dimensionSortOrder: q.dimensionSortOrder ?? 9999, // fallback if sortOrder is undefined
            questions: [{ ...q }],
          });
        } else {
          // Merge into existing dimension
          const questionIndex = existingDim.questions.findIndex(ques => ques.questionText === q.questionText);
          if (questionIndex !== -1) {
            // Append respondentTypes if question exists
            existingDim.questions[questionIndex].respondentTypes.push(...q.respondentTypes);
          } else {
            // Add new question to dimension
            existingDim.questions.push({ ...q });
          }
        }
      }
    };

    // Add shared and self questions
    addQuestions(sharedQuestionScore);
    addQuestions(selfQuestionScore);

    // Convert Map to array
    const mergedArray = Array.from(dimensionMap.values());

    // Sort dimensions by sortOrder
    mergedArray.sort((a, b) => (a.dimensionSortOrder ?? 9999) - (b.dimensionSortOrder ?? 9999));

    // Sort questions alphabetically (or by their own sortOrder if needed)
    mergedArray.forEach(dim => {
      dim.questions.sort((a, b) => (a.dimensionSortOrder ?? 9999) - (b.dimensionSortOrder ?? 9999));
    });

    return mergedArray;
  }


  private async getScoreComparisionOverTime(userAssessmentId: string, loginUser:ILoginUserData) {
  try {
    const {langCode}=loginUser;
    const userAssessment = await this.userAssessmentModel.findById(userAssessmentId).lean();
    if (!userAssessment) {
        this.logger.error(LogMessages.ASSESSMENT_SERVICE?.USER_ASSESSMENT_DOESNOT_EXIST);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.USER_ASSESSMENT_DOESNOT_EXIST,
        });
    }

    const { userId, assessmentId } = userAssessment;

    //  Step 1: Get all attempts
    const allAttempts = await this.userAssessmentModel
      .find({ userId, assessmentId, is360DegreeAssessment: true, isDeleted: false })
      .sort({ attemptNumber: 1 })
      .lean();
    if (!allAttempts.length) throw new Error('No attempts found');

    //  Step 2: Pick attempt IDs to compare
    let attemptIds: any[] = [];
    if (allAttempts.length === 1) {
      attemptIds = [allAttempts[0]._id];
    } else if (allAttempts.length === 2) {
      attemptIds = [allAttempts[0]._id, allAttempts[1]._id];
    } else {
      attemptIds = [
        allAttempts[0]._id,
        allAttempts[allAttempts.length - 2]._id,
        allAttempts[allAttempts.length - 1]._id,
      ];
    }

    // Step 3: Map attempt IDs to formatted dates
    const attemptDatesMap: Record<string, string> = {};
    allAttempts.forEach(a => {
      attemptDatesMap[a._id.toString()] = a.createdAt
        ? new Date(a.createdAt).toLocaleString('en-US', { month: 'short', year: 'numeric' })
        : '';
    });

    //  Step 4: Aggregate scores
    const pipeline:any = [
      {
        $match: {
          userAssessmentId: { $in: attemptIds.map(id => new Types.ObjectId(id)) },
          status: UserAssessmentStatus.COMPLETED,
          isDeleted: false,
        },
      },
      {
        $lookup: {
          from: 'shared_assessment_responses',
          localField: '_id',
          foreignField: 'sharedAssessmentId',
          as: 'responses',
        },
      },
      { $unwind: '$responses' },
      { $match: { 'responses.score': { $exists: true, $ne: 0 } } },
      {
        $group: {
          _id: { userAssessmentId: '$userAssessmentId', dimensionId: '$responses.dimensionId' },
          avgScore: { $avg: '$responses.score' },
        },
      },
      {
        $lookup: {
          from: 'assessment_categories',
          pipeline: [
            { $unwind: '$dimensions' },
            {
              $project: {
                _id: '$dimensions._id',
                name: '$dimensions.name',
                isLeadershipDimension: '$dimensions.isLeadershipDimension',
                sortOrder: '$dimensions.sortOrder', //  bring sortOrder here
              },
            },
          ],
          as: 'dimensionInfo',
        },
      },
      { $unwind: '$dimensionInfo' },
      { $match: { $expr: { $eq: ['$_id.dimensionId', '$dimensionInfo._id'] } } },
      {
        $project: {
          userAssessmentId: '$_id.userAssessmentId',
          avgScore: { $round: ['$avgScore', 2] },
          dimensionName: '$dimensionInfo.name',
          isLeadershipDimension: '$dimensionInfo.isLeadershipDimension',
          sortOrder: '$dimensionInfo.sortOrder', //  include in projection
        },
      },
      {
        $sort: { sortOrder: 1 } //  sort here in aggregation itself
      }
    ];

    const results = await this.sharedAssessmentModel.aggregate(pipeline);

    //  Step 5: Build chart structure
    const coreCompetency: any[] = [];
    const leadershipCompetency: any[] = [];

    const attemptLabels: string[] =
      attemptIds.length === 1
        ? ['Current']
        : attemptIds.length === 2
        ? ['First', 'Current']
        : ['First', 'Last', 'Current'];

    const buildHeader = () => {
      const header: any[] = ['Core Competency'];
      attemptLabels.forEach((label, index) => {
        const attemptId = attemptIds[index].toString();
        header.push(`${label} (${attemptDatesMap[attemptId]})`);
        header.push({ role: 'annotation' });
      });
      return header;
    };

    const coreHeader = buildHeader();
    const leadershipHeader = ['Leadership Competency', ...coreHeader.slice(1)];

    coreCompetency.push(coreHeader);
    leadershipCompetency.push(leadershipHeader);

    //  Step 6: Group results by dimension & keep sortOrder
    interface DimensionItem {
      [attemptId: string]: number | boolean;
      isLeadershipDimension: boolean;
      sortOrder: number;
    }

    const dimensionMap: Record<string, DimensionItem> = {};
    const dimensionOrder: { name: string; sortOrder: number }[] = [];

    for (const item of results) {
      const dimKey = item.dimensionName.en;
      if (!dimensionMap[dimKey]) {
        dimensionMap[dimKey] = {
          isLeadershipDimension: item.isLeadershipDimension ?? false,
          sortOrder: item.sortOrder ?? 0,
        } as DimensionItem;
        dimensionOrder.push({ name: dimKey, sortOrder: item.sortOrder ?? 0 });
      }
      dimensionMap[dimKey][item.userAssessmentId.toString()] = item.avgScore;
    }

    //  Step 7: Sort dimension names by sortOrder before pushing rows
    dimensionOrder.sort((a, b) => a.sortOrder - b.sortOrder);

    for (const { name: dimName } of dimensionOrder) {
      const row: any[] = [dimName];
      attemptLabels.forEach((_, index) => {
        const attemptId = attemptIds[index].toString();
        const score = dimensionMap[dimName][attemptId] ?? 0;
        row.push(score);
        row.push(score.toString());
      });

      if (dimensionMap[dimName].isLeadershipDimension) leadershipCompetency.push(row);
      else coreCompetency.push(row);
    }

    return { coreCompetency, leadershipCompetency };
  } catch (err) {
    throw err;
  }
  }
}
