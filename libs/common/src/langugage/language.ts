import { Injectable } from '@nestjs/common';
import { ResponseMessages } from '../enums/ResponseMessages';

@Injectable()
export class LanguageService {

  /**
   * Get localized message based on the key and language.
   * @param key - The message key from ResponseMessages
   * @param lang - The selected language ('en' or 'es')
   * @returns The localized message
   */
  getMessage(key: string, lang: string = 'en'): string {
    return ResponseMessages[lang]?.[key] || ResponseMessages['en'][key] || 'Message not found';
  }
}
