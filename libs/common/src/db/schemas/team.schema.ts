import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Date, Document, ObjectId, Types } from 'mongoose';

export type TeamDocument = Team & Document;

@Schema({ timestamps: true })
export class Team {
    [x: string]: any | ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Company', required: true })
    companyId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    createdBy: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    coachId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Organization', required: true })
    orgId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'User' })
    subCoachId: Types.ObjectId;

    @Prop({ type: String })
    name: string;

    @Prop({ type: Boolean, default: true })
    isActive: boolean;

    @Prop({ type: Boolean, default: false })
    isDeleted: boolean;

    @Prop({ type: Date})
    coachAssginedAt: Date;

    @Prop({ type: Date})
    subCoachAssignedAt: Date;

}

export const TeamSchema = SchemaFactory.createForClass(Team);
