import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Weekday } from '../../enums';

export type WeeklyAvailabilityDocument = WeeklyAvailability & Document;

@Schema({ _id: false })
export class DailyAvailability {
  @Prop({ type: String, enum: Weekday, required: true })
  day: Weekday;

  @Prop({ type: Boolean, default: false })
  isAvailable: boolean;

  @Prop({ type: String })
  startTime: string; // e.g. "09:00"

  @Prop({ type: String })
  endTime: string; // e.g. "17:00"
}

@Schema({ timestamps: true, collection: 'weekly_availability' })
export class WeeklyAvailability {
  [x: string]: any | Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  coachId: Types.ObjectId;

  @Prop({ type: [DailyAvailability], default: [] })
  availability: DailyAvailability[];
}

export const DailyAvailabilitySchema =
  SchemaFactory.createForClass(DailyAvailability);

export const WeeklyAvailabilitySchema =
  SchemaFactory.createForClass(WeeklyAvailability);
