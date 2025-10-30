import { PartialType } from '@nestjs/mapped-types';
import { IsString, IsOptional, IsNotEmpty } from 'class-validator';

export class GetGlobalCodeCategoryDto {
  @IsOptional()
  @IsString()
  search?: string;
}
export class GetGlobalCodesDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  categoryName?:string
}
export class CreateGlobalCodeDto {
  @IsNotEmpty()
  @IsString()
  categoryId: string;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsString()
  value: string;

  @IsOptional()
  @IsString()
  description: string;

}

export class UpdateGlobalCodeDto extends PartialType(CreateGlobalCodeDto) {
  @IsNotEmpty()
  @IsString()
  id: string;
}

export class DeleteGlobalCodeDto {
  @IsNotEmpty()
  @IsString()
  id: string;
}
