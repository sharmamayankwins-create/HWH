import * as Joi from 'joi';
import { objectIdPattern } from '@app/common';

export const CreateAppointmentTypeSchema = Joi.object({
  name: Joi.string()
    .trim()
    .required()
    .messages({ 'string.empty': 'Name is required' }),
  description: Joi.string().optional().allow(null, ''),
  // category: Joi.string().required(),
  // duration must be > 0
  duration: Joi.number()
    .greater(0)
    .required()
    .messages({
      'number.base': 'Duration must be a number',
      'number.greater': 'Duration must be greater than 0',
      'any.required': 'Duration is required',
    }),
  // price required and >0 only if isPaid === true
  isPaid: Joi.boolean().required(),
  price: Joi.alternatives().conditional('isPaid', {
    is: true,
    then: Joi.number()
      .greater(0)
      .required()
      .messages({
        'number.base': 'Price must be a number',
        'number.greater': 'Price must be greater than 0 for paid appointments',
        'any.required': 'Price is required for paid appointments',
      }),
  }),
});

export const removeSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('Id must be a valid')
    .required(),
});


export const updateAppointmentTypeSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid id')
    .required(),
  name: Joi.string().trim().required(),
  category: Joi.string().optional(),
  price: Joi.number().optional(),
  isPaid: Joi.boolean().optional(),
  duration: Joi.number().optional(),
  description: Joi.string().optional().allow(null, ''),
});



export const searchDtoSchema = Joi.object({
  page: Joi.number().optional().allow(null, ''),
  limit: Joi.number().optional().allow(null, ''),
  search: Joi.string().optional().allow(null, ''),
  sortField: Joi.string().optional().allow(null, ''),
  sortOrder: Joi.string().allow('desc', 'asc').optional().allow(null, ''),
});


export const GetAppointmentTypeSchema =Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid ObjectId')
    .required(),
});


export const ListAssessmentTypeSchema = Joi.object({
  search: Joi.string().optional(),
});


export const updateAppointmentTypeStatus = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('appointmentTypeId must be a valid id')
    .required(),
  isActive: Joi.boolean().required(),
});