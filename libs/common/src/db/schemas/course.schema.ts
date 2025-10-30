import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CourseDocument = Course & Document;

@Schema({ timestamps: true, collection: 'courses' })
export class Course {
  @Prop({ type: Types.ObjectId, ref: 'Company' })
  companyId: Types.ObjectId;

  @Prop({ required: true, type: Object })
  title: { [key: string]: string };

  @Prop({ required: true })
  price: number;

  @Prop({ required: true, type: Object })
  description: { [key: string]: string };

  @Prop({ required: false })
  image: string;

  @Prop({ required: true, enum: ['draft', 'published'], default: 'draft' })
  type: string;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy: Types.ObjectId;
}

export const CourseSchema = SchemaFactory.createForClass(Course);