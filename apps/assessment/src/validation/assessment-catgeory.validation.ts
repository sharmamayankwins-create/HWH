import { objectIdPattern } from '@app/common';
import Joi from 'joi';

// Create Assessment Category
export const createAssessmentCategory = Joi.object({
  category: Joi.string().required(),
  description: Joi.string().optional().allow(null, ''),
  colorCode: Joi.string().optional().allow(null, ''),
  learning: Joi.array().items(Joi.string().trim().required()).optional(),
  files: Joi.array()
    .items(
      Joi.object({
        originalname: Joi.string().required(),
        mimetype: Joi.string().required(),
        buffer: Joi.string().base64().required(),
        size: Joi.number().required(),
      }),
    )
    .optional(),
});

// Update Assessment Category
export const updateAssessmentCategory = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .required(),
  category: Joi.string().optional(),
  description: Joi.string().optional().allow(null, ''),
  colorCode: Joi.string().optional(),
  imageUrl: Joi.string().optional().allow(null, ''),
  learning: Joi.array().items(Joi.string().trim().optional()).optional(),
});

// Delete Assessment Category
export const deleteAssessmentCategory = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .required(),
});

// Get Assessmenet Category
export const getAssessmentCategory = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .required(),
});

// Create Dimension
export const createDimension = Joi.object({
  categoryId: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .required(),
  name: Joi.string().required(),
  measures: Joi.string().optional(),
  indications: Joi.string().optional(),
  growthArea: Joi.string().optional(),
});

// Update Dimension
export const updateDimension = Joi.object({
  categoryId: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .required(),
  dimensionId: Joi.string()
    .pattern(objectIdPattern)
    .message('dimensionId must be a valid id')
    .optional()
    .allow(null, ''),
  name: Joi.string().optional(),
  measures: Joi.string().optional(),
  indications: Joi.string().optional(),
  growthArea: Joi.string().optional(),
});

// Delete Dimension
export const deleteDimension = Joi.object({
  categoryId: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .required(),
  dimensionId: Joi.string()
    .pattern(objectIdPattern)
    .message('dimensionId must be a valid id')
    .required(),
});

// Get Dimension
export const getDimension = Joi.object({
  categoryId: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .required(),
  dimensionId: Joi.string()
    .pattern(objectIdPattern)
    .message('dimensionId must be a valid id')
    .required(),
});

// Listing of dimension
export const getAllDimensions = Joi.object({
  categoryId: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .required(),
  page: Joi.number().optional(),
  limit: Joi.number().optional(),
  search: Joi.string().optional(),
  sortBy: Joi.string().optional(),
  sortOrder: Joi.string().optional(),
  filter: Joi.object().optional(),
});
