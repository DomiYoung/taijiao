import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type PlanDocument = Plan & Document;

@Schema({ timestamps: true })
export class Plan {
  @Prop({ required: true })
  userId: string; // 用户ID (openid)

  @Prop({ required: true })
  planDate: Date; // 计划日期

  @Prop({ required: true, min: 1, max: 40 })
  pregnancyWeek: number; // 孕周

  @Prop({ required: true, min: 1, max: 7 })
  pregnancyDay: number; // 孕期第几天 (1-7)

  @Prop({ 
    required: true,
    enum: ['both', 'mom', 'dad'] 
  })
  targetAudience: string; // 目标听众

  @Prop({ 
    required: true,
    enum: ['zh', 'en', 'bilingual'] 
  })
  language: string; // 语言偏好

  @Prop({ type: [String], default: [] })
  userPreferences: string[]; // 用户偏好标签

  @Prop({ 
    required: true,
    enum: ['auto', 'manual', 'ai_generated'] 
  })
  planType: string; // 计划生成类型

  @Prop({ type: Object })
  dailySchedule: {
    earlyMorning?: {
      timeSlot: string; // "06:00-08:00"
      resourceIds: string[];
      totalDuration: number; // 总时长(秒)
      theme: string; // 主题: "awakening", "energy"
    };
    morning?: {
      timeSlot: string; // "08:00-12:00"
      resourceIds: string[];
      totalDuration: number;
      theme: string; // "activity", "learning"
    };
    afternoon?: {
      timeSlot: string; // "12:00-18:00"
      resourceIds: string[];
      totalDuration: number;
      theme: string; // "relaxation", "creativity"
    };
    evening?: {
      timeSlot: string; // "18:00-21:00"
      resourceIds: string[];
      totalDuration: number;
      theme: string; // "bonding", "communication"
    };
    bedtime?: {
      timeSlot: string; // "21:00-23:00"
      resourceIds: string[];
      totalDuration: number;
      theme: string; // "sleep", "calm"
    };
  };

  @Prop({ type: Object })
  planSummary: {
    totalSessions: number; // 总场次
    totalDuration: number; // 总时长(秒)
    musicCount: number; // 音乐数量
    storyCount: number; // 故事数量
    englishCount: number; // 英语数量
    natureCount: number; // 自然声音数量
    difficultyLevel: number; // 平均难度等级
    themes: string[]; // 涉及主题
  };

  @Prop({ type: Object })
  completion: {
    isCompleted: boolean; // 是否完成
    completedSessions: number; // 已完成场次
    completedDuration: number; // 已完成时长(秒)
    completionRate: number; // 完成率 0-100
    feedback?: {
      rating: number; // 评分 1-5
      comment?: string; // 用户反馈
      likedResources: string[]; // 喜欢的资源
      dislikedResources: string[]; // 不喜欢的资源
    };
  };

  @Prop({ type: Object })
  generationMetadata: {
    algorithm: string; // 算法版本: "v1.0", "ai_ml_v2"
    parameters: any; // 生成参数
    executionTime: number; // 生成耗时(毫秒)
    dataVersion: string; // 数据版本
    qualityScore: number; // 质量评分 0-100
    personalizationLevel: number; // 个性化程度 0-100
  };

  @Prop({ default: true })
  isActive: boolean; // 是否激活

  @Prop()
  notes?: string; // 备注说明

  // 智能调整记录
  @Prop({ type: [Object], default: [] })
  adjustments: Array<{
    timestamp: Date;
    type: 'user_preference' | 'feedback_based' | 'ai_optimization';
    description: string;
    oldValue: any;
    newValue: any;
    reason: string;
  }>;

  // 共享和社交
  @Prop({ default: false })
  isShared: boolean; // 是否分享

  @Prop({ type: [String], default: [] })
  sharedWith: string[]; // 分享给谁

  @Prop()
  sharedAt?: Date; // 分享时间
}

export const PlanSchema = SchemaFactory.createForClass(Plan);

// 创建索引
PlanSchema.index({ userId: 1, planDate: -1 }); // 用户计划查询
PlanSchema.index({ userId: 1, pregnancyWeek: 1 }); // 按孕周查询
PlanSchema.index({ planDate: 1, isActive: 1 }); // 按日期查询活跃计划
PlanSchema.index({ userId: 1, 'completion.isCompleted': 1 }); // 完成状态查询
PlanSchema.index({ createdAt: -1 }); // 时间排序
PlanSchema.index({ planType: 1, 'generationMetadata.algorithm': 1 }); // 算法分析
PlanSchema.index({ 
  userId: 1, 
  pregnancyWeek: 1, 
  targetAudience: 1, 
  language: 1 
}); // 复合查询优化