import { objectIdPattern } from '@app/common';
import * as Joi from 'joi';

// Create FAQ
export const createFaqSchema = Joi.object({
  category: Joi.string()
    .pattern(objectIdPattern)
    .message('category must be a valid')
    .required(),
  question: Joi.string().required(),
  answer: Joi.string().required(),
});

// Update FAQ
export const updateFaqSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
  category: Joi.string()
    .pattern(objectIdPattern)
    .message('category must be a valid')
    .required(),
  question: Joi.string().optional(),
  answer: Joi.string().optional(),
});

// Remove FAQ
export const removeFaqSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
});

// Get FAQ by id
export const getByIdSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
});

// Get FAQ by category
export const updateStatusSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
  isActive: Joi.boolean().required(),
});

// Search FAQ
export const searchDtoSchema = Joi.object({
  page: Joi.number().optional().allow(null, ''),
  limit: Joi.number().optional().allow(null, ''),
  search: Joi.string().optional().allow(null, ''),
  sortField: Joi.string().optional().allow(null, ''),
  sortOrder: Joi.string().allow('desc', 'asc').optional().allow(null, ''),
  categoryId: Joi.string().optional().allow(null, ''),
});
