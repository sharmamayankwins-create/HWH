import Joi from 'joi';
import { objectIdPattern } from '@app/common';

// Get Global Code Category
export const getGlobalCodeCategorySchema = Joi.object({
  search: Joi.string().optional(),
});

// Get Global Codes
export const getGlobalCodesSchema = Joi.object({
  search: Joi.string().optional(),
  categoryName:Joi.string().optional(),
  categoryId: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be valid')
    .optional(),
});

// Create Global Code
export const createGlobalCodeSchema = Joi.object({
  categoryId: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be valid')
    .required(),
  name: Joi.string().required(),
  value: Joi.string()
    .min(1)
    .regex(/^[a-zA-Z0-9]+$/)
    .message('value must contain only alphanumeric characters and no spaces')
    .required(),
  description: Joi.string().optional().allow('', null),
});

// Update Global Code
export const updateGlobalCodeSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
  categoryId: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be valid')
    .required(),
  name: Joi.string().optional(),
  value: Joi.string().optional(),
  description: Joi.string().optional().allow('', null),
});


// Delete Global Code
export const deleteGlobalCodeSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
});
