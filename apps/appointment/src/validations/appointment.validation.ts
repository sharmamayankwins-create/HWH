import { AppointmentStatus, BlockTimeType, Weekday } from '@app/common';
import * as Joi from 'joi';
import { objectIdPattern, timePattern, dateRegex } from '@app/common';


export const createWeeklyAvailabilitySchema = Joi.object({
  availability: Joi.array()
    .items(
      Joi.object({
        day: Joi.string()
          .valid(
            Weekday.MONDAY,
            Weekday.TUESDAY,
            Weekday.WEDNESDAY,
            Weekday.THURSDAY,
            Weekday.FRIDAY,
            Weekday.SATURDAY,
            Weekday.SUNDAY,
          )
          .required(),
        isAvailable: Joi.boolean().required(),
        startTime: Joi.string().optional().allow(null, ''),
        endTime: Joi.string().optional().allow(null, ''),
      }),
    )
    .required(),
});

export const CreateBlockTimeValidation = Joi.object({
  type: Joi.string()
    .valid(
      BlockTimeType.SINGLE_DAY,
      BlockTimeType.MULTI_DAY,
      BlockTimeType.RECURRING,
    )
    .required(),
  startDate: Joi.string()
    .pattern(dateRegex)
    .required()
    .custom((value, helpers) => {
      const date = new Date(value);
      if (isNaN(date.getTime())) {
        return helpers.error('any.invalid');
      }
      return value;
    }),
 endDate: Joi.string()
  .pattern(dateRegex)
  .required()
  .custom((value, helpers) => {
    const date = new Date(value);
    const startDate = new Date(helpers.state.ancestors[0].startDate);
    if (date < startDate) {
      return helpers.error('date.endBeforeStart'); // use a custom code
    }
    return value;
  })
  .messages({
    'string.pattern.base': 'endDate must be a valid date format',
    'date.endBeforeStart': 'End date must be greater than start Date',
  }),
  startTime: Joi.string()
    .pattern(timePattern)
    .when('type', {
      is: Joi.valid(BlockTimeType.SINGLE_DAY),
      then: Joi.required(),
      otherwise: Joi.optional().allow(null, ''),
    }),

  endTime: Joi.string()
    .pattern(timePattern)
    .when('type', {
      is: BlockTimeType.SINGLE_DAY,
      then: Joi.required(),
      otherwise: Joi.optional().allow(null, ''),
    }),

  recurringDays: Joi.array()
    .items(
      Joi.string().valid(
        Weekday.MONDAY,
        Weekday.TUESDAY,
        Weekday.WEDNESDAY,
        Weekday.THURSDAY,
        Weekday.FRIDAY,
        Weekday.SATURDAY,
        Weekday.SUNDAY,
      ),
    )
    .when('type', {
      is: BlockTimeType.RECURRING,
      then: Joi.required(),
      otherwise: Joi.forbidden(),
    }),
  reason: Joi.string().optional().allow(null, ''),
});

export const searchDtoSchema = Joi.object({
  page: Joi.number().optional().allow(null, ''),
  limit: Joi.number().optional().allow(null, ''),
  search: Joi.string().optional().allow(null, ''),
  sortField: Joi.string().optional().allow(null, ''),
  sortOrder: Joi.string().allow('desc', 'asc').optional().allow(null, ''),
  type: Joi.string()
    .valid(
      BlockTimeType.SINGLE_DAY,
      BlockTimeType.MULTI_DAY,
      BlockTimeType.RECURRING,
    )
    .optional()
    .allow(null, ''),
  coachId: Joi.string()
    .pattern(objectIdPattern)
    .message('coach id must be a valid')
    .optional(),
  fromDate: Joi.date().iso().optional().allow(null, ''),
  toDate: Joi.date().iso().optional().allow(null, ''),
});

export const removeSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('Id must be a valid')
    .required(),
});

export const UpdateBlockTimeSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
  type: Joi.string()
    .valid(
      BlockTimeType.SINGLE_DAY,
      BlockTimeType.MULTI_DAY,
      BlockTimeType.RECURRING,
    )
    .required(),
  startDate: Joi.string()
    .pattern(dateRegex)
    .required()
    .custom((value, helpers) => {
      const date = new Date(value);
      if (isNaN(date.getTime())) {
        return helpers.error('any.invalid');
      }
      return value;
    }),
  endDate: Joi.string()
    .pattern(dateRegex)
    .required()
    .custom((value, helpers) => {
      const date = new Date(value);
      const startDate = new Date(helpers.state.ancestors[0].startDate);
      if (date < startDate) {
        return helpers.error('date.endBeforeStart'); // use a custom code
      }
      return value;
    })
    .messages({
      'string.pattern.base': 'endDate must be a valid date format',
      'date.endBeforeStart': 'End date must be greater than start Date',
    }),

  startTime: Joi.string()
    .pattern(timePattern)
    .when('type', {
      not: BlockTimeType.MULTI_DAY,
      then: Joi.optional().allow(null, ''),
    })
    .optional()
    .allow(null, ''),

  endTime: Joi.string()
    .pattern(timePattern)
    .when('type', {
      not: BlockTimeType.MULTI_DAY,
      then: Joi.optional().allow(null, ''),
    })
    .optional()
    .allow(null, ''),

  recurringDays: Joi.array()
    .items(
      Joi.string().valid(
        Weekday.MONDAY,
        Weekday.TUESDAY,
        Weekday.WEDNESDAY,
        Weekday.THURSDAY,
        Weekday.FRIDAY,
        Weekday.SATURDAY,
        Weekday.SUNDAY,
      ),
    )
    .when('type', {
      is: BlockTimeType.RECURRING,
      then: Joi.optional().allow(null, ''),
    }),

  reason: Joi.string().optional().allow(null, ''),
});

export const GetSlotsSchema = Joi.object({
  appointmentTypeId: Joi.string()
    .pattern(objectIdPattern)
    .message('appointmentTypeId must be a valid')
    .required(),
  coachId: Joi.string()
    .pattern(objectIdPattern)
    .message('coachId must be a valid')
    .required(),
 startDate: Joi.string()
    .pattern(dateRegex)
    .optional()
    .allow(null, '')
    .messages({
      'string.pattern.base': 'startDate must be in YYYY-MM-DD format',
    }),
  endDate: Joi.string()
    .pattern(dateRegex)
    .optional()
    .allow(null, '')
    .messages({
      'string.pattern.base': 'endDate must be in YYYY-MM-DD format',
    }),
});

export const BookAppointmentSchema = Joi.object({
  assessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentId must be a valid')
    .required(),
  appointmentTypeId: Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentId must be a valid')
    .required(),
  coachId: Joi.string()
    .pattern(objectIdPattern)
    .message('coachId must be a valid')
    .required(),
  date: Joi.string()
    .pattern(dateRegex)
    .required()
    .custom((value, helpers) => {
      const date = new Date(value);
      if (isNaN(date.getTime())) {
        return helpers.error('any.invalid');
      }
      return value;
  }),
  startTime: Joi.string()
    .pattern(timePattern)
    .required(),
  endTime: Joi.string()
    .pattern(timePattern)
    .required(),
  notes: Joi.string().optional(),
  cardToken: Joi.string().optional(),
});

export const GetAppointmentSchema = Joi.object({
  coachId: Joi.string()
    .pattern(objectIdPattern)
    .message('coachId must be a valid')
    .optional()
    .allow(null, ''),
  status: Joi.string()
    .valid(
      AppointmentStatus.UPCOMING,
      AppointmentStatus.COMPLETED,
      AppointmentStatus.CANCELLED,
      AppointmentStatus.PENDING,
    )
    .optional()
    .allow(null, ''),
  page: Joi.number().optional().min(1).default(1).allow(null, ''),
  limit: Joi.number().optional().default(10).allow(null, ''),
  search: Joi.string().optional().allow(null, ''),
  sortField: Joi.string().optional().allow(null, ''),
  sortOrder: Joi.string().allow('desc', 'asc').optional().allow(null, ''),
  pagination: Joi.boolean().optional().default(true).allow(null, ''),
  month: Joi.string()
    .pattern(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional()
    .allow(null, ''),
});

export const getByIdSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('Id must be a valid')
    .required(),
});

export const cancelAppointmentSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('Id must be a valid')
    .required(),
  reason: Joi.string().required(),
});

export const bookTeamAppointmentSchema = Joi.object({
  teamId: Joi.string()
    .pattern(objectIdPattern)
    .message('teamId must be a valid')
    .required(),
  appointmentTypeId: Joi.string()
    .pattern(objectIdPattern)
    .message('appointmentTypeId must be a valid')
    .required(),
  date: Joi.string()
    .pattern(dateRegex)
    .required()
    .custom((value, helpers) => {
      const date = new Date(value);
      if (isNaN(date.getTime())) {
        return helpers.error('any.invalid');
      }
      return value;
  }),
  startTime: Joi.string()
    .pattern(timePattern)
    .required(),
  endTime: Joi.string()
    .pattern(timePattern)
    .required(),
  meetingUrl:Joi.string().required().uri(),
  notes: Joi.string().optional(),
  timezone: Joi.string().required(),
});
