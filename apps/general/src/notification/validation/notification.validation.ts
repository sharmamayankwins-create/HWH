import * as Joi from 'joi';
const objectIdPattern = /^[0-9a-fA-F]{24}$/;

//For testing
export const createNotifySchemas = Joi.object({
  companyId: Joi.string().required(),
  sentBy: Joi.string().required(),
  sentTo: Joi.string().required(),
  notificationType: Joi.string().required(),
  icon: Joi.string().required(),
  title: Joi.string().required(),
  description: Joi.string().required(),
  link: Joi.string().optional().allow(null, ''),
  isRead: Joi.boolean().optional().allow(null, ''),
});
/*
// Schema for updating a notification
*/
export const updateNotificationSchemas = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid 24-character hexadecimal string')
    .required(),
  title: Joi.string().optional().allow(null, ''),
  description: Joi.string().optional().allow(null, ''),
  isRead: Joi.boolean().optional().allow(null, ''),
  notificationType: Joi.string().optional().allow(null, ''),
  icon: Joi.string().optional().allow(null, ''),
  link: Joi.string().optional().allow(null, ''),
});

/*
// Schema for searching notifications
*/
export const searchNotificationSchemas = Joi.object({
  page: Joi.number().required(),
  limit: Joi.number().required(),
  search: Joi.string().optional().allow(null, ''),
  sortField: Joi.string().optional().allow(null, ''),
  sortOrder: Joi.string().optional().allow(null, ''),
  notificationType: Joi.string().optional().allow(null, ''),
});

/*
// Schema for fetching a single notification by ID
*/
export const getNotificationSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
});

/*
// Schema for fetching unread notifications 
*/
export const getUnReadNotificationSchema = Joi.object({
  notificationType: Joi.string().optional().allow(null, ''),
});

