import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  Logger,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  ValidationPipe,
  UsePipes,
  BadRequestException,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import '../common/interfaces/auth.interface'; // 导入认证接口扩展
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ResourceService } from './resource.service';
import {
  CreateResourceDto,
  UpdateResourceDto,
  QueryResourcesDto,
  ApproveResourceDto,
  UploadResourceDto,
} from './dto/resource.dto';

@Controller('resources')
export class ResourceController {
  private readonly logger = new Logger(ResourceController.name);

  constructor(private readonly resourceService: ResourceService) {}

  // 辅助方法：获取用户ID
  private getUserId(req: ExpressRequest): string {
    if (!req.user) {
      throw new BadRequestException('用户认证信息缺失');
    }
    return this.getUserId(req);
  }

  /**
   * 创建新资源（需要管理员权限）
   * POST /api/resources
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async create(@Body() createResourceDto: CreateResourceDto, @Request() req: ExpressRequest) {
    try {
      const uploadedBy = this.getUserId(req);
      const resource = await this.resourceService.create(createResourceDto, uploadedBy);
      
      this.logger.log(`资源创建成功: ${resource._id} by ${uploadedBy}`);
      
      return {
        message: '资源创建成功',
        data: resource,
      };
    } catch (error) {
      this.logger.error('创建资源失败:', error);
      throw error;
    }
  }

  /**
   * 获取资源列表（公开接口，支持查询过滤）
   * GET /api/resources
   */
  @Get()
  @UsePipes(new ValidationPipe({ transform: true }))
  async findAll(@Query() queryDto: QueryResourcesDto) {
    try {
      const result = await this.resourceService.findAll(queryDto);
      
      return {
        message: '获取资源列表成功',
        data: result.resources,
        meta: {
          total: result.total,
          page: result.page,
          totalPages: result.totalPages,
          limit: queryDto.limit,
        },
      };
    } catch (error) {
      this.logger.error('获取资源列表失败:', error);
      throw error;
    }
  }

  /**
   * 获取单个资源详情（公开接口）
   * GET /api/resources/:id
   */
  @Get(':id')
  async findOne(@Param('id') id: string) {
    try {
      const resource = await this.resourceService.findOne(id);
      
      return {
        message: '获取资源详情成功',
        data: resource,
      };
    } catch (error) {
      this.logger.error(`获取资源详情失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 更新资源信息（需要管理员权限）
   * PUT /api/resources/:id
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async update(
    @Param('id') id: string,
    @Body() updateResourceDto: UpdateResourceDto,
    @Request() req: ExpressRequest
  ) {
    try {
      const updatedBy = this.getUserId(req);
      const resource = await this.resourceService.update(id, updateResourceDto);
      
      this.logger.log(`资源更新成功: ${id} by ${updatedBy}`);
      
      return {
        message: '资源更新成功',
        data: resource,
      };
    } catch (error) {
      this.logger.error(`更新资源失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 删除资源（软删除，需要管理员权限）
   * DELETE /api/resources/:id
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string, @Request() req: ExpressRequest) {
    try {
      const deletedBy = this.getUserId(req);
      await this.resourceService.remove(id);
      
      this.logger.log(`资源删除成功: ${id} by ${deletedBy}`);
    } catch (error) {
      this.logger.error(`删除资源失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 审核资源（需要管理员权限）
   * POST /api/resources/:id/approve
   */
  @Post(':id/approve')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async approve(
    @Param('id') id: string,
    @Body() approveDto: ApproveResourceDto,
    @Request() req: ExpressRequest
  ) {
    try {
      const approvedBy = this.getUserId(req);
      const resource = await this.resourceService.approve(id, approveDto, approvedBy);
      
      this.logger.log(`资源审核完成: ${id} -> ${approveDto.status} by ${approvedBy}`);
      
      return {
        message: `资源${approveDto.status === 'approved' ? '审核通过' : '审核拒绝'}`,
        data: resource,
      };
    } catch (error) {
      this.logger.error(`审核资源失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 记录播放统计
   * POST /api/resources/:id/analytics
   */
  @Post(':id/analytics')
  async updateAnalytics(
    @Param('id') id: string,
    @Body() analyticsData: { 
      event: 'play' | 'like' | 'skip' | 'complete' | 'share';
      userId?: string;
      metadata?: any;
    }
  ) {
    try {
      await this.resourceService.updatePlaybackStats(
        id, 
        analyticsData.event,
        analyticsData.userId,
        analyticsData.metadata
      );
      
      return {
        message: '统计数据更新成功',
      };
    } catch (error) {
      this.logger.error(`更新统计数据失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 获取资源统计概览
   * GET /api/resources/analytics/overview
   */
  @Get('analytics/overview')
  async getStatistics() {
    try {
      const stats = await this.resourceService.getStatistics();
      
      return {
        message: '获取统计数据成功',
        data: stats,
      };
    } catch (error) {
      this.logger.error('获取统计数据失败:', error);
      throw error;
    }
  }

  /**
   * 获取资源详细统计信息
   * GET /api/resources/:id/analytics/details
   */
  @Get(':id/analytics/details')
  async getResourceDetailedStats(@Param('id') id: string) {
    try {
      const stats = await this.resourceService.getResourceDetailedStats(id);
      
      return {
        message: '获取资源详细统计成功',
        data: stats,
      };
    } catch (error) {
      this.logger.error(`获取资源详细统计失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 获取推荐资源
   * GET /api/resources/recommendations
   */
  @Get('recommendations/basic')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getRecommendations(@Query() query: {
    week: number;
    targetAudience: string;
    recommendedTime: string;
    limit?: number;
    excludeIds?: string;
  }) {
    try {
      const excludeIds = query.excludeIds ? query.excludeIds.split(',') : [];
      const resources = await this.resourceService.getRecommendations(
        query.week,
        query.targetAudience,
        query.recommendedTime,
        query.limit || 10,
        excludeIds
      );
      
      return {
        message: '获取推荐资源成功',
        data: resources,
      };
    } catch (error) {
      this.logger.error('获取推荐资源失败:', error);
      throw error;
    }
  }

  /**
   * 获取个性化推荐
   * GET /api/resources/recommendations/personalized
   */
  @Get('recommendations/personalized')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  async getPersonalizedRecommendations(
    @Query() query: {
      week: number;
      targetAudience: string;
      recommendedTime: string;
      preferences?: string;
      excludeCompleted?: boolean;
      limit?: number;
    },
    @Request() req: ExpressRequest
  ) {
    try {
      const userId = this.getUserId(req);
      const userProfile = {
        week: query.week,
        targetAudience: query.targetAudience,
        recommendedTime: query.recommendedTime,
        preferences: query.preferences ? query.preferences.split(',') : [],
        excludeCompleted: query.excludeCompleted || false,
      };

      const resources = await this.resourceService.getPersonalizedRecommendations(
        userId,
        userProfile,
        query.limit || 10
      );
      
      return {
        message: '获取个性化推荐成功',
        data: resources,
      };
    } catch (error) {
      this.logger.error('获取个性化推荐失败:', error);
      throw error;
    }
  }

  /**
   * 获取热门资源
   * GET /api/resources/popular
   */
  @Get('popular/:timeRange?')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getPopularResources(
    @Param('timeRange') timeRange: 'week' | 'month' | 'all' = 'month',
    @Query() query: {
      type?: string;
      limit?: number;
    }
  ) {
    try {
      const resources = await this.resourceService.getPopularResources(
        query.type,
        timeRange,
        query.limit || 20
      );
      
      return {
        message: '获取热门资源成功',
        data: resources,
      };
    } catch (error) {
      this.logger.error('获取热门资源失败:', error);
      throw error;
    }
  }

  /**
   * 搜索资源
   * GET /api/resources/search
   */
  @Get('search/:query')
  @UsePipes(new ValidationPipe({ transform: true }))
  async searchResources(
    @Param('query') query: string,
    @Query() filters: {
      type?: string;
      category?: string;
      language?: string;
      week?: number;
      targetAudience?: string;
    }
  ) {
    try {
      const resources = await this.resourceService.searchResources(query, filters);
      
      return {
        message: '搜索资源成功',
        data: resources,
      };
    } catch (error) {
      this.logger.error('搜索资源失败:', error);
      throw error;
    }
  }

  /**
   * 批量更新资源状态（管理员功能）
   * POST /api/resources/batch/status
   */
  @Post('batch/status')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async batchUpdateStatus(
    @Body() batchData: {
      ids: string[];
      status: 'approved' | 'rejected' | 'pending';
    },
    @Request() req: ExpressRequest
  ) {
    try {
      const updatedBy = this.getUserId(req);
      await this.resourceService.batchUpdateStatus(batchData.ids, batchData.status, updatedBy);
      
      this.logger.log(`批量更新状态: ${batchData.ids.length} 条资源 -> ${batchData.status}`);
      
      return {
        message: '批量更新状态成功',
        data: {
          count: batchData.ids.length,
          status: batchData.status,
        },
      };
    } catch (error) {
      this.logger.error('批量更新状态失败:', error);
      throw error;
    }
  }

  /**
   * 清理过期资源（管理员功能）
   * POST /api/resources/cleanup
   */
  @Post('cleanup')
  @UseGuards(JwtAuthGuard)
  async cleanupResources(@Request() req: ExpressRequest) {
    try {
      const operatedBy = this.getUserId(req);
      const result = await this.resourceService.cleanupInvalidResources();
      
      this.logger.log(`资源清理完成 by ${operatedBy}: 删除 ${result.deleted} 条，停用 ${result.deactivated} 条`);
      
      return {
        message: '资源清理完成',
        data: result,
      };
    } catch (error) {
      this.logger.error('资源清理失败:', error);
      throw error;
    }
  }
}