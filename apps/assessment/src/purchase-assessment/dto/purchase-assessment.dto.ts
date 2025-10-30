import {
  IsNotEmpty,
  IsOptional,
  IsInt,
  Min,
  IsString,
  IsEmail,
  IsNumber,
  ValidateIf,
  IsBoolean,
} from 'class-validator';

export class GetTotalsDto {
  @IsNotEmpty()
  @IsString()
  assessmentId: string;

  @IsOptional()
  @IsString()
  couponCode?: string;

  @IsNotEmpty()
  @IsInt()
  @Min(1)
  qty: number;

  @IsOptional()
  @IsString()
  userId?: string;
}

export class PurchaseAssessmentDto {
  @IsString()
  stripeToken: string;

  @IsOptional()
  @IsString()
  userId?: string | null;

  @ValidateIf((o) => !o.userId)
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsOptional()
  @IsString()
  lastName?: string | null;

  @ValidateIf((o) => !o.userId)
  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  gender?: string | null;

  @IsString()
  @IsOptional()
  userType: string;

  @IsString()
  assessmentId: string;

  @IsOptional()
  @IsString()
  couponId?: string | null;

  @IsNumber()
  @Min(1)
  qty: number;

  @IsNumber()
  baseAmount: number;

  @IsNumber()
  totalAmount: number;

  @IsOptional()
  @IsNumber()
  discountAmount?: number | null;

  @IsNumber()
  payableAmount: number;
}

export class SearchDto {
  @IsInt()
  page: number;

  @IsNumber()
  limit: number;

  @IsOptional()
  @IsString()
  search?: string;

  @IsString()
  sortField: string;

  @IsString()
  sortOrder: string;

  @IsOptional()
  @IsString()
  userType?: string;

  @IsBoolean()
  onlyOwnPurchases: boolean;
}
