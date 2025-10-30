import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { config } from 'dotenv';
import { ConfigService } from '@nestjs/config';
import { Common, ErrorMessages, StatusCodeEnum } from '@app/common';

config();

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(private readonly config: ConfigService) {
    const GOOGLE_CLIENT_ID = config.get<string>('GOOGLE_CLIENT_ID');
    const GOOGLE_CLIENT_SECRET = config.get<string>('GOOGLE_CLIENT_SECRET');
    const GOOGLE_CALLBACK_URI = `${config.get<string>('API_URL')}${config.get<string>('GOOGLE_CALLBACK_URI')}`;
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_CALLBACK_URI) {
      throw new RpcException({
        statusCode: StatusCodeEnum.NOT_FOUND,
        message: ErrorMessages[Common.DEFAULT_LANG].GOOGLE_CONFIG_ERROR,
    } );
    }

    super({
      clientID: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      callbackURL:GOOGLE_CALLBACK_URI,
      scope: ['email', 'profile'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: VerifyCallback,
  ): Promise<any> {
    try {
      const { name, emails, photos, id } = profile;

      const user = {
        id,
        email: emails[0]?.value || '',
        firstName: name?.givenName || '',
        lastName: name?.familyName || '',
        picture: photos?.[0]?.value || '',
        accessToken,
        refreshToken,
      };

      done(null, user);
    } catch (error) {
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: ErrorMessages[Common.DEFAULT_LANG]?.GOOGLE_CONFIG_ERROR
      });
    }
  }
}
