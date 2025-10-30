import { IsString, IsNotEmpty, IsObject } from 'class-validator';

export class CalendarEventDto {
  @IsString()
  startDate: string;

  @IsString()
  endDate: string;

}
