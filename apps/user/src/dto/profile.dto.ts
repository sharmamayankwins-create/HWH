import { ProfessionalDetailsType } from '@app/common';
import { PartialType } from '@nestjs/mapped-types';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { ObjectId } from 'mongodb';

export class EducationDto {
  id?: string; // Required only for updates
  userId?: object;
  school: string;
  degree: string;
  field: string;
  startDate: Date;
  endDate?: Date; // Nullable for ongoing education
}

export class UpdateEducationDto extends PartialType(EducationDto) {}

export class RemoveDto {
  id: string;
}

export class GetDto {
  id: string;
}
export class ExperienceDto {
  id?: string;
  userId?: object;
  organization: string;
  department: string;
  position: string;
  startDate: Date;
  endDate?: Date;
}

export class UpdateExperienceDto extends PartialType(ExperienceDto) {}

export class SpecializationDto {
  id?: string;
  userId?: object;
  certification: string;
  experience: string;
  description?: string;
}

export class UpdateSpecializationsDto extends PartialType(SpecializationDto) {}

export class HwhExperienceDto {
  id?: string;
  userId?: object;
  coachingLevel: string;
  // certificationInformation: string;
  comments?: string;
  joiningDate: Date;
}

export class UpdateHwhExperienceDto extends PartialType(HwhExperienceDto) {}
export class CertificateImage {
  img: string;
}
export class CreateProfessionalDetailsDto {
  id?: string;
  userId: object;

  @IsEnum(ProfessionalDetailsType)
  @IsNotEmpty()
  type: ProfessionalDetailsType;

  // Education fields
  school?: string;
  degree?: string;
  field?: string;
  startDate: string;
  endDate?: string;

  // Experience fields
  organization?: string;
  isCurrentWorking?: boolean;
  department?: string;
  position?: string;

  // Specialization fields
  certificate?: string;
  experience?: string;
  description?: string;

  // Courses & Certifications
  certificationName?: string;
  issuedBy?: string;
  certificateImages?: CertificateImage[];

  // HWH Experience fields
  coachingLevel?: object;
  comments?: string;
  isDeleted?: boolean;
}

export class UpdateProfessionalDetailsDto extends PartialType(
  CreateProfessionalDetailsDto,
) {}

export class ChangePasswordDto {
  oldPassword: string;
  newPassword: string;
}
class AddressDto {
  streetAddress?: string;
  streetAddress2?: string;
  city?: string;
  state?: string;
  zipcode?: string;
  country?: string;
  cityId?: string;
  stateId?: string;
  countryId?: string;
}

class ContactDetailsDto {
  phoneNumber?: string;
  altPhoneNumber?: string;
}

export class UpdateProfileDto {
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  bio?: string;
  email?: string;
  gender?: string;
  category?: string;
  userType?: string;
  address?: AddressDto;
  contactDetails?: ContactDetailsDto;
  notes?: string;
  language?: string;
  meetingLink?: string;
}

export class GetDetailByTypeDto {
  type: string;
}

export class removeCertificateImageDto {
  id: ObjectId;
  imageId: ObjectId;
}

//Coach Testimony
export class createTestimonyDto {
  feedback: String;
  feedbackBy: String;
}
//Coach Testimony
export class updateTestimonyDto {
  id: ObjectId;
  feedback: String;
  feedbackBy: String;
}
export class deleteTestimonyDto {
  id: ObjectId;
}

export class SearchDto {
  page: any;
  limit: any;
  search?: string;
  sortField: string;
  sortOrder: string;
}
export class TimezoneDto {
  timezone: string;
}
