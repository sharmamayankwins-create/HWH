import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Date, Document, ObjectId, Types } from 'mongoose';

export type UserAssessmentDocument = UserAssessment & Document;

@Schema({ collection: 'user_assessments', timestamps: true }) 
export class UserAssessment {
  [x: string]: any | ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Users', required: true })
  userId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Assessment', required: true })
  assessmentId: Types.ObjectId;

  @Prop({ type: Number })
  averageScore: number;

  @Prop({ type: String, default: '' })
  reportUrl: string;

  @Prop({ type: Date, default: Date })
  startedAt: Date;

  @Prop({ type: Date })
  completedAt: Date;

  @Prop({ type: Date })
  expiresAt: Date;

  @Prop({ type: String })
  status: string;

  @Prop({ type: Number })
  attemptNumber: number;

  @Prop({ type: Boolean, default: false })
  isTeamAssessment: boolean;

  @Prop({ type: Types.ObjectId, ref: 'TeamAssessment', required: false })
  teamAssessmentId: Types.ObjectId;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({ type: Boolean })
  isTermsAccepted: boolean;

  @Prop({ type: Date })
  termsAcceptedAt: Date;

  @Prop({ type: Boolean})
  is360DegreeAssessment : boolean;
  
  @Prop({ type: Boolean})
  isReminderSent: boolean;
  
  @Prop({ type: Boolean, default: false })
  isMigrated: boolean;
}
export const UserAssessmentSchema =
  SchemaFactory.createForClass(UserAssessment);
