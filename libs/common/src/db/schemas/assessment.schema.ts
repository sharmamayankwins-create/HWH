import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';
import {AssessmentStatus} from '@app/common';

export type AssessmentDocument = Assessment & Document;

@Schema({ timestamps: true })
export class Assessment extends Document {

  @Prop({type: Types.ObjectId, ref: 'Company' })
  companyId: Types.ObjectId;

  @Prop({type: Types.ObjectId, ref: 'AssessmentType'})
  assessmentTypeId: Types.ObjectId;

  @Prop({ required: true, type: Object })
  title: { [key: string]: string }; // e.g., { en: 'TitleInEnglish', es: 'TitleInSpanish' }

  @Prop({ required: true, type: Object })
  price: { [key: string]: string }; 

  @Prop({ required: true, type: Object })
  description: { [key: string]: string };

  @Prop({ type:String , default:"" })
  thumbnail: string; 

  @Prop({ type:Number, default: 86400})  // timeperiod for which the assessment will be activated for users, once they started (24hours by default in sec) 
  expiryInterval: number; 

  @Prop({
    type: String,
    enum: Object.values(AssessmentStatus),
    default: AssessmentStatus.DRAFT
  })
  status: AssessmentStatus; 

  @Prop({ type:Boolean, default: true })
  isActive: boolean; 

  @Prop({ type:Boolean, default: false })
  isArchived: boolean; 

  @Prop({ type:Boolean, default: false })
  isLeadershipAssessment: boolean; 

  @Prop({ type:Boolean, default: false })
  isDeleted: boolean;

 
}

export const AssessmentSchema = SchemaFactory.createForClass(Assessment);
