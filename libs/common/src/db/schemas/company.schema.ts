import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';

export type CompanyDocument = Company & Document;

@Schema({ timestamps: true })
export class Company {
  [x: string]: any | ObjectId;

  @Prop({ required: true })
  companyName?: string;

  @Prop({ type:String })
  logo: string;

  @Prop({
    type: {
      streetAddress: { type: String, required: false },
      streetAddress2: { type: String, required: false },
      city: { type: String, required: false },
      state: { type: String, required: false },
      zipcode: { type: String, required: false },
      country: { type: String, required: false },
      cityId: { type: String, required: false },
      stateId: { type: String, required: false },
      countryId: { type: String, required: false },
    },
  })
  address: {
    streetAddress: string;
    streetAddress2: string;
    city: string;
    state: string;
    zipcode: string;
    country: string;
  };

  @Prop({
    type: {
      primaryFirstName: { type: String, required: false },
      primaryLastName: { type: String, required: false },
      primaryMobileNumber: { type: String, required: false },
      primaryEmail: { type: String, required: false },
    },
    required: true,
  })
  primaryContact: {
    primaryFirstName?: string;
    primaryLastName?: string;
    primaryMobileNumber?: string;
    primaryEmail?: string;
  };

  @Prop({
    type: {
      alternateFirstName: { type: String, required: false },
      alternateLastName: { type: String, required: false },
      alternateMobileNumber: { type: String, required: false },
      alternateEmail: { type: String, required: false },
    },
    required: false,
  })
  alternateContact: {
    alternateFirstName?: string;
    alternateLastName?: string;
    alternateMobileNumber?: string;
    alternateEmail?: string;
  };

  @Prop({ type: Object })
  pdfConfig: object;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;
}

export const CompanySchema = SchemaFactory.createForClass(Company);
