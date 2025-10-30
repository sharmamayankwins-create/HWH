import * as Joi from 'joi';
import { objectIdPattern } from '@app/common';

export const getTotalsSchema = Joi.object({
  assessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('Assessment Id must be a valid ObjectId')
    .required(),
  couponCode: Joi.string().optional().allow('', null),
  qty: Joi.number().min(1).required(),
  userId: Joi.string()
    .pattern(objectIdPattern)
    .message('User Id must be a valid')
    .optional()
    .allow('', null),
});

export const purchaseAssessmentSchema = Joi.object({
  stripeToken: Joi.when('payableAmount', {
    is: 0,
    then: Joi.string().optional().allow('', null),
    otherwise: Joi.string().required(),
  }),
  userId: Joi.string()
    .pattern(objectIdPattern)
    .message('user Id must be a valid')
    .optional()
    .allow('', null),
  firstName: Joi.when('userId', {
    is: Joi.string().valid('', null).required(),
    then: Joi.string().required(),
    otherwise: Joi.string().optional().allow('', null),
  }),
  lastName: Joi.string().optional().allow(null, ''),
  email: Joi.when('userId', {
    is: Joi.valid('', null).required(),
    then: Joi.string().email().required(),
    otherwise: Joi.string().optional().allow('', null),
  }),
  gender: Joi.string().optional().allow('', null),
  userType: Joi.when('userId', {
    is: Joi.valid('', null).required(),
    then: Joi.string()
      .required()
      .pattern(objectIdPattern)
      .message('User Type Id must be a valid'),
    otherwise: Joi.string().optional().allow('', null),
  }),
  assessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('Assessment Id must be a valid')
    .required(),
  couponId: Joi.string()
    .pattern(objectIdPattern)
    .message('Coupon Code Id must be a valid')
    .optional()
    .allow('', null),
  qty: Joi.number().min(1).required(),
  baseAmount: Joi.number().required(),
  totalAmount: Joi.number().required(),
  discountAmount: Joi.number().optional().allow('', null),
  payableAmount: Joi.number().required(),
});

export const searchDtoSchema = Joi.object({
  page: Joi.number().optional().allow(null, ''),
  limit: Joi.number().optional().allow(null, ''),
  search: Joi.string().optional().allow(null, ''),
  sortField: Joi.string().optional().allow(null, ''),
  sortOrder: Joi.string().allow('desc', 'asc').optional().allow(null, ''),
  UserType: Joi.string().optional().allow(null, ''),
});
