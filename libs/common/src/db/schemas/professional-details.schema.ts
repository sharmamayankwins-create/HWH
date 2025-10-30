import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ProfessionalDetailsDocument = ProfessionalDetails & Document;

class CertificateImage {
  @Prop({ required: true })
  img: string;
}
@Schema({ timestamps: true, collection: 'professional_details' })
export class ProfessionalDetails {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  type: string;

  @Prop({})
  school: string;

  @Prop({})
  degree: string;

  @Prop({})
  field: string;

  @Prop({ type: Date })
  startDate: Date;

  @Prop({ type: Date })
  endDate?: Date;

  @Prop({})
  organization: string;

  @Prop({})
  department: string;

  @Prop({})
  position: string;

  @Prop({ default: false })
  isDeleted: boolean;

  @Prop({})
  certificate: string;

  @Prop({})
  experience: string;
  @Prop({ required: false })
  description?: string;

  @Prop({})
  certificationName: string;

  @Prop({})
  issuedBy: string;

  @Prop({ type: Types.ObjectId, ref: 'GlobalCode' })
  coachingLevel: string;

  @Prop({ required: false })
  comments?: string;

  @Prop()
  isCurrentWorking: boolean;

  @Prop({ type: [{ img: String }], required: false, default: undefined })
  certificateImages?: CertificateImage[];
}

export const ProfessionalDetailsSchema =
  SchemaFactory.createForClass(ProfessionalDetails);
