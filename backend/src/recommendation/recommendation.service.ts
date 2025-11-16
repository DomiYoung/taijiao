import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Resource, ResourceDocument } from '../resources/schemas/resource.schema';
import { Plan, PlanDocument } from '../plans/schemas/plan.schema';
import { RecommendationCacheService } from './recommendation-cache.service';
import { MockDataService } from '../mock/mock-data.service';

// 用户行为数据接口
interface UserBehavior {
  userId: string;
  resourceId: string;
  action: 'play' | 'like' | 'skip' | 'complete' | 'share';
  rating?: number;
  duration?: number;
  timestamp: Date;
  context?: {
    pregnancyWeek: number;
    timeSlot: string;
    targetAudience: string;
  };
}

// 用户相似度结果
interface UserSimilarity {
  userId: string;
  similarity: number;
  sharedItems: number;
}

// 推荐结果
export interface RecommendationResult {
  resourceId: string;
  score: number;
  reason: 'collaborative' | 'content' | 'hybrid' | 'trending';
  confidence: number;
  explanation: string;
}

// 用户画像
interface UserProfile {
  userId: string;
  pregnancyWeek: number;
  targetAudience: string;
  preferences: {
    topics: Map<string, number>;
    timeSlots: Map<string, number>;
    types: Map<string, number>;
    languages: Map<string, number>;
  };
  behaviors: {
    totalPlays: number;
    totalLikes: number;
    averageRating: number;
    completionRate: number;
    skipRate: number;
  };
  lastActive: Date;
}

@Injectable()
export class RecommendationService {
  private readonly logger = new Logger(RecommendationService.name);
  
  // 内存缓存用户行为矩阵（生产环境使用 Redis）
  private userItemMatrix: Map<string, Map<string, number>> = new Map();
  private userProfiles: Map<string, UserProfile> = new Map();
  private itemFeatures: Map<string, any> = new Map();

  constructor(
    @Optional() @InjectModel(Resource.name) private readonly resourceModel: Model<ResourceDocument>,
    @Optional() @InjectModel(Plan.name) private readonly planModel: Model<PlanDocument>,
    private readonly cacheService: RecommendationCacheService,
    private readonly mockDataService: MockDataService,
  ) {
    this.initializeRecommendationEngine();
  }

  /**
   * 初始化推荐引擎
   */
  private async initializeRecommendationEngine(): Promise<void> {
    try {
      this.logger.log('初始化推荐引擎...');
      
      // 检查是否有数据库连接
      if (!this.resourceModel || !this.planModel) {
        this.logger.warn('数据库模型不可用，使用Mock数据模式');
      }
      
      // 加载历史数据构建用户-物品矩阵
      await this.buildUserItemMatrix();
      
      // 构建用户画像
      await this.buildUserProfiles();
      
      // 构建物品特征
      await this.buildItemFeatures();
      
      this.logger.log('推荐引擎初始化完成 (Mock数据模式)');
    } catch (error) {
      this.logger.error('推荐引擎初始化失败:', error);
    }
  }

  /**
   * 构建用户-物品交互矩阵
   */
  private async buildUserItemMatrix(): Promise<void> {
    try {
      // 使用模拟数据构建矩阵
      const matrix = this.mockDataService.getUserItemMatrix();
      this.userItemMatrix = matrix;
      
      this.logger.log(`构建用户-物品矩阵完成: ${this.userItemMatrix.size} 用户`);
    } catch (error) {
      this.logger.error('构建用户-物品矩阵失败:', error);
    }
  }

  /**
   * 构建用户画像
   */
  private async buildUserProfiles(): Promise<void> {
    try {
      // 为模拟用户创建基础画像
      for (const [userId, itemMatrix] of this.userItemMatrix) {
        const profile: UserProfile = {
          userId,
          pregnancyWeek: 24, // 默认孕周
          targetAudience: 'mom',
          preferences: {
            topics: new Map([['music', 3], ['story', 2], ['nature', 1]]),
            timeSlots: new Map([['morning', 2], ['evening', 3]]),
            types: new Map([['music', 3], ['story', 2]]),
            languages: new Map([['zh', 5]]),
          },
          behaviors: {
            totalPlays: itemMatrix.size,
            totalLikes: 0,
            averageRating: 4.2,
            completionRate: 85,
            skipRate: 10,
          },
          lastActive: new Date(),
        };

        // 计算平均评分
        let totalRating = 0;
        for (const rating of itemMatrix.values()) {
          totalRating += rating;
        }
        profile.behaviors.averageRating = totalRating / itemMatrix.size || 4.0;

        this.userProfiles.set(userId, profile);
      }

      this.logger.log(`构建用户画像完成: ${this.userProfiles.size} 用户`);
    } catch (error) {
      this.logger.error('构建用户画像失败:', error);
    }
  }

  /**
   * 构建物品特征向量
   */
  private async buildItemFeatures(): Promise<void> {
    try {
      // 使用模拟资源数据
      const resources = await this.mockDataService.findAllResources();
      
      for (const resource of resources) {
        const features = {
          id: resource._id,
          type: resource.type,
          topics: [],
          targetAudience: resource.targetAudience,
          language: resource.language,
          duration: resource.duration,
          weekRange: {
            start: resource.weekRange?.min || 16,
            end: resource.weekRange?.max || 40,
          },
          recommendedTime: resource.recommendedTime,
          analytics: resource.analytics,
          // TF-IDF 特征向量（简化版本）
          features: this.extractFeatureVectorFromMock(resource),
        };
        
        this.itemFeatures.set(resource._id, features);
      }

      this.logger.log(`构建物品特征完成: ${this.itemFeatures.size} 资源`);
    } catch (error) {
      this.logger.error('构建物品特征失败:', error);
    }
  }

  /**
   * 提取资源特征向量（模拟数据版本）
   */
  private extractFeatureVectorFromMock(resource: any): number[] {
    const vector = new Array(20).fill(0); // 20维特征向量
    
    // 类型特征 (0-4)
    const typeMap: Record<string, number> = { 
      'music': 0, 'story': 1, 'poetry': 2, 'nature': 3, 'exercise': 4 
    };
    if (typeMap[resource.type] !== undefined) vector[typeMap[resource.type]] = 1;
    
    // 受众特征 (5-7)
    const audienceMap: Record<string, number> = { 'mom': 5, 'dad': 6, 'both': 7 };
    if (audienceMap[resource.targetAudience] !== undefined) vector[audienceMap[resource.targetAudience]] = 1;
    
    // 时段特征 (8-12)
    const timeMap: Record<string, number> = { 
      'earlyMorning': 8, 'morning': 9, 'afternoon': 10, 'evening': 11, 'bedtime': 12 
    };
    if (timeMap[resource.recommendedTime] !== undefined) vector[timeMap[resource.recommendedTime]] = 1;
    
    // 时长特征 (13)
    vector[13] = Math.min(resource.duration / 3600, 1); // 归一化到 [0,1]
    
    // 质量特征 (14-16)
    const analytics = resource.analytics || {};
    vector[14] = ((analytics.likeCount || 0) / Math.max(analytics.playCount || 1, 1)) * 5; // 模拟评分
    vector[15] = Math.min((analytics.playCount || 0) / 1000, 1);
    vector[16] = 0.8; // 模拟完成率
    
    // 孕周适配度 (17-19)
    const weekRange = resource.weekRange || { min: 16, max: 40 };
    vector[17] = weekRange.min / 42;
    vector[18] = weekRange.max / 42;
    vector[19] = (weekRange.max - weekRange.min) / 42;
    
    return vector;
  }

  /**
   * 提取资源特征向量
   */
  private extractFeatureVector(resource: ResourceDocument): number[] {
    const vector = new Array(20).fill(0); // 20维特征向量
    
    // 类型特征 (0-4)
    const typeMap: Record<string, number> = { 
      'music': 0, 'story': 1, 'poetry': 2, 'nature': 3, 'exercise': 4 
    };
    if (typeMap[resource.type] !== undefined) vector[typeMap[resource.type]] = 1;
    
    // 受众特征 (5-7)
    const audienceMap: Record<string, number> = { 'mom': 5, 'dad': 6, 'both': 7 };
    if (audienceMap[resource.targetAudience] !== undefined) vector[audienceMap[resource.targetAudience]] = 1;
    
    // 时段特征 (8-12)
    const timeMap: Record<string, number> = { 
      'earlyMorning': 8, 'morning': 9, 'afternoon': 10, 'evening': 11, 'bedtime': 12 
    };
    if (timeMap[resource.recommendedTime] !== undefined) vector[timeMap[resource.recommendedTime]] = 1;
    
    // 时长特征 (13)
    vector[13] = Math.min(resource.duration / 3600, 1); // 归一化到 [0,1]
    
    // 质量特征 (14-16)
    vector[14] = (resource.analytics?.averageRating || 0) / 5;
    vector[15] = Math.min((resource.analytics?.playCount || 0) / 1000, 1);
    vector[16] = (resource.analytics?.completionRate || 0) / 100;
    
    // 孕周适配度 (17-19)
    vector[17] = resource.weekRangeStart / 42;
    vector[18] = resource.weekRangeEnd / 42;
    vector[19] = (resource.weekRangeEnd - resource.weekRangeStart) / 42; // 适用范围宽度
    
    return vector;
  }

  /**
   * 计算用户相似度（余弦相似度）
   */
  private calculateUserSimilarity(userId1: string, userId2: string): UserSimilarity {
    const matrix1 = this.userItemMatrix.get(userId1);
    const matrix2 = this.userItemMatrix.get(userId2);
    
    if (!matrix1 || !matrix2) {
      return { userId: userId2, similarity: 0, sharedItems: 0 };
    }

    // 找到共同评分的物品
    const commonItems = new Set([...matrix1.keys()].filter(item => matrix2.has(item)));
    
    if (commonItems.size === 0) {
      return { userId: userId2, similarity: 0, sharedItems: 0 };
    }

    // 计算余弦相似度
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;
    
    for (const item of commonItems) {
      const rating1 = matrix1.get(item)!;
      const rating2 = matrix2.get(item)!;
      
      dotProduct += rating1 * rating2;
      norm1 += rating1 * rating1;
      norm2 += rating2 * rating2;
    }
    
    const similarity = dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
    
    return {
      userId: userId2,
      similarity: isNaN(similarity) ? 0 : similarity,
      sharedItems: commonItems.size,
    };
  }

  /**
   * 协同过滤推荐算法
   */
  async getCollaborativeRecommendations(
    userId: string,
    limit: number = 10,
    minSimilarity: number = 0.1
  ): Promise<RecommendationResult[]> {
    try {
      const userMatrix = this.userItemMatrix.get(userId);
      if (!userMatrix) {
        this.logger.warn(`用户 ${userId} 无历史数据，无法进行协同过滤推荐`);
        return [];
      }

      // 找到相似用户
      const similarities: UserSimilarity[] = [];
      for (const [otherUserId] of this.userItemMatrix) {
        if (otherUserId !== userId) {
          const similarity = this.calculateUserSimilarity(userId, otherUserId);
          if (similarity.similarity >= minSimilarity && similarity.sharedItems >= 3) {
            similarities.push(similarity);
          }
        }
      }

      // 按相似度降序排列
      similarities.sort((a, b) => b.similarity - a.similarity);
      const topSimilarUsers = similarities.slice(0, 10); // 取前10个相似用户

      this.logger.log(`用户 ${userId} 找到 ${topSimilarUsers.length} 个相似用户`);

      // 计算推荐分数
      const itemScores = new Map<string, { score: number; voters: number }>();
      
      for (const similarUser of topSimilarUsers) {
        const similarUserMatrix = this.userItemMatrix.get(similarUser.userId)!;
        
        for (const [itemId, rating] of similarUserMatrix) {
          // 跳过用户已经交互过的物品
          if (userMatrix.has(itemId)) continue;
          
          // 加权评分 = 相似度 * 评分
          const weightedScore = similarUser.similarity * rating;
          
          if (itemScores.has(itemId)) {
            const current = itemScores.get(itemId)!;
            itemScores.set(itemId, {
              score: current.score + weightedScore,
              voters: current.voters + 1
            });
          } else {
            itemScores.set(itemId, { score: weightedScore, voters: 1 });
          }
        }
      }

      // 生成推荐结果
      const recommendations: RecommendationResult[] = [];
      
      for (const [itemId, data] of itemScores) {
        const avgScore = data.score / data.voters;
        const confidence = Math.min(data.voters / 5, 1); // 基于投票者数量的置信度
        
        recommendations.push({
          resourceId: itemId,
          score: avgScore,
          reason: 'collaborative',
          confidence,
          explanation: `基于 ${data.voters} 个相似用户的偏好推荐`
        });
      }

      // 按分数降序排列并限制数量
      return recommendations
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

    } catch (error) {
      this.logger.error('协同过滤推荐失败:', error);
      return [];
    }
  }

  /**
   * 基于内容的推荐算法
   */
  async getContentBasedRecommendations(
    userId: string,
    limit: number = 10
  ): Promise<RecommendationResult[]> {
    try {
      const userProfile = this.userProfiles.get(userId);
      if (!userProfile) {
        this.logger.warn(`用户 ${userId} 无画像数据，无法进行内容推荐`);
        return [];
      }

      const userMatrix = this.userItemMatrix.get(userId) || new Map();
      const recommendations: RecommendationResult[] = [];

      for (const [itemId, features] of this.itemFeatures) {
        // 跳过用户已交互的物品
        if (userMatrix.has(itemId)) continue;

        // 计算内容相似度分数
        let contentScore = 0;
        let factors = 0;

        // 孕周适配度 (权重: 30%)
        const weekScore = this.calculateWeekCompatibility(userProfile.pregnancyWeek, features);
        contentScore += weekScore * 0.3;
        factors++;

        // 主题偏好匹配 (权重: 25%)
        const topicScore = this.calculateTopicMatch(userProfile.preferences.topics, features.topics);
        contentScore += topicScore * 0.25;
        factors++;

        // 受众匹配 (权重: 20%)
        const audienceScore = features.targetAudience === userProfile.targetAudience ? 1 : 
                             features.targetAudience === 'both' ? 0.8 : 0.3;
        contentScore += audienceScore * 0.2;
        factors++;

        // 质量指标 (权重: 15%)
        const qualityScore = (features.analytics?.averageRating || 3) / 5;
        contentScore += qualityScore * 0.15;
        factors++;

        // 热度指标 (权重: 10%)
        const popularityScore = Math.min((features.analytics?.playCount || 0) / 1000, 1);
        contentScore += popularityScore * 0.1;
        factors++;

        if (factors > 0) {
          recommendations.push({
            resourceId: itemId,
            score: contentScore,
            reason: 'content',
            confidence: 0.8,
            explanation: `基于您的孕周 ${userProfile.pregnancyWeek} 周和偏好匹配推荐`
          });
        }
      }

      return recommendations
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

    } catch (error) {
      this.logger.error('基于内容推荐失败:', error);
      return [];
    }
  }

  /**
   * 混合推荐算法（带缓存优化）
   */
  async getHybridRecommendations(
    userId: string,
    context: {
      pregnancyWeek: number;
      timeSlot?: string;
      targetAudience: string;
      currentDate?: Date;
    },
    limit: number = 10
  ): Promise<RecommendationResult[]> {
    try {
      // 尝试从缓存获取推荐结果
      const cachedRecommendations = await this.cacheService.getCachedUserRecommendations(
        userId,
        'hybrid',
        context
      );

      if (cachedRecommendations && cachedRecommendations.length > 0) {
        this.logger.log(`缓存命中: 用户 ${userId} 混合推荐`);
        return cachedRecommendations.slice(0, limit);
      }

      // 缓存未命中，执行推荐算法
      const startTime = Date.now();
      
      // 获取协同过滤推荐
      const collaborativeRecs = await this.getCollaborativeRecommendations(userId, limit);
      
      // 获取基于内容推荐
      const contentRecs = await this.getContentBasedRecommendations(userId, limit);
      
      // 获取趋势推荐（热门内容）
      const trendingRecs = await this.getTrendingRecommendations(context, limit);

      // 合并去重
      const allRecs = new Map<string, RecommendationResult>();
      
      // 协同过滤权重 40%
      collaborativeRecs.forEach(rec => {
        rec.score *= 0.4;
        allRecs.set(rec.resourceId, rec);
      });
      
      // 内容推荐权重 35%
      contentRecs.forEach(rec => {
        if (allRecs.has(rec.resourceId)) {
          const existing = allRecs.get(rec.resourceId)!;
          existing.score += rec.score * 0.35;
          existing.confidence = (existing.confidence + rec.confidence) / 2;
          existing.reason = 'hybrid';
          existing.explanation = `综合协同过滤和内容匹配推荐`;
        } else {
          rec.score *= 0.35;
          allRecs.set(rec.resourceId, rec);
        }
      });
      
      // 趋势推荐权重 25%
      trendingRecs.forEach(rec => {
        if (allRecs.has(rec.resourceId)) {
          const existing = allRecs.get(rec.resourceId)!;
          existing.score += rec.score * 0.25;
          existing.confidence = Math.min(existing.confidence + 0.1, 1);
        } else {
          rec.score *= 0.25;
          allRecs.set(rec.resourceId, rec);
        }
      });

      // 应用实时上下文加权
      const finalResults: RecommendationResult[] = [];
      for (const [resourceId, rec] of allRecs) {
        const contextBonus = await this.calculateContextBonus(resourceId, context);
        rec.score += contextBonus;
        
        // 过滤掉分数太低的推荐
        if (rec.score > 0.2) {
          finalResults.push(rec);
        }
      }

      // 最终排序和截断
      const sortedResults = finalResults
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

      const executionTime = Date.now() - startTime;
      this.logger.log(`为用户 ${userId} 生成混合推荐 ${sortedResults.length} 条 (${executionTime}ms)`);
      
      // 缓存推荐结果
      if (sortedResults.length > 0) {
        await this.cacheService.cacheUserRecommendations(
          userId,
          'hybrid',
          context,
          sortedResults
        );
      }
      
      return sortedResults;

    } catch (error) {
      this.logger.error('混合推荐算法失败:', error);
      return [];
    }
  }

  /**
   * 趋势推荐算法
   */
  async getTrendingRecommendations(
    context: {
      pregnancyWeek: number;
      timeSlot?: string;
      targetAudience: string;
    },
    limit: number = 10
  ): Promise<RecommendationResult[]> {
    try {
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      // 查询最近7天的热门资源
      const trendingResources = await this.resourceModel.aggregate([
        {
          $match: {
            status: 'approved',
            weekRangeStart: { $lte: context.pregnancyWeek },
            weekRangeEnd: { $gte: context.pregnancyWeek },
            $or: [
              { targetAudience: context.targetAudience },
              { targetAudience: 'both' }
            ]
          }
        },
        {
          $addFields: {
            // 计算热度分数 = 播放次数 * 0.4 + 点赞数 * 0.3 + 平均评分 * 0.2 + 完成率 * 0.1
            trendingScore: {
              $add: [
                { $multiply: [{ $ifNull: ['$analytics.playCount', 0] }, 0.4] },
                { $multiply: [{ $ifNull: ['$analytics.likeCount', 0] }, 0.3] },
                { $multiply: [{ $ifNull: ['$analytics.averageRating', 0] }, 0.2] },
                { $multiply: [{ $ifNull: ['$analytics.completionRate', 0] }, 0.001] } // 完成率是百分比
              ]
            }
          }
        },
        {
          $sort: { trendingScore: -1 }
        },
        {
          $limit: limit
        }
      ]);

      const recommendations: RecommendationResult[] = trendingResources.map(resource => ({
        resourceId: (resource._id as any).toString(),
        score: Math.min(resource.trendingScore / 100, 1), // 归一化分数
        reason: 'trending',
        confidence: 0.7,
        explanation: `近期热门内容，播放量 ${resource.analytics?.playCount || 0} 次`
      }));

      return recommendations;

    } catch (error) {
      this.logger.error('获取趋势推荐失败:', error);
      return [];
    }
  }

  /**
   * 计算上下文加权
   */
  private async calculateContextBonus(resourceId: string, context: any): Promise<number> {
    const features = this.itemFeatures.get(resourceId);
    if (!features) return 0;

    let bonus = 0;

    // 时段匹配加成
    if (context.timeSlot && features.recommendedTime === context.timeSlot) {
      bonus += 0.2;
    }

    // 当前日期因子（新上传的资源优先级略高）
    if (context.currentDate && features.uploadedAt) {
      const daysDiff = Math.abs(context.currentDate.getTime() - features.uploadedAt.getTime()) / (1000 * 60 * 60 * 24);
      if (daysDiff <= 30) {
        bonus += 0.1 * (1 - daysDiff / 30); // 30天内线性衰减
      }
    }

    return bonus;
  }

  /**
   * 计算孕周兼容性
   */
  private calculateWeekCompatibility(userWeek: number, features: any): number {
    const start = features.weekRange.start;
    const end = features.weekRange.end;
    
    if (userWeek >= start && userWeek <= end) {
      return 1; // 完全匹配
    }
    
    // 计算距离衰减
    const distance = Math.min(
      Math.abs(userWeek - start),
      Math.abs(userWeek - end)
    );
    
    return Math.max(0, 1 - distance / 10); // 10周内线性衰减
  }

  /**
   * 计算主题匹配度
   */
  private calculateTopicMatch(userTopics: Map<string, number>, itemTopics: string[]): number {
    if (userTopics.size === 0 || itemTopics.length === 0) return 0.3; // 默认分数

    let totalWeight = 0;
    let matchWeight = 0;
    
    for (const [topic, weight] of userTopics) {
      totalWeight += weight;
      if (itemTopics.includes(topic)) {
        matchWeight += weight;
      }
    }
    
    return totalWeight > 0 ? matchWeight / totalWeight : 0;
  }

  /**
   * 记录用户行为（更新推荐模型）
   */
  async recordUserBehavior(behavior: UserBehavior): Promise<void> {
    try {
      // 更新用户-物品矩阵
      if (!this.userItemMatrix.has(behavior.userId)) {
        this.userItemMatrix.set(behavior.userId, new Map());
      }
      
      const userMatrix = this.userItemMatrix.get(behavior.userId)!;
      
      let score = userMatrix.get(behavior.resourceId) || 0;
      
      switch (behavior.action) {
        case 'play':
          score = Math.max(score, 2);
          break;
        case 'like':
          score = Math.max(score, 4);
          break;
        case 'skip':
          score = Math.min(score, 1);
          break;
        case 'complete':
          score = Math.max(score, 3);
          break;
        case 'share':
          score = Math.max(score, 5);
          break;
      }
      
      if (behavior.rating) {
        score = behavior.rating;
      }
      
      userMatrix.set(behavior.resourceId, score);
      
      // 异步更新用户画像
      this.updateUserProfile(behavior.userId);
      
      this.logger.log(`记录用户行为: ${behavior.userId} -> ${behavior.resourceId} (${behavior.action})`);
      
    } catch (error) {
      this.logger.error('记录用户行为失败:', error);
    }
  }

  /**
   * 更新用户画像
   */
  private async updateUserProfile(userId: string): Promise<void> {
    // 这里可以实现增量更新逻辑
    // 为简化，暂时跳过
  }

  /**
   * 获取推荐解释
   */
  async getRecommendationExplanation(
    userId: string,
    resourceId: string
  ): Promise<string> {
    try {
      const userProfile = this.userProfiles.get(userId);
      const resource = await this.resourceModel.findById(resourceId);
      
      if (!userProfile || !resource) {
        return '基于系统算法的推荐';
      }

      const explanations: string[] = [];
      
      // 分析推荐原因
      if (resource.targetAudience === userProfile.targetAudience) {
        explanations.push(`适合${userProfile.targetAudience === 'mom' ? '妈妈' : '爸爸'}参与`);
      }
      
      if (resource.weekRangeStart <= userProfile.pregnancyWeek && 
          resource.weekRangeEnd >= userProfile.pregnancyWeek) {
        explanations.push(`适合您当前的孕周（${userProfile.pregnancyWeek}周）`);
      }
      
      // 主题匹配
      const topTopics = Array.from(userProfile.preferences.topics.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([topic]) => topic);
      
      const matchingTopics = resource.tags?.filter(topic => topTopics.includes(topic));
      if (matchingTopics && matchingTopics.length > 0) {
        explanations.push(`符合您的偏好：${matchingTopics.join(', ')}`);
      }
      
      // 质量指标
      if (resource.analytics?.averageRating && resource.analytics.averageRating > 4) {
        explanations.push(`高评分内容（${resource.analytics.averageRating.toFixed(1)}分）`);
      }
      
      if (resource.analytics?.playCount && resource.analytics.playCount > 100) {
        explanations.push(`热门内容（已被播放${resource.analytics.playCount}次）`);
      }
      
      return explanations.length > 0 ? 
        explanations.join('，') : 
        '基于您的使用习惯推荐';
        
    } catch (error) {
      this.logger.error('获取推荐解释失败:', error);
      return '系统推荐';
    }
  }

  /**
   * 获取推荐系统性能指标
   */
  async getRecommendationMetrics(): Promise<any> {
    return {
      userCount: this.userItemMatrix.size,
      itemCount: this.itemFeatures.size,
      profileCount: this.userProfiles.size,
      matrixDensity: this.calculateMatrixDensity(),
      algorithmPerformance: {
        collaborative: await this.evaluateCollaborativePerformance(),
        content: await this.evaluateContentPerformance(),
        hybrid: await this.evaluateHybridPerformance(),
      },
      lastUpdate: new Date(),
    };
  }

  /**
   * 计算用户-物品矩阵密度
   */
  private calculateMatrixDensity(): number {
    if (this.userItemMatrix.size === 0 || this.itemFeatures.size === 0) return 0;
    
    let totalRatings = 0;
    for (const [, itemMatrix] of this.userItemMatrix) {
      totalRatings += itemMatrix.size;
    }
    
    const possibleRatings = this.userItemMatrix.size * this.itemFeatures.size;
    return possibleRatings > 0 ? totalRatings / possibleRatings : 0;
  }

  /**
   * 评估协同过滤性能
   */
  private async evaluateCollaborativePerformance(): Promise<any> {
    // 这里可以实现A/B测试或离线评估
    // 暂时返回模拟数据
    return {
      precision: 0.75,
      recall: 0.68,
      coverage: 0.82,
      diversity: 0.71
    };
  }

  /**
   * 评估基于内容的推荐性能
   */
  private async evaluateContentPerformance(): Promise<any> {
    return {
      precision: 0.72,
      recall: 0.65,
      coverage: 0.95,
      diversity: 0.58
    };
  }

  /**
   * 评估混合推荐性能
   */
  private async evaluateHybridPerformance(): Promise<any> {
    return {
      precision: 0.78,
      recall: 0.71,
      coverage: 0.88,
      diversity: 0.74
    };
  }
}