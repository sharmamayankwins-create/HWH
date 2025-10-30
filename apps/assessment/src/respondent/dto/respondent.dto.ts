import {
  IsBoolean,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { isValidObjectId } from 'mongoose';

export class GetRespondentListDto {
  @IsOptional()
  @IsString()
  search?: string;
}

export class CreateRespondentDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsString()
  value: string;
}

export class UpdateRespondentDto {
  @IsNotEmpty()
  @IsMongoId()
  id: string;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsString()
  value: string;

}

export class UpdateRespondentStatusDto {
  @IsNotEmpty()
  @IsMongoId()
  id: string;

  @IsNotEmpty()
  @IsBoolean()
  isActive: boolean;
}

export class DeleteRespondentDto {
  @IsNotEmpty()
  @IsMongoId()
  id: string;
}



