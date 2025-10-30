import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Date, Document, ObjectId, Types } from 'mongoose';

export type TeamMemberDocument = TeamMember & Document;

@Schema({ timestamps: true , collection:"team_members"})
export class TeamMember {
    [x: string]: any | ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Team', required:true })
    teamId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'User', required:true })
    userId: Types.ObjectId;

    @Prop({ type: Boolean, default:false })
    isContactPerson: boolean;

    @Prop({ type: Date })
    addedAt: Date;

    @Prop({ type: [Types.ObjectId], ref: 'TeamAssessment' })
    teamAssessmentIds: Types.ObjectId[];

    @Prop({ type: Boolean, default: true })
    isActive: boolean;

    @Prop({ type: Boolean, default: false })
    isDeleted: boolean;


}

export const TeamMemberSchema = SchemaFactory.createForClass(TeamMember);

//Add indexes
TeamMemberSchema.index({ teamId: 1 });    
TeamMemberSchema.index({ teamId: 1, userId: 1 }); 
