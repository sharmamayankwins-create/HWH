import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';

export type CobrandingDocument = CoBranding & Document;

@Schema({ timestamps: true, collection: 'co_brandings' })
export class CoBranding {
  [x: string]: any | ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  userId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Company' })
  companyId: Types.ObjectId;

  @Prop({ required: false })
  companyName: string;

  @Prop({ required: false })
  logo: string;

  @Prop({ required: false })
  base64Logo: string;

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

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: false })
  isDeleted: boolean;

  @Prop({ default: false })
  isEnabled: boolean;
}

export const CoBrandingSchema = SchemaFactory.createForClass(CoBranding);
