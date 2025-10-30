import * as Joi from 'joi';
import { objectIdPattern } from '@app/common';

export const createOrgSchema = Joi.object({
  name: Joi.string().max(100).required(),
  sponsorName: Joi.string().max(100).required(),
  sponsorEmail: Joi.string().email().required(),
});

export const createTeamSchema = Joi.object({
  name: Joi.string().max(100).required(),
  orgId: Joi.string().pattern(objectIdPattern).message('orgId must be a vaild id').required(),
  subCoachId: Joi.string().pattern(objectIdPattern).message('subCoachId must be a vaild id').optional(),
  teamMembers: Joi.array().items(
    Joi.object({
      userId: Joi.string().pattern(objectIdPattern).message('userId must be a valid id').required(),
      isContactPerson: Joi.boolean().required(),
    })
  ).required(),
});

export const updateTeamSchema = Joi.object({
  id: Joi.string().pattern(objectIdPattern).message('id must be a vaild id').required(),
  name: Joi.string().max(100).optional(),
  subCoachId: Joi.string().optional().allow(''),
  sponsorName: Joi.string().max(100).optional(),
  sponsorEmail: Joi.string().email().optional(),
  teamMembers: Joi.array().items(
    Joi.object({
      userId: Joi.string().pattern(objectIdPattern).message('userId must be a valid id').required(),
      isContactPerson: Joi.boolean().required(),
    })
  ).optional(),
});


export const getTeamListSchema = Joi.object({
  search: Joi.string().optional(),
   orgId: Joi.string().pattern(objectIdPattern).message('orgId must be a vaild id').optional(),
});
export const getTeamDetailSchema = Joi.object({
   teamId: Joi.string().pattern(objectIdPattern).message('teamId must be a vaild id').required(),
});
export const deleteTeamMemberSchema = Joi.object({
   teamId: Joi.string().pattern(objectIdPattern).message('teamId must be a vaild id').required(),
   userId: Joi.string().pattern(objectIdPattern).message('userId must be a vaild id').required(),
});

export const shareAssessmentSchema = Joi.object({
  teamId: Joi.string().pattern(objectIdPattern).message('teamId must be a valid id').required(),
  assessmentId: Joi.string().pattern(objectIdPattern).message('assessmentId must be a valid id').required(),
  startDate: Joi.date().required(),
  endDate: Joi.date().greater(Joi.ref('startDate')).required().messages({
    'date.greater': 'endDate must be greater than startDate',
  }),
});


export const updateTeamAssessmentSchema = Joi.object({
  teamAssessmentId: Joi.string().pattern(objectIdPattern).message('teamAssessmentId must be a valid id').required(),
  startDate: Joi.date().required(),
  endDate: Joi.date().greater(Joi.ref('startDate')).required().messages({
    'date.greater': 'endDate must be greater than startDate',
  }),
});


export const udpateTeamAssessmentDto = Joi.object({
  teamId: Joi.string().pattern(objectIdPattern).message('teamId must be a valid id').required(),
  startDate: Joi.date().required(),
  endDate: Joi.date().greater(Joi.ref('startDate')).required().messages({
    'date.greater': 'endDate must be greater than startDate',
  }),
});

// export const assigneCoachToTeamSchema = Joi.object({
//   coachType: Joi.string().valid('coach', 'subcoach').required(),
//   coachId: Joi.string()
//     .message('coachId must be a valid id')
//     .when('coachType', {
//       is: 'subcoach',
//       then: Joi.string().allow(''), // allow empty string for subcoach
//       otherwise: Joi.required(),     // required for coach
//     }),
//   teamId: Joi.string()
//     .pattern(objectIdPattern)
//     .message('teamId must be a valid id')
//     .required(),
// });

export const assigneCoachToTeamSchema = Joi.object({
  coachType: Joi.string().valid('coach', 'subcoach').required(),
  coachId: Joi.alternatives().conditional('coachType', {
    is: 'coach',
    then: Joi.string()
      .pattern(objectIdPattern)
      .required(),
    otherwise: Joi.string().allow('').optional(), 
  }),
  teamId: Joi.string()
    .pattern(objectIdPattern)
    .message('teamId must be a valid id')
    .required(),
});
