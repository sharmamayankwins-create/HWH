import {
  Controller,
  All,
  Req,
  Inject,
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
  UploadedFiles,
  UseInterceptors,
  ForbiddenException,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, catchError, map } from 'rxjs';
import * as serviceRegistry from './config/service-registry.json';

@Controller('proxy')
export class ProxyController {
  constructor(
    @Inject('USER_SERVICE') private readonly userClient: ClientProxy,
    @Inject('ASSESSMENT_SERVICE')
    private readonly assessmentClient: ClientProxy,
    @Inject('GENERAL_SERVICE') private readonly generalClient: ClientProxy,
    @Inject('AUTH_SERVICE') private readonly authClient: ClientProxy,
    @Inject('COURSE_SERVICE') private readonly courseClient: ClientProxy,
    @Inject('APPOINTMENT_SERVICE')
    private readonly appointmentClient: ClientProxy,
  ) {}

  private getClient(service: string): ClientProxy {
    const serviceName = serviceRegistry[service];
    if (!serviceName) {
      throw new BadRequestException({
        status: 'error',
        message: `Unknown service: ${service}`,
      });
    }

    switch (serviceName) {
      case 'USER_SERVICE':
        return this.userClient;
      case 'ASSESSMENT_SERVICE':
        return this.assessmentClient;
      case 'GENERAL_SERVICE':
        return this.generalClient;
      case 'AUTH_SERVICE':
        return this.authClient;
      case 'APPOINTMENT_SERVICE':
        return this.appointmentClient;
        case 'COURSE_SERVICE':
          return this.courseClient;
      default:
        throw new BadRequestException({
          status: 'error',
          message: 'Unknown service',
        });
    }
  }

  @All(':service/:action')
  @UseInterceptors(
    AnyFilesInterceptor({
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max file size
    }),
  )
  async proxyRequest(
    @Req() req,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    const { service, action, id } = req.params;
    const client = this.getClient(service);

    let payload = ['GET', 'DELETE'].includes(req.method) ? req.query : req.body;

    if (id) {
      payload = { id, ...payload };
    }

    if (files && files.length > 0) {
      payload.files = files.map((file) => ({
        originalname: file.originalname,
        mimetype: file.mimetype,
        buffer: file.buffer,
        size: file.size,
      }));
    }
    if (
      ['POST', 'PUT', 'PATCH'].includes(req.method) &&
      (!payload || Object.keys(payload).length === 0)
    ) {
      throw new BadRequestException({
        status: false,
        message: 'Request body cannot be empty.',
      });
    }

    //making a request payload for the
    const requestPayload = {
      headers: req.headers, // Pass ALL headers here!
      body: payload, // The actual data payload
      method: req.method, // Optional, if you want to use it on MS side
      path: req.path, // Optional, could be helpful
    };
    return firstValueFrom(
      client.send(action, requestPayload).pipe(
        map((data) => ({
          status: data.status ?? true,
          message: data.message || 'Request processed successfully',
          data: data.data,
        })),
        catchError((error) => {
          if (error?.statusCode) {
            switch (error.statusCode) {
              case 400:
                throw new BadRequestException({
                  status: false,
                  message: error.message,
                  error: error.error,
                });
              case 404:
                throw new NotFoundException({
                  status: false,
                  message: error.message,
                });
              case 401:
                throw new UnauthorizedException({
                  status: false,
                  message: error.message,
                });
              case 403:
                throw new ForbiddenException({
                  status: false,
                  message: error.message,
                });
              default:
                throw new InternalServerErrorException(error.message);
            }
          }
          throw new InternalServerErrorException('Something went wrong');
        }),
      ),
    );
  }
}
