import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';
export type SupportMessageDocument = SupportMessage & Document;

@Schema({ timestamps: true, collection: 'support_messages' })
export class SupportMessage {
  [x: string]: any | ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'SupportTicket' })
  ticketId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  senderId: Types.ObjectId;

  @Prop({ required: true })
  message: string;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: false })
  isDeleted: boolean;
}

export const SupportMessageSchema =
  SchemaFactory.createForClass(SupportMessage);
