import { PartialType } from '@nestjs/mapped-types';
import {
  IsOptional,
  IsString,
  IsBoolean,
  IsNumber,
  IsNotEmpty,
} from 'class-validator';

// DTO for creating a new FAQ with required fields
export class CreateFaqDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  @IsNotEmpty()
  category: string;

  @IsString()
  @IsNotEmpty()
  question?: string;

  @IsString()
  @IsNotEmpty()
  answer?: string;

  @IsOptional()
  @IsBoolean()
  isActive:boolean;

}

// DTO for updating an existing FAQ
export class UpdateFaqDto extends PartialType(CreateFaqDto) {}

// DTO for deleting a FAQ
export class RemoveDto {
  @IsString()
  id: string;
}
export class UpdateStatusDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsBoolean()
  isActive:boolean;
}

// DTO for fetching a FAQ by ID
export class GetByIdDto {
  @IsString()
  id: string;
}

// DTO for searching FAQs with optional filters
export class SearchDto {
  @IsNumber()
  page: number;

  @IsNumber()
  limit: number;

  @IsOptional()
  @IsString()
  search?: string;

  @IsString()
  sortField: string;

  @IsString()
  sortOrder: string;

  @IsOptional()
  @IsString()
  categoryId?: string;
}
