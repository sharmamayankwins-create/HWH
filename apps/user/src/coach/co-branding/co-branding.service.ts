import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import {
  AppLogger,
  ErrorMessages,
  ILoginUserData,
  LogMessages,
  Roles,
  S3Service,
  StatusCodeEnum,
} from '@app/common';
import { Model, Types } from 'mongoose';
import { CoBranding } from 'libs/common/src/db/schemas/co-branding.schema';
import { InjectModel } from '@nestjs/mongoose';
import { AddAndUpdateCoBrandingDto } from './dto/co-branding.dto';

@Injectable()
export class CoBrandingService {
    private readonly logger: AppLogger;
  constructor(
    private readonly s3Service: S3Service,
    private readonly loggerService: AppLogger,
    @InjectModel(CoBranding.name) private coBrandingModel: Model<CoBranding>,
  ) {this.logger = this.loggerService.withContext(CoBrandingService.name);}

  /**
   * Creates or updates co-branding information for the logged-in user.
   * @param addAndUpdateCoBrandingDto - The DTO containing branding details to be added or updated.
   * @param loginUser - Authenticated user object containing role, user ID, and company ID.
   * @returns An object containing the updated or newly created co-branding document and a boolean `isUpdate` flag.
   * @throws RpcException if the company name already exists for another user in the same company.
   */
  async addAndUpdateBranding(
    addAndUpdateCoBrandingDto: AddAndUpdateCoBrandingDto,
    loginUser: ILoginUserData,
  ): Promise<{ coBranding: CoBranding; isUpdate: boolean }> {
    try {
      const { langCode, _id, companyId } = loginUser;
      const companyName = addAndUpdateCoBrandingDto.companyName?.trim();

      // Check for duplicate company name for other users
      const duplicate = await this.coBrandingModel.findOne({
        companyName,
        companyId: new Types.ObjectId(companyId),
        userId: { $ne: new Types.ObjectId(_id) },
        isDeleted: false,
      });
      if (duplicate) {
        this.logger.log(LogMessages.CO_BRANDING.CO_BRAND_NAME_ALREADY_EXISTS);
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[langCode]?.CO_BRAND_NAME_ALREADY_EXISTS,
        });
      }


      // Find if entry exists
      const filter = {
        userId: new Types.ObjectId(_id),
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      };
      const existing = await this.coBrandingModel.findOne(filter);

      // Prepare update data
      const updateData: any = {
        ...addAndUpdateCoBrandingDto,
        companyName,
        userId: new Types.ObjectId(_id),
        companyId: new Types.ObjectId(companyId),
        isActive: true,
        isDeleted: false,
      };

      // if (base64Logo != null) {
      //   updateData.base64Logo = base64Logo;
      // }

      let coBranding;
      let isUpdate = false;

      if (existing) {
        // Update existing entry
        coBranding = await this.coBrandingModel.findByIdAndUpdate(
          existing._id,
          updateData,
          { new: true }
        );
        isUpdate = true;
      } else {
        // Create new entry
        coBranding = await this.coBrandingModel.create(updateData);
        isUpdate = false;
      }

      return { coBranding, isUpdate };
    } catch (error) {
      this.logger.error(LogMessages.CO_BRANDING.CO_BRANDING_OPERATION_FAILED, error);
      throw error;
    }
  }

  /**
   * Retrieves the co-branding information for the current user based on their role.
   * @param loginUser - Authenticated user object containing role and identification info.
   * @returns The matched co-branding document with presigned logo URL, or an empty object if not found or not permitted.
   */

  async getCoBranding(loginUser: ILoginUserData, isExternalRequest:boolean=false): Promise<CoBranding | {}> {
    try {
      const {  _id, companyId, roleNames, coachId } = loginUser;
      let matchCondition: any = {
        companyId: new Types.ObjectId(companyId),
        isDeleted: false,
      };

      if (roleNames?.includes(Roles.COACH)) {
        let userId = new Types.ObjectId(_id);
        matchCondition.userId = userId;
      } else if (roleNames?.includes(Roles.CLIENT)) {
        let userId = new Types.ObjectId(coachId);
        matchCondition.userId = userId;
        matchCondition.isEnabled = true;
      } else {
        return {};
      }

      // Find the co-branding document
      const coBranding = await this.coBrandingModel.findOne(matchCondition);
      if (!coBranding) {
        return {};
      }
      if (!isExternalRequest && coBranding?.logo && coBranding.logo !== '') {
        coBranding.logo = await this.s3Service.getPresignedUrl(coBranding.logo);
      }
      return coBranding;
    } catch (error) {
      this.logger.error(LogMessages?.CO_BRANDING.FAILED_TO_GET_CO_BRANDING);
      throw error;
    }
  }
}
