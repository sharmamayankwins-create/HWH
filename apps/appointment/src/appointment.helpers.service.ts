import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  AppLogger,
  Appointment,
  AppointmentDocument,
  AppointmentStatus,
  EmailEnums,
  EmailTemplates,
  ErrorMessages,
  GoogleCalendarService,
  ILoginUserData,
  LogMessages,

  StatusCodeEnum,

} from '@app/common';
import { RpcException } from '@nestjs/microservices';
import moment from 'moment';
import { EmailQueueService } from 'apps/general/src/email/emailservice';


@Injectable()
export class AppointmentHelperService {
  private readonly logger: AppLogger;
  constructor(
    @InjectModel(Appointment.name)
    private appointmentModel: Model<AppointmentDocument>,
    private readonly loggerService: AppLogger,
    private readonly googleCalendarService: GoogleCalendarService,
    private readonly emailQueue: EmailQueueService,
  ) {
    this.logger = this.loggerService.withContext(AppointmentHelperService.name);
  }

/* ------------------- Helper Methods ------------------- */

public getAppointmentTimes(date: string, startTime: string, endTime: string, timezone: string) {
  const appointmentStart = moment.tz(`${date} ${startTime}`, 'YYYY-MM-DD HH:mm', timezone);
  const appointmentEnd = moment.tz(`${date} ${endTime}`, 'YYYY-MM-DD HH:mm', timezone);

  return { appointmentStart, appointmentEnd };
}

public async validateAppointmentNotInPast(appointmentStart: moment.Moment, timezone: string, langCode: string) {
  const now = moment.tz(timezone);
  if (appointmentStart.isSameOrBefore(now)) {
    this.logger.warn(LogMessages?.APPOINTMENT_SERVICE?.CANNOT_BOOK_PAST_APPOINTMENT);
    throw new RpcException({
      statusCode: StatusCodeEnum.BAD_REQUEST,
      message: ErrorMessages[langCode]?.CANNOT_BOOK_PAST_APPOINTMENT,
    });
  }
}

public async checkCoachConflicts(
  coachId: string,
  appointmentStart: moment.Moment,
  appointmentEnd: moment.Moment,
  langCode: string,
) {
  const appointmentStartUTC = appointmentStart.clone().utc().toDate();
  const appointmentEndUTC = appointmentEnd.clone().utc().toDate();

  const conflict = await this.appointmentModel.findOne({
    coachId: new Types.ObjectId(coachId),
    isDeleted: false,
    status: { $nin: [AppointmentStatus.CANCELLED, AppointmentStatus.COMPLETED] },
    $and: [
      { startDateTime: { $lt: appointmentEndUTC } },
      { endDateTime: { $gt: appointmentStartUTC } },
    ],
  });

  if (conflict) {
    this.logger.log(LogMessages.APPOINTMENT_SERVICE.ANOTHER_APPOINTMENT_ALREADY_BOOKED);
    throw new RpcException({
      statusCode: StatusCodeEnum.BAD_REQUEST,
      message: ErrorMessages[langCode]?.ANOTHER_APPOINTMENT_ALREADY_BOOKED,
    });
  }
}

public async checkTeamConflicts(
  teamId: string,
  appointmentStart: moment.Moment,
  appointmentEnd: moment.Moment,
  langCode: string,
) {
  const appointmentStartUTC = appointmentStart.clone().utc().toDate();
  const appointmentEndUTC = appointmentEnd.clone().utc().toDate();

  const conflict = await this.appointmentModel.findOne({
    teamId: new Types.ObjectId(teamId),
    isDeleted: false,
    status: { $nin: [AppointmentStatus.CANCELLED, AppointmentStatus.COMPLETED] },
    $and: [
      { startDateTime: { $lt: appointmentEndUTC } },
      { endDateTime: { $gt: appointmentStartUTC } },
    ],
  });

  if (conflict) {
    this.logger.log(LogMessages?.APPOINTMENT_SERVICE?.TEAM_ALREADY_HAVE_BOOKING);
    throw new RpcException({
      statusCode: StatusCodeEnum.BAD_REQUEST,
      message: ErrorMessages[langCode]?.TEAM_ALREADY_HAVE_BOOKING,
    });
  }
}

public async checkGoogleCalendarConflicts(
  loginUser: ILoginUserData,
  appointmentStart: moment.Moment,
  appointmentEnd: moment.Moment,
  langCode: string,
) {
  if (!(loginUser?.googleCalendarTokens?.access_token && loginUser?.googleCalendarTokens?.refresh_token)) return;

  const expiryDate = loginUser.googleCalendarTokens.expiry_date
    ? new Date(loginUser.googleCalendarTokens.expiry_date)
    : new Date();

  const googleEvents:any = await this.googleCalendarService.getEvents({
    calendarId: loginUser.googleCalendarId || 'primary',
    accessToken: loginUser.googleCalendarTokens.access_token,
    refreshToken: loginUser.googleCalendarTokens.refresh_token,
    expiryDate,
    startDate: appointmentStart.clone().utc().toDate(),
    endDate: appointmentEnd.clone().utc().toDate(),
  });

  if (googleEvents?.length > 0) {
    this.logger.log(LogMessages.APPOINTMENT_SERVICE.ANOTHER_APPOINTMENT_ALREADY_BOOKED_IN_GOOGLE);
    throw new RpcException({
      statusCode: StatusCodeEnum.BAD_REQUEST,
      message: ErrorMessages[langCode]?.ANOTHER_APPOINTMENT_ALREADY_BOOKED_IN_GOOGLE,
    });
  }
}

public async saveAppointment({
  appointmentTypeId,
  assessmentId,
  coachId,
  teamId,
  companyId,
  appointmentStart,
  appointmentEnd,
  startTime,
  endTime,
  notes,
  meetingUrl,
}: any) {
  const newAppointment = new this.appointmentModel({
    appointmentTypeId: new Types.ObjectId(appointmentTypeId),
    assessmentId: new Types.ObjectId(assessmentId),
    coachId: new Types.ObjectId(coachId),
    teamId: new Types.ObjectId(teamId),
    startDateTime: appointmentStart.clone().utc().toDate(),
    endDateTime: appointmentEnd.clone().utc().toDate(),
    notes,
    startTime,
    endTime,
    meetingUrl,
    status: AppointmentStatus.UPCOMING,
    createdBy: new Types.ObjectId(coachId),
    isTeamAppointment: true,
    companyId: new Types.ObjectId(companyId),
  });

  const saved = await newAppointment.save();
  if (!saved) {
    throw new RpcException({
      statusCode: StatusCodeEnum.BAD_REQUEST,
      message: ErrorMessages['en']?.TEAM_APPOINTMENT_NOT_CREATED,
    });
  }
  return saved;
}

public prepareMailData(
  date: string,
  startTime: string,
  endTime: string,
  meetingUrl: string,
  teamName: string,
  timezone: string,
  firstName: string,
  lastName: string,
  appointmentStart: moment.Moment,
  appointmentEnd: moment.Moment,
) {
  const appointmentTimeRange = `${moment(startTime, 'HH:mm').format('hh:mm A')} - ${moment(endTime, 'HH:mm').format('hh:mm A')}`;
  const currentTime = moment().tz(timezone);
  const offset = currentTime.format('Z');
  const fullTimezone = `${timezone} (UTC${offset})`;

  return {
    appointment_date: moment(date, 'YYYY-MM-DD').format('MM-DD-YYYY'),
    appointment_time: appointmentTimeRange,
    meeting_url: meetingUrl || process.env.LOGIN_URL,
    teamName,
    timezone: fullTimezone,
    coachName: `${firstName} ${lastName}`,
    appointmentStartDate: appointmentStart.clone().utc().format('YYYYMMDDTHHmmss[Z]'),
    appointmentEndDate: appointmentEnd.clone().utc().format('YYYYMMDDTHHmmss[Z]'),
  };
}

public async sendCoachEmail(baseMailData: any, email: string) {
  await this.emailQueue.addToQueue(
    EmailTemplates.BOOK_TEAM_APPOINTMENT,
    { ...baseMailData, email, emailFor: 'coach' },
    email,
    EmailEnums.BOOK_TEAM_APPOINTMENT,
  );
}
public async sendSubCoachEmail(baseMailData: any, email: string, teamDetails:any, timezone: string) {
  try{
    const coachTz = timezone || 'UTC';
    const start = moment(baseMailData.appointment_time.split(' - ')[0], 'hh:mm A').tz(coachTz);
    const end = moment(baseMailData.appointment_time.split(' - ')[1], 'hh:mm A').tz(coachTz);

    const emailData = {
      ...baseMailData,
      email: email,
      emailFor: 'coach',
      appointment_time: `${start.format('hh:mm A')} - ${end.format('hh:mm A')}`,
      timezone: `${coachTz} (UTC${start.format('Z')})`,
      title: `Team Appointment with Team ${teamDetails?.name}`,
    };

    await this.emailQueue.addToQueue(
      EmailTemplates.BOOK_TEAM_APPOINTMENT,
      emailData,
      email,
      EmailEnums.BOOK_TEAM_APPOINTMENT,
    );
    
  }catch(err){
    this.logger.error('Error in sending subcoach email', err);
    return null;
  }
  

}

public async sendTeamEmails(baseMailData: any, teamDetails: any, defaultTimezone: string) {
  for (const member of teamDetails?.members || []) {
    if (!member?.email) continue;

    const memberTz = member?.timezone || defaultTimezone || 'UTC';
    const start = moment(baseMailData.appointment_time.split(' - ')[0], 'hh:mm A').tz(memberTz);
    const end = moment(baseMailData.appointment_time.split(' - ')[1], 'hh:mm A').tz(memberTz);

    const memberEmailData = {
      ...baseMailData,
      email: member.email,
      emailFor: 'teamMember',
      appointment_time: `${start.format('hh:mm A')} - ${end.format('hh:mm A')}`,
      timezone: `${memberTz} (UTC${start.format('Z')})`,
      title: `Team Appointment with Team ${teamDetails?.name}`,
    };

    await this.emailQueue.addToQueue(
      EmailTemplates.BOOK_TEAM_APPOINTMENT,
      memberEmailData,
      member.email,
      EmailEnums.BOOK_TEAM_APPOINTMENT,
    );
  }
}

public async createGoogleCalendarEvent(
  loginUser: ILoginUserData,
  teamDetails: any,
  {
    notes,
    meetingUrl,
    firstName,
    lastName,
    appointmentStart,
    appointmentEnd,
    newAppointmentId,
  }: any,
) {
  if (!(loginUser?.googleCalendarSyncEnabled && loginUser?.googleCalendarTokens?.access_token && loginUser?.googleCalendarTokens.refresh_token)) return;

  const attendees = (teamDetails?.members || []).map((m: any) => ({
    email: m.email,
    displayName: `${m.firstName} ${m.lastName}`,
  }));

  const calendarEvent = {
    calendarId: loginUser?.googleCalendarId,
    summary: `Team Appointment with ${teamDetails?.name}.`,
    description: notes,
    start: { dateTime: appointmentStart.clone().utc().toISOString(), timeZone: loginUser?.timezone },
    end: { dateTime: appointmentEnd.clone().utc().toISOString(), timeZone: loginUser?.timezone },
    organizer: {
      email: loginUser?.googleCalendarUserInfo?.email,
      displayName: `${firstName} ${lastName}`,
    },
    attendees,
    location: meetingUrl,
  };

  let expiryDateValue: any = loginUser?.googleCalendarTokens?.expiry_date || '';
  if (typeof expiryDateValue === 'number') expiryDateValue = new Date(expiryDateValue);

  const eventResp = await this.googleCalendarService.createEvent({
    calendarId: loginUser.googleCalendarId || 'primary',
    accessToken: loginUser.googleCalendarTokens?.access_token || '',
    refreshToken: loginUser.googleCalendarTokens?.refresh_token || '',
    expiryDate: expiryDateValue,
    eventDetails: calendarEvent,
  });

  if (eventResp) {
    await this.appointmentModel.findByIdAndUpdate(
      { _id: newAppointmentId },
      { googleCalendarEvent: eventResp },
      { new: true },
    );
  }
}

  
}
