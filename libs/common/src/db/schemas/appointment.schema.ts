import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';
import { PaymentStatus } from '../../enums';

export type AppointmentDocument = Appointment & Document;
@Schema({ timestamps: true, collection: 'appointments' })
export class Appointment {
  @Prop({ type: Types.ObjectId, ref: 'AppointmentType', required: true })
  appointmentTypeId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Assessment' })
  assessmentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  coachId: Types.ObjectId;

  @Prop({ type:Boolean, default:false })
  isTeamAppointment: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Team'})
  teamId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User'})
  clientId: Types.ObjectId;

  @Prop({ type: Date, required: true })
  startDateTime: Date; // Only date part used for filtering

  @Prop({ type: Date, required: true })
  endDateTime: Date;

  @Prop({ type: String, required: true })
  startTime: string;

  @Prop({ type: String, required: true })
  endTime: string;

  @Prop({ default: 'upcoming' })
  status: 'upcoming' | 'completed' | 'cancelled';

  @Prop()
  notes?: string;

  @Prop()
  reason?: string;

  @Prop({
      type: String,
      enum: PaymentStatus,
      default: PaymentStatus.NOT_APPLICABLE,
    })
  paymentStatus:PaymentStatus;

  @Prop({ type: Object })
  googleCalendarEvent?: Record<string, any>;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: false })
  canceledBy: Types.ObjectId;

  @Prop({ default: false })
  isDeleted: boolean;

  @Prop({ default: true })
  isActive: boolean;
}

export const AppointmentsSchema = SchemaFactory.createForClass(Appointment);
