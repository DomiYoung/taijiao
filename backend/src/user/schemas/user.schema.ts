import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true })
  openid: string;

  @Prop()
  unionid?: string;

  @Prop()
  nickname?: string;

  @Prop()
  avatarUrl?: string;

  @Prop({ type: String, enum: ['dad', 'mom', 'family'], default: 'dad' })
  mode: string;

  @Prop({ type: Date })
  dueDate?: Date;

  @Prop({ type: Number, default: 0 })
  currentWeek?: number;

  @Prop({ type: Number, default: 0 })
  currentDay?: number;

  @Prop({ type: String, enum: ['zh', 'en', 'bilingual'], default: 'zh' })
  language: string;

  @Prop({ type: Boolean, default: true })
  reminderEnabled: boolean;

  @Prop({ type: String, default: '20:00' })
  reminderTime: string;

  @Prop({ type: [Number], default: [1, 2, 3, 4, 5, 6, 0] })
  reminderDays: number[];

  @Prop({ type: Number, default: 0 })
  totalDays: number;

  @Prop({ type: Number, default: 0 })
  totalDuration: number;

  @Prop({ type: Number, default: 0 })
  completedSessions: number;

  @Prop({ type: Date })
  lastLoginAt?: Date;

  @Prop({ type: Date })
  createdAt?: Date;

  @Prop({ type: Date })
  updatedAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

// 索引
UserSchema.index({ openid: 1 });
UserSchema.index({ createdAt: -1 });
