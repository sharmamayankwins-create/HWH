import { AssessmentType, objectIdPattern } from '@app/common';
import Joi from 'joi';

// Create Category
export const createCategory = Joi.object({
  category: Joi.string().required(),
  description: Joi.string().optional().allow(''),
  colorCode: Joi.string().required(),
  learning: Joi.array().items(Joi.string().trim().required()).optional(),
  imageUrl:Joi.string().optional().allow(null,''),
  assessmentTypeId: Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentTypeId must be a valid id')
    .required(),
});

// Update  Category
export const updateCategory = Joi.object({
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

// Delete  Category
export const deleteCategory = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .required(),
});

// Get Category Detail
export const getCategoryDetail = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .required(),
});

// Get Category List
export const getCategoryList = Joi.object({
  search: Joi.string().optional(),
 assessmentTypeId:Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentTypeId must be a valid id')
    .optional(),
});


// Get Dimesions list
export const getDimensionsList = Joi.object({
  categoryId: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .optional(),
  search: Joi.string().optional(),
});

// Create Dimension
export const createDimension = Joi.object({
  categoryId: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .required(),
  name: Joi.string().required(),
  measures: Joi.string().optional().allow(''),
  indications: Joi.string().optional().allow(''),
  growthArea: Joi.string().optional().allow(''),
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
    .required(),
  name: Joi.string().optional(),
  measures: Joi.string().optional().allow(''),
  indications: Joi.string().optional().allow(''),
  growthArea: Joi.string().optional().allow(''),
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
export const getDimensionDetail = Joi.object({
  categoryId: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .required(),
  dimensionId: Joi.string()
    .pattern(objectIdPattern)
    .message('dimensionId must be a valid id')
    .required(),
});


