import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type FAQDocument = FAQ & Document;

@Schema({ timestamps: true, collection: 'faq' })
export class FAQ {
  @Prop({ type: Types.ObjectId, ref: 'Company' })
  companyId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GlobalCode' })
  category: Types.ObjectId;

  @Prop({})
  question: string;

  @Prop({})
  answer: string;

  @Prop({ default: false })
  isDeleted: boolean;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy: Types.ObjectId;
}

export const FAQSchema = SchemaFactory.createForClass(FAQ);
