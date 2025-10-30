import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type SharedAssessmentDocument = SharedAssessment & Document;

@Schema({ collection: 'shared_assessments', timestamps: true })
export class SharedAssessment {
  @Prop({ type: Types.ObjectId, ref: 'Assessment', required: true })
  assessmentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'UserAssessment', required: true })
  userAssessmentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'RespondentType', required: true })
  respondentType: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  sentBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: false })
  respondentId: Types.ObjectId; // Registered user

  @Prop({ type: String, required: true })
  respondentEmail: string; // Guest email or registered email

  @Prop({ type: String, required: true })
  respondentName: string;

  @Prop({ type: Boolean, required: true })
  isGuestUser: boolean;

  @Prop({ type: Number, default: 1 })
  attemptNumber: number; // Track multiple invites/attempts

  @Prop({ type: String, enum: ['pending','inprogress','completed','expired'], default: 'pending' })
  status: string;

  @Prop({ type: Date })
  completedAt: Date;

  @Prop({ type: Date, required: true })
  expiresAt: Date; // Expiry of assessment invitation

  @Prop({ type: Date })
  respondedAt: Date;

  @Prop({ type: String, required: true })
  inviteToken: string; // Secure unique token for guest/registered user link

  @Prop({ type: Date })
  tokenExpiresAt: Date; // Optional separate token expiry

  @Prop({ type: Boolean, default: false })
  isTermsAccepted: boolean;

  @Prop({ type: Date })
  termsAcceptedAt: Date;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({ type: Boolean, default: false })
  isReminderSent: boolean;

  @Prop({ type: Date })
  reminderSentAt: Date;
}

export const SharedAssessmentSchema = SchemaFactory.createForClass(SharedAssessment);
