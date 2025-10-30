import * as Joi from 'joi';

// Reusable schemas for nested objects
const addressSchema = Joi.object({
  streetAddress: Joi.string().optional().allow(null, ''),
  streetAddress2: Joi.string().optional().allow(null, ''),
  city: Joi.string().optional().allow(null, ''),
  state: Joi.string().optional().allow(null, ''),
  zipcode: Joi.string().optional().allow(null, ''),
  country: Joi.string().optional().allow(null, ''),
  cityId: Joi.string().optional().allow(null, ''),
  stateId: Joi.string().optional().allow(null, ''),
  countryId: Joi.string().optional().allow(null, ''),
});

const contactDetailsSchema = Joi.object({
  phoneNumber: Joi.string().optional().allow(null, ''),
  altPhoneNumber: Joi.string().optional().allow(null, ''),
});

// Main schemas
export const createCoachSchema = Joi.object({
  firstName: Joi.string().min(3).max(50).required(),
  lastName: Joi.string().optional().allow(null, ''),
  profileImageUrl: Joi.string().optional().allow(null, ''),
  bio: Joi.string().optional().allow(null, ''),
  email: Joi.string().email().required(),
  gender: Joi.string().required(),
  category: Joi.string().required(),
  address: addressSchema,
  contactDetails: contactDetailsSchema,
  notes: Joi.string().optional().allow(null, ''),
  language: Joi.string().optional().allow(null, ''),
});

export const updateCoachSchema = Joi.object({
  id: Joi.string().required(),
  firstName: Joi.string().min(3).max(50),
  lastName: Joi.string().optional().allow(null, ''),
  profileImageUrl: Joi.string().optional().allow(null, ''),
  bio: Joi.string().optional().allow(null, ''),
  email: Joi.string().email(),
  gender: Joi.string().optional().allow(null, ''),
  category: Joi.string().optional().allow(null, ''),
  address: addressSchema,
  contactDetails: contactDetailsSchema,
  notes: Joi.string().optional().allow(null, ''),
  language: Joi.string().optional().allow(null, ''),
});

export const removeCoachSchema = Joi.object({
  id: Joi.string().required(),
});

export const getCoachSchema = Joi.object({
  id: Joi.string().required(),
});

export const updateCoachStatusSchema = Joi.object({
  id: Joi.string().required(),
  isActive: Joi.string().valid(true, false).required(),
});

export const assignCoachSchema = Joi.object({
  id: Joi.string().required(),
  coachId: Joi.string().required(),
});

export const searchDtoSchema = Joi.object({
  page: Joi.number().optional().allow(null, ''),
  limit: Joi.number().optional().allow(null, ''),
  search: Joi.string().optional().allow(null, ''),
  sortField: Joi.string().optional().allow(null, ''),
  sortOrder: Joi.string().allow('desc', 'asc').optional().allow(null, ''),
  type: Joi.string().optional().allow(null, ''),
  categoryId: Joi.string().optional().allow(null, ''),
});
