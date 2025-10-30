import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';

export type GlobalCodeDocument = GlobalCode & Document;
@Schema({ timestamps: true, collection: 'global_codes' })
export class GlobalCode {
  [x: string]: any | ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  companyId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true , ref: 'GlobalCodeCategory' })
  categoryId: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true})
  value: string;

  @Prop({})
  description: string;

  @Prop({ default: true })
  isParent: boolean;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: false })
  isDeleted: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ default: true })
  isEditable: boolean;

}

export const GlobalCodesSchema = SchemaFactory.createForClass(GlobalCode);

// Compound index to allow same `value` across different `categoryId`s but not within the same
GlobalCodesSchema.index({ value: 1, categoryId: 1 }, { unique: true });
