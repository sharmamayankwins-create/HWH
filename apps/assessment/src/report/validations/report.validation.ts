import * as Joi from 'joi';
import { objectIdPattern } from '@app/common';

export const reportList = Joi.object({
  teamId: Joi.string().pattern(objectIdPattern).optional(),
  userId:Joi.string().pattern(objectIdPattern).optional(),
  search: Joi.string().optional().allow(null, ''),
  is360DegreeAssessment: Joi.boolean().optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
}).custom((value, helpers) => {
  if (value.startDate && value.endDate && value.endDate < value.startDate) {
    return helpers.error('any.invalid');
  }
  return value;
}, 'End date must not be earlier than start date');

export const aggregateReportDetail = Joi.object({
  teamAssessmentId: Joi.string().pattern(objectIdPattern).required(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  search:Joi.string().optional().allow('')
  
}).custom((value, helpers) => {
  if (value.startDate && value.endDate && value.endDate < value.startDate) {
    return helpers.error('any.invalid');
  }
  return value;
}, 'End date must not be earlier than start date');

export const generateIndvReport = Joi.object({  
  userAssessmentId: Joi.string().pattern(objectIdPattern).required(),
});