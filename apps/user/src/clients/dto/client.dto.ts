import { PartialType } from '@nestjs/mapped-types';
import {
  IsString,
  IsOptional,
  IsEmail,
  IsBoolean,
  IsObject,
  ValidateNested,
  IsNumber,
  IsMongoId,
  IsArray,
  ArrayNotEmpty,
  IsDefined,
  IsNotEmpty,
  Matches,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ObjectId } from 'mongodb';

export class AddressDto {
  @IsString()
  streetAddress: string;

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



export class CreateClientDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsDefined({ message: 'FirstName is required' })
  @IsNotEmpty({ message: 'FirstName cannot be empty' })
  @Matches(/^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/, {
    message:
      'First name must contain only letters, spaces, apostrophes, or hyphens',
  })
  @IsString()
  firstName: string;

  @IsString()
  @IsOptional()
  @Matches(/^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/, {
    message:
      'Last name must contain only letters, spaces, apostrophes, or hyphens',
  })
  lastName: string;

  @Transform(({ value }) => value?.toLowerCase())
  @IsEmail({}, { message: 'Email must be in a valid format' })
  @IsDefined({ message: 'Email is required' })
  @IsNotEmpty({ message: 'Email cannot be empty' })
  email: string;

  // @IsMongoId()
  @IsDefined({ message: 'Gender is required' })
  @IsNotEmpty({ message: 'Gender cannot be empty' })
  gender: object;

  // @IsMongoId()
  @IsOptional()
  userType?: object;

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
  @IsMongoId()
  coachId?: object;

  @IsOptional()
  @IsObject()
  updatedBy?: object;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  // @IsMongoId()
  language?: object;

  @IsOptional()
  @IsBoolean()
  isEmailVerified: boolean;

  @IsOptional()
  // @IsMongoId()
  createdBy?: object;

  @IsOptional()
  // @IsMongoId()
  companyId?: object;

  @IsOptional()
  roles?: object[];

  @IsOptional()
  @IsString()
  password?: string;

  @IsOptional()
  @IsMongoId()
  teamAdminId?: object;

  @IsOptional()
  teamJoinDate: Date;
}

export class ImportClientDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsDefined({ message: 'FirstName is required' })
  @IsNotEmpty({ message: 'FirstName cannot be empty' })
  @Matches(/^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/, {
    message:
      'First name must contain only letters, spaces, apostrophes, or hyphens',
  })
  @IsString()
  firstName: string;

  @IsString()
  @IsOptional()
  @Matches(/^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/, {
    message:
      'Last name must contain only letters, spaces, apostrophes, or hyphens',
  })
  lastName: string;

  @Transform(({ value }) => value?.toLowerCase())
  @IsEmail({}, { message: 'Email must be in a valid format' })
  @IsDefined({ message: 'Email is required' })
  @IsNotEmpty({ message: 'Email cannot be empty' })
  email: string;

  @IsDefined({ message: 'Gender is required' })
  @IsNotEmpty({ message: 'Gender cannot be empty' })
  gender: ObjectId;

  @IsOptional()
  userType?: ObjectId;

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
  coachId?: ObjectId;

  @IsOptional()
  @IsObject()
  updatedBy?: ObjectId;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  language?: ObjectId;

  @IsOptional()
  @IsBoolean()
  isEmailVerified: boolean;

  @IsOptional()
  createdBy?: ObjectId;

  @IsOptional()
  roles?: object[];

  @IsOptional()
  @IsString()
  password?: string;

}
export class UpdateClientDto extends PartialType(CreateClientDto) {}

export class RemoveClientDto {
  @IsString()
  id: string;
}

export class GetClientDto {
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
  coachId?: string;

  @IsOptional()
  @IsString()
  userType?: string;

  @IsOptional()
  @IsBoolean()
  pagination?: boolean;
}

export class GetByEmailForAssessmentDto {
  @IsString()
  email: string;

  @IsString()
  assessmentId?: string;
}

export class ValidateClientEmailForTeamDto {
  @IsString()
  email: string;
}

export class LinkClientsWithTeamDto {
  @IsArray()
  @ArrayNotEmpty({ message: 'Email Ids array should not be empty' })
  @Type(() => String)
  emailIds: string[];
}
