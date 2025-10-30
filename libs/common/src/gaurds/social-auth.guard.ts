import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class GoogleOauthGuard extends AuthGuard('google') {}

@Injectable()
export class FacebookOauthGuard extends AuthGuard('facebook') {}

@Injectable()
export class AppleOauthGuard extends AuthGuard('apple') {}

@Injectable()
export class LinkedInOauthGuard extends AuthGuard('linkedin') {}
