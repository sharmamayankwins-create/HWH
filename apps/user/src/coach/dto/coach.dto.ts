import { PartialType } from '@nestjs/mapped-types';
import {
  IsString,
  IsOptional,
  IsEmail,
  IsBoolean,
  IsArray,
  ValidateNested,
  IsNumber,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AddressDto {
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

  @IsOptional()
  @IsString()
  cityId?: string;

  @IsOptional()
  @IsString()
  stateId?: string;

  @IsOptional()
  @IsString()
  countryId?: string;
}

export class ContactDetailsDto {
  @IsString()
  phoneNumber: string;

  @IsString()
  altPhoneNumber: string;
}

export class CreateCoachDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsObject()
  gender?: object;

  @IsArray()
  @IsString({ each: true })
  roles: object[];

  @IsOptional()
  @IsObject()
  category?: object;

  @IsOptional()
  @IsObject()
  companyId?: object;

  @IsOptional()
  @IsString()
  profileImageUrl?: string;

  @IsOptional()
  @IsString()
  bio?: string;

  @ValidateNested()
  @Type(() => AddressDto)
  address: AddressDto;

  @ValidateNested()
  @Type(() => ContactDetailsDto)
  contactDetails: ContactDetailsDto;

  @IsBoolean()
  isActive: boolean;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsObject()
  language?: object;

  @IsOptional()
  @IsObject()
  createdBy?: object;

  @IsOptional()
  @IsBoolean()
  isEmailVerified?: boolean;

  @IsOptional()
  @IsString()
  password?: string;

  @IsOptional()
  @IsObject()
  updatedBy?: object;
}
export class UpdateCoachDto extends PartialType(CreateCoachDto) {}

export class RemoveCoachDto {
  @IsString()
  id: string;
}

export class GetCoachDto {
  @IsString()
  id: string;
}

export class SearchDto {
  @IsNumber()
  page: any;

  @IsNumber()
  limit: any;

  @IsOptional()
  @IsString()
  search?: string;

  @IsString()
  sortField: string;

  @IsString()
  sortOrder: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  categoryId?: string;
}
