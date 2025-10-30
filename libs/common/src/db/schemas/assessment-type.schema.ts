import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AssessmentTypeDocument = AssessmentType & Document;

@Schema({ timestamps: true, collection: 'assessment_types' })
export class AssessmentType {
  @Prop({ type: Types.ObjectId, ref: 'Company' })
  companyId: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  value: string;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;
}

export const AssessmentTypeSchema = SchemaFactory.createForClass(AssessmentType);
