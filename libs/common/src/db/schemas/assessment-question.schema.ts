
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';

export type AssessmentQuestionDocument = AssessmentQuestion & Document;

@Schema({ collection: 'assessment_questions' })
export class AssessmentQuestion {
  [x: string]: any | ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Company', required: true })
  companyId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Assessment', required: true })
  assessmentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Category', required: true })
  categoryId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Category', required: true })
  dimensionId: Types.ObjectId;

  @Prop({ required: true, type: Object })
  question: { [key: string]: string };

  @Prop({
    required: true,
    type: [
      {
        answer: { type: Object, required: true },
        score: { type: Number, required: true, min: 0 },
      },
    ],
  })
  answerOptions: {
    _id: any;
    answer: { [key: string]: string };
    score: number;
  }[];

  @Prop({ type: Boolean, default: false })
  isReverseScoring: boolean;
  
  @Prop({ type: String })
  answerType: string;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({ type: Number, default: 1 })
  categorySortOrder: number;

  @Prop({ type: Number, default: 1 })
  dimensionSortOrder: number;

  @Prop({ type: Number, default: 1 })
  questionSortOrder: number;

  @Prop({ type: Boolean })
  isFirstQuest: boolean;
}

export const AssessmentQuestionSchema =
  SchemaFactory.createForClass(AssessmentQuestion);

// Indexes for query optimization
AssessmentQuestionSchema.index({ assessmentId: 1, categoryId: 1, dimensionId: 1 }); // fetch/filter by assessment+category+dimension
AssessmentQuestionSchema.index({ assessmentId: 1, categoryId: 1, categorySortOrder: 1 }); // category-level ordering
AssessmentQuestionSchema.index({ assessmentId: 1, dimensionId: 1, dimensionSortOrder: 1 }); // dimension-level ordering
AssessmentQuestionSchema.index({ assessmentId: 1, questionSortOrder: 1 }); // ordering inside assessment
AssessmentQuestionSchema.index({ isActive: 1, isDeleted: 1 }); // status-based queries

