import { objectIdPattern } from '@app/common';
import * as Joi from 'joi';

/**
 * Validation schemas for "Register User" request
 */
export const registerUser = Joi.object({
  firstName: Joi.string().min(3).max(50).required(),
  lastName: Joi.string().optional().allow(null, ''),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  userType: Joi.string()
    .pattern(objectIdPattern)
    .message('userType must be a valid')
    .required(),
  timezone: Joi.string()
    .required()
    .messages({
      'any.only': 'timezone must be a valid IANA timezone string',
      'string.base': 'timezone must be a string',
      'any.required': 'timezone is required'
    }),
});

/**
 * Validation schema for the "Login User" request
 */
export const loginUser = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
  timezone: Joi.string()
    .required()
    .messages({
      'any.only': 'timezone must be a valid IANA timezone string',
      'string.base': 'timezone must be a string',
      'any.required': 'timezone is required'
    }),
});

/**
 *Validation schemas for "Forget Password" request
 */
export const forgotPassword = Joi.object({
  email: Joi.string().email().required(),
});

/**
 * Validation schema for the "Reset Password" request
 */
export const resetPassword = Joi.object({
  token: Joi.string().required(),
  password: Joi.string().min(8).required(),
});

/**
 * Validation schema for the "Verify Email" request
 */
export const verifyEmail = Joi.object({
  token: Joi.string().required(),
});

/**
 * Validation schema for the "Refresh Token" request
 */
export const refreshToken = Joi.object({
  refreshToken: Joi.string().required(),
});

export const socialLoginSchema = Joi.object({
  token: Joi.string().required(),
  timezone: Joi.string()
    .required()
    .messages({
      'any.only': 'timezone must be a valid IANA timezone string',
      'string.base': 'timezone must be a string',
      'any.required': 'timezone is required'
    }),
});
