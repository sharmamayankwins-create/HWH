import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

// DTO for creating a new coupon with required and optional fields
export class CreateCouponDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  id?: string;

  @IsString()
  @IsNotEmpty()
  couponCode: string;

  @IsNumber()
  discountValue: number;

  @IsNumber()
  discountType: number;

  @IsString()
  @IsNotEmpty()
  usageType: string;

  @IsString()
  @IsNotEmpty()
  couponCategory: string;

  @Type(() => Date)
  @IsDate()
  expirationDate: Date;

  @IsOptional()
  @IsString()
  description?: string;

  @IsBoolean()
  isActive: boolean;
}

// DTO for update a existing coupon
export class UpdateCouponDto extends PartialType(CreateCouponDto) {}

// DTO for deleting a coupon(requires the ID of the coupon)
export class DeleteCouponDto {
  @IsString()
  @IsNotEmpty()
  id: string;
}
// DTO for fetching a coupon (require the ID of the coupon)
export class GetCouponDto {
  @IsString()
  @IsNotEmpty()
  id: string;
}

// DTO for searching and listing coupons
// It includes pagination, sorting, and optional search parameters
export class SearchDto {
  page: any;
  limit: any;
  search?: string;
  sortField: string;
  sortOrder: string;
}

// DTO for updating the status(active/inactive) of a coupon
export class UpdateCouponStatusDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsBoolean()
  isActive: boolean;

  @IsString()
  updatedBy?: string;
}

export class GetAvailableCouponsDto {
  @IsString()
  @IsNotEmpty()
  clientId?: string;
}
