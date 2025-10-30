import {
  IsString,
  IsOptional,
  IsEmail,
  IsBoolean,
  IsArray,
  ArrayNotEmpty,
  IsNotEmpty,
  IsMongoId,
  IsEnum,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum CoachTypeEnum {
  COACH = 'coach',
  SUBCOACH = 'subcoach',
}


export class CreateOrgDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  sponsorName: string;

  @IsEmail()
  @IsNotEmpty()
  sponsorEmail: string;
}

export class CreateTeamDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsNotEmpty()
  @IsMongoId()
  orgId: string;

  @IsOptional()
  @IsMongoId()
  subCoachId: string;

  @IsArray()
  @ArrayNotEmpty()
  @Type(() => TeamMemberDto)
  teamMembers: TeamMemberDto[];

}

export class TeamMemberDto {
  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsBoolean()
  isContactPerson: boolean;
}
export class TeamListDto {
  @IsString()
  @IsOptional()
  search?: string;

  @IsString()
  @IsOptional()
  orgId?: string;
}
export class TeamDetailDto {
  @IsString()
  @IsNotEmpty()
  teamId: string;
}
export class TeamMemberDeleteDto {
  @IsString()
  @IsNotEmpty()
  teamId: string;

  @IsString()
  @IsOptional()
  userId: string;
}

export class ShareAssessmentDto {
  @IsString()
  @IsNotEmpty()
  teamId: string;

  @IsString()
  @IsNotEmpty()
  assessmentId: string;

  @IsString()
  @IsNotEmpty()
  startDate: string;

  @IsString()
  @IsNotEmpty()
  endDate: string;
}
export class UpdateTeamAssessmentDto {
  @IsString()
  @IsNotEmpty()
  teamAssessmentId: string;

  @IsString()
  @IsNotEmpty()
  startDate: string;

  @IsString()
  @IsNotEmpty()
  endDate: string;
}

export class UpdateTeamDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  subCoachId: string;

  @IsString()
  @IsOptional()
  sponsorName?: string;

  @IsEmail()
  @IsOptional()
  sponsorEmail?: string;

  @IsArray()
  @ArrayNotEmpty()
  @Type(() => TeamMemberDto)
  teamMembers?: TeamMemberDto[];
}


export class AssignCoachToTeamDto {
  @IsEnum(CoachTypeEnum, { message: 'coachType must be either coach or subcoach' })
  @IsNotEmpty()
  coachType: CoachTypeEnum;

  @IsString()
  coachId: string;


  @IsString()
  @IsNotEmpty()
  teamId: string;
}
