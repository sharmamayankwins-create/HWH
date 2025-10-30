import { Injectable } from '@nestjs/common';
import { google, calendar_v3 } from 'googleapis';

@Injectable()
export class GoogleCalendarService {
  private calendar: calendar_v3.Calendar;

  constructor() {
    this.calendar = google.calendar('v3');
  }

  /**
   * @description Get user details from Google Calendar
   * @param accessToken
   * @returns User details
   */
  async getUserDetails(accessToken: string): Promise<any> {
    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: accessToken });

    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();

    return userInfo.data;
  }

  /**
   * @description Get events from Google Calendar
   * @param accessToken
   * @returns List of events
   */
  async getEvents(accessToken: string): Promise<calendar_v3.Schema$Event[]> {
    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: accessToken });

    const response = await this.calendar.events.list({
      auth: oauth2Client,
      calendarId: 'primary',
      timeMin: new Date().toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
    });

    return response.data.items || [];
  }
}
