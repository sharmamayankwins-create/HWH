import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';

export type SharedAssessmentResponseDocument = SharedAssessmentResponse & Document;

@Schema({ collection: 'shared_assessment_responses', timestamps: true })
export class SharedAssessmentResponse {
  [x: string]: any | ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'SharedAssessment', required: true, index: true })
  sharedAssessmentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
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

export const SharedAssessmentResponseSchema = SchemaFactory.createForClass(SharedAssessmentResponse);

// Compound indexes (important for performance in lookups & reporting)
SharedAssessmentResponseSchema.index(
  { sharedAssessmentId: 1, questionId: 1 },
  { name: 'sharedAssessment_question_idx' }
);

SharedAssessmentResponseSchema.index(
  { userId: 1, assessmentId: 1 },
  { name: 'shared_assessment_idx' }
);

SharedAssessmentResponseSchema.index(
  { categoryId: 1, dimensionId: 1 },
  { name: 'category_dimension_idx' }
);
