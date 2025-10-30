import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type RespondentTypeDocument = RespondentType & Document;

@Schema({ timestamps: true, collection: 'respondent_types' })
export class RespondentType {
  @Prop({ type: Types.ObjectId, ref: 'Company' })
  companyId: Types.ObjectId;

  @Prop({ required: true })
  name: string; // eg: Manger, Tech Lead.

  @Prop({ required: true })
  value: string; //eg manager, techlead

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;
}

export const RespondentTypeSchema =
  SchemaFactory.createForClass(RespondentType);
