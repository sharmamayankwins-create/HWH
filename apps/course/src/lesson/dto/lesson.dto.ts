import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class GetLessonListDto {
  @IsNotEmpty()
  @IsString()
  courseId: string;

  @IsOptional()
  @IsString()
  search?: string;
}

export class GetLessonDetailDto {
  @IsNotEmpty()
  @IsString()
  id: string;
}

export class CreateLessonDto {
  @IsNotEmpty()
  @IsString()
  courseId: string;

  @IsNotEmpty()
  @IsString()
  name: string;
}

export class UpdateLessonDto {
  @IsNotEmpty()
  @IsString()
  id: string;

  @IsOptional()
  @IsString()
  name?: string;
}

export class DeleteLessonDto {
  @IsNotEmpty()
  @IsString()
  id: string;
}