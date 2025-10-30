import { ObjectId } from "mongodb";

export interface IUser {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  roles?: ObjectId[];
  isEmailVerified?: boolean;
  userType?: ObjectId;
  timezone?: string;
}

export interface IVerifyEmailDto {
  token: string;
}

export interface ILoginUser {
  token: string;
  user: IUser;
  modules: IModuleItem[]
}

export interface IModuleItem {
  _id: ObjectId | string;
  name: string;
  parentId: ObjectId | string;
  isParent: boolean;
  sortOrder: number;
  access: string[];
  children?: IModuleItem[];
}

export interface ISocialUserData {
  email: string;
  firstName?: string;
  lastName?: string;
  id: string;
}