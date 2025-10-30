import { objectIdPattern } from '@app/common';
import * as Joi from 'joi';

export const calendarEventsSchema = Joi.object({
    startDate: Joi.date().iso().optional().allow(null, ''),
    endDate: Joi.date().iso().optional().allow(null, ''),
    coachId: Joi.string()
     .pattern(objectIdPattern)
     .message('coachId must be a valid')
     .optional()
     .allow(null, ''),
    month: Joi.string()
     .pattern(/^\d{4}-(0[1-9]|1[0-2])$/)
     .optional()
     .allow(null, ''),
});


