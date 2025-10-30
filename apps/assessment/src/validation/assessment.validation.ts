import { allowedScores, RespondentType, UserAssessmentStatus } from '@app/common';
import * as Joi from 'joi';
const objectIdPattern = /^[0-9a-fA-F]{24}$/;

export const listAssesment = Joi.object({
  search: Joi.string().optional(),
});
export const createAssessment = Joi.object({
  title: Joi.string().required(),
  price: Joi.number().min(0).required(),
  description: Joi.string().required(),
  assessmentTypeId: Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentTypeId must be a valid id')
    .required(),
  isLeaderShipAssessment: Joi.boolean().optional(),
  thumbnail: Joi.string().allow('').optional(),
});

export const updateAssessment = Joi.object({
  id: Joi.string().required(),
  title: Joi.string().required(),
  price: Joi.number().min(0).optional(),
  description: Joi.string().required(),
  isLeaderShipAssessment: Joi.boolean().optional(),
  thumbnail: Joi.string().allow('').optional(),
});

export const updateAssessmentStatus = Joi.object({
  id: Joi.string().required(),
  isActive: Joi.boolean().optional(),
  status: Joi.string().valid('draft', 'published').optional(),
}).xor('isActive', 'status').messages({
  'object.missing': 'Either isActive or status must be provided',
  'object.xor': 'Only one of isActive or status can be provided',
});

export const deleteAssessment = Joi.object({
  id: Joi.string().required(),
});

export const createQuestion = Joi.object({
  assessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentId must be a valid id')
    .required(),
  categoryId: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .required(),
  dimensionId: Joi.string()
    .pattern(objectIdPattern)
    .message('dimensionId must be a valid id')
    .required(),
  question: Joi.string().required(),
  answerType: Joi.string().valid('radio', 'text').required(),
  answerOptions: Joi.array()
    .items(
      Joi.object({
        answer: Joi.string().required(),
        score: Joi.number().min(0).required(),
      }),
    )
    .when('answerType', {
      is: 'text',
      then: Joi.optional().allow(null), // Not required if text
      otherwise: Joi.required(),       // Required if not text
    }),
  isReverseScoring: Joi.boolean().required(),
});

export const editQuestion = Joi.object({
  assessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentId must be a valid id')
    .required(),
  questionId: Joi.string()
    .pattern(objectIdPattern)
    .message('questionId must be a valid id')
    .required(),
  question: Joi.string().required(),
  answerType: Joi.string().valid('radio', 'text').required(),
  answerOptions: Joi.array()
    .items(
      Joi.object({
        answer: Joi.string().required(),
        score: Joi.number().min(0).required(),
      }),
    )
    .when('answerType', {
      is: 'text',
      then: Joi.optional().allow(null),
      otherwise: Joi.required(),
    }),
  isReverseScoring: Joi.boolean().required(),
});


export const questionsList = Joi.object({
  assessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentId must be a valid id')
    .required(),
});

export const deleteQuestion = Joi.object({
  assessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentId must be a valid id')
    .required(),
  questionId: Joi.string()
    .pattern(objectIdPattern)
    .message('questionId must be a valid id')
    .optional(),
  categoryId: Joi.string()
    .pattern(objectIdPattern)
    .message('categoryId must be a valid id')
    .optional(),
  dimensionId: Joi.string()
    .pattern(objectIdPattern)
    .message('dimensionId must be a valid id')
    .optional(),
});


export const copyAssessment = Joi.object({
  assessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentId must be a valid id')
    .required(),
});

export const dragDrop = Joi.object({
  langCode: Joi.string().required(),
  assessmentId: Joi.string().required(),
  categoryId: Joi.string().required(),
  dimensionId: Joi.string().required(),
  questionArray: Joi.array()
    .items(
      Joi.object({
        _id: Joi.string().required(),
        sortOrder: Joi.number().required(),
      })
    )
    .optional(),
  dimensionArray: Joi.array()
    .items(
      Joi.object({
        _id: Joi.string().required(),
        sortOrder: Joi.number().required(),
      })
    )
    .optional(),
});

const answerSchema = Joi.object({
  questionId: Joi.string()
    .pattern(objectIdPattern)
    .message('questionId must be a valid id')
    .required(),

  answerId: Joi.string()
    .pattern(objectIdPattern)
    .message('answerId must be a valid id'),

  score: Joi.number()
    .valid(...allowedScores)
    .messages({
      'any.only': 'score must be one of [0,1,2,3,4,5,6,7,20,40,60,80,100]',
    }),

  answer: Joi.string().optional(), // free text answer
})
  // If answerId is present, score must also be present
  .with('answerId', 'score')
  // Either (answerId+score) OR answer
  .xor('answerId', 'answer');

export const saveAnswer = Joi.object({
  assessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentId must be a valid id')
    .required(),
  isLastBatch: Joi.boolean().optional(),
  isTeamAssessment: Joi.boolean().optional(),
  isTermsAccepted: Joi.boolean().optional(),
  termsAcceptedAt: Joi.date().optional(),
  teamAssessmentId: Joi.when('isTeamAssessment', {
    is: true,
    then: Joi.string()
      .pattern(objectIdPattern)
      .message('teamAssessmentId must be a valid id')
      .required(),
    otherwise: Joi.forbidden(),
  }),
   answerArray: Joi.array()
    .items(answerSchema)
    .min(1)
    .required()
    .messages({
      'array.base': 'answerArray must be an array',
      'array.min': 'answerArray must contain at least one question',
      'any.required': 'answerArray is required',
    }),

});

//List of questions that need to be displayed to the user while taking assessment
export const takeAssessmentQuestionList = Joi.object({
  assessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentId must be a valid id')
    .required(),
  teamAssessmentId:Joi.string()
    .pattern(objectIdPattern)
    .message('teamAssessmentId must be a valid id')
    .optional(),
});

export const addUserToAssessment = Joi.object({
  assessmentId: Joi.string()
  .pattern(objectIdPattern)
  .message('assessmentId must be a valid id')
  .required(),
  userIds: Joi.array().items(Joi.string().pattern(objectIdPattern)).min(1).required(),
});
export const assessmentUserList = Joi.object({
  assessmentId: Joi.string()
  .pattern(objectIdPattern)
  .message('assessmentId must be a valid id')
  .required(),
});
export const updateTimeRange = Joi.object({
  assessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentId must be a valid id')
    .required(),
  startDate: Joi.date().required().messages({
    'date.base': 'startDate must be a valid date',
    'any.required': 'startDate is required',
  }),
  endDate: Joi.date()
    .greater(Joi.ref('startDate'))
    .required()
    .messages({
      'date.base': 'endDate must be a valid date',
      'date.greater': 'endDate must be greater than startDate',
      'any.required': 'endDate is required',
    }),
});


// Joi schema for a single invited user
const invitedUserSchema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  respondentId: Joi.string()
    .pattern(objectIdPattern)
    .message('respondentId must be a valid id')
    .optional(),
  respondentType: Joi.string()
    .pattern(objectIdPattern)
    .message('respondentType must be a valid id')
    .required(),
});

export const sendInviteToRespondent = Joi.object({
  assessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('assessmentId must be a valid id')
    .required(),

  endDate: Joi.date()
    .required()
    .messages({
      'date.base': 'endDate must be a valid date',
      'any.required': 'endDate is required',
    }),
    
  // Validates the invitedUsers array
  invitedUsers: Joi.array()
    .items(invitedUserSchema)
    .min(1) 
    .required(),
});

export const receivedInvitation = Joi.object({
  search: Joi.string().optional().allow('').trim(),
  status: Joi.string().valid(UserAssessmentStatus).optional(),
});
export const getSentInvitation = Joi.object({
   userAssessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('userAssessmentId must be a valid id')
    .required(),
  search: Joi.string().optional().allow('').trim(),
});
export const getShareAssessmentQuestionList = Joi.object({
   userAssessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('userAssessmentId must be a valid id')
    .required(),
});
export const saveInviteesAnswer = Joi.object({
  userAssessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('userAssessmentId must be a valid id')
    .required(),
  isLastBatch: Joi.boolean().optional(),
  isTermsAccepted: Joi.boolean().optional(),
  termsAcceptedAt: Joi.date().optional(),
  answerArray: Joi.array()
    .items(answerSchema)
    .min(1)
    .required()
    .messages({
      'array.base': 'answerArray must be an array',
      'array.min': 'answerArray must contain at least one question',
      'any.required': 'answerArray is required',
    }),
});
export const getGuestShareAssessmentQuestionList = Joi.object({
   userAssessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('userAssessmentId must be a valid id')
    .required(),
   email: Joi.string().required(),
});
export const saveGuestInviteesAnswer = Joi.object({
  email:Joi.string().required(),
  userAssessmentId: Joi.string()
    .pattern(objectIdPattern)
    .message('sharedAssessmentId must be a valid id')
    .required(),
  isLastBatch: Joi.boolean().optional(),
  isTermsAccepted: Joi.boolean().optional(),
  termsAcceptedAt: Joi.date().optional(),
  answerArray: Joi.array()
    .items(answerSchema)
    .min(1)
    .required()
    .messages({
      'array.base': 'answerArray must be an array',
      'array.min': 'answerArray must contain at least one question',
      'any.required': 'answerArray is required',
    }),
});



