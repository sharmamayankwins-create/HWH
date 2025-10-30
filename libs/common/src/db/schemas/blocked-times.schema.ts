import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { BlockTimeType, Weekday } from '../../enums';

export type BlockTimeDocument = BlockTime & Document;

@Schema({ timestamps: true, collection: 'block_times' })
export class BlockTime {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  coachId: Types.ObjectId;

  @Prop({
    type: String,
    enum: [
      BlockTimeType.SINGLE_DAY,
      BlockTimeType.MULTI_DAY,
      BlockTimeType.RECURRING,
    ],
    required: true,
  })
  type:
    | BlockTimeType.SINGLE_DAY
    | BlockTimeType.MULTI_DAY
    | BlockTimeType.RECURRING;

  @Prop({ type: Boolean, default: false })
  isRecurring: boolean;

  @Prop({
    type: [String],
    enum: [
      Weekday.MONDAY,
      Weekday.TUESDAY,
      Weekday.WEDNESDAY,
      Weekday.THURSDAY,
      Weekday.FRIDAY,
      Weekday.SATURDAY,
      Weekday.SUNDAY,
    ],
  })
  recurringDays?: string[]; // Only if isRecurring is true

  @Prop()
  startDate: Date; // Required for all types

  @Prop()
  endDate?: Date; // Optional for one-day block

  @Prop()
  startTime?: string; // Optional if blocking full days

  @Prop()
  endTime?: string;

  @Prop()
  reason?: string;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;
}

export const BlockTimeSchema = SchemaFactory.createForClass(BlockTime);
