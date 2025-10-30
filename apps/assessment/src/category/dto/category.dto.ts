import { FileDto } from '@app/common';
import {
  IsArray,
  IsMongoId,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';
import { ObjectId } from 'mongodb';

export class GetCategoryListDto {
  @IsOptional()
  @IsString()
  search: string;

  @IsOptional()
  @IsMongoId()
  assessmentTypeId: string;
}
export class GetCategoryDetailDto {
  @IsNotEmpty()
  @IsString()
  id: string;
}
export class CreateCategoryDto {
  @IsNotEmpty()
  @IsString()
  category: string;

  @IsNotEmpty()
  @IsString()
  description: string;

  @IsNotEmpty()
  @IsString()
  colorCode: string;

  @IsOptional()
  @IsArray()
  learning?: string[];

  @IsOptional()
  imageUrl?: string;

  @IsNotEmpty()
  @IsMongoId()
  assessmentTypeId: string;

  
}
export class UpdateCategoryDto {
  @IsNotEmpty()
  @IsString()
  id: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsObject()
  description?: string;

  @IsOptional()
  @IsString()
  colorCode?: string;

  @IsOptional()
  @IsArray()
  learning?: string[];

  @IsOptional()
  imageUrl?: string;

}
export class DeleteCategoryDto {
  @IsNotEmpty()
  @IsString()
  id: string;
}

/**Dimensions DTOs */

export class GetDimensionsListDto {
  @IsOptional()
  @IsString()
  categoryId: string;

  @IsOptional()
  @IsString()
  search: string;
}

export class GetDimensionDetailDto {
  @IsNotEmpty()
  @IsString()
  categoryId: string;

  @IsNotEmpty()
  @IsString()
  dimensionId: string;
}
export class CreateDimensionDto {
  @IsString()
  categoryId?: ObjectId;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  measures?: string;

  @IsOptional()
  @IsString()
  indications?: string;

  @IsOptional()
  @IsString()
  growthArea?: string;
}

export class UpdateDimensionDto {
  @IsString()
  @IsNotEmpty()
  dimensionId?: ObjectId;

  @IsString()
  @IsNotEmpty()
  categoryId?: ObjectId;


  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  measures?: string;

  @IsOptional()
  @IsString()
  indications?: string;

  @IsOptional()
  @IsString()
  growthArea?: string;
}

export class DeleteDimensionDto {
  @IsNotEmpty()
  @IsString()
  categoryId: string;

  @IsNotEmpty()
  @IsString()
  dimensionId: string;
}

