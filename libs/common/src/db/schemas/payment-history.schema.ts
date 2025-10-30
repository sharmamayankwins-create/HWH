import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';
import { PaymentFor } from '../../enums/Payment';


export type PaymentHistoryDocument = PaymentHistory & Document;

@Schema({ timestamps: true, collection: 'payment_history' })
export class PaymentHistory {
  [x: string]: any | ObjectId;
  
  @Prop({ 
    required: true, 
    enum: PaymentFor, 
    type: String,
    default: PaymentFor.ASSESSMENT 
  })
  paymentFor: PaymentFor;

  @Prop({ type: Types.ObjectId, ref: 'PurchasedAssessment' })
  purchasedAssessmentId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Appointment' })
  appointmentId?: Types.ObjectId;

  @Prop({ auto: true })
  orderId: number;

  @Prop()
  stripePaymentIntentId: string;

  @Prop({})
  amount: number;

  @Prop({ type: Date })
  paymentDate?: Date;
  
  @Prop({ type: Object })
  metaData?: object;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;
}

export const PaymentHistorySchema =
  SchemaFactory.createForClass(PaymentHistory);
