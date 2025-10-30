import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';

export type CounterDocument = Counter & Document;

@Schema({ collection: 'counters' })
export class Counter {
  @Prop({ required: true, unique: true })
  id: string; 

  @Prop({ required: true })
  seq: number;
}

export const CounterSchema = SchemaFactory.createForClass(Counter);

export type SupportTicketDocument = SupportTicket & Document;

@Schema({ timestamps: true, collection: 'support_tickets' })
export class SupportTicket {
  [x: string]: any | ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ required: false, unique: true })
  ticketId: string;

  @Prop({ required: true })
  title: string;

  @Prop({ type: Types.ObjectId, ref: 'GlobalCode' })
  status: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GlobalCode' })
  priority: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GlobalCode' })
  ticketCategory: Types.ObjectId;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: false })
  isDeleted: boolean;
}

export const SupportTicketSchema = SchemaFactory.createForClass(SupportTicket);

// Pre-save middleware for auto-incrementing ticketId
SupportTicketSchema.pre<SupportTicketDocument>('save', async function (next) {
  if (this.isNew) {
    const counterModel = this.collection.conn.model('Counter');
    const counter = await counterModel.findOneAndUpdate(
      { id: 'support_ticket' },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    );

    this.ticketId = counter.seq.toString().padStart(3, '0');
  }
  next();
});
