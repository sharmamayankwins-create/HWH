import {
  AppleOauthGuard,
  CustomJwtService,
  FacebookOauthGuard,
  GoogleCalendarService,
  GoogleOauthGuard,
  SocialTypes,
  ErrorMessages,
  LogMessages,
} from '@app/common';
import {
  Controller,
  Get,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from 'apps/auth/src/auth.service';
import * as jwt from 'jsonwebtoken';
import { UserService } from 'apps/user/src/user.service';
import { AppLogger } from '@app/common';

@Controller()
export class AppController {
  private readonly logger = new AppLogger();

  constructor(
    private readonly authService: AuthService,
    private readonly customJwtService: CustomJwtService,
    private readonly googleCalendarService: GoogleCalendarService,
    private readonly userService: UserService,
  ) {}

  @Get()
  getHome(): string {
    return 'Welcome to HappyWholeHuman: Staging Server Running on Port :3000';
  }

  /******Google Social Login*************/
  @Get('google')
  @UseGuards(GoogleOauthGuard)
  async auth() {}

  @Get('google/callback')
  @UseGuards(GoogleOauthGuard)
  async googleLoginCallback(@Req() req, @Res() res) {
    const user = req?.user;
    if (!user) {
      return res.status(400).json({ message: 'Authorization code missing' });
    }

    try {
      const data: any = await this.authService.saveSocialLogin(
        user,
        SocialTypes.GOOGLE,
      );

      const token = await this.customJwtService.generateToken({
        userId: data._id.toString(),
        loginType: SocialTypes.GOOGLE,
      });


    const isProd = process.env.NODE_ENV === 'production';

      res.cookie('access_token', token, {
        httpOnly: false, // Accessible via client-side JS
        secure: isProd,  // HTTPS only in prod
        sameSite: isProd ? 'none' : 'lax', // 'none' for cross-site in prod, 'lax' for local dev
        domain: isProd ? '.happywholehuman.com' : undefined, // set only in prod
        path: '/', // always root
      });

      const redirectUrl = `${process.env.APP_URL}`;
      res.redirect(redirectUrl);
    } catch (error) {
      throw error;
    }
  }

 /******Facebook Social Login*************/
  @Get('/facebook')
  @UseGuards(FacebookOauthGuard)
  async facebookLogin(): Promise<any> {
    return HttpStatus.OK;
  }

  @Get('/facebook/callback')
  @UseGuards(FacebookOauthGuard)
  async facebookLoginRedirect(@Req() req, @Res() res) {
    const user = req?.user;
    if (!user) {
      return res.status(400).json({ message: 'Authorization code missing' });
    }

    try {
      const data: any = await this.authService.saveSocialLogin(
        user,
        SocialTypes.FACEBOOK,
      );

      const token = await this.customJwtService.generateToken({
        userId: data._id.toString(),
        loginType: SocialTypes.FACEBOOK,
      });

     const isProd = process.env.NODE_ENV === 'production';

      res.cookie('access_token', token, {
        httpOnly: false, // Accessible via client-side JS
        secure: isProd,  // HTTPS only in prod
        sameSite: isProd ? 'none' : 'lax', // 'none' for cross-site in prod, 'lax' for local dev
        domain: isProd ? '.happywholehuman.com' : undefined, // set only in prod
        path: '/', // always root
      });

      const redirectUrl = `${process.env.APP_URL}?fbclean=true`;
      res.redirect(redirectUrl);

    } catch (error) {
      throw error;
    }
  }

 /******Apple Social Login*************/
  @Get('apple')
  @UseGuards(AppleOauthGuard)
  async appleLogin() {}

  @Post('apple/callback')
  @UseGuards(AppleOauthGuard)
  async appleCallback(@Req() req, @Res() res) {
    try {

      const user =req?.user;

      const data: any = await this.authService.saveSocialLogin(
        user,
        SocialTypes.APPLE,
      );

      const token = await this.customJwtService.generateToken({
        userId: data._id.toString(),
        loginType: SocialTypes.APPLE,
      });

   
     const isProd = process.env.NODE_ENV === 'production';

      res.cookie('access_token', token, {
        httpOnly: false, // Accessible via client-side JS
        secure: isProd,  // HTTPS only in prod
        sameSite: isProd ? 'none' : 'lax', // 'none' for cross-site in prod, 'lax' for local dev
        domain: isProd ? '.happywholehuman.com' : undefined, // set only in prod
        path: '/', // always root
      });

      const redirectUrl = `${process.env.APP_URL}`;
      res.redirect(redirectUrl);
    } catch (error) {
      throw error;
    }
  }

  async getDataByIDtoken(payload: any) {
    try {
      let data = {
        id: '',
        email: '',
        firstName: '',
        lastName: '',
      };

      const decodedObj = (await jwt.decode(payload.id_token)) as any;
      const accountId = decodedObj.sub || '';

      data.id = accountId;

      if (decodedObj.hasOwnProperty('email')) {
        data.email = decodedObj['email'];
      }

      if (payload.hasOwnProperty('user')) {
        const userData = JSON.parse(payload.user);
        const { firstName, lastName } = userData.name || {};
        data.firstName = firstName || '';
        data.lastName = lastName || '';
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  /************Google Calendar Integration***********/
  @Get('sync-google-calendar')
  async authRedirect(@Req() req, @Res() res) {
    try {
      const authHeader = req.headers['authorization'] || req.headers['Authorization'];
      if (!authHeader?.startsWith('Bearer ')) {
        throw new UnauthorizedException(this.getErrorMessage('MISSING_OR_INVALID_TOKEN'));
      }

      const token = authHeader.split(' ')[1];
      const decoded: any = await this.customJwtService.verifyToken(token);
      if (!decoded?.userId) {
        throw new UnauthorizedException(this.getErrorMessage('INVALID_TOKEN_PAYLOAD'));
      }

      const state = Buffer.from(JSON.stringify({ userId: decoded.userId })).toString('base64');

      const user = await this.userService.findUserById(decoded.userId);
      if (user?.googleCalendarSyncEnabled) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          message: this.getErrorMessage('GOOGLE_CALENDAR_ALREADY_CONNECTED'),
        });
      }
      const url = this.googleCalendarService.getAuthUrl({ state });
      res.status(HttpStatus.OK).json({
        url,
      });
    } catch (error) {
      this.logger.error(LogMessages?.APP_CONTROLLER?.GOOGLE_ACCESS_TOKEN_NOT_FOUND);
      throw error;
    }
  }

  @Get('google-calendar/callback')
  async callback(@Query('code') code: string, @Query('state') state: string, @Res() res) {
    try {
      const decodedState = JSON.parse(Buffer.from(state, 'base64').toString('utf-8'));
      if (!decodedState || !decodedState.userId) {
        throw new Error(this.getErrorMessage('USERID_NOT_FOUND_IN_STATE_PARAMETER'));
      }

      // Exchange code for tokens
      const tokens:any = await this.googleCalendarService.getTokens(code);

      // Fetch Google account details with the new access token
      const googleUser:{ googleCalendarUserId: string; googleCalendarEmail: string } = await this.googleCalendarService.getGoogleCalendarUser( tokens?.access_token);

      // Check if this Google account is already linked
      const existingLink = await this.userService.findByGoogleUserIdAndEmail(googleUser); 
      if (existingLink && existingLink._id?.toString() !== decodedState.userId) {
        // Already linked to another user → decide what to do
        return res.status(HttpStatus.BAD_REQUEST).send(this.getErrorMessage('GOOGLE_CALENDAR_ALREADY_LINKED'));
      }

    // Save tokens + Google account info
    await this.userService.saveGoogleCalendarTokensAndDetails(decodedState.userId, {
      tokens: tokens,
      googleCalendarUserInfo:{
        userId: googleUser.googleCalendarUserId,
        email: googleUser.googleCalendarEmail,
      }
    });
      const redirectUrl = `${process.env.APP_URL}/appointments?tab=calendar-view`; 
      return res.redirect(redirectUrl);
    } catch (error) {
      this.logger.error(LogMessages?.APP_CONTROLLER?.ERROR_IN_GOOGLE_CALENDAR_CALLBACK);
      const redirectUrl = `${process.env.APP_URL}/appointments?tab=calendar-view`; 
      return res.redirect(redirectUrl);
      // return res.status(HttpStatus.INTERNAL_SERVER_ERROR).send(this.getErrorMessage('ERROR_IN_GOOGLE_CALENDAR_CALLBACK'));
    }
  }

  private getErrorMessage(key: string): string {
    return ErrorMessages?.en?.[key] || 'An error occurred';
  }
  
}
