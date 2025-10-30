import { objectIdPattern } from '@app/common';
import Joi from 'joi';

// Get Category List
export const getRespondentList = Joi.object({
  search: Joi.string().optional(),
});
export const createRespondent = Joi.object({
  name: Joi.string().required(),
  value: Joi.string().required(),
});
export const updateRespondent = Joi.object({
  id: Joi.string()
      .pattern(objectIdPattern)
      .message('respondentId must be a valid id')
      .required(),
  name: Joi.string().required(),
  value: Joi.string().required(),

});
export const updateRespondentStatus = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid respondentId')
    .required(),
  isActive: Joi.boolean().required()
});


export const deleteRespondentSchema = Joi.object({
 id:Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid respondentId')
    .required(),
});


