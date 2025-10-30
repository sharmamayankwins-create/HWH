import {
  IsString,
  IsOptional,
  IsBoolean,
  IsArray,
  IsNumber,
  IsObject,
  IsEmail,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ObjectId } from 'bson';

export class IAddress {
  @IsString()
  streetAddress: string;

  @IsOptional()
  @IsString()
  streetAddress2: string;

  @IsString()
  city: string;

  @IsString()
  state: string;

  @IsString()
  zipcode: string;

  @IsString()
  country: string;
}

export class IContactDetails {
  @IsString()
  phoneNumber: string;

  @IsOptional()
  @IsString()
  altPhoneNumber: string;
}

class GoogleCalendarTokens {
  @IsString()
  access_token?: string;

  @IsString()
  refresh_token?: string;

  @IsNumber()
  expiry_date?: number;

  @IsString()
  scope?: string;

  @IsString()
  token_type?: string;
}
class GoogleCalendarUserInfo {
  @IsString()
  userId?: string;

  @IsEmail()
  email?: string;
}


export class ILoginUserData {
  @IsString()
  userId: string;

  @IsString()
  timezone: string;

  @IsNumber()
  iat: number;

  @IsNumber()
  exp: number;

  @IsString()
  _id: string;

  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsEmail()
  email: string;

  @IsString()
  companyId: ObjectId;

  @IsString()
  userType: string;

  @IsString()
  userTypeName: string;

  @IsString()
  password: string;

  @IsArray()
  @IsString({ each: true })
  roles: string[];

  @IsArray()
  @IsString({ each: true })
  roleNames: string[];

  @IsString()
  token: string;

  @IsBoolean()
  isEmailVerified: boolean;

  @IsBoolean()
  isActive: boolean;

  @IsString()
  loginType: string;

  @IsObject()
  key: Record<string, any>;

  @IsBoolean()
  isDeleted: boolean;

  @IsString()
  createdAt: string;

  @IsString()
  updatedAt: string;

  @IsString()
  updatedBy: string;

  @IsString()
  gender: string;

  @IsString()
  profileImageUrl: string;

  @IsString()
  bio: string;

  @ValidateNested()
  @Type(() => IAddress)
  address: IAddress;

  @ValidateNested()
  @Type(() => IContactDetails)
  contactDetails: IContactDetails;

  @IsString()
  meetingLink: string;

  @IsString()
  lang: string;

  @IsString()
  langCode: string; //lang param will be deleted and langCode will code will work in futhere , for know kept both so that old and new code dont break

  @IsString()
  stripeCustomerId: string;

  @IsString()
  coachId: string;

  @IsBoolean()
  googleCalendarSyncEnabled: boolean;

  @IsString()
  googleCalendarId?: string;

  @ValidateNested()
  @Type(() => GoogleCalendarTokens)
  googleCalendarTokens?: GoogleCalendarTokens;

  @ValidateNested()
  @Type(() => GoogleCalendarUserInfo)
  googleCalendarUserInfo?: GoogleCalendarUserInfo;

}

export class IContext {
  @IsArray()
  @IsString({ each: true })
  args: string[];

  @ValidateNested()
  @Type(() => ILoginUserData)
  user: ILoginUserData;
}
