import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { create } from 'domain';
import { Document, ObjectId, trusted, Types } from 'mongoose';

export type AssessmentCategoryDocument = AssessmentCategory & Document;
@Schema({ timestamps: true, collection: 'assessment_categories' })
export class AssessmentCategory {
  [x: string]: any | ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Company' })
  companyId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'AssessmentType' })
  assessmentTypeId: Types.ObjectId;

  @Prop({ required: true, type: Object })
  category: { [key: string]: string };

  @Prop({ required: true, type: Object })
  description: { [key: string]: string };

  @Prop({ required: true })
  colorCode: string;

  @Prop({ required: false })
  imageUrl: string;

  @Prop({
    required: false,
    type: [
      {
        name: { type: Object, required: true },
        measures: { type: Object, required: false },
        indications: { type: Object, required: false },
        growthArea: { type: Object, required: false },
        strengthArea: { type: Object, required: false },
        gapArea: { type: Object, required: false },
        neutral: { type: Object, required: false },
        aggregateReport: { type: Object, required: false },
        above: { type: Object, required: false },
        below: { type: Object, required: false },
        isDeleted: { type: Boolean, default: false },
        isEditable:{type:Boolean, default:true},
        sortOrder:{type:Number},
        isLeadershipDimension:{type:Boolean},
        createdAt: { type: Date, default: Date.now },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  })
  dimensions: {
    name: { [key: string]: string };
    measures: { [key: string]: string };
    indications: { [key: string]: string };
    growthArea: { [key: string]: string };
    strengthArea: { [key: string]: string };
    gapArea: { [key: string]: string };
    neutral: { [key: string]: string };
    aggregateReport: {};
    above: { [key: string]: string };
    below: { [key: string]: string };
    isDeleted: boolean;
    isEditable: boolean;
    isLeadershipDimension:boolean,
    sortOrder:number;
    cretaedAt: Date;
    updatedAt: Date;
  }[];

  @Prop({
    required: false,
    type: [
      {
        learn: { type: Object, required: false },
      },
    ],
  })
  learning: {
    learn?: { [key: string]: string };
  }[];

  @Prop({ required: false })
  sortOrder: number;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

   @Prop({ type: Boolean, default: true })
  isEditable: boolean;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy: Types.ObjectId;
}

export const AssessmentCategorySchema =
  SchemaFactory.createForClass(AssessmentCategory);
