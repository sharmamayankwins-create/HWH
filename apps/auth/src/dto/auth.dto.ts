import { objectIdPattern, SocialTypes } from '@app/common';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { ObjectId } from 'mongodb';

/**
 * DTO for registering a new user.
 *
 * Defines the structure and types of the data expected when creating a user.
 */
export class RegisterUserDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  firstName: string;

  @IsOptional()
  @IsString()
  lastName: string;

  @IsString()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string;

  @IsString()
  @Matches(objectIdPattern, { message: 'userType must be a valid ObjectId' })
  userType: ObjectId;

  @IsString()
  @IsNotEmpty()
  timezone: string;

}

/**
 * DTO for login a user.
 * Defines the structure and types of the data expected when creating a user.
 */
export class LoginUserDto {
  @IsString()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsString()
  @IsNotEmpty()
  timezone: string;
}

/**
 * DTO for forgetting password.
 * Used when a user requests to reset their password by providing their email.
 */
export class ForgetPasswordDto {
  @IsString()
  @IsNotEmpty()
  email: string;
}

/**
 *DTO for resetting password.
 * Used when a user resets their password using a valid token and new password.
 */
export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsString()
  @MinLength(8)
  @IsNotEmpty()
  password: string;
}

/**
 *DTO for verifying email.
 * Used when a user verifies their email address using a verification token.
 */
export class VerifyEmailDto {
  @IsString()
  @IsNotEmpty()
  token: string;
}

/**
 *DTO for refreshing authentication token.
 * Used when a user requests a new access token using a valid refresh token.
 */
export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}

/**
 * DTO for login a user.
 * Defines the structure and types of the data expected when creating a user.
 */
export class socialLoginDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsString()
  @IsNotEmpty()
  timezone: string;

  @IsString()
  @IsNotEmpty()
  loginType: SocialTypes;
}
