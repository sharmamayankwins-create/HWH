import { Injectable, HttpException } from '@nestjs/common';
import { google, calendar_v3 } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { ConfigService } from '@nestjs/config';
import { AppLogger } from '../logger/logger.service';
import { Common, ErrorMessages, LogMessages } from '../enums';
import { RpcException } from '@nestjs/microservices';
import { StatusCodeEnum } from '../enums';

const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.events',
];

interface AuthUrlData {
  state?: string;
}

@Injectable()
export class GoogleCalendarService {
  private oauth2Client: OAuth2Client;
  private readonly logger = new AppLogger();
  constructor(private readonly configService: ConfigService) {
    this.initializeOAuthClient();
  }

  private initializeOAuthClient() {
    const googleCalendarRedirectUri = `${this.configService.get<string>('API_URL')}${this.configService.get<string>('GOOGLE_CALENDAR_REDIRECT_URI')}`
    this.oauth2Client = new google.auth.OAuth2(
      this.configService.get<string>('GOOGLE_CLIENT_ID'),
      this.configService.get<string>('GOOGLE_CLIENT_SECRET'),
      googleCalendarRedirectUri
    );
  }

  /**
   * Generate Google Calendar authentication URL
   * @param data - Contains optional state parameter
   */
  getAuthUrl(data: AuthUrlData): string {
    const params: any = {
      access_type: 'offline',
      prompt: 'consent',
      scope: GOOGLE_SCOPES,
    };

    if (data?.state) {
      params.state = data.state;
    }

    const authUrl = this.oauth2Client.generateAuthUrl(params);
    this.logger.log(`${LogMessages?.GOOGLE_CALENDAR_SERVICE?.GENERATED_GOOGLE_CALENDAR_AUTH_URL} : ${authUrl}`);
    return authUrl;
  }

  /**
   * Exchange authorization code for tokens
   * @param code - Authorization code
   */
  async getTokens(code: string) {
    try {
      const { tokens } = await this.oauth2Client.getToken(code);
      return tokens;
    } catch (error) {
      this.logger.error(LogMessages?.GOOGLE_CALENDAR_SERVICE?.ERROR_RETRIEVING_GOOGLE_CALENDAR, error);
      throw new RpcException({
        statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
        message: ErrorMessages[Common.DEFAULT_LANG]?.ERROR_RETRIEVING_GOOGLE_CALENDAR_TOKENS,
      });
    }
  }

  /**
   * Fetch events from Google Calendar
   * @param eventData - Contains calendarId, accessToken, and optional date range
   */
  async getEvents(eventData: {
    calendarId?: string; // Optional, defaults to 'primary'
    accessToken: string;
    refreshToken: string;
    expiryDate: Date;
    startDate?: Date | string;
    endDate?: Date | string;
  }) {
    const { calendarId = 'primary', refreshToken, expiryDate, startDate, endDate } = eventData;
    try {
      // Convert timeMin and timeMax to ISO 8601 format
      const timeMin = startDate ? new Date(startDate).toISOString() : undefined;
      const timeMax = endDate ? new Date(endDate).toISOString() : undefined;

      // Check if the access token is expired
      if (new Date() > new Date(expiryDate)) {
        if (!refreshToken) {
          throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[Common.DEFAULT_LANG]?.GOOGLE_CALENDAR_REFRESH_TOKEN_NOT_FOUND,
          });
        }
        // Set refresh token explicitly
        this.oauth2Client.setCredentials({ refresh_token: refreshToken });
        const tokens = await this.oauth2Client.refreshAccessToken();
        // Update the access token and expiry date
        eventData.accessToken = tokens.credentials.access_token || '';
        eventData.expiryDate = new Date(tokens.credentials.expiry_date || Date.now());
      }

      this.oauth2Client.setCredentials({
        access_token:  eventData.accessToken,
      });

      const calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });

      const response = await calendar.events.list({
        calendarId,
        timeMin,
        timeMax,
        singleEvents: true,
        orderBy: 'startTime',
      });
      return response?.data?.items;
    } catch (error) {
      // Log detailed error information
      this.logger.error(LogMessages?.GOOGLE_CALENDAR_SERVICE?.FAILED_TO_FETCH_EVENTS, {
        message: error.message,
        stack: error.stack,
        response: error.response?.data,
      });
      throw new RpcException({
        statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
        message:ErrorMessages[Common.DEFAULT_LANG]?.FAILED_TO_FETCH_EVENTS,
      });
    }
  }
  /**
   * Create an event on Google Calendar
   * @param eventData - Contains calendarId, accessToken, expiryDate, and event details
   */
  async createEvent(eventData: {
    calendarId: string; // Optional, defaults to 'primary'
    accessToken: string;
    refreshToken: string;
    expiryDate: Date | string ;
    eventDetails: calendar_v3.Schema$Event;
  }) {
    const { calendarId,refreshToken, expiryDate, eventDetails } = eventData;
    try {
      // Check if the access token is expired
      if (new Date() > new Date(expiryDate)) {
        // Set refresh token explicitly
        this.oauth2Client.setCredentials({ refresh_token: refreshToken });
        const tokens = await this.oauth2Client.refreshAccessToken();
        // Update the access token and expiry date
        eventData.accessToken = tokens.credentials.access_token || '';
        eventData.expiryDate = new Date(tokens.credentials.expiry_date || Date.now());
      }
      this.oauth2Client.setCredentials({
        access_token:  eventData.accessToken,
      });
      const calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });
      const response = await calendar.events.insert({
        calendarId: calendarId,
        requestBody: eventDetails,
        sendUpdates: "none",
      });
      return response?.data; 
    } catch (error) {
      this.logger.error(LogMessages.GOOGLE_CALENDAR_SERVICE?.FAILED_TO_CREATE_EVENT, error);
      throw new RpcException({
        statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
        message: ErrorMessages[Common.DEFAULT_LANG]?.FAILED_TO_CREATE_EVENT,
      });
    }
  }

  /**
   * Disconnect from Google Calendar
   * This function revokes the access token and clears the OAuth client credentials.
   */
    async disconnectGoogleCalendar(refreshToken: string): Promise<boolean> {
    try {
        if (!refreshToken) {
        throw new RpcException({
            statusCode: StatusCodeEnum.BAD_REQUEST,
            message: ErrorMessages[Common.DEFAULT_LANG]?.GOOGLE_CALENDAR_REFRESH_TOKEN_REQUIRED,
        });
        }
        // Revoke the refresh token (this ensures app cannot generate new access tokens)
        await this.oauth2Client.revokeToken(refreshToken);
        // Clear credentials from oauth2 client instance
        this.oauth2Client.setCredentials({});

        return true;
    } catch (error) {
        this.logger.error(LogMessages?.GOOGLE_CALENDAR_SERVICE?.FAILED_TO_DISCONNECT_GOOGLE_CALENDAR,error);
        throw new RpcException({
            statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
            message: ErrorMessages[Common.DEFAULT_LANG]?.GOOGLE_CALENDAR_DISCONNECTED_ERROR,
        });
    }
    }
    
   /**
   * Fetch the Google account details (email and unique Google user ID)
   * associated with the provided access token.
   *
   * @param accessToken - The OAuth2 access token of the user
   * @returns An object containing the user's primary email and Google user ID
   */
    async getGoogleCalendarUser(
      accessToken: string,
    ): Promise<{ googleCalendarUserId: string; googleCalendarEmail: string }> {
      try {
        this.oauth2Client.setCredentials({ access_token: accessToken });

        // Use Google OAuth2 API to fetch user profile info
        const oauth2 = google.oauth2({ version: 'v2', auth: this.oauth2Client });
        const userInfo = await oauth2.userinfo.get();

        if (!userInfo.data?.id || !userInfo.data?.email) {
          throw new RpcException({
            statusCode: StatusCodeEnum.NOT_FOUND,
            message: ErrorMessages[Common.DEFAULT_LANG]?.GOOGLE_USER_NOT_FOUND,
          });
        }

        return {
          googleCalendarUserId: userInfo.data.id,
          googleCalendarEmail: userInfo.data.email,
        };
      } catch (error) {
        this.logger.error(
          LogMessages?.GOOGLE_CALENDAR_SERVICE?.ERROR_FETCHING_USER_INFO,
          error,
        );

        throw new RpcException({
          statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
          message: ErrorMessages[Common.DEFAULT_LANG]?.FAILED_TO_FETCH_GOOGLE_USER, 
        });
      }
    }


    async cancelEvent(eventData: {
      calendarId?: string; // Optional, defaults to 'primary'
      eventId: string;
      accessToken: string;
      refreshToken: string;
      expiryDate: Date | string;
    }) {
      const { calendarId = 'primary', eventId, refreshToken, expiryDate } = eventData;
      try {
        // Check if the access token is expired
        if (new Date() > new Date(expiryDate)) {
          if (!refreshToken) {
            throw new RpcException({
              statusCode: StatusCodeEnum.BAD_REQUEST,
              message: ErrorMessages[Common.DEFAULT_LANG]?.GOOGLE_CALENDAR_REFRESH_TOKEN_NOT_FOUND,
            });
          }
          this.oauth2Client.setCredentials({ refresh_token: refreshToken });
          const tokens = await this.oauth2Client.refreshAccessToken();
          eventData.accessToken = tokens.credentials.access_token || '';
          eventData.expiryDate = new Date(tokens.credentials.expiry_date || Date.now());
        }

        this.oauth2Client.setCredentials({
          access_token: eventData.accessToken,
        });

        const calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });

        await calendar.events.delete({
          calendarId,
          eventId,
          sendUpdates: "none",          
        });

        return true;
      } catch (error) {
        this.logger.error(LogMessages?.GOOGLE_CALENDAR_SERVICE?.FAILED_TO_CANCEL_EVENT, {
          message: error.message,
          stack: error.stack,
          response: error.response?.data,
        });
        throw new RpcException({
          statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
          message: ErrorMessages[Common.DEFAULT_LANG]?.FAILED_TO_CANCEL_EVENT,
        });
      }
    }



  
}
