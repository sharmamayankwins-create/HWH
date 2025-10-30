import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';

export type UserAssessmentResponseDocument = UserAssessmentResponse & Document;

@Schema({ collection: 'user_assessment_responses', timestamps: true })
export class UserAssessmentResponse {
  [x: string]: any | ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'UserAssessment', required: true, index: true })
  userAssessmentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Users', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Assessment', required: true, index: true })
  assessmentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'AssessmentQuestion', required: true, index: true })
  questionId: Types.ObjectId;

  @Prop({ type: Types.ObjectId }) // when the question is of mcq
  answerId: Types.ObjectId;

  @Prop({ type: Number }) // when the question is of mcq and have score in answer
  score: number;

  @Prop({ type: String }) // when the question is open hand question (ie simple text answer)
  answer: string;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @Prop({ type: Boolean, default: false, index: true })
  isDeleted: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Category', required: true, index: true })
  categoryId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Category', required: true, index: true })
  dimensionId: Types.ObjectId;
}

export const UserAssessmentResponseSchema = SchemaFactory.createForClass(UserAssessmentResponse);

// Compound indexes (important for performance in lookups & reporting)
UserAssessmentResponseSchema.index(
  { userAssessmentId: 1, questionId: 1 },
  { name: 'userAssessment_question_idx' }
);

UserAssessmentResponseSchema.index(
  { userId: 1, assessmentId: 1 },
  { name: 'user_assessment_idx' }
);

UserAssessmentResponseSchema.index(
  { categoryId: 1, dimensionId: 1 },
  { name: 'category_dimension_idx' }
);
