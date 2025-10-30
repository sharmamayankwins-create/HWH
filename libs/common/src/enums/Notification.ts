export enum NotificationMessageType {
  // User
  PASSWORD_RESET_SUCCESSFULLY = 'Password reset successfully',
  TEAM_INVITATION = 'Team invitation',
  ACTIVE_USER = 'You are Active ',
  INACTIVE_USER = 'Admin inactive you',

  // Assessment
  ASSESSMENT_UPLOAD = 'Assessment uploaded successfully',
  ASSESSMENT_PURCHASE_SUCCESS = 'Assessment Purchase Payment Success',
  ASSESSMENT_PURCHASE_FAILURE = 'Assessment Purchase Payment Failure',
  ASSESSMENT_COMPLETION = 'Assessment Completion (with report attachment)',
  ASSESSMENT_PURCHASE = 'has purchased',
  ASSESSMENT_COMPLETED = 'Assessment Completed',
  ASSESSMENT_FOR_YOU = 'assessment for you.',
 

  // Appointment
  APPOINTMENT_BOOKING_CONFIRMATION_CLIENT = 'Appointment Booking Confirmation (Client)',
  APPOINTMENT_BOOKING_CONFIRMATION_ADMIN = 'Appointment Booking Confirmation (Admin)',
  APPOINTMENT_REMINDER = 'Appointment Reminder',
  APPOINTMENT_CANCELED = 'Appointment has been cancelled',

  // Account
  ACCOUNT_ACTIVATED = 'Account Status Activated sucessfully',
  ACCOUNT_DEACTIVATED = 'Account Status deactivated sucessfully',
  ACCOUNT_REMOVED = 'Account Removed',
  ACCOUNT_CREATED = 'Account registered',

  // Coach
  COACH_ASSIGNED = 'Coach Assigned to you by Admin',

  // Support Ticket
  SUPPORT_TICKET_CLOSED = 'Support Ticket Closed (Notification to Client/Coach)',
  SUPPORT_TICKET_RESPONSE = 'Support Ticket Response (Notification to Client)',

  // Client
  CLIENT_COUPON_NOTIFICATION = 'Client Notified with Coupon Code',
  CLIENT_ACTIVATED = 'Client is activated',
  CLIENT_DEACTIVATED = 'client is deactivated',
  CLIENT_REMOVED = 'Client has been removed',
  CLIENT_ASSIGNED = 'Client Assigned by Admin',
  ASSESSMENT_INVITATION = 'Assessment Invitation',


  //Team
  TEAM_ASSESSMENT_INVITATION ='Invitation for team assessment',
  TEAM_MEMBER_REMOVED = 'Team Member Removed',
}

//need to correct
export enum IconType {
  INFO = 'info-icon.png',
  WARNING = 'warning-icon.png',
  ALERT = 'alert-icon.png',
  SUCCESS = 'success-icon.png',
  DEFAULT = 'default-icon.png',
}

export enum NotificationType {
  CLIENT = 'client',
  COACH = 'coach',
  ASSESSMENT = 'assessment',
  TRANSACTION = 'transaction',
  REPORT = 'report',
  APPOINTMNET = 'appointment',
  SUPPORT_TICKET = 'supportTicket',
  TEAM = "TEAM",
}


export enum NotificationIcon  {
PASSWORD_RESET_SUCCESSFULLY =  IconType.SUCCESS,
ASSESSMENT_UPLOAD =  IconType.INFO,
TEAM_INVITATION =  IconType.INFO,
ACTIVE_USER =  IconType.SUCCESS,
INACTIVE_USER =  IconType.WARNING,
ASSESSMENT_PURCHASE_SUCCESS =  IconType.SUCCESS,
ASSESSMENT_PURCHASE_FAILURE =  IconType.ALERT,
ASSESSMENT_COMPLETION =  IconType.INFO,
APPOINTMENT_BOOKING_CONFIRMATION_CLIENT = IconType.INFO,
APPOINTMENT_BOOKING_CONFIRMATION_ADMIN  = IconType.INFO,
APPOINTMENT_REMINDER  =  IconType.INFO,
APPOINTMENT_CANCELED  =  IconType.ALERT,
ACCOUNT_ACTIVATED =  IconType.SUCCESS,
ACCOUNT_DEACTIVATED =  IconType.WARNING,
ACCOUNT_REMOVED =  IconType.ALERT,
ACCOUNT_CREATED =  IconType.SUCCESS,
COACH_ASSIGNED  =  IconType.INFO,
SUPPORT_TICKET_CLOSED =  IconType.INFO,
SUPPORT_TICKET_RESPONSE =  IconType.INFO,
CLIENT_COUPON_NOTIFICATION  =  IconType.SUCCESS,
CLIENT_ACTIVATED  =  IconType.INFO,
CLIENT_DEACTIVATED  =  IconType.INFO,
CLIENT_REMOVED  =  IconType.INFO,
CLIENT_ASSIGNED =  IconType.INFO,
ASSESSMENT_PURCHASE =  IconType.SUCCESS,
ASSESSMENT_COMPLETED  =  IconType.INFO,
ASSESSMENT_FOR_YOU  =  IconType.SUCCESS,
  ASSESSMENT_INVITATION   = IconType.INFO,
  DEFAULT   = IconType.DEFAULT,
}