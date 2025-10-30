import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, SchemaTypes, Types } from 'mongoose';
import { BundleStatus } from '../../enums';

export type BundleDocument = Bundle & Document;

@Schema({ timestamps: true, collection: 'bundles' })
export class Bundle {
  @Prop({ type: Types.ObjectId, ref: 'Company' })
  companyId: Types.ObjectId;

  @Prop({ required: true, type: Object })
  title: { [key: string]: string };

  @Prop({ type: Number, default: 0, required: true })
  price: number;

  @Prop({ required: false, type: Object })
  description: { [key: string]: string };

  // @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: 'Course' }] })
  // coursesId: string[];
  
  @Prop({
      type: String,
      enum: Object.values(BundleStatus),
      default: BundleStatus.DRAFT
    })
  status: BundleStatus;

  @Prop({ required: false })
  imageUrl: string;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy: Types.ObjectId;
}

export const BundleSchema = SchemaFactory.createForClass(Bundle);
