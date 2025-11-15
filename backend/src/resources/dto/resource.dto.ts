import { IsString, IsNumber, IsOptional, IsEnum, IsArray, IsBoolean, Min, Max, IsUrl, IsNotEmpty } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class CreateResourceDto {
  @IsNotEmpty()
  @IsString()
  title: string;

  @IsNotEmpty()
  @IsString()
  description: string;

  @IsEnum(['music', 'story', 'english', 'nature'])
  type: string;

  @IsEnum(['zh', 'en'])
  language: string;

  @IsString()
  category: string;

  @IsNumber()
  @Min(1)
  duration: number;

  @IsUrl()
  audioUrl: string;

  @IsOptional()
  @IsUrl()
  coverUrl?: string;

  @IsNumber()
  @Min(1)
  @Max(40)
  weekRangeStart: number;

  @IsNumber()
  @Min(1)
  @Max(40)
  weekRangeEnd: number;

  @IsEnum(['early_morning', 'morning', 'afternoon', 'evening', 'bedtime', 'anytime'])
  recommendedTime: string;

  @IsEnum(['both', 'mom', 'dad'])
  targetAudience: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  difficulty?: number = 3;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[] = [];

  @IsOptional()
  metadata?: {
    fileSize?: number;
    format?: string;
    bitrate?: number;
    sampleRate?: number;
    artist?: string;
    album?: string;
    genre?: string;
  };
}

export class UpdateResourceDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(['music', 'story', 'english', 'nature'])
  type?: string;

  @IsOptional()
  @IsEnum(['zh', 'en'])
  language?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  duration?: number;

  @IsOptional()
  @IsUrl()
  coverUrl?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(40)
  weekRangeStart?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(40)
  weekRangeEnd?: number;

  @IsOptional()
  @IsEnum(['early_morning', 'morning', 'afternoon', 'evening', 'bedtime', 'anytime'])
  recommendedTime?: string;

  @IsOptional()
  @IsEnum(['both', 'mom', 'dad'])
  targetAudience?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(5)
  difficulty?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  metadata?: {
    fileSize?: number;
    format?: string;
    bitrate?: number;
    sampleRate?: number;
    artist?: string;
    album?: string;
    genre?: string;
  };
}

export class QueryResourcesDto {
  @IsOptional()
  @IsEnum(['music', 'story', 'english', 'nature'])
  type?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsEnum(['zh', 'en'])
  language?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  @Max(40)
  week?: number;

  @IsOptional()
  @IsEnum(['both', 'mom', 'dad'])
  targetAudience?: string;

  @IsOptional()
  @IsEnum(['early_morning', 'morning', 'afternoon', 'evening', 'bedtime', 'anytime'])
  recommendedTime?: string;

  @IsOptional()
  @IsEnum(['pending', 'approved', 'rejected'])
  status?: string;

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true')
  isActive?: boolean;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => typeof value === 'string' ? [value] : value)
  tags?: string[];

  @IsOptional()
  @IsEnum(['title', 'createdAt', 'playCount', 'rating'])
  sortBy?: string = 'createdAt';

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

export class ApproveResourceDto {
  @IsEnum(['approved', 'rejected'])
  status: string;

  @IsOptional()
  @IsString()
  reviewNotes?: string;
}

export class UploadResourceDto {
  @IsString()
  @IsNotEmpty()
  originalFileName: string;

  @IsNumber()
  @Min(1)
  fileSize: number;

  @IsString()
  mimeType: string;

  @IsOptional()
  @IsString()
  uploadType?: 'direct' | 'presigned' = 'presigned';
}