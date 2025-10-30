import { IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class ReportListDto {
  // Report fields
  @IsString()
  type!: string;
  
  @IsString()
  teamId!: string;
  
  @IsString()
  userId!: string;


  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  // Search fields
  @IsOptional()
  @IsNumber()
  page?: number;

  @IsOptional()
  @IsNumber()
  limit?: number;

  @IsOptional()
  search?: string;

  @IsOptional()
  sortField?: string;

  @IsOptional()
  sortOrder?: string;

  @IsBoolean()
  @IsOptional()
  is360DegreeAssessment?: boolean;
}
export class AggregateReportDetailDto {
  @IsString()
  @IsNotEmpty()
  teamAssessmentId!: string;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  @IsOptional()
  @IsString()
  search?: string;
}
export class IndividualReportDetailDto {
  @IsString()
  @IsNotEmpty()
  userAssessmentId!: string;
}

