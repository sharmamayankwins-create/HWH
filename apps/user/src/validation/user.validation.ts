import { ProfessionalDetailsType } from '@app/common';
import * as Joi from 'joi';
import { objectIdPattern } from '@app/common';
export const createUserSchema = Joi.object({
  name: Joi.string().min(3).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

export const removeSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
});

export const timezoneSchema = Joi.object({
    timezone: Joi.string()
      .required()
      .messages({
        'any.only': 'timezone must be a valid IANA timezone string',
        'string.base': 'timezone must be a string',
        'any.required': 'timezone is required'
      }),
});


export const removeCertificateImageSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
  imageId: Joi.string()
    .pattern(objectIdPattern)
    .message('imageId must be a valid')
    .required(),
});

// Reusable custom validation function
const validateEndDateAfterStartDate = (value, helpers) => {
  const { startDate } = helpers.state.ancestors[0];
  if (value && startDate && new Date(value) <= new Date(startDate)) {
    return helpers.error('any.invalid');
  }
  return value;
};

const educationFields = {
  school: Joi.string().required(),
  degree: Joi.string().required(),
  field: Joi.string().optional().allow(null, ''),
  startDate: Joi.date().iso().less('now').required(),
  endDate: Joi.date()
    .iso()
    .optional()
    .allow(null, '')
    .custom(validateEndDateAfterStartDate)
    .messages({
      'any.invalid': 'End Date must be greater than or equal to Start Date',
    }),
};

const experienceFields = {
  organization: Joi.string().required(),
  department: Joi.string().optional().allow(null, ''),
  position: Joi.string().required(),
  isCurrentWorking: Joi.boolean().valid(true, false).required(),
  startDate: Joi.date().iso().less('now').required(),
  endDate: Joi.date()
    .iso()
    .less('now')
    .when('isCurrentWorking', {
      is: false,
      then: Joi.required(),
      otherwise: Joi.optional().allow(null, ''),
    })
    .custom(validateEndDateAfterStartDate)
    .messages({
      'any.invalid': 'End Date must be greater than or equal to Start Date',
    }),
};

const specializationFields = {
  certificate: Joi.string().required(),
  experience: Joi.string().optional().allow('', null),
  description: Joi.string().optional().allow('', null),
};

const certificationFields = {
  certificationName: Joi.string().required(),
  issuedBy: Joi.string().optional().allow(null, ''),
  certificateImages: Joi.array().optional().allow(null),
};

const hwhExperienceFields = {
  coachingLevel: Joi.string()
    .pattern(objectIdPattern)
    .message('coachingLevel must be a valid')
    .required(),
  comments: Joi.string().optional().allow(null, ''),
  isCurrentWorking: Joi.boolean().valid(true, false).required(),
  startDate: Joi.date().iso().less('now').required(),
  endDate: Joi.date()
    .iso()
    .less('now')
    .when('isCurrentWorking', {
      is: false,
      then: Joi.required(),
      otherwise: Joi.optional().allow(null, ''),
    })
    .custom(validateEndDateAfterStartDate)
    .messages({
      'any.invalid': 'End Date must be greater than or equal to Start Date',
    }),
};

const commonSchema = Joi.object({
  type: Joi.string()
    .valid(
      ProfessionalDetailsType.EDUCATION,
      ProfessionalDetailsType.EXPERIENCE,
      ProfessionalDetailsType.SPECIALIZATION,
      ProfessionalDetailsType.CERTIFICATION,
      ProfessionalDetailsType.HWH_EXPERIENCE,
    )
    .required(),
  isDeleted: Joi.boolean().optional(),
})
  .when(Joi.object({ type: ProfessionalDetailsType.EDUCATION }).unknown(), {
    then: Joi.object(educationFields),
  })
  .when(Joi.object({ type: ProfessionalDetailsType.EXPERIENCE }).unknown(), {
    then: Joi.object(experienceFields),
  })
  .when(
    Joi.object({ type: ProfessionalDetailsType.SPECIALIZATION }).unknown(),
    {
      then: Joi.object(specializationFields),
    },
  )
  .when(Joi.object({ type: ProfessionalDetailsType.CERTIFICATION }).unknown(), {
    then: Joi.object(certificationFields),
  })
  .when(
    Joi.object({ type: ProfessionalDetailsType.HWH_EXPERIENCE }).unknown(),
    {
      then: Joi.object(hwhExperienceFields),
    },
  );

export const professionalDetailsSchema = commonSchema;
export const updateProfessionalDetailsSchema = commonSchema.keys({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
});

export const getProfessionalDetailsSchema = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid')
    .required(),
});

export const changePasswordSchema = Joi.object({
  oldPassword: Joi.string().required(),
  newPassword: Joi.string().required(),
});

export const updateProfileSchema = Joi.object({
  firstName: Joi.string().min(3).max(50),
  lastName: Joi.string().optional().allow(null, ''),
  profileImageUrl: Joi.string().optional().allow(null, ''),
  bio: Joi.string().optional().allow(null, ''),
  email: Joi.string().email(),
  gender: Joi.string().optional().allow(null, ''),
  category: Joi.string().optional().allow(null, ''),
  userType: Joi.string().optional().allow(null, ''),
  address: Joi.object({
    streetAddress: Joi.string().optional().allow(null, ''),
    streetAddress2: Joi.string().optional().allow(null, ''),
    city: Joi.string().optional().allow(null, ''),
    state: Joi.string().optional().allow(null, ''),
    zipcode: Joi.string().optional().allow(null, ''),
    country: Joi.string().optional().allow(null, ''),
    cityId: Joi.string().optional().allow(null, ''),
    stateId: Joi.string().optional().allow(null, ''),
    countryId: Joi.string().optional().allow(null, ''),
  }),
  contactDetails: Joi.object({
    phoneNumber: Joi.string().optional().allow(null, ''),
    altPhoneNumber: Joi.string().optional().allow(null, ''),
  }),
  notes: Joi.string().optional().allow(null, ''),
  language: Joi.string().optional().allow(null, ''),
  meetingLink: Joi.string().optional().allow(null, ''),
});

export const getProfessionalDetailByTypeSchema = Joi.object({
  type: Joi.string()
    .valid(
      ProfessionalDetailsType.EDUCATION,
      ProfessionalDetailsType.EXPERIENCE,
      ProfessionalDetailsType.SPECIALIZATION,
      ProfessionalDetailsType.CERTIFICATION,
      ProfessionalDetailsType.HWH_EXPERIENCE,
    )
    .required(),
});

//Testimony
export const createTestimony = Joi.object({
  feedback: Joi.string().required(),
  feedbackBy: Joi.string().required(),
});

export const updateTestimony = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('id must be a valid testimony id')
    .required(),
  feedback: Joi.string().required(),
  feedbackBy: Joi.string().required(),
});
