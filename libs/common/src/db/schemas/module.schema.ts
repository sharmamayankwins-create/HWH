import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ModuleDocument = Module & Document;

@Schema({ timestamps: true })
export class Module {
  @Prop({ required: true, type: Object })
  name: { [key: string]: string }; // e.g., { en: 'Dashboard', es: 'Tablero' }

  @Prop({ type: Number, default: 1 })
  isActive: number;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({ type: Boolean, default: false })
  isParent: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Module', default: null })
  parentId: Types.ObjectId | null;

  @Prop({ type: Number })
  sortOrder: number;

  @Prop({ type: Types.ObjectId, ref: 'Company' })
  companyId: Types.ObjectId;
}

export const ModuleSchema = SchemaFactory.createForClass(Module);
