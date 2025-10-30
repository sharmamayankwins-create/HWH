import Joi from 'joi';
import { UploadType } from '@app/common'

// Common validation for global search
export const RemoveMediaSchema = Joi.object({
    type: Joi.string().valid(
    UploadType.PROFILE_IMAGE,
    UploadType.COBRANDING_LOGO,
    UploadType.CERTIFICATE_IMAGE,
    UploadType.ASSESMENT_IMAGE,
    UploadType.COMPANY_LOGO,
    UploadType.CATEGORY_IMAGE,
    
  ).required(),
});

// Validation for uploading file
export const UploadFileSchema = Joi.object({
  type: Joi.string().valid(
    UploadType.PROFILE_IMAGE,
    UploadType.COBRANDING_LOGO,
    UploadType.CERTIFICATE_IMAGE,
    UploadType.ASSESMENT_IMAGE,
    UploadType.SUPPORT_TICKET,
    UploadType.COMPANY_LOGO,
    UploadType.CATEGORY_IMAGE,
    UploadType.BUNDLE_IMAGE,
  ).required(),
  files: Joi.array().items(
    Joi.object({
      originalname: Joi.string().required(),
      mimetype: Joi.string().required(),
      buffer: Joi.binary().required(),
      size: Joi.number().required(),
    }),
  ).required(),
});
