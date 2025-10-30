import { BundleStatus, objectIdPattern } from '@app/common';
import Joi from 'joi';

// Create bundle
export const createBundle = Joi.object({
  title: Joi.string().required(),
  price: Joi.number().min(0).required(),
  description: Joi.string().optional().allow(null, ''),
  imageUrl: Joi.string().optional().allow(null, ''),
  status: Joi.string().optional().valid(...Object.values(BundleStatus)),
});

// Update bundle
export const updateBundle = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('bundleId must be a valid id')
    .required(),
  title: Joi.string().optional(),
  price: Joi.number().min(0).required(),
  description: Joi.string().optional().allow(null, ''),
  imageUrl: Joi.string().optional().allow(null, ''),
  status: Joi.string().optional().valid(...Object.values(BundleStatus)),
});

// Delete bundle
export const deleteBundle = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('bundleId must be a valid id')
    .required(),
});

// Get specific bundle detail
export const getBundleDetail = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('bundleId must be a valid id')
    .required(),
});

// Get bundle list
export const listBundle = Joi.object({
  search: Joi.string().optional().allow(null, ''),
});

// Update bundle status
export const updateBundleStatus = Joi.object({
 id: Joi.string()
    .pattern(objectIdPattern)
    .message('bundleId must be a valid id')
    .required(),
  isActive: Joi.boolean().optional(),
  status: Joi.string().valid('draft', 'published').optional(),
  }).xor('isActive', 'status').messages({
    'object.missing': 'Either isActive or status must be provided',
    'object.xor': 'Only one of isActive or status can be provided',
  });