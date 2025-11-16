import { Injectable, Logger, NotFoundException, BadRequestException, ConflictException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, FilterQuery } from 'mongoose';
import { Resource, ResourceDocument } from './schemas/resource.schema';
import { CreateResourceDto, UpdateResourceDto, QueryResourcesDto, ApproveResourceDto, UploadResourceDto } from './dto/resource.dto';
import { MockDataService } from '../mock/mock-data.service';

@Injectable()
export class ResourceService {
  private readonly logger = new Logger(ResourceService.name);

  constructor(
    @Optional() @InjectModel(Resource.name) private resourceModel: Model<ResourceDocument>,
    private readonly mockDataService: MockDataService,
  ) {
    // 检查数据库连接状态
    if (!this.resourceModel) {
      this.logger.log('ResourceService: 使用Mock数据模式（数据库不可用）');
    }
  }

  /**
   * 创建资源
   */
  async create(createResourceDto: CreateResourceDto, uploadedBy: string): Promise<ResourceDocument> {
    try {
      // 验证孕周范围
      if (createResourceDto.weekRangeStart > createResourceDto.weekRangeEnd) {
        throw new BadRequestException('开始孕周不能大于结束孕周');
      }

      // 检查是否存在相同的资源
      const existingResource = await this.resourceModel.findOne({
        title: createResourceDto.title,
        type: createResourceDto.type,
        language: createResourceDto.language,
      });

      if (existingResource) {
        throw new ConflictException('相同名称和类型的资源已存在');
      }

      const resource = new this.resourceModel({
        ...createResourceDto,
        uploadedBy,
        status: 'pending',
        analytics: {
          playCount: 0,
          likeCount: 0,
          skipCount: 0,
          averageRating: 0,
          completionRate: 0,
        },
      });

      const savedResource = await resource.save();
      this.logger.log(`资源创建成功: ${savedResource._id}`);
      return savedResource;
    } catch (error) {
      this.logger.error('创建资源失败:', error);
      throw error;
    }
  }

  /**
   * 查询资源列表
   */
  async findAll(queryDto: QueryResourcesDto): Promise<{
    resources: ResourceDocument[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      const {
        type,
        category,
        language,
        week,
        targetAudience,
        recommendedTime,
        status,
        isActive,
        search,
        tags,
        sortBy,
        sortOrder,
        page,
        limit
      } = queryDto;

      // 构建查询条件
      const filter: FilterQuery<ResourceDocument> = {};

      if (type) filter.type = type;
      if (category) filter.category = category;
      if (language) filter.language = language;
      if (targetAudience) filter.targetAudience = { $in: [targetAudience, 'both'] };
      if (recommendedTime) filter.recommendedTime = { $in: [recommendedTime, 'anytime'] };
      if (status) filter.status = status;
      if (isActive !== undefined) filter.isActive = isActive;

      // 孕周范围查询
      if (week) {
        filter.weekRangeStart = { $lte: week };
        filter.weekRangeEnd = { $gte: week };
      }

      // 标签查询
      if (tags && tags.length > 0) {
        filter.tags = { $in: tags };
      }

      // 文本搜索
      if (search) {
        filter.$text = { $search: search };
      }

      // 排序
      const sortOptions: any = {};
      switch (sortBy) {
        case 'title':
          sortOptions.title = sortOrder === 'desc' ? -1 : 1;
          break;
        case 'playCount':
          sortOptions['analytics.playCount'] = sortOrder === 'desc' ? -1 : 1;
          break;
        case 'rating':
          sortOptions['analytics.averageRating'] = sortOrder === 'desc' ? -1 : 1;
          break;
        default:
          sortOptions.createdAt = sortOrder === 'desc' ? -1 : 1;
      }

      // 分页计算 - 提供默认值
      const pageNum = page || 1;
      const limitNum = limit || 10;
      const skip = (pageNum - 1) * limitNum;

      // 执行查询
      const [resources, total] = await Promise.all([
        this.resourceModel
          .find(filter)
          .sort(sortOptions)
          .skip(skip)
          .limit(limitNum)
          .exec(),
        this.resourceModel.countDocuments(filter).exec(),
      ]);

      const totalPages = Math.ceil(total / limitNum);

      this.logger.log(`查询资源: ${resources.length}/${total} 条记录`);

      return {
        resources,
        total,
        page: pageNum,
        totalPages,
      };
    } catch (error) {
      this.logger.error('查询资源失败:', error);
      throw error;
    }
  }

  /**
   * 获取单个资源详情
   */
  async findOne(id: string): Promise<ResourceDocument> {
    try {
      if (!this.resourceModel) {
        // Mock数据模式 - 在MockDataService中查找资源
        const mockResources = await this.mockDataService.findAllResources();
        const resource = mockResources.find(r => r._id === id);
        if (!resource) {
          throw new NotFoundException(`资源不存在: ${id}`);
        }
        return resource as any;
      }
      
      const resource = await this.resourceModel.findById(id).exec();
      if (!resource) {
        throw new NotFoundException(`资源不存在: ${id}`);
      }
      return resource;
    } catch (error) {
      this.logger.error(`获取资源失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 更新资源
   */
  async update(id: string, updateResourceDto: UpdateResourceDto): Promise<ResourceDocument> {
    try {
      // 验证孕周范围
      if (updateResourceDto.weekRangeStart && updateResourceDto.weekRangeEnd) {
        if (updateResourceDto.weekRangeStart > updateResourceDto.weekRangeEnd) {
          throw new BadRequestException('开始孕周不能大于结束孕周');
        }
      }

      const resource = await this.resourceModel
        .findByIdAndUpdate(id, updateResourceDto, { new: true })
        .exec();

      if (!resource) {
        throw new NotFoundException(`资源不存在: ${id}`);
      }

      this.logger.log(`资源更新成功: ${id}`);
      return resource;
    } catch (error) {
      this.logger.error(`更新资源失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 删除资源（软删除）
   */
  async remove(id: string): Promise<void> {
    try {
      const resource = await this.resourceModel.findByIdAndUpdate(
        id,
        { isActive: false },
        { new: true }
      ).exec();

      if (!resource) {
        throw new NotFoundException(`资源不存在: ${id}`);
      }

      this.logger.log(`资源删除成功: ${id}`);
    } catch (error) {
      this.logger.error(`删除资源失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 审核资源
   */
  async approve(id: string, approveDto: ApproveResourceDto, approvedBy: string): Promise<ResourceDocument> {
    try {
      const updateData: any = {
        status: approveDto.status,
        approvedBy,
        approvedAt: new Date(),
      };

      if (approveDto.reviewNotes) {
        updateData.reviewNotes = approveDto.reviewNotes;
      }

      const resource = await this.resourceModel
        .findByIdAndUpdate(id, updateData, { new: true })
        .exec();

      if (!resource) {
        throw new NotFoundException(`资源不存在: ${id}`);
      }

      this.logger.log(`资源审核完成: ${id} - ${approveDto.status}`);
      return resource;
    } catch (error) {
      this.logger.error(`审核资源失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 更新播放统计
   */
  async updateAnalytics(id: string, event: 'play' | 'like' | 'skip' | 'complete', rating?: number): Promise<void> {
    try {
      const updateQuery: any = {};

      switch (event) {
        case 'play':
          updateQuery['$inc'] = { 'analytics.playCount': 1 };
          break;
        case 'like':
          updateQuery['$inc'] = { 'analytics.likeCount': 1 };
          break;
        case 'skip':
          updateQuery['$inc'] = { 'analytics.skipCount': 1 };
          break;
        case 'complete':
          // 完成率计算需要更复杂的逻辑
          break;
      }

      if (rating && rating >= 1 && rating <= 5) {
        // 这里需要实现评分平均值计算
        // 为简化，暂时直接更新
        updateQuery['analytics.averageRating'] = rating;
      }

      await this.resourceModel.findByIdAndUpdate(id, updateQuery).exec();
      this.logger.log(`更新统计数据: ${id} - ${event}`);
    } catch (error) {
      this.logger.error(`更新统计失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 获取资源统计概览
   */
  async getStatistics(): Promise<any> {
    try {
      const stats = await this.resourceModel.aggregate([
        {
          $group: {
            _id: null,
            totalResources: { $sum: 1 },
            approvedResources: {
              $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
            },
            pendingResources: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
            },
            totalPlayCount: { $sum: '$analytics.playCount' },
            totalDuration: { $sum: '$duration' },
          }
        },
        {
          $project: {
            _id: 0,
            totalResources: 1,
            approvedResources: 1,
            pendingResources: 1,
            totalPlayCount: 1,
            totalDuration: 1,
            averageRating: { $divide: ['$totalRating', '$ratedCount'] },
          }
        }
      ]);

      // 按类型统计
      const typeStats = await this.resourceModel.aggregate([
        { $match: { status: 'approved' } },
        {
          $group: {
            _id: '$type',
            count: { $sum: 1 },
            totalDuration: { $sum: '$duration' },
            averageRating: { $avg: '$analytics.averageRating' },
          }
        }
      ]);

      return {
        overview: stats[0] || {},
        byType: typeStats,
      };
    } catch (error) {
      this.logger.error('获取统计数据失败:', error);
      throw error;
    }
  }

  /**
   * 根据推荐条件获取资源
   */
  async getRecommendations(
    week: number,
    targetAudience: string,
    recommendedTime: string,
    limit: number = 10,
    excludeIds: string[] = []
  ): Promise<ResourceDocument[]> {
    try {
      const filter: FilterQuery<ResourceDocument> = {
        status: 'approved',
        isActive: true,
        weekRangeStart: { $lte: week },
        weekRangeEnd: { $gte: week },
        targetAudience: { $in: [targetAudience, 'both'] },
        recommendedTime: { $in: [recommendedTime, 'anytime'] },
      };

      if (excludeIds.length > 0) {
        filter._id = { $nin: excludeIds };
      }

      const resources = await this.resourceModel
        .find(filter)
        .sort({ 'analytics.averageRating': -1, 'analytics.playCount': -1 })
        .limit(limit)
        .exec();

      this.logger.log(`获取推荐资源: ${resources.length} 条`);
      return resources;
    } catch (error) {
      this.logger.error('获取推荐资源失败:', error);
      throw error;
    }
  }

  /**
   * 批量更新资源状态
   */
  async batchUpdateStatus(ids: string[], status: string, updatedBy: string): Promise<void> {
    try {
      const result = await this.resourceModel.updateMany(
        { _id: { $in: ids } },
        { 
          status,
          approvedBy: updatedBy,
          approvedAt: new Date(),
        }
      ).exec();

      this.logger.log(`批量更新资源状态: ${result.modifiedCount}/${ids.length} 条记录`);
    } catch (error) {
      this.logger.error('批量更新资源状态失败:', error);
      throw error;
    }
  }

  /**
   * 搜索资源
   */
  async searchResources(query: string, filters?: any): Promise<ResourceDocument[]> {
    try {
      const searchFilter: any = {
        status: 'approved',
        isActive: true,
      };

      // 添加文本搜索
      if (query) {
        searchFilter.$text = { $search: query };
      }

      // 添加额外过滤条件
      if (filters) {
        Object.assign(searchFilter, filters);
      }

      const resources = await this.resourceModel
        .find(searchFilter)
        .sort({ score: { $meta: 'textScore' } })
        .limit(20)
        .exec();

      this.logger.log(`搜索资源: "${query}" 找到 ${resources.length} 条记录`);
      return resources;

    } catch (error) {
      this.logger.error('搜索资源失败:', error);
      throw error;
    }
  }

  /**
   * 获取用户个性化推荐
   */
  async getPersonalizedRecommendations(
    userId: string,
    userProfile: {
      week: number;
      targetAudience: string;
      recommendedTime: string;
      preferences?: string[];
      excludeCompleted?: boolean;
    },
    limit: number = 10
  ): Promise<ResourceDocument[]> {
    try {
      const filter: any = {
        status: 'approved',
        isActive: true,
        weekRangeStart: { $lte: userProfile.week },
        weekRangeEnd: { $gte: userProfile.week },
        targetAudience: { $in: [userProfile.targetAudience, 'both'] },
        recommendedTime: { $in: [userProfile.recommendedTime, 'anytime'] },
      };

      // 如果有偏好标签，优先推荐
      if (userProfile.preferences && userProfile.preferences.length > 0) {
        filter.tags = { $in: userProfile.preferences };
      }

      // TODO: 集成用户完成历史，排除已完成的内容
      if (userProfile.excludeCompleted) {
        // 这里需要和用户记录系统集成
        // filter._id = { $nin: completedResourceIds };
      }

      const resources = await this.resourceModel
        .find(filter)
        .sort({ 
          'analytics.averageRating': -1, 
          'analytics.playCount': -1,
          'analytics.completionRate': -1,
        })
        .limit(limit)
        .exec();

      this.logger.log(`获取用户个性化推荐: ${resources.length} 条`);
      return resources;

    } catch (error) {
      this.logger.error('获取用户个性化推荐失败:', error);
      throw error;
    }
  }

  /**
   * 获取热门资源
   */
  async getPopularResources(
    type?: string,
    timeRange: 'week' | 'month' | 'all' = 'month',
    limit: number = 20
  ): Promise<ResourceDocument[]> {
    try {
      const filter: any = {
        status: 'approved',
        isActive: true,
      };

      if (type) {
        filter.type = type;
      }

      // 根据时间范围过滤
      if (timeRange !== 'all') {
        const days = timeRange === 'week' ? 7 : 30;
        const dateFrom = new Date();
        dateFrom.setDate(dateFrom.getDate() - days);
        filter.createdAt = { $gte: dateFrom };
      }

      const resources = await this.resourceModel
        .find(filter)
        .sort({
          'analytics.playCount': -1,
          'analytics.likeCount': -1,
          'analytics.averageRating': -1,
        })
        .limit(limit)
        .exec();

      this.logger.log(`获取热门资源 (${timeRange}): ${resources.length} 条`);
      return resources;

    } catch (error) {
      this.logger.error('获取热门资源失败:', error);
      throw error;
    }
  }

  /**
   * 更新资源播放统计（改进版）
   */
  async updatePlaybackStats(
    resourceId: string, 
    event: 'play' | 'like' | 'skip' | 'complete' | 'share',
    userId?: string,
    metadata?: any
  ): Promise<void> {
    try {
      const updateQuery: any = {};

      switch (event) {
        case 'play':
          updateQuery['$inc'] = { 'analytics.playCount': 1 };
          break;
        case 'like':
          updateQuery['$inc'] = { 'analytics.likeCount': 1 };
          break;
        case 'skip':
          updateQuery['$inc'] = { 'analytics.skipCount': 1 };
          break;
        case 'complete':
          updateQuery['$inc'] = { 
            'analytics.playCount': 1,
            'analytics.completedCount': 1
          };
          // 更新完成率
          const resource = await this.resourceModel.findById(resourceId).exec();
          if (resource) {
            const completionRate = (resource.analytics?.completedCount || 0) / 
                                 Math.max(resource.analytics?.playCount || 1, 1) * 100;
            updateQuery['analytics.completionRate'] = Math.round(completionRate);
          }
          break;
        case 'share':
          updateQuery['$inc'] = { 'analytics.shareCount': 1 };
          break;
      }

      // 更新最后播放时间
      updateQuery['analytics.lastPlayedAt'] = new Date();

      await this.resourceModel.findByIdAndUpdate(resourceId, updateQuery).exec();
      this.logger.log(`更新播放统计: ${resourceId} - ${event}`);

      // TODO: 记录用户行为日志用于个性化推荐
      if (userId) {
        // await this.userBehaviorService.recordActivity(userId, resourceId, event, metadata);
      }

    } catch (error) {
      this.logger.error(`更新播放统计失败: ${resourceId}`, error);
      throw error;
    }
  }

  /**
   * 获取资源详细统计信息
   */
  async getResourceDetailedStats(resourceId: string): Promise<any> {
    try {
      const resource = await this.resourceModel.findById(resourceId).exec();
      if (!resource) {
        throw new NotFoundException(`资源不存在: ${resourceId}`);
      }

      // 计算额外统计指标
      const totalInteractions = (resource.analytics?.playCount || 0) + 
                               (resource.analytics?.likeCount || 0) + 
                               (resource.analytics?.skipCount || 0);

      const engagementRate = totalInteractions > 0 ? 
        ((resource.analytics?.likeCount || 0) / totalInteractions * 100) : 0;

      const stats = {
        basicStats: resource.analytics,
        computedMetrics: {
          totalInteractions,
          engagementRate: Math.round(engagementRate * 100) / 100,
          skipRate: totalInteractions > 0 ? 
            Math.round(((resource.analytics?.skipCount || 0) / totalInteractions * 100) * 100) / 100 : 0,
          averageSessionDuration: null, // TODO: 需要用户行为数据
        },
        resourceInfo: {
          id: resource._id,
          title: resource.title,
          type: resource.type,
          duration: resource.duration,
          createdAt: resource.createdAt,
        }
      };

      return stats;

    } catch (error) {
      this.logger.error(`获取资源详细统计失败: ${resourceId}`, error);
      throw error;
    }
  }

  /**
   * 清理过期或无效资源
   */
  async cleanupInvalidResources(): Promise<{ deleted: number; deactivated: number }> {
    try {
      // 软删除超过6个月未被访问的资源
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const deactivateResult = await this.resourceModel.updateMany(
        {
          'analytics.lastPlayedAt': { $lt: sixMonthsAgo },
          isActive: true,
          status: 'approved'
        },
        { isActive: false }
      ).exec();

      // 硬删除被拒绝超过1年的资源
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

      const deleteResult = await this.resourceModel.deleteMany({
        status: 'rejected',
        updatedAt: { $lt: oneYearAgo }
      }).exec();

      this.logger.log(`清理资源完成: 停用 ${deactivateResult.modifiedCount} 条，删除 ${deleteResult.deletedCount} 条`);

      return {
        deleted: deleteResult.deletedCount,
        deactivated: deactivateResult.modifiedCount
      };

    } catch (error) {
      this.logger.error('清理资源失败:', error);
      throw error;
    }
  }
}