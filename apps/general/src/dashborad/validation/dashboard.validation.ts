import * as Joi from 'joi';

// Joi validation schema for fetching report graph data
export const getReportGraphData = Joi.object({
  year: Joi.string()
    .pattern(/^(19|20)\d{2}$/)
    .optional()
    .messages({
      'string.pattern.base': 'year must be a valid year (e.g., 2023)',
    }),
});

// Joi validation schema for fetching revenue graph data
export const getRevenueGraphData = Joi.object({
  year: Joi.string()
    .pattern(/^(19|20)\d{2}$/)
    .optional()
    .messages({
      'string.pattern.base': 'year must be a valid year (e.g., 2023)',
    }),
});
