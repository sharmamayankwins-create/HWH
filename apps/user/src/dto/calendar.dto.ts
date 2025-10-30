import { IsString, IsNotEmpty, IsBoolean } from 'class-validator';

export class CalendarDataDto {
  @IsString()
  @IsNotEmpty()
  googleCalendarId: string;

  @IsString()
  @IsNotEmpty()
  googleAccessToken: string;

  @IsString()
  @IsNotEmpty()
  googleRefreshToken: string;

  @IsBoolean()
  @IsNotEmpty()
  googleCalendarSyncEnabled: boolean;
}
