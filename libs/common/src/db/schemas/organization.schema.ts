import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';

export type OrganizationDocument = Organization & Document;

@Schema({ timestamps: true })
export class Organization {
   [x: string]: any | ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Comapany', required: true })
  companyId: Types.ObjectId; 
    
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId; 

  @Prop({ type:String })
  name: string;

  @Prop({ type: String, required: true })
  sponsorName: string;

  @Prop({ type: String, required: true })
  sponsorEmail: string;

  @Prop({ type: Boolean, default: true})
  isActive: boolean;

  @Prop({ type: Boolean, default: false})
  isDeleted: boolean;
}

export const OrganizationSchema = SchemaFactory.createForClass(Organization);
