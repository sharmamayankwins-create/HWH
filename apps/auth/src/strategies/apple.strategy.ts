import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from '@arendajaelu/nestjs-passport-apple';
import { ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';
import { Common, ErrorMessages, StatusCodeEnum } from '@app/common';

@Injectable()
export class AppleStrategy extends PassportStrategy(Strategy, 'apple') {
  constructor(private readonly config: ConfigService) {
    const clientID = config.get<string>('APPLE_CLIENT_ID');
    const teamID = config.get<string>('APPLE_TEAM_ID');
    const keyID = config.get<string>('APPLE_KEY_ID');
    const callbackURL =  `${config.get<string>('API_URL')}${config.get<string>('APPLE_CALLBACK_URL')}`;
    
    // Get the private key from environment variable (Base64 encoded)
    const applePrivateKeyBase64 = config.get<string>('APPLE_PRIVATE_KEY') || '';
    const privateKey = applePrivateKeyBase64
      ? Buffer.from(applePrivateKeyBase64, 'base64').toString('utf-8')
      : '';

    if (!clientID || !teamID || !keyID || !callbackURL || !privateKey) {
      throw new RpcException({
        statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
        message: ErrorMessages[Common.DEFAULT_LANG].APPLE_CONFIG_ERROR,
      });
    }

    super({
      clientID,
      teamID,
      keyID,
      key: privateKey,
      callbackURL,
      passReqToCallback: false,
      scope: ['name', 'email'],
      responseMode: 'query',
      responseType: 'code',
    } as any);
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    idToken: any,
  ): Promise<any> {
    const { id, email, name } = idToken;
    return {
      id,
      email,
      firstName: name?.firstName,
      lastName:name?.lastName,
      accessToken,
      refreshToken,
      idToken,
    };
  }
}


