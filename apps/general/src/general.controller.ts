import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { S3Service } from '@app/common';

@Controller()
export class GeneralController {
  constructor(private readonly s3Service: S3Service) {}


}
