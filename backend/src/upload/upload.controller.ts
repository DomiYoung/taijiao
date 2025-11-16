import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  Logger,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  ValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import '../common/interfaces/auth.interface'; // 导入认证接口扩展
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UploadService } from './upload.service';
import { UploadResourceDto } from '../resources/dto/resource.dto';

@Controller('upload')
export class UploadController {
  private readonly logger = new Logger(UploadController.name);

  constructor(private readonly uploadService: UploadService) {}

  // 辅助方法：获取用户ID
  private getUserId(req: ExpressRequest): string {
    if (!req.user) {
      throw new BadRequestException('用户认证信息缺失');
    }
    return this.getUserId(req);
  }

  /**
   * 生成预签名上传URL（推荐方式）
   * POST /api/upload/presigned
   */
  @Post('presigned')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async generatePresignedUrl(
    @Body() uploadDto: UploadResourceDto,
    @Request() req: ExpressRequest
  ) {
    try {
      const userId = this.getUserId(req);
      
      const result = await this.uploadService.generatePresignedUploadUrl(
        uploadDto.originalFileName,
        uploadDto.mimeType,
        uploadDto.fileSize,
        userId
      );

      this.logger.log(`预签名URL生成成功: ${uploadDto.originalFileName} for ${userId}`);

      return {
        message: '预签名URL生成成功',
        data: {
          uploadUrl: result.uploadUrl,
          cdnUrl: result.cdnUrl,
          key: result.key,
          policy: result.policy,
          instructions: {
            method: 'PUT',
            headers: {
              'Content-Type': uploadDto.mimeType,
            },
            note: '请使用PUT方法直接上传文件到uploadUrl',
          },
        },
      };

    } catch (error) {
      this.logger.error('生成预签名URL失败:', error);
      throw error;
    }
  }

  /**
   * 直接上传文件（备用方式）
   * POST /api/upload/direct
   */
  @Post('direct')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', {
    limits: {
      fileSize: 100 * 1024 * 1024, // 100MB限制
    },
    fileFilter: (req, file, callback) => {
      // 验证文件类型
      const allowedTypes = [
        'audio/mpeg', 'audio/wav', 'audio/aac', 
        'audio/flac', 'audio/ogg', 'audio/mp4', 'audio/x-m4a'
      ];
      
      if (allowedTypes.includes(file.mimetype)) {
        callback(null, true);
      } else {
        callback(new BadRequestException(`不支持的文件类型: ${file.mimetype}`), false);
      }
    },
  }))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Request() req: ExpressRequest
  ) {
    try {
      if (!file) {
        throw new BadRequestException('未选择文件');
      }

      const userId = this.getUserId(req);
      
      const result = await this.uploadService.uploadFile(
        file.buffer,
        file.originalname,
        file.mimetype,
        userId
      );

      this.logger.log(`文件上传成功: ${file.originalname} -> ${result.key}`);

      return {
        message: '文件上传成功',
        data: {
          cdnUrl: result.cdnUrl,
          key: result.key,
          size: result.size,
          originalName: file.originalname,
          mimeType: file.mimetype,
        },
      };

    } catch (error) {
      this.logger.error('文件上传失败:', error);
      throw error;
    }
  }

  /**
   * 获取文件信息
   * GET /api/upload/info/:key
   */
  @Get('info/:key(*)')
  async getFileInfo(@Param('key') key: string) {
    try {
      const info = await this.uploadService.getFileInfo(key);

      return {
        message: '获取文件信息成功',
        data: {
          key,
          size: info.size,
          contentType: info.contentType,
          lastModified: info.lastModified,
          metadata: info.metadata,
        },
      };

    } catch (error) {
      this.logger.error(`获取文件信息失败: ${key}`, error);
      throw error;
    }
  }

  /**
   * 删除文件（管理员权限）
   * DELETE /api/upload/:key
   */
  @Delete(':key(*)')
  @UseGuards(JwtAuthGuard)
  async deleteFile(@Param('key') key: string, @Request() req: ExpressRequest) {
    try {
      const operatedBy = this.getUserId(req);
      await this.uploadService.deleteFile(key);

      this.logger.log(`文件删除成功: ${key} by ${operatedBy}`);

      return {
        message: '文件删除成功',
      };

    } catch (error) {
      this.logger.error(`文件删除失败: ${key}`, error);
      throw error;
    }
  }

  /**
   * 批量删除文件（管理员权限）
   * DELETE /api/upload/batch
   */
  @Delete('batch')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async deleteFiles(
    @Body() deleteDto: { keys: string[] },
    @Request() req: ExpressRequest
  ) {
    try {
      const operatedBy = this.getUserId(req);
      const result = await this.uploadService.deleteFiles(deleteDto.keys);

      this.logger.log(`批量删除文件完成 by ${operatedBy}: 成功 ${result.success.length}, 失败 ${result.failed.length}`);

      return {
        message: '批量删除完成',
        data: {
          success: result.success,
          failed: result.failed,
          summary: {
            total: deleteDto.keys.length,
            successCount: result.success.length,
            failedCount: result.failed.length,
          },
        },
      };

    } catch (error) {
      this.logger.error('批量删除文件失败:', error);
      throw error;
    }
  }

  /**
   * 触发音频转码
   * POST /api/upload/transcode
   */
  @Post('transcode')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async triggerTranscode(
    @Body() transcodeDto: {
      sourceKey: string;
      targetFormats?: ('mp3' | 'aac' | 'wav')[];
    },
    @Request() req: ExpressRequest
  ) {
    try {
      const operatedBy = this.getUserId(req);
      
      const result = await this.uploadService.triggerAudioTranscode(
        transcodeDto.sourceKey,
        transcodeDto.targetFormats || ['mp3', 'aac']
      );

      this.logger.log(`音频转码任务创建成功: ${result.jobId} by ${operatedBy}`);

      return {
        message: '转码任务创建成功',
        data: {
          jobId: result.jobId,
          sourceKey: transcodeDto.sourceKey,
          outputs: result.outputs,
          estimatedTime: '5-10分钟',
        },
      };

    } catch (error) {
      this.logger.error('创建转码任务失败:', error);
      throw error;
    }
  }

  /**
   * 查询转码状态
   * GET /api/upload/transcode/:jobId
   */
  @Get('transcode/:jobId')
  async getTranscodeStatus(@Param('jobId') jobId: string) {
    try {
      const status = await this.uploadService.getTranscodeStatus(jobId);

      return {
        message: '获取转码状态成功',
        data: {
          jobId,
          status: status.status,
          progress: status.progress,
          outputs: status.outputs,
          error: status.error,
        },
      };

    } catch (error) {
      this.logger.error(`获取转码状态失败: ${jobId}`, error);
      throw error;
    }
  }

  /**
   * CDN缓存刷新（管理员权限）
   * POST /api/upload/cdn/refresh
   */
  @Post('cdn/refresh')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async refreshCdnCache(
    @Body() refreshDto: { urls: string[] },
    @Request() req: ExpressRequest
  ) {
    try {
      const operatedBy = this.getUserId(req);
      
      const result = await this.uploadService.refreshCdnCache(refreshDto.urls);

      this.logger.log(`CDN刷新任务创建成功: ${result.taskId} by ${operatedBy}`);

      return {
        message: 'CDN刷新任务创建成功',
        data: {
          taskId: result.taskId,
          refreshedUrls: result.refreshedUrls,
          estimatedTime: '5-10分钟',
        },
      };

    } catch (error) {
      this.logger.error('CDN缓存刷新失败:', error);
      throw error;
    }
  }

  /**
   * 获取CDN统计信息（管理员权限）
   * GET /api/upload/cdn/stats
   */
  @Get('cdn/stats')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  async getCdnStats(
    @Query() query: {
      startDate: string;
      endDate: string;
      urls?: string;
    }
  ) {
    try {
      const startTime = new Date(query.startDate);
      const endTime = new Date(query.endDate);
      const urls = query.urls ? query.urls.split(',') : undefined;

      const stats = await this.uploadService.getCdnStats(startTime, endTime, urls);

      return {
        message: '获取CDN统计成功',
        data: {
          period: {
            startDate: query.startDate,
            endDate: query.endDate,
          },
          bandwidth: stats.bandwidth,
          requests: stats.requests,
          hitRate: stats.hitRate,
          topUrls: stats.topUrls,
          summary: {
            bandwidthMB: Math.round(stats.bandwidth / (1024 * 1024) * 100) / 100,
            avgRequestsPerDay: Math.round(stats.requests / Math.max(1, (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60 * 24))),
          },
        },
      };

    } catch (error) {
      this.logger.error('获取CDN统计失败:', error);
      throw error;
    }
  }
}