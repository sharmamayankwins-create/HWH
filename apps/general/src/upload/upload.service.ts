import { Injectable } from '@nestjs/common';
import {
  User,
  UserDocument,
  Company,
  CompanyDocument,
  CoBranding,
  CobrandingDocument,
  ILoginUserData,
  UploadType,
  S3Service,
  StatusCodeEnum,
  ErrorMessages,
  Common,
  AppLogger,
  LogMessages,
} from '@app/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RemoveMediaDto } from './dto/upload.dto';
import { RpcException } from '@nestjs/microservices';

@Injectable()
export class UploadService {
  private readonly logger: AppLogger;
  constructor(
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,

    @InjectModel(Company.name)
    private companyModel: Model<CompanyDocument>,

    @InjectModel(CoBranding.name)
    private cobrandingModel: Model<CobrandingDocument>,

    private readonly s3Service: S3Service,
    private readonly loggerService: AppLogger,
    ) {
        this.logger = this.loggerService.withContext(UploadService.name);
      }

  /**
   * Deletes media (profile image, company logo, or cobranding logo) from the database and S3.
   * @param removeMediaDto - DTO containing type of media to remove
   * @param loginUser - Authenticated user data
   * @returns Promise<boolean> - true if successful
   */
  async deleteMedia(
    removeMediaDto: RemoveMediaDto,
    loginUser: ILoginUserData,
  ): Promise<boolean> {
    try {
      const { type } = removeMediaDto;
      const { _id, companyId } = loginUser;

      // Map UploadType to model, match condition, and attribute to clear
      const typeMap = {
        [UploadType.PROFILE_IMAGE]: {
          model: this.userModel,
          match: { _id: new Types.ObjectId(_id) },
          attribute: { profileImageUrl: '' },
          keyField: 'profileImageUrl',
        },
        [UploadType.COMPANY_LOGO]: {
          model: this.companyModel,
          match: { _id: new Types.ObjectId(companyId) },
          attribute: { logo: '' },
          keyField: 'logo',
        },
        [UploadType.COBRANDING_LOGO]: {
          model: this.cobrandingModel,
          match: { userId: new Types.ObjectId(_id) },
          attribute: { logo: '' },
          keyField: 'logo',
        },
      };

      const config = typeMap[type];
      if (!config) {
        this.logger.log(LogMessages.UPLOAD_SERVICE.FAILED_TO_DELETE_MEDIA);
        throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[Common.DEFAULT_LANG]?.INVALID_MEDIA_TYPE,
        });
      }

      // Update the document to remove the media reference
       await config.model.findOneAndUpdate(
        config.match,
        { $set: config.attribute },
        { new: true },
      );

      return true;
    } catch (error) {
      this.logger.error(LogMessages.UPLOAD_SERVICE.FAILED_TO_DELETE_MEDIA, error);
      throw error;
    }
  }
}
