import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CouponDocument = Coupon & Document;

@Schema({ timestamps: true })
export class Coupon {
  @Prop({ required: true })
  couponCode: string;

  @Prop({ type: Types.ObjectId, ref: 'GlobalCode', required: true })
  discountType: Types.ObjectId;

  @Prop({ type: Number, required: true })
  discountValue: number;

  @Prop({ type: Types.ObjectId, ref: 'GlobalCode', required: true })
  usageType: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GlobalCode', required: true })
  couponCategory: Types.ObjectId;

  @Prop({ type: Date, required: true })
  expirationDate: Date;

  @Prop({ type: String })
  description?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: false })
  updatedBy?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: false })
  createdBy?: Types.ObjectId;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: false })
  isDeleted: boolean;
}

export const CouponSchema = SchemaFactory.createForClass(Coupon);
