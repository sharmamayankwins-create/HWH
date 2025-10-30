 import { Types } from 'mongoose';
 export interface IAddMember {
          userId: Types.ObjectId;
          teamId: Types.ObjectId;
          isContactPerson: boolean;
          teamAssessmentIds?: Types.ObjectId[];
}