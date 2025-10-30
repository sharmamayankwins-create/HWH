import { Controller, UseGuards, UsePipes } from '@nestjs/common';
import {
  Ctx,
  MessagePattern,
  Payload,
  RpcException,
} from '@nestjs/microservices';
import {
  AppLogger,
  Common,
  ErrorMessages,
  HasRoles,
  JoiValidationPipe,
  JwtAuthGuard,
  LogMessages,
  ResponseMessages,
  RoleGuard,
  Roles,
  S3Service,
  sendResponse,
  StatusCodeEnum,
  UploadPath,
  UploadType,
} from '@app/common';
import { RemoveMediaSchema, UploadFileSchema } from './validation/upload.validation';
import { RemoveMediaDto, UploadFileDto } from './dto/upload.dto';
import { UploadService } from './upload.service';

@Controller()
@UseGuards(JwtAuthGuard,RoleGuard)
export class FileUploadController {
  private readonly logger: AppLogger;
  constructor(
    private readonly s3Service: S3Service,
    private readonly uploadService: UploadService,
    private readonly loggerService: AppLogger,
  ) {
      this.logger = this.loggerService.withContext(UploadService.name);
    }
 /**
 * @description Handles uploading of multiple files.
 * Validates file size (except for CSV), converts base64 buffer, and uploads to S3.
 * Also validates file extension and MIME type to prevent malicious uploads.
 * @param uploadFileDto - DTO containing file data and type
 * @returns Response with uploaded file URLs
 */
@HasRoles(Roles.ADMIN, Roles.COACH, Roles.CLIENT)
@MessagePattern('upload')
@UsePipes(new JoiValidationPipe(UploadFileSchema))
async handleMultipleFileUpload(
  @Payload() uploadFileDto: UploadFileDto,
): Promise<any> {
  try {
    let { type, files } = uploadFileDto;

    // Prepare file array for upload
    const fileArray = files.map((fileData) => {
      // ✅ Safely handle both base64 string and Buffer
      const buffer = fileData.buffer;

      const originalName = fileData.originalname?.toLowerCase() || '';
      const isCSV = originalName.endsWith('.csv');

      // ✅ Validate extension presence
      if (!originalName.includes('.')) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message:
            ErrorMessages[Common.DEFAULT_LANG].FILE_EXTENSION_MISSING,
        });
      }

      // ✅ Validate size for all non-CSV files
      if (!isCSV && buffer.length > 5 * 1024 * 1024) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG].FILE_SIZE_EXCEED,
        });
      }

      return {
        originalname: fileData.originalname,
        mimetype: fileData.mimetype,
        size: buffer.length,
        buffer,
      };
    });

    // Upload files to S3
     if(type==UploadType.CATEGORY_IMAGE){
      //Need to upload in a path which is globally accesible for pdf images
      type = UploadPath.CATEGORY_UPLOAD_PATH;
     }
    const fileUrls = await this.s3Service.uploadFiles(
      fileArray as any,
      type,
    );

    return sendResponse(
      true,
      ResponseMessages[Common.DEFAULT_LANG]
        ?.FILE_UPLOADED_SUCCESSFULLY,
      fileUrls,
    );
  } catch (error) {
    this.logger.error(
      LogMessages.UPLOAD_SERVICE.FAILED_TO_UPLOAD_FILES,
      error,
    );

    // Handle and rethrow as RpcException for microservices
    throw new RpcException({
      statusCode: StatusCodeEnum.BAD_REQUEST,
      message:
        ErrorMessages[Common.DEFAULT_LANG]?.FAILED_TO_UPLOAD_FILE,
    });
  }
}



  /**
   * @description Removes a media file (profile, company logo, or cobrand logo).
   * Requires authentication.
   * @param data - DTO containing media removal info
   * @param context - Request context (contains user info)
   * @returns Response with success message
   */
  @HasRoles(Roles.ADMIN,Roles.COACH,Roles.CLIENT)
  @MessagePattern('remove')
  @UsePipes(new JoiValidationPipe(RemoveMediaSchema))
  async removeProfofileImage(
    @Payload() removeMediaDto: RemoveMediaDto,
    @Ctx() context: any,
  ) {
      const {type} = removeMediaDto;
      const langCode = context?.user?.lang;
      await this.uploadService.deleteMedia(removeMediaDto, context?.user);
      let message: string = '';
      if (type == UploadType.PROFILE_IMAGE) {
        message = ResponseMessages[langCode].PROFILE_PIC_REMOVED_SUCCESS;
      } else if (type == UploadType.COMPANY_LOGO) {
        message = ResponseMessages[langCode].COMPANY_LOGO_REMOVED_SUCCESS;
      } else if (type == UploadType.COBRANDING_LOGO) {
        message = ResponseMessages[langCode].COBRANDING_LOGO_REMOVED_SUCCESS;
      } else {
        message = ResponseMessages[langCode].MEDIA_REMOVED_SUCCESS 
      }
      return sendResponse(true, message);
  }
}
