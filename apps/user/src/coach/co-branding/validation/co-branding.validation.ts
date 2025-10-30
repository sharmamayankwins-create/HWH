import Joi from 'joi';

export const addAndUpdateSchema = Joi.object({
  companyName: Joi.string().min(3).max(50).required(),
  logo: Joi.string().optional().allow(null, ''),
  address: Joi.object({
    streetAddress: Joi.string().required(),
    streetAddress2: Joi.string().optional().allow(null, ''),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipcode: Joi.string().required(),
    country: Joi.string().required(),
    cityId: Joi.string().optional().allow(null, ''),
    stateId: Joi.string().optional().allow(null, ''),
    countryId: Joi.string().optional().allow(null, ''),
  }).required(),
  isEnabled: Joi.boolean().optional(),
});
