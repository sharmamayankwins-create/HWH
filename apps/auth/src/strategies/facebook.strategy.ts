import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-facebook';
import { ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';
import { Common, ErrorMessages, StatusCodeEnum } from '@app/common';


@Injectable()
export class FacebookStrategy extends PassportStrategy(Strategy, 'facebook') {
  constructor(private readonly config: ConfigService) {
    const clientID = config.get<string>('FACEBOOK_APP_ID');
    const clientSecret = config.get<string>('FACEBOOK_APP_SECRET');
    const callbackURL = `${config.get<string>('API_URL')}${config.get<string>('FACEBOOK_CALLBACK_URL')}`;

    if (!clientID || !clientSecret || !callbackURL) {
      throw new RpcException({
        statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
        message: ErrorMessages[Common.DEFAULT_LANG].FACEBOOK_CONFIG_ERROR,
      });
    }

    super({
      clientID,
      clientSecret,
      callbackURL,
      scope: 'email',
      profileFields: ['id', 'emails', 'name'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: Profile,
    done: (err: any, user: any, info?: any) => void,
  ): Promise<any> {
    const { id, emails, name } = profile;
    const user = {
      id,
      email: emails?.[0]?.value,
      firstName: name?.givenName,
      lastName: name?.familyName,
      accessToken,
      refreshToken,
    };

    done(null, user);
  }
}
