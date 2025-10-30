import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';

export type GlobalCodeCategoryDocument = GlobalCodeCategory & Document;
@Schema({ timestamps: true, collection: 'global_code_categories' })
export class GlobalCodeCategory {
  [x: string]: any | ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  companyId: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  value: string;

  @Prop({ default: false })
  isEditable: boolean;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: false })
  isDeleted: boolean;

}

export const GlobalCodeCategorySchema = SchemaFactory.createForClass(GlobalCodeCategory);
