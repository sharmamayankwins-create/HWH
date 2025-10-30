import { Injectable } from '@nestjs/common';
import { v2 as Translate } from '@google-cloud/translate';
import { RpcException } from '@nestjs/microservices';
import { Common, ErrorMessages, StatusCodeEnum } from '../enums';

@Injectable()
export class GoogleTranslateService {
  private translate: Translate.Translate;

  constructor() {
    this.translate = new Translate.Translate({
      key: process.env.GOOGLE_TRANSLATION_API_KEY,
    });
  }

  // Translate single string
  async translateText(
    text: string,
    targetLanguage: string,
    isHtml = false,
  ): Promise<string> {
    if (!text || !targetLanguage) {
       throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG]?.TEXT_TARGET_LANG_REQUIRED,
        });
    }

    try {
      const [translation] = await this.translate.translate(text, {
        to: targetLanguage,
        format: isHtml ? 'html' : 'text',
      });
      return translation;
    } catch (error) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG]?.FAILED_TO_TRANSLATE_TEXT,
        });
    }
  }

  // Translate an entire JSON object
  async translateJson(
    json: Record<string, string>,
    targetLanguage: string,
    htmlFields: string[] = [],
  ): Promise<Record<string, string>> {
    const translatedJson: Record<string, string> = {};
  
    for (const [key, value] of Object.entries(json)) {
      const isHtml = htmlFields.includes(key);
  
      try {
        translatedJson[key] = await this.translateText(
          value,
          targetLanguage,
          isHtml,
        );
      } catch (error) {
        translatedJson[key] = value; // fallback to original
      }
    }
  
    return translatedJson;
  }
}
