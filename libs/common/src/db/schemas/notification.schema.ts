import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { IconType } from '@app/common';

export type NotificationDocument = Notification & Document;

@Schema({ timestamps: true })
export class Notification {
  @Prop({ type: Types.ObjectId, ref: 'Companies', required: false })
  companyId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  sentBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  sentTo: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GlobalCode', required: true })
  notificationType: Types.ObjectId;

  @Prop({ required: true })
  description: string;

  @Prop({ required: false })
  isRead: boolean;

  @Prop({ type: String, enum: Object.values(IconType), required: false })
  icon: IconType;

  @Prop({ type: Date, required: false })
  readAt: Date;

  @Prop({ type: Date, required: false })
  createdAt: Date;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy: Types.ObjectId;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
