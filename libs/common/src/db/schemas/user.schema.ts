import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, ObjectId, Types } from 'mongoose';
import { SocialKeyTypes, SocialTypes } from '../../enums';
export type UserDocument = User & Document;

class GoogleCalendarTokens {
  @Prop()
  access_token?: string;

  @Prop()
  refresh_token?: string;

  @Prop()
  expiry_date?: number;

  @Prop()
  scope?: string;

  @Prop()
  token_type?: string;
}
class GoogleCalendarUserInfo {
  @Prop()
  userId?: string;

  @Prop()
  email?: string;
}
@Schema({ timestamps: true })
export class User {
  [x: string]: any | ObjectId;

  @Prop({ required: false })
  firstName: string;

  @Prop({ required: false })
  lastName: string;

  @Prop({ required: false })
  profileImageUrl: string;

  @Prop({ required: false })
  bio: string;

  @Prop({ required: true })
  email: string;

  @Prop({ type: Types.ObjectId, ref: 'Company' })
  companyId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GlobalCode' })
  category: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GlobalCode' })
  userType: Types.ObjectId;

  @Prop({ required: false })
  password: string;

  @Prop({ type: [Types.ObjectId], ref: 'Role', default: [] })
  roles: Types.ObjectId[];

  @Prop({ type: Types.ObjectId, ref: 'GlobalCode' })
  gender: Types.ObjectId;

  @Prop({ required: false }) //Token is used to verify email after registration
  token: string;

  @Prop({ required: false }) // Token is used to reset password
  resetPasswordToken: string;

  @Prop({default:'America/New_York'})
  timezone: string;

  @Prop({ default: false })
  isEmailVerified: boolean;

  @Prop({ default: true })
  isActive: boolean;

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
      phoneNumber: { type: String, required: false },
      altPhoneNumber: { type: String, required: false },
    },
  })
  contactDetails: {
    phoneNumber: string;
    altPhoneNumber: string;
  };

  @Prop({
    enum: SocialTypes,
    type: String,
    required: false,
    default: SocialTypes.EMAIL, // Default to EMAIL if no social login type
  })
  loginType: SocialTypes;

  @Prop({
    type: Map,
    of: String,
    default: {},
  })
  key: Map<SocialKeyTypes, string>; // Stores auth tokens or social provider IDs as key-value pairs

  @Prop({ default: false })
  isDeleted: boolean;



  @Prop({ type: Types.ObjectId, ref: 'User' })
  coachId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  coachAssignedBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy: Types.ObjectId;

  @Prop()
  notes: string;

  @Prop({ type: Types.ObjectId, ref: 'GlobalCode' })
  language: Types.ObjectId;

  @Prop({ required: false })
  meetingLink?: string;

  @Prop({ required: false })
  
  stripeCustomerId?: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  teamAdminId: Types.ObjectId; 

  @Prop({ type: Date, required: false })
  teamJoinDate: Date;

  @Prop({ default: false })
  isMigratedUser: boolean; // to check if user us migrated form the old db 

  @Prop({ default: false })
  googleCalendarSyncEnabled: boolean;

  @Prop({ required: false })
  googleCalendarId: string;

  @Prop({ type: GoogleCalendarTokens })
  googleCalendarTokens?: GoogleCalendarTokens;

  @Prop({ type: GoogleCalendarUserInfo })
  googleCalendarUserInfo?: GoogleCalendarUserInfo;
}
export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.index({ email: 1, isDeleted: 1 }, { name: 'email_login_idx' });
UserSchema.index({ loginType: 1, isDeleted: 1 }, { name: 'loginType_idx' });