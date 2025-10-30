import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
} from '@nestjs/common';
import { ObjectSchema, ValidationResult } from 'joi';
import { RpcException } from '@nestjs/microservices';
import { Common, ErrorMessages, StatusCodeEnum } from '../enums';

@Injectable()
export class JoiValidationPipe<T> implements PipeTransform {
  constructor(private readonly schema: ObjectSchema<T>) {}

  /**
   * Transforms and validates the incoming value using the provided Joi schema.
   * @param value - The value to validate (should be an object with a body property).
   * @param metadata - Argument metadata from NestJS.
   * @returns The validated and transformed value of type T.
   * @throws RpcException if validation fails.
   */
  transform(value: unknown, metadata: ArgumentMetadata): T {
    if (typeof value === 'object' && value !== null && 'body' in value) {
      const body = (value as { body: unknown }).body;
      const validationResult: ValidationResult<T> = this.schema.validate(
        body,
        {
          abortEarly: false, // Return all validation errors
          stripUnknown: true, // Remove unknown properties
        },
      );

      if (validationResult.error) {
        // Extract error messages
        const errors = validationResult.error.details.map((err) => ({
          field: err.path.join('.'),
          message: err.message.replace(/['"]/g, ''),
        }));
        throw new RpcException({
             statusCode: StatusCodeEnum.BAD_REQUEST,
             message: ErrorMessages[Common.DEFAULT_LANG]?.VALIDATION_FAILED,
             error:errors,
        });
      }
      return validationResult.value as T;
    }
    return value as T;
  }
}
