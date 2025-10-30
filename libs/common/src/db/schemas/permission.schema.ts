import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PermissionDocument = Permission & Document;

@Schema({ timestamps: true })
export class Permission {
  
  @Prop({ type: Types.ObjectId, ref: 'Role', required: true })
  roleId: Types.ObjectId;

  @Prop({
    type: [
      {
        module_id: { type: Types.ObjectId, ref: 'Module', required: true },
        access: [{ type: String, enum: ['read', 'write', 'edit', 'delete'] }],
      },
    ],
    default: [],
  })
  permissions: Array<{
    module_id: Types.ObjectId;
    access: string[];
  }>;

  @Prop({ default: false })
  isActive: boolean;

  @Prop({ default: false })
  isDeleted: boolean;

}

export const PermissionSchema = SchemaFactory.createForClass(Permission);
