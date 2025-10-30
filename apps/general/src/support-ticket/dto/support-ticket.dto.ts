import { SortFieldEnum } from '@app/common';
import { PartialType } from '@nestjs/mapped-types';
import {
  IsNotEmpty,
  IsOptional,
  IsMongoId,
  IsString,
  IsNumber,
  IsObject,
  IsArray,
  IsEnum,
} from 'class-validator';


// DTO for creating a new support ticket 
export class CreateSupportTicketDto {
  @IsOptional()
  @IsMongoId()
  id?: object;

  @IsMongoId()
  @IsNotEmpty()
  createdBy: object;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsOptional()
  message?: string;

  @IsMongoId()
  status?: object;

  @IsMongoId()
  priority?: object;

  @IsMongoId()
  ticketCategory?: object;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images: string[];
}

// DTO for updating an existing support ticket
export class UpdateSupportTicketDto extends PartialType(
  CreateSupportTicketDto,
) { }

// DTO for deleting a support ticket
export class RemoveDto {
  @IsString()
  id: string;
}
// DTO for fetching a support ticket by ID
export class GetDto {
  @IsString()
  @IsNotEmpty()
  id: string;
}
// DTO for searching and listing support tickets
export class SearchDto {
  @IsNumber()
  page: number;

  @IsNumber()
  limit: number;

  @IsOptional()
  @IsString()
  search?: string;

  @IsEnum(SortFieldEnum, {
    message: `sortField must be one of: ${Object.values(SortFieldEnum).join(', ')}`,
  })
  sortField: SortFieldEnum;

  @IsEnum(['asc', 'desc'])
  sortOrder: string;

  @IsOptional()
  @IsString()
  ticketCategoryId?: string;

  @IsOptional()
  @IsString()
  priorityId?: string;

  @IsOptional()
  @IsString()
  statusId?: string;
}
// DTO for sending a support message to a ticket
export class SendSupportMessageDto {
  @IsObject()
  ticketId?: object;

  @IsString()
  @IsNotEmpty()
  message: string;

  @IsObject()
  senderId?: object;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images: string[];
}
