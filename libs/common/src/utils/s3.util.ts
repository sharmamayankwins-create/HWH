
import {
  Injectable,
} from '@nestjs/common';
import {
  S3,
  PutObjectCommand,
  PutObjectCommandInput,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { RpcException } from '@nestjs/microservices';
import { Common, ErrorMessages, StatusCodeEnum } from '@app/common';

@Injectable()
export class S3Service {
  private readonly s3: S3;
  private readonly bucketName: string;

  constructor() {
    this.s3 = new S3({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      },
    });

    this.bucketName = process.env.AWS_BUCKET_NAME || '';
  }

  /**
   * Generates a unique S3 key
   */
  private generateKey(originalName: string, type?: string): string {
    const uniqueName = `${uuidv4()}-${originalName}`;
    return type ? `${type}/${uniqueName}` : uniqueName;
  }

  /**
   * Upload a single file to S3
   */
  async uploadFile(file: Express.Multer.File, type: string | null = null): Promise<string> {
    const key = this.generateKey(file.originalname, type || undefined);

    const params: PutObjectCommandInput = {
      Bucket: this.bucketName,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    };

    try {
      await this.s3.send(new PutObjectCommand(params));
      return key;
    } catch (error) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG]?.FAILED_TO_UPLOAD_FILE_IN_S3,
        });
    }
  }

  /**
   * Upload multiple files to S3
   */
  async uploadFiles(files: Express.Multer.File[], type: string | null = null): Promise<string[]> {
    return Promise.all(files.map((file) => this.uploadFile(file, type)));
  }

  /**
   * Generate a pre-signed URL for a file
   */
  async getPresignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    try {
      const command = new GetObjectCommand({ Bucket: this.bucketName, Key: key });
      return await getSignedUrl(this.s3, command, { expiresIn });
    } catch (error) {
      return '';
    }
  }

  /**
   * Delete a file from S3
   */
  async deleteFile(key: string): Promise<boolean> {
    try {
      await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucketName, Key: key }));
      return true;
    } catch (error) {
      throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG]?.FAILED_TO_DELETE_FILE_IN_S3,
        });
    }
  }

  /**
   * Upload a PDF buffer to S3
   */
  async uploadPdfBuffer(buffer: Buffer, filename?: string): Promise<string> {
    const key = filename?.trim()
      ? `reports/${filename}`
      : `reports/${uuidv4()}-report.pdf`;

    const params: PutObjectCommandInput = {
      Bucket: this.bucketName,
      Key: key,
      Body: buffer,
      ContentType: 'application/pdf',
    };

    try {
      await this.s3.send(new PutObjectCommand(params));
      return key;
    } catch (error) {
      throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG]?.FAILED_TO_UPLAOD_PDF_IN_S3,
        });
    }
  }

  /**
   * Fetch a file from S3 and return it as a base64 string
   */
  async getFileAsBase64(key: string): Promise<string> {
    try {
      const command = new GetObjectCommand({ Bucket: this.bucketName, Key: key });
      const response = await this.s3.send(command);

      if (!response.Body) {
        throw new RpcException({
          statusCode: StatusCodeEnum.NOT_FOUND,
          message: ErrorMessages[Common.DEFAULT_LANG].S3_FILE_EMPTY,
          error: ErrorMessages[Common.DEFAULT_LANG].S3_FILE_EMPTY,
        });
      }

      const chunks = await response.Body.transformToByteArray();
      const base64 = Buffer.from(chunks).toString('base64');
      const mime = response.ContentType || 'application/octet-stream';

      return `data:${mime};base64,${base64}`;
    } catch (error) {
      return '' // Will return '' as it should not stop the further execution of the function
    }
  }
}
