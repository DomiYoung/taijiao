import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ResourceDocument = Resource & Document;

@Schema({ timestamps: true })
export class Resource {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true })
  type: string; // 'music' | 'story' | 'english' | 'nature'

  @Prop({ required: true })
  language: string; // 'zh' | 'en'

  @Prop({ required: true })
  category: string; // 'classical' | 'lullaby' | 'nature' | 'fairy_tale' | 'nursery_rhyme'

  @Prop({ required: true })
  duration: number; // 时长(秒)

  @Prop({ required: true })
  audioUrl: string; // CDN音频地址

  @Prop()
  coverUrl?: string; // 封面图地址

  @Prop({ required: true, min: 1, max: 40 })
  weekRangeStart: number; // 适用孕周开始

  @Prop({ required: true, min: 1, max: 40 })
  weekRangeEnd: number; // 适用孕周结束

  @Prop({ 
    required: true,
    enum: ['early_morning', 'morning', 'afternoon', 'evening', 'bedtime', 'anytime'] 
  })
  recommendedTime: string; // 推荐时段

  @Prop({ 
    required: true,
    enum: ['both', 'mom', 'dad'] 
  })
  targetAudience: string; // 目标听众

  @Prop({ required: true, min: 1, max: 5, default: 3 })
  difficulty: number; // 难度等级 (1=简单, 5=复杂)

  @Prop({ default: true })
  isActive: boolean; // 是否启用

  @Prop({ 
    required: true,
    enum: ['pending', 'approved', 'rejected'] 
  })
  status: string; // 审核状态

  @Prop({ required: true })
  uploadedBy: string; // 上传者ID

  @Prop()
  approvedBy?: string; // 审核者ID

  @Prop()
  approvedAt?: Date; // 审核时间

  @Prop({ type: Object })
  metadata?: {
    fileSize?: number; // 文件大小(bytes)
    format?: string; // 音频格式
    bitrate?: number; // 比特率
    sampleRate?: number; // 采样率
    artist?: string; // 艺术家
    album?: string; // 专辑
    genre?: string; // 风格
  };

  @Prop({ type: Object })
  analytics?: {
    playCount?: number; // 播放次数
    likeCount?: number; // 喜欢次数
    skipCount?: number; // 跳过次数
    shareCount?: number; // 分享次数
    completedCount?: number; // 完成次数
    averageRating?: number; // 平均评分
    completionRate?: number; // 完成率
    lastPlayedAt?: Date; // 最后播放时间
  };

  @Prop({ type: [String], default: [] })
  tags: string[]; // 标签 ['relaxing', 'educational', 'classical']

  // 审核相关
  @Prop()
  reviewNotes?: string; // 审核意见

  // CDN相关
  @Prop()
  originalFileName?: string; // 原始文件名

  @Prop()
  cdnKey?: string; // CDN存储键

  @Prop()
  transcodeStatus?: string; // 转码状态: 'pending' | 'processing' | 'completed' | 'failed'

  @Prop()
  transcodeJobId?: string; // 转码任务ID

  // Mongoose 自动添加的时间戳字段
  createdAt?: Date;
  updatedAt?: Date;
}

export const ResourceSchema = SchemaFactory.createForClass(Resource);

// 创建索引
ResourceSchema.index({ type: 1, category: 1 });
ResourceSchema.index({ weekRangeStart: 1, weekRangeEnd: 1 });
ResourceSchema.index({ targetAudience: 1, recommendedTime: 1 });
ResourceSchema.index({ status: 1, isActive: 1 });
ResourceSchema.index({ uploadedBy: 1 });
ResourceSchema.index({ 'analytics.playCount': -1 });
ResourceSchema.index({ createdAt: -1 });
ResourceSchema.index({ approvedAt: -1 });

// 复合索引 - 用于推荐查询
ResourceSchema.index({ 
  type: 1, 
  weekRangeStart: 1, 
  weekRangeEnd: 1, 
  targetAudience: 1, 
  status: 1, 
  isActive: 1 
});

// 文本搜索索引
ResourceSchema.index({ 
  title: 'text', 
  description: 'text', 
  tags: 'text' 
});