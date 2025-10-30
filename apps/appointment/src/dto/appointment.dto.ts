import { BlockTimeType, Weekday } from '@app/common';
import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { objectIdPattern } from '@app/common';
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsDateString,
  IsEnum,
  isNotEmpty,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class DailyAvailabilityDto {
  @IsEnum(Weekday)
  day: Weekday;

  @IsBoolean()
  isAvailable: boolean;

  @IsString()
  startTime: string;

  @IsString()
  endTime: string;
}

export class CreateWeeklyAvailabilityDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DailyAvailabilityDto)
  availability: DailyAvailabilityDto[];
}

export class CreateBlockTimeDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsString()
  coachId?:string ;

  @IsEnum(BlockTimeType)
  @IsNotEmpty()
  type:
    | BlockTimeType.SINGLE_DAY
    | BlockTimeType.MULTI_DAY
    | BlockTimeType.RECURRING;

  @ValidateIf((o) => o.type === BlockTimeType.RECURRING)
  @IsArray()
  @IsNotEmpty({ each: true })
  recurringDays?: string[];

  @IsDateString()
  @IsNotEmpty()
  startDate: Date;

  @IsDateString()
  @IsNotEmpty()
  endDate: Date;

  @ValidateIf((o) => o.type !== BlockTimeType.MULTI_DAY)
  @IsString()
  @IsNotEmpty()
  startTime?: string;

  @ValidateIf((o) => o.type !== BlockTimeType.MULTI_DAY)
  @IsString()
  @IsNotEmpty()
  endTime?: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class RemoveDto {
  @IsString()
  id: string;
}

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
  type?: string;

  @IsOptional()
  @IsString()
  coachId?: string;

  @IsOptional()
  @IsString()
  fromDate?: string; // ISO Date

  @IsOptional()
  @IsString()
  toDate?: string; // ISO Date
}

export class GetDto {
  @IsString()
  id: string;
}

export class UpdateBlockTimeDto extends PartialType(CreateBlockTimeDto) {}

export class GetSlotsDto {
  @IsString()
  appointmentTypeId: string;

  @IsString()
  coachId: string;

  @IsString()
  @IsNotEmpty()
  startDate: string;

  @IsString()
  @IsNotEmpty()
  endDate?: string;
}

export class BookAppointmentDto {
  @IsString()
  assessmentId: string;

  @IsString()
  appointmentTypeId: string;

  @IsString()
  coachId: string;

  @IsDateString()
  @IsNotEmpty()
  date: Date

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{2}:\d{2}$/)
  startTime: string; // "HH:mm"

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{2}:\d{2}$/)
  endTime: string; // "HH:mm"

  @IsOptional()
  notes?: string;

  @IsString()
  cardToken?: string;
}

export class GetAppointmentsDto {
  @IsOptional()
  @IsString()
  coachId: string;

  @IsNumber()
  page: number;

  @IsNumber()
  limit: number;

  @IsOptional()
  @IsString()
  search?: string;

  @IsString()
  sortField: string;

  @IsEnum(['asc', 'desc'])
  sortOrder: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsBoolean()
  pagination?: boolean;

  @IsOptional()
  @IsString()
  month?: string;
}

export class CancelAppointmentDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class BookTeamAppointmentDto {
  @IsString()
  @IsNotEmpty()
  @Matches(objectIdPattern, { message: 'teamId must be a valid ObjectId' })
  teamId: string;

  @IsString()
  @IsNotEmpty()
  @Matches(objectIdPattern, { message: 'appointmentTypeId must be a valid ObjectId' })
  appointmentTypeId: string;

  @IsString()
  @IsNotEmpty()
  date: string

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{2}:\d{2}$/)
  startTime: string; // "HH:mm"

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{2}:\d{2}$/)
  endTime: string; // "HH:mm"

  @IsUrl({}, { message: 'meetingUrl must be a valid URL' })
  meetingUrl: string;

  @IsOptional()
  notes?: string;

  @IsString()
  @IsNotEmpty()
  timezone: string;

}

export class GetCoachAppointmentDto {
  @IsNotEmpty()
  @IsString()
  coachId: string;
}
