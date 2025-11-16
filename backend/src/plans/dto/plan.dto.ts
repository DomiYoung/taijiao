import { IsString, IsNumber, IsOptional, IsEnum, IsArray, IsBoolean, IsDateString, IsObject, Min, Max, IsNotEmpty } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class CreatePlanDto {
  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsDateString()
  planDate: string;

  @IsNumber()
  @Min(1)
  @Max(40)
  pregnancyWeek: number;

  @IsNumber()
  @Min(1)
  @Max(7)
  pregnancyDay: number;

  @IsEnum(['both', 'mom', 'dad'])
  targetAudience: string;

  @IsEnum(['zh', 'en', 'bilingual'])
  language: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  userPreferences?: string[] = [];

  @IsOptional()
  @IsEnum(['auto', 'manual', 'ai_generated'])
  planType?: string = 'auto';

  @IsOptional()
  @IsString()
  notes?: string;
}

export class GeneratePlanDto {
  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsDateString()
  planDate: string;

  @IsNumber()
  @Min(1)
  @Max(40)
  pregnancyWeek: number;

  @IsEnum(['both', 'mom', 'dad'])
  targetAudience: string;

  @IsEnum(['zh', 'en', 'bilingual'])
  language: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  userPreferences?: string[];

  @IsOptional()
  @IsObject()
  customParams?: {
    focusAreas?: string[]; // 重点关注领域
    sessionCount?: number; // 期望场次
    totalDuration?: number; // 期望总时长
    difficultyPreference?: number; // 难度偏好 1-5
    varietyLevel?: number; // 多样性要求 1-5
  };

  @IsOptional()
  @IsString()
  algorithm?: string = 'smart_v1'; // 算法选择
}

export class UpdatePlanDto {
  @IsOptional()
  @IsDateString()
  planDate?: string;

  @IsOptional()
  @IsEnum(['both', 'mom', 'dad'])
  targetAudience?: string;

  @IsOptional()
  @IsEnum(['zh', 'en', 'bilingual'])
  language?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  userPreferences?: string[];

  @IsOptional()
  @IsObject()
  dailySchedule?: any;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class QueryPlansDto {
  @IsOptional()
  @IsString()
  userId?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  @Max(40)
  pregnancyWeek?: number;

  @IsOptional()
  @IsEnum(['both', 'mom', 'dad'])
  targetAudience?: string;

  @IsOptional()
  @IsEnum(['auto', 'manual', 'ai_generated'])
  planType?: string;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true')
  isCompleted?: boolean;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true')
  isActive?: boolean;

  @IsOptional()
  @IsEnum(['planDate', 'createdAt', 'completionRate', 'totalDuration'])
  sortBy?: string = 'planDate';

  @IsOptional()
  @IsEnum(['asc', 'desc'])
  sortOrder?: string = 'desc';

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

export class CompletePlanDto {
  @IsString()
  @IsNotEmpty()
  planId: string;

  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsNumber()
  @Min(0)
  completedSessions: number;

  @IsNumber()
  @Min(0)
  completedDuration: number;

  @IsOptional()
  @IsObject()
  feedback?: {
    rating: number;
    comment?: string;
    likedResources?: string[];
    dislikedResources?: string[];
  };
}

export class SharePlanDto {
  @IsString()
  @IsNotEmpty()
  planId: string;

  @IsArray()
  @IsString({ each: true })
  sharedWith: string[]; // 分享给的用户ID列表

  @IsOptional()
  @IsString()
  shareMessage?: string;
}

export class AdjustPlanDto {
  @IsString()
  @IsNotEmpty()
  planId: string;

  @IsEnum(['user_preference', 'feedback_based', 'ai_optimization'])
  adjustmentType: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsObject()
  changes: {
    field: string;
    oldValue: any;
    newValue: any;
    reason: string;
  };
}

export class PlanStatsDto {
  @IsOptional()
  @IsString()
  userId?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsEnum(['week', 'month', 'quarter', 'year'])
  period?: string = 'month';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  metrics?: string[] = ['completion_rate', 'engagement', 'preferences'];
}