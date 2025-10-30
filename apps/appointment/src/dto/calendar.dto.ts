import { IsString, IsNotEmpty, IsObject, IsOptional } from 'class-validator';

export class CreateGoogleCalendarEventDto {
  @IsString()
  @IsNotEmpty()
  calendarId: string;

  @IsString()
  @IsNotEmpty()
  summary: string;

  @IsString()
  description?: string;

  @IsObject()
  @IsNotEmpty()
  start: {
    dateTime: string;
    timeZone: string;
  };

  @IsObject()
  @IsNotEmpty()
  end: {
    dateTime: string;
    timeZone: string;
  };
}


export class CalendarEventDto {
  @IsString()
  startDate: string;

  @IsString()
  endDate: string;

  @IsOptional()
  @IsString()
  coachId: string;

  @IsOptional()
  @IsString()
  month: string;
  
}
