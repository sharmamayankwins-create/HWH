import { objectIdPattern } from '@app/common';
import * as Joi from 'joi';

//Create Coupon
export const createCoupon = Joi.object({
  couponCode: Joi.string().required(),
  discountType: Joi.string().required(),
  discountValue: Joi.number().min(1).required(),
  usageType: Joi.string().required(),
  couponCategory: Joi.string().required(),
  expirationDate: Joi.date().iso().greater('now').required(),
  description: Joi.string().max(1000).optional().allow(null, ''),
});
//Update Coupon
export const updateCoupon = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('couponId must be a valid id')
    .required(),
  couponCode: Joi.string().optional().allow(null, ''),
  discountType: Joi.string().optional().allow(null, ''),
  discountValue: Joi.number().min(1).optional().allow(null, ''),
  usageType: Joi.string().optional().allow(null, ''),
  couponCategory: Joi.string().optional().allow(null, ''),
  expirationDate: Joi.date().optional().allow(null, ''),
  description: Joi.string().max(1000).optional().allow(null, ''),
  isActive: Joi.boolean().optional().allow(null, ''),
});
//Delete Coupon
export const deleteCoupon = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('couponId must be a valid id')
    .required(),
});
//Get Coupons
export const getCoupon = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid ObjectId')
    .required(),
});
//Get Coupons
export const updateCouponStatus = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('couponId must be a valid id')
    .required(),
  isActive: Joi.boolean().required(),
});
//Get Available Coupons
export const getAvailableCoupons = Joi.object({
  clientId: Joi.string().optional(),
});
