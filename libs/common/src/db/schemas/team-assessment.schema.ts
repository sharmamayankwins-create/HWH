import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Date, Document, ObjectId, Types } from 'mongoose';

export type TeamAssessmentDocument = TeamAssessment & Document;

@Schema({ timestamps: true , collection:"team_assessments"})
export class TeamAssessment {
    [x: string]: any | ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Team', required: true })
    teamId: Types.ObjectId;

    
    @Prop({ type: Types.ObjectId, ref: 'Assessment', required: true })
    assessmentId: Types.ObjectId;


    @Prop({ type: Date , required:true })
    startDate: Date;

    @Prop({ type: Date , required:true })
    endDate: Date;

    @Prop({ type: String, })
    reportUrl: string;

    @Prop({ type: Date })
    reportGeneratedAt: Date;

    @Prop({ type: Boolean, default: true })
    isActive: boolean;

    @Prop({ type: Boolean, default: false })
    isDeleted: boolean;

}

export const TeamAssessmentSchema = SchemaFactory.createForClass(TeamAssessment);
