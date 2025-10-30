import Joi from 'joi';
import { objectIdPattern } from '@app/common';

export const getCompanySchema = Joi.object({
  id: Joi.string().pattern(objectIdPattern).message('CompanyId must be valid'),
});

export const updateCompanySchema = Joi.object({
  companyName: Joi.string().min(3).max(50).required(),
  logo: Joi.string().optional().allow(null, ''),
  address: Joi.object({
    streetAddress: Joi.string().required(),
    streetAddress2: Joi.string().optional().allow(null, ''),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipcode: Joi.string().min(5).max(9).required(),
    country: Joi.string().required(),
    cityId: Joi.string().optional().allow(null, ''),
    stateId: Joi.string().optional().allow(null, ''),
    countryId: Joi.string().optional().allow(null, ''),
  }),

  primaryContact: Joi.object({
    primaryFirstName: Joi.string().required(),
    primaryLastName: Joi.string().optional().allow(null, ''),
    primaryMobileNumber: Joi.string().optional().allow(null, ''),
    primaryEmail: Joi.string().email().required(),
  }),
  alternateContact: Joi.object({
    alternateFirstName: Joi.string().min(3).max(50).optional().allow(null, ''),
    alternateLastName: Joi.string().optional().allow(null, ''),
    alternateMobileNumber: Joi.string().optional().allow(null, ''),
    alternateEmail: Joi.string().email().optional().allow(null, ''),
  }),
});

//for testing
export const createCompanySchema = Joi.object({
  companyName: Joi.string().min(3).max(50).required(),
  address: Joi.object({
    streetAddress: Joi.string().required(),
    streetAddress2: Joi.string().optional().allow(null, ''),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipcode: Joi.string().required(),
    country: Joi.string().required(),
    cityId: Joi.string().optional().allow(null,''),
    stateId: Joi.string().optional().allow(null,''),
    countryId: Joi.string().optional().allow(null,''),
  }),

  primaryContact: Joi.object({
    primaryFirstName: Joi.string().required(),
    primaryLastName: Joi.string().optional().allow(null, ''),
    primaryMobileNumber: Joi.string().optional().allow(null, ''),
    primaryEmail: Joi.string().email().required(),
  }),
  alternateContact: Joi.object({
    alternateFirstName: Joi.string().optional(),
    alternateLastName: Joi.string().optional().allow(null, ''),
    alternateMobileNumber: Joi.string().optional().allow(null, ''),
    alternateEmail: Joi.string().email().optional().allow(null, ''),
  }),
});

export const getUserProfileSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('Id must be valid')
    .optional()
    .allow(null, ''),
});
