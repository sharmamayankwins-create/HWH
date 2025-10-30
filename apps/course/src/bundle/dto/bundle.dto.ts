import { IsNotEmpty, IsNumber, IsOptional, IsString, IsEnum, IsBoolean } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { BundleStatus } from '@app/common';

export class ListBundleDto {
  @IsOptional()
  @IsString()
  search?: string;
}

export class CreateBundleDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsNotEmpty()
  @IsString()
  title: string;

  @IsNotEmpty()
  @IsNumber()
  price: number;

  @IsOptional()
  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsEnum(BundleStatus)
  status: BundleStatus;

}

export class UpdateBundleDto extends PartialType(CreateBundleDto) {}

export class GetBundleDetailDto {
  @IsNotEmpty()
  @IsString()
  id: string;
}

export class DeleteBundleDto {
  @IsNotEmpty()
  @IsString()
  id: string;
}


export class UpdateBundleStatusDto {
  @IsString()
  @IsNotEmpty()
  id: string;
  
  @IsBoolean()
  isActive: boolean;
  
  @IsString()
  status?: string;
  
  @IsString()
  updatedBy?: string;
}