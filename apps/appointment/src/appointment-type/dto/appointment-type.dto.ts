import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

export class CreateAppointmentTypeDto {
    @IsOptional()
    @IsString()
    id?: string;

    @IsNotEmpty()
    @IsString()
    name: string;

    // @IsNotEmpty()
    // @IsString()
    // category: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsNotEmpty()
    @IsNumber()
    duration: number;

    @IsNotEmpty()
    @IsNumber()
    price: number;

    @IsOptional()
    coachId?: string;

    @IsNotEmpty()
    @IsBoolean()
    isPaid: boolean;

}

export class UpdateAppointmentTypeDto extends PartialType(CreateAppointmentTypeDto) {}

export class GetAppointmentTypeDto {
  @IsNotEmpty()
  @IsString()
  id: string;
}


export class RemoveDto {
  @IsNotEmpty()
  @IsString()
  id: string;
}

export class ListAssessmentTypeDto {
  @IsOptional()
  @IsString()
  search?: string;
}

// DTO for updating the status(active/inactive) of a appointment type
export class UpdateAppointmentTypeStatusDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsBoolean()
  isActive: boolean;

  @IsString()
  updatedBy?: string;
}