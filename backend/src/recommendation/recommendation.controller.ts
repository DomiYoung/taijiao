import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  Logger,
  ValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RecommendationService } from './recommendation.service';

interface AuthenticatedRequest extends Request {
  user: {
    openid: string;
    pregnancyWeek?: number;
    targetAudience?: string;
  };
}

// DTO定义
class GetRecommendationsDto {
  limit?: number = 10;
  algorithm?: 'collaborative' | 'content' | 'hybrid' | 'trending' = 'hybrid';
  timeSlot?: string;
  includeExplanation?: boolean = true;
}

class RecordBehaviorDto {
  resourceId: string;
  action: 'play' | 'like' | 'skip' | 'complete' | 'share';
  rating?: number;
  duration?: number;
  context?: {
    pregnancyWeek: number;
    timeSlot: string;
    targetAudience: string;
  };
}

@Controller('recommendations')
export class RecommendationController {
  private readonly logger = new Logger(RecommendationController.name);

  constructor(private readonly recommendationService: RecommendationService) {}

  /**
   * 获取个性化推荐
   * GET /api/recommendations
   */
  @Get()
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  async getRecommendations(
    @Query() query: GetRecommendationsDto,
    @Request() req: AuthenticatedRequest
  ) {
    try {
      const userId = req.user.openid;
      const startTime = Date.now();

      // 获取用户当前状态（从最近的计划或用户资料获取）
      const context = {
        pregnancyWeek: req.user.pregnancyWeek || 20, // 从用户信息获取
        timeSlot: query.timeSlot,
        targetAudience: req.user.targetAudience || 'mom',
        currentDate: new Date()
      };

      let recommendations = [];

      switch (query.algorithm) {
        case 'collaborative':
          recommendations = await this.recommendationService.getCollaborativeRecommendations(
            userId,
            query.limit
          );
          break;
          
        case 'content':
          recommendations = await this.recommendationService.getContentBasedRecommendations(
            userId,
            query.limit
          );
          break;
          
        case 'trending':
          recommendations = await this.recommendationService.getTrendingRecommendations(
            context,
            query.limit
          );
          break;
          
        case 'hybrid':
        default:
          recommendations = await this.recommendationService.getHybridRecommendations(
            userId,
            context,
            query.limit
          );
          break;
      }

      const executionTime = Date.now() - startTime;

      // 添加推荐解释（如果需要）
      if (query.includeExplanation) {
        for (const rec of recommendations) {
          rec.explanation = await this.recommendationService.getRecommendationExplanation(
            userId,
            rec.resourceId
          );
        }
      }

      this.logger.log(`为用户 ${userId} 生成 ${recommendations.length} 条推荐 (${query.algorithm}算法, ${executionTime}ms)`);

      return {
        message: '获取个性化推荐成功',
        data: recommendations,
        meta: {
          algorithm: query.algorithm,
          userId,
          count: recommendations.length,
          executionTime,
          context,
          generatedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('获取推荐失败:', error);
      throw error;
    }
  }

  /**
   * 获取指定时段的推荐
   * GET /api/recommendations/time-slot/:timeSlot
   */
  @Get('time-slot/:timeSlot')
  @UseGuards(JwtAuthGuard)
  async getTimeSlotRecommendations(
    @Param('timeSlot') timeSlot: string,
    @Query('limit') limit: number = 5,
    @Request() req: AuthenticatedRequest
  ) {
    try {
      const userId = req.user.openid;
      
      const context = {
        pregnancyWeek: req.user.pregnancyWeek || 20,
        timeSlot,
        targetAudience: req.user.targetAudience || 'mom',
        currentDate: new Date()
      };

      const recommendations = await this.recommendationService.getHybridRecommendations(
        userId,
        context,
        limit
      );

      return {
        message: `获取${timeSlot}时段推荐成功`,
        data: recommendations,
        meta: {
          timeSlot,
          count: recommendations.length,
        },
      };
    } catch (error) {
      this.logger.error(`获取时段推荐失败 (${timeSlot}):`, error);
      throw error;
    }
  }

  /**
   * 获取热门推荐
   * GET /api/recommendations/trending
   */
  @Get('trending')
  @UseGuards(JwtAuthGuard)
  async getTrendingRecommendations(
    @Query('limit') limit: number = 10,
    @Request() req: AuthenticatedRequest
  ) {
    try {
      const context = {
        pregnancyWeek: req.user.pregnancyWeek || 20,
        targetAudience: req.user.targetAudience || 'mom',
      };

      const recommendations = await this.recommendationService.getTrendingRecommendations(
        context,
        limit
      );

      return {
        message: '获取热门推荐成功',
        data: recommendations,
        meta: {
          count: recommendations.length,
          period: '近7天',
        },
      };
    } catch (error) {
      this.logger.error('获取热门推荐失败:', error);
      throw error;
    }
  }

  /**
   * 记录用户行为
   * POST /api/recommendations/behavior
   */
  @Post('behavior')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async recordBehavior(
    @Body() behaviorDto: RecordBehaviorDto,
    @Request() req: AuthenticatedRequest
  ) {
    try {
      const userId = req.user.openid;

      const behavior = {
        ...behaviorDto,
        userId,
        timestamp: new Date(),
        context: {
          pregnancyWeek: req.user.pregnancyWeek || 20,
          timeSlot: behaviorDto.context?.timeSlot || 'unknown',
          targetAudience: req.user.targetAudience || 'mom',
        }
      };

      await this.recommendationService.recordUserBehavior(behavior);

      this.logger.log(`记录用户行为: ${userId} -> ${behaviorDto.resourceId} (${behaviorDto.action})`);

      return {
        message: '用户行为记录成功',
        data: {
          userId,
          resourceId: behaviorDto.resourceId,
          action: behaviorDto.action,
          timestamp: behavior.timestamp,
        },
      };
    } catch (error) {
      this.logger.error('记录用户行为失败:', error);
      throw error;
    }
  }

  /**
   * 获取推荐解释
   * GET /api/recommendations/:resourceId/explanation
   */
  @Get(':resourceId/explanation')
  @UseGuards(JwtAuthGuard)
  async getRecommendationExplanation(
    @Param('resourceId') resourceId: string,
    @Request() req: AuthenticatedRequest
  ) {
    try {
      const userId = req.user.openid;
      
      const explanation = await this.recommendationService.getRecommendationExplanation(
        userId,
        resourceId
      );

      return {
        message: '获取推荐解释成功',
        data: {
          resourceId,
          explanation,
          userId,
        },
      };
    } catch (error) {
      this.logger.error('获取推荐解释失败:', error);
      throw error;
    }
  }

  /**
   * 获取相似用户
   * GET /api/recommendations/similar-users
   */
  @Get('similar-users')
  @UseGuards(JwtAuthGuard)
  async getSimilarUsers(
    @Query('limit') limit: number = 10,
    @Request() req: AuthenticatedRequest
  ) {
    try {
      const userId = req.user.openid;
      
      // 这里可以实现获取相似用户的逻辑
      // 暂时返回空数组，表示功能正在开发中
      
      return {
        message: '获取相似用户成功',
        data: [],
        meta: {
          message: '相似用户功能正在开发中',
          userId,
          limit,
        },
      };
    } catch (error) {
      this.logger.error('获取相似用户失败:', error);
      throw error;
    }
  }

  /**
   * 获取推荐系统指标
   * GET /api/recommendations/metrics
   */
  @Get('metrics')
  @UseGuards(JwtAuthGuard)
  async getRecommendationMetrics(@Request() req: AuthenticatedRequest) {
    try {
      const metrics = await this.recommendationService.getRecommendationMetrics();

      return {
        message: '获取推荐系统指标成功',
        data: metrics,
        meta: {
          requestedBy: req.user.openid,
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('获取推荐系统指标失败:', error);
      throw error;
    }
  }

  /**
   * 批量获取推荐（用于预加载）
   * POST /api/recommendations/batch
   */
  @Post('batch')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async getBatchRecommendations(
    @Body() batchDto: {
      timeSlots: string[];
      limit?: number;
      algorithm?: string;
    },
    @Request() req: AuthenticatedRequest
  ) {
    try {
      const userId = req.user.openid;
      const results: Record<string, any> = {};

      for (const timeSlot of batchDto.timeSlots) {
        const context = {
          pregnancyWeek: req.user.pregnancyWeek || 20,
          timeSlot,
          targetAudience: req.user.targetAudience || 'mom',
          currentDate: new Date()
        };

        const recommendations = await this.recommendationService.getHybridRecommendations(
          userId,
          context,
          batchDto.limit || 5
        );

        results[timeSlot] = recommendations;
      }

      this.logger.log(`为用户 ${userId} 批量生成推荐: ${batchDto.timeSlots.join(', ')}`);

      return {
        message: '批量获取推荐成功',
        data: results,
        meta: {
          userId,
          timeSlots: batchDto.timeSlots,
          totalResults: Object.keys(results).length,
        },
      };
    } catch (error) {
      this.logger.error('批量获取推荐失败:', error);
      throw error;
    }
  }

  /**
   * A/B测试接口
   * GET /api/recommendations/ab-test
   */
  @Get('ab-test')
  @UseGuards(JwtAuthGuard)
  async getABTestRecommendations(
    @Query('variant') variant: 'A' | 'B' = 'A',
    @Query('limit') limit: number = 10,
    @Request() req: AuthenticatedRequest
  ) {
    try {
      const userId = req.user.openid;
      const context = {
        pregnancyWeek: req.user.pregnancyWeek || 20,
        targetAudience: req.user.targetAudience || 'mom',
        currentDate: new Date()
      };

      let recommendations = [];

      if (variant === 'A') {
        // 变体A: 混合推荐算法
        recommendations = await this.recommendationService.getHybridRecommendations(
          userId,
          context,
          limit
        );
      } else {
        // 变体B: 协同过滤为主
        const collaborativeRecs = await this.recommendationService.getCollaborativeRecommendations(
          userId,
          Math.ceil(limit * 0.7)
        );
        const contentRecs = await this.recommendationService.getContentBasedRecommendations(
          userId,
          Math.ceil(limit * 0.3)
        );
        
        recommendations = [...collaborativeRecs, ...contentRecs]
          .sort((a, b) => b.score - a.score)
          .slice(0, limit);
      }

      this.logger.log(`A/B测试推荐 - 用户 ${userId}, 变体 ${variant}, ${recommendations.length} 条结果`);

      return {
        message: `A/B测试推荐成功 (变体${variant})`,
        data: recommendations,
        meta: {
          variant,
          userId,
          count: recommendations.length,
          abTestId: `exp_${Date.now()}`, // 实际环境中应该有正式的实验ID
        },
      };
    } catch (error) {
      this.logger.error('A/B测试推荐失败:', error);
      throw error;
    }
  }

  /**
   * 冷启动推荐（新用户）
   * GET /api/recommendations/cold-start
   */
  @Get('cold-start')
  @UseGuards(JwtAuthGuard)
  async getColdStartRecommendations(
    @Query('pregnancyWeek') pregnancyWeek: number,
    @Query('targetAudience') targetAudience: string = 'mom',
    @Query('limit') limit: number = 10,
    @Request() req: AuthenticatedRequest
  ) {
    try {
      const context = {
        pregnancyWeek: pregnancyWeek || req.user.pregnancyWeek || 20,
        targetAudience: targetAudience || req.user.targetAudience || 'mom',
      };

      // 新用户主要使用热门推荐和基于内容的推荐
      const trendingRecs = await this.recommendationService.getTrendingRecommendations(
        context,
        Math.ceil(limit * 0.7)
      );

      // 补充一些高质量的基础内容
      // 这里可以添加特定的新手引导内容

      return {
        message: '新用户推荐成功',
        data: trendingRecs.slice(0, limit),
        meta: {
          type: 'cold-start',
          context,
          count: Math.min(trendingRecs.length, limit),
        },
      };
    } catch (error) {
      this.logger.error('新用户推荐失败:', error);
      throw error;
    }
  }
}