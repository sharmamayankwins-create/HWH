import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';
import { PaymentStatus } from '../../enums';

export type AppointmentTypeDocument = AppointmentType & Document;
@Schema({ timestamps: true, collection: 'appointment_types' })
export class AppointmentType {
  [x: string]: any | ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  companyId: Types.ObjectId;

  @Prop({ required: true })
  name: string;


  @Prop({})
  description: string;

  @Prop({})
  duration: number;

  @Prop({ type: Number, default: 0 })
  price: number;

  @Prop({ type: Types.ObjectId, required: true, ref: 'User' })
  coachId: Types.ObjectId;

  @Prop({ type: Boolean, default: false })
  isPaid: boolean;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: false })
  isDeleted: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User', required: false })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy: Types.ObjectId;
}

export const AppointmentTypesSchema =SchemaFactory.createForClass(AppointmentType);
