import { objectIdPattern } from '@app/common';
import * as Joi from 'joi';

// CreateSupportTicket Joi schema
export const CreateSupportTicketSchema = Joi.object({
  title: Joi.string().required(),
  message: Joi.string().optional(),
  priority: Joi.string()
    .pattern(objectIdPattern)
    .message('Periority must be a valid Id')
    .required(),
  ticketCategory: Joi.string()
    .pattern(objectIdPattern)
    .message('Category must be a valid Id')
    .required(),
  images: Joi.array().items(Joi.string()).optional(),
});

// UpdateSupportTicket Joi schema (all fields optional)
export const UpdateSupportTicketSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
  title: Joi.string().optional(),
  message: Joi.string().optional(),
  priority: Joi.string()
    .pattern(objectIdPattern)
    .message('Periority must be a valid Id')
    .optional(),
  ticketCategory: Joi.string()
    .pattern(objectIdPattern)
    .message('Category must be a valid Id')
    .optional(),
  images: Joi.array().items(Joi.string()).optional(),
});

// RemoveSupportTicket Joi schema
export const removeSupportTicketSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
});

// GetSupportTicketsByUserId Joi schema
export const searchDtoSchema = Joi.object({
  page: Joi.number().optional().allow(null, ''),
  limit: Joi.number().optional().allow(null, ''),
  search: Joi.string().optional().allow(null, ''),
  sortField: Joi.string().optional().allow(null, ''),
  sortOrder: Joi.string().allow('desc', 'asc').optional().allow(null, ''),
  ticketCategoryId: Joi.string()
    .pattern(objectIdPattern)
    .optional()
    .allow(null, ''),
  priorityId: Joi.string().pattern(objectIdPattern).optional().allow(null, ''),
  statusId: Joi.string().pattern(objectIdPattern).optional().allow(null, ''),
});

// SendSupportMessage Joi schema
export const SendSupportMessageSchema = Joi.object({
  ticketId: Joi.string()
    .pattern(objectIdPattern)
    .message('ticketId must be a valid Id')
    .required(),

  message: Joi.string(),

  images: Joi.array().items(Joi.string()).optional(),
}).custom((value, helpers) => {
  const { message, images } = value;

  if ((!images || images.length === 0) && !message) {
    return helpers.error("any.custom", { message: "Message is required" });
  }

  return value;
});

// GetSupportTicket Joi schema
export const getSupportTicketSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
});
