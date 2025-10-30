
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';
import { PaymentStatus } from '../../enums';

export type PurchasedAssessmentDocument = PurchasedAssessment & Document;

@Schema({ timestamps: true, collection: 'purchased_assessments' })
export class PurchasedAssessment {
  [x: string]: any | ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Assessment' })
  assessmentId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  userId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  purchasedBy: Types.ObjectId;

  @Prop({ type: String, enum: PaymentStatus })
  paymentStatus: PaymentStatus;

  @Prop({ type: Number, default: 1 })
  qty: number;

  @Prop({ type: Number, default: 0 })
  baseAmount: number;

  @Prop({ type: Number, default: 0 })
  totalAmount: number;

  @Prop({ type: Types.ObjectId, ref: 'Coupon' })
  couponId: Types.ObjectId;

  @Prop({ type: Number, default: 0 })
  discountAmount: number;

  @Prop({ type: Number, default: 0 })
  payableAmount: number;

  @Prop({ type: Date })
  paymentInitiatedAt?: Date;

  @Prop({ type: String })
  paymentMethod: string;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({ type: Date })
  assessmentStartDate: Date;

  @Prop({ type: Date })
  assessmentEndDate: Date;

  @Prop({
    type: [
      {
        userId: { type: Types.ObjectId, ref: 'User', required: true },
        invitedAt: { type: Date, default: Date.now },
        isDeleted: { type: Boolean, default: false },
      },
    ],
  })
  invitedUsers: { userId: Types.ObjectId; invitedAt: Date; isDeleted: boolean }[];
}

export const PurchasedAssessmentSchema =
  SchemaFactory.createForClass(PurchasedAssessment);

//Indexes
PurchasedAssessmentSchema.index({
  assessmentId: 1,
  userId: 1,
  isDeleted: 1,
  paymentStatus: 1,
});

PurchasedAssessmentSchema.index({ 'invitedUsers.userId': 1 });
