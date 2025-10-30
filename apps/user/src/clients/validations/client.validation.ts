import * as Joi from 'joi';

const objectIdPattern = /^[0-9a-fA-F]{24}$/;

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
export const createClientSchema = Joi.object({
  firstName: Joi.string().min(3).max(50).required(),
  lastName: Joi.string().optional().allow(null, ''),
  profileImageUrl: Joi.string().optional().allow(null, ''),
  bio: Joi.string().optional().allow(null, ''),
  email: Joi.string().email().required(),
  gender: Joi.string().required(),
  userType: Joi.string().optional(),
  address: addressSchema,
  contactDetails: contactDetailsSchema,
  notes: Joi.string().optional().allow(null, ''),
  language: Joi.string().optional().allow(null, ''),
});

export const updateClientSchema = Joi.object({
  id: Joi.string().required(),
  firstName: Joi.string().min(3).max(50),
  lastName: Joi.string().optional().allow(null, ''),
  profileImageUrl: Joi.string().optional().allow(null, ''),
  bio: Joi.string().optional().allow(null, ''),
  email: Joi.string().email(),
  gender: Joi.string().optional().allow(null, ''),
  userType: Joi.string().optional().allow(null, ''),
  address: addressSchema,
  contactDetails: contactDetailsSchema,
  notes: Joi.string().optional().allow(null, ''),
  language: Joi.string().optional().allow(null, ''),
});

export const removeClientSchema = Joi.object({
  id: Joi.string().required(),
});

export const getClientSchema = Joi.object({
  id: Joi.string().required(),
});

export const updateClientStatusSchema = Joi.object({
  id: Joi.string().required(),
  isActive: Joi.string().valid(true, false).required(),
});

export const assignCoachSchema = Joi.object({
  id: Joi.string().required(),
  coachId: Joi.string().required(),
});

export const getByEmailForAssessmentSchema = Joi.object({
  email: Joi.string().required(),
  assessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('Assessment id must be a valid')
    .required(),
});

export const validateClientEmailForTeamSchema = Joi.object({
  email: Joi.string().email().required(),
});

export const linkCLientsWithTeamSchema = Joi.object({
  emailIds: Joi.array()
    .items(
      Joi.string()
        .pattern(objectIdPattern)
        .message('email id must be a valid')
        .required(),
    )
    .min(1)
    .required()
    .messages({
      'array.base': 'Email Ids must be an array',
      'array.min': 'At least one email id is required',
      'any.required': 'Email Ids field is required',
    }),
});

export const searchDtoSchema = Joi.object({
  page: Joi.number().optional().allow(null, ''),
  limit: Joi.number().optional().allow(null, ''),
  search: Joi.string().optional().allow(null, ''),
  sortField: Joi.string().optional().allow(null, ''),
  sortOrder: Joi.string().valid('asc', 'desc').optional().allow(null, ''),
  type: Joi.string().optional(),
  coachId: Joi.string().optional(),
  userType: Joi.string().optional(),
  pagination: Joi.boolean().optional(),
});
