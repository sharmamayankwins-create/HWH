import { PartialType } from "@nestjs/mapped-types";

export class CreateCompanyDto {
    id?: string;
    companyName?: string;
    logo?: string;
  
    address: {
      streetAddress: string;
      streetAddress2?: string;
      city: string;
      state: string;
      zipcode: string;
      country: string;
      cityId?: string;
      stateId?: string;
      countryId?: string;
    };
  
    primaryContact?: {
      primaryFirstName?: string;
      primaryLastName?: string;
      primaryMobileNumber?: string;
      primaryEmail?: string;
    };
  
    alternateContact?: {
      alternateFirstName?: string;
      alternateLastName?: string;
      alternateMobileNumber?: string;
      alternatePrimaryNumber?: string;
      alternateEmail?: string;
    };
  
    isActive?: boolean;
    isDeleted?: boolean;
    createdBy?: string;
    updatedBy?: string;
  }
  

export class GetCompanyDto {
    id: string;
}


export class UpdateCompanyDto extends PartialType(CreateCompanyDto) { }
