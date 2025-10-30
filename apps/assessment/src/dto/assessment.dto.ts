import { allowedScores, AnswerType, AssessmentStatus, AssessmentType, UserAssessmentStatus } from '@app/common';
import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsDate,
  IsEmail,
  IsEnum,
  IsIn,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

import { ObjectId } from 'mongodb';
export class CreateAssessmentDto {
  @IsString()
  @IsNotEmpty()
  id?: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsNumber()
  @IsNotEmpty()
  price: number;

  @IsString()
  description?: string;

  @IsString()
  thumbnail?: string;

  @IsString()
  langCode?: string;

  @IsNotEmpty()
  @IsMongoId()
  assessmentTypeId: string;

  @IsBoolean()
  isLeadershipAssessment?: boolean;

}
export class ListAssessmentDto {
  @IsString()
  search?: string;

}

export class UpdateAssessmentDto extends PartialType(CreateAssessmentDto) {}

export class UpdateAssessmentStatustDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsString()
  status?: string;

  @IsBoolean()
  isActive?: boolean;
}
export class DeleteAssessmentDto {
  @IsString()
  @IsNotEmpty()
  id: string;
}

class AnswerOptionDto {
  @IsString()
  @IsNotEmpty()
  answer: string;

  @IsNumber()
  @Min(0)
  score: number;
}
export class QuestionListDto {
  @IsString()
  @IsNotEmpty()
  assessmentId: ObjectId;
}
export class CreateQuestionDto {
  @IsString()
  @IsNotEmpty()
  assessmentId: ObjectId;

  @IsString()
  @IsNotEmpty()
  categoryId: ObjectId;

  @IsString()
  @IsNotEmpty()
  dimensionId: ObjectId;

  @IsString()
  @IsNotEmpty()
  question: string;

  @ValidateIf(o => o.answerType !== AnswerType.TEXT) // Only validate if not text
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnswerOptionDto)
  answerOptions: AnswerOptionDto[];

  @IsNotEmpty()
  @IsEnum(AnswerType)
  answerType: AnswerType;

  @IsBoolean()
  @IsNotEmpty()
  isReverseScoring: boolean;
}

export class UpdateQuestionDto {
  @IsString()
  @IsNotEmpty()
  questionId: ObjectId;

  @IsString()
  @IsNotEmpty()
  question: string;

  @ValidateIf(o => o.answerType !== AnswerType.TEXT) // Only validate if not text
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnswerOptionDto)
  answerOptions: AnswerOptionDto[];

  @IsNotEmpty()
  @IsEnum(AnswerType)
  answerType: AnswerType;

  @IsBoolean()
  @IsNotEmpty()
  isReverseScoring: boolean;
}

export class DeleteQuestionDto {
  @IsString()
  @IsNotEmpty()
  @IsMongoId({ message: 'assessmentId must be a valid id' })
  assessmentId: string;

  @IsString()
  @IsMongoId({ message: 'questionId must be a valid id' })
  questionId?: string;

  @IsString()
  @IsMongoId({ message: 'categoryId must be a valid id' })
  categoryId?: string;

  @IsString()
  @IsMongoId({ message: 'dimensionId must be a valid id' })
  dimensionId?: string;
}
export class CopyAssessmentDto {
  @IsString()
  @IsNotEmpty()
  assessmentId: ObjectId;
}

export class DragDropDto {
  @IsString()
  @IsNotEmpty()
  langCode: string;

  @IsString()
  @IsNotEmpty()
  assessmentId: ObjectId;

  @IsString()
  @IsNotEmpty()
  categoryId: ObjectId;

  @IsString()
  @IsNotEmpty()
  dimensionId: ObjectId;

  @IsArray()
  questionArray: {
    _id: string;
    sortOrder: number;
  }[];
  @IsArray()
  dimensionArray: {
    _id: string;
    sortOrder: number;
  }[];
}

export class UserAnswerDto {
  @IsString()
  @IsNotEmpty()
  questionId: ObjectId;

  // answerId is optional, but if provided, score is required
  @IsString()
  @IsOptional()
  answerId?: ObjectId;

  // score required only when answerId is present
  @ValidateIf(o => o.answerId !== undefined)
  @IsIn([0,1,2,3,4,5,6,7,20,40,60,80,100], {
    message: 'Score must be one of 0,1,2,3,4,5,6,7,20,40,60,80,100',
  })
  score?: number;

  // free-text answer (alternative to answerId+score)
  @ValidateIf(o => !o.answerId) // only allowed when answerId is not provided
  @IsString()
  @IsOptional()
  answer?: string;
}

export class SaveAnswerDto {
  @IsString()
  @IsNotEmpty()
  assessmentId: ObjectId;

  @IsArray()
  @ArrayMinSize(1, { message: 'answerArray must contain at least one item' })
  @ValidateNested({ each: true })
  @Type(() => UserAnswerDto)
  answerArray: UserAnswerDto[];

  @IsBoolean()
  @IsNotEmpty()
  isLastBatch: boolean;

  @IsBoolean()
  @IsNotEmpty()
  isTeamAssessment: boolean;

  @IsString()
  @IsNotEmpty()
  teamAssessmentId: ObjectId;

  @IsBoolean()
  isTermsAccepted?: boolean;

  @IsDate()
  termsAcceptedAt?: Date;

}

export class TakeAssessmentQuestionListDto {
  @IsString()
  @IsNotEmpty()
  assessmentId: ObjectId;

  @IsString()
  teamAssessmentId: ObjectId;
}

export class AddUserToAssessmentDto {
  @IsString()
  assessmentId: string;

  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  userIds: ObjectId[];
}
export class GetUsersOfAssessmentDto {
  @IsString()
  assessmentId: string;
}
export class UpdateTimeRangeDto {
  @IsString()
  assessmentId: ObjectId;

  @IsDate()
  startDate: Date;

  @IsDate()
  endDate: Date;
}

export class InvitedUserDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsString()
  @IsEmail()
  email: string;

  @IsOptional()
  @IsMongoId()
  respondentId?: ObjectId;

  @IsNotEmpty()
  @IsMongoId()
  respondentType: ObjectId;
}

export class SendInviteToRespondentDto {
  @IsNotEmpty()
  @IsMongoId()
  assessmentId: ObjectId;

  @IsNotEmpty()
  @IsDate()
  endDate: Date;
    
  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InvitedUserDto)
  invitedUsers: InvitedUserDto[];
}

export class ReceivedInvitationsDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(UserAssessmentStatus)
  status?: UserAssessmentStatus;

}
export class SentInvitationsDto {
  @IsNotEmpty()
  @IsMongoId()
  userAssessmentId: ObjectId;

  @IsOptional()
  @IsString()
  search?: string;

}
export class SharedAssessmentQuestionListDto {
  @IsNotEmpty()
  @IsMongoId()
  userAssessmentId: ObjectId;

  @IsOptional()
  @IsEmail()
  email?: string;
}
export class GuestSharedAssessmentQuestionListDto {
  @IsNotEmpty()
  @IsMongoId()
  userAssessmentId: ObjectId;

  @IsNotEmpty()
  @IsEmail()
  email: string;
}

export class SaveInviteesAnswerDto {
  @IsMongoId()
  @IsNotEmpty()
  userAssessmentId: ObjectId;

  @IsArray()
  @ArrayMinSize(1, { message: 'answerArray must contain at least one item' })
  @ValidateNested({ each: true })
  @Type(() => UserAnswerDto)
  answerArray: UserAnswerDto[];

  @IsBoolean()
  isTermsAccepted?: boolean;
  
  @IsBoolean()
  isLastBatch?: boolean;

  @IsDate()
  termsAcceptedAt?: Date;

}
export class SaveGuestInviteesAnswerDto {
  @IsString()
  @IsNotEmpty()
  email: string;

  @IsMongoId()
  @IsNotEmpty()
  userAssessmentId: ObjectId;

  @IsArray()
  @ArrayMinSize(1, { message: 'answerArray must contain at least one item' })
  @ValidateNested({ each: true })
  @Type(() => UserAnswerDto)
  answerArray: UserAnswerDto[];

  @IsBoolean()
  isTermsAccepted?: boolean;
  
  @IsBoolean()
  isLastBatch?: boolean;

  @IsDate()
  termsAcceptedAt?: Date;

}
export class ValidateInviteDto {
  @IsNotEmpty()
  @IsMongoId()
  sharedAssessmentId: ObjectId;

  @IsNotEmpty()
  @IsString()
  token: string;
}