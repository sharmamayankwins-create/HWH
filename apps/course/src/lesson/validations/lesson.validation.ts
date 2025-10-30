import { objectIdPattern } from '@app/common';
import Joi from 'joi';

export const createLesson = Joi.object({
  courseId: Joi.string()
    .pattern(objectIdPattern)
    .message('courseId must be a valid id')
    .required(),
  name: Joi.string().required(),
});

export const updateLesson = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('lessonId must be a valid id')
    .required(),
  name: Joi.string().optional(),
});

export const deleteLesson = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('lessonId must be a valid id')
    .required(),
});

export const getLessonDetail = Joi.object({
  id: Joi.string()
    .pattern(objectIdPattern)
    .message('lessonId must be a valid id')
    .required(),
});

export const getLessonList = Joi.object({
  courseId: Joi.string()
    .pattern(objectIdPattern)
    .message('courseId must be a valid id')
    .required(),
  search: Joi.string().optional(),
});