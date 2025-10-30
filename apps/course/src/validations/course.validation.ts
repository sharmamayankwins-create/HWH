import { objectIdPattern } from '@app/common';
import Joi from 'joi';

// Create Course
export const createCourse = Joi.object({
  title: Joi.string().required(),
  price: Joi.number().min(0).required(),
  description: Joi.string().required(),
  image: Joi.string().optional().allow(null, ''),
  type: Joi.string().valid('draft', 'published').optional().default('draft'),
});

// Update Course
export const updateCourse = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('courseId must be a valid id')
    .required(),
  title: Joi.string().optional(),
  price: Joi.number().min(0).optional(),
  description: Joi.string().optional(),
  image: Joi.string().optional().allow(null, ''),
  type: Joi.string().valid('draft', 'published', 'archived').optional(),
});

// Delete Course
export const deleteCourse = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('courseId must be a valid id')
    .required(),
});

// Get Course Detail
export const getCourseDetail = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('courseId must be a valid id')
    .required(),
});

// Get Course List
export const getCourseList = Joi.object({
  search: Joi.string().optional(),
  type: Joi.string().valid('draft', 'published').optional(),
});