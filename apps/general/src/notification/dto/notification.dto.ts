import { ObjectId } from 'mongodb';

//For testing
export class CreateNotificationDto {
  sentBy?: ObjectId;
  sentTo: ObjectId; //userId
  notificationType?: string;
  icon?: string;
  title: string;
  description?: string;
  link?: string;
  isRead?: boolean;
  readAt?: Date;
  createdAt?: Date;
  // ReceivedAt?: Date;
  isDeleted?: boolean;
}
/*
// DTO for searching and listing notifications
*/
export class SearchDto {
  page: any;
  limit: any;
  search?: string;
  sortField: string;
  sortOrder: string;
  notificationType?: string;
}
/*
// DTO for searching and update notifications
*/
export class ToggleStatusDto {
  id: string;
  isRead?: boolean;
}

export class UpdateStatusDto {
  id: string;
  isRead?: boolean;
}
/*
// DTO for searching and get specific notifications
*/
export class GetNotificationDto {
  id: string;
}
