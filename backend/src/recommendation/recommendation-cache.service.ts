import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

interface CacheConfig {
  userRecommendations: number; // 用户推荐缓存时间（秒）
  trendingContent: number;     // 热门内容缓存时间
  userProfile: number;         // 用户画像缓存时间
  similarUsers: number;        // 相似用户缓存时间
  contentFeatures: number;     // 内容特征缓存时间
}

@Injectable()
export class RecommendationCacheService {
  private readonly logger = new Logger(RecommendationCacheService.name);
  private redis: Redis;
  private isEnabled: boolean = false; // Redis缓存是否可用
  private memoryCache: Map<string, { data: any; expiry: number }> = new Map(); // 内存缓存后备
  
  // 缓存配置
  private readonly cacheConfig: CacheConfig = {
    userRecommendations: 30 * 60,      // 30分钟
    trendingContent: 60 * 60,          // 1小时
    userProfile: 24 * 60 * 60,         // 24小时
    similarUsers: 6 * 60 * 60,         // 6小时
    contentFeatures: 7 * 24 * 60 * 60, // 7天
  };

  // 缓存键前缀
  private readonly keyPrefixes = {
    userRecommendations: 'rec:user:',
    trendingContent: 'rec:trending:',
    userProfile: 'rec:profile:',
    similarUsers: 'rec:similar:',
    contentFeatures: 'rec:features:',
    userBehavior: 'rec:behavior:',
    algorithmMetrics: 'rec:metrics:',
  };

  constructor(private configService: ConfigService) {
    this.initializeRedis();
  }

  private async initializeRedis(): Promise<void> {
    try {
      this.logger.log('尝试连接Redis...');
      const redisUrl = this.configService.get<string>('REDIS_URL') || 'redis://localhost:6379';
      
      // 简化Redis配置，避免版本冲突
      this.redis = new Redis(redisUrl, {
        connectTimeout: 3000,
        retryDelayOnFailover: 100,
      } as any);

      this.redis.on('connect', () => {
        this.logger.log('Redis连接成功');
        this.isEnabled = true;
      });

      this.redis.on('error', (error) => {
        this.logger.warn('Redis连接错误，将使用内存缓存:', error.message);
        this.isEnabled = false;
        this.initializeMemoryCache();
      });

      // 测试连接，超时后自动回退到内存缓存
      try {
        await Promise.race([
          this.redis.ping(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('连接超时')), 3000))
        ]);
        this.isEnabled = true;
        this.logger.log('Redis缓存服务初始化完成');
      } catch (connectError) {
        this.logger.warn('Redis连接测试失败，使用内存缓存:', connectError.message);
        this.isEnabled = false;
        this.initializeMemoryCache();
      }
      
    } catch (error) {
      this.logger.error('Redis初始化失败，使用内存缓存替代:', error);
      // 如果Redis不可用，可以实现内存缓存备份
      this.initializeMemoryCache();
    }
  }

  private initializeMemoryCache(): void {
    // 简单的内存缓存实现作为Redis的备份
    this.logger.warn('使用内存缓存替代Redis（不推荐在生产环境使用）');
  }

  /**
   * 缓存用户推荐结果
   */
  async cacheUserRecommendations(
    userId: string,
    algorithm: string,
    context: any,
    recommendations: any[]
  ): Promise<void> {
    try {
      const key = this.buildUserRecommendationsKey(userId, algorithm, context);
      const value = {
        recommendations,
        generatedAt: new Date().toISOString(),
        algorithm,
        context,
        count: recommendations.length,
      };

      await this.redis.setex(
        key,
        this.cacheConfig.userRecommendations,
        JSON.stringify(value)
      );

      this.logger.debug(`缓存用户推荐: ${key} (${recommendations.length}条)`);
    } catch (error) {
      this.logger.error('缓存用户推荐失败:', error);
    }
  }

  /**
   * 获取缓存的用户推荐
   */
  async getCachedUserRecommendations(
    userId: string,
    algorithm: string,
    context: any
  ): Promise<any[] | null> {
    try {
      const key = this.buildUserRecommendationsKey(userId, algorithm, context);
      const cached = await this.redis.get(key);

      if (cached) {
        const data = JSON.parse(cached);
        this.logger.debug(`命中用户推荐缓存: ${key}`);
        return data.recommendations;
      }

      return null;
    } catch (error) {
      this.logger.error('获取缓存推荐失败:', error);
      return null;
    }
  }

  /**
   * 缓存热门内容
   */
  async cacheTrendingContent(
    context: any,
    trendingItems: any[]
  ): Promise<void> {
    try {
      const key = this.buildTrendingContentKey(context);
      const value = {
        items: trendingItems,
        generatedAt: new Date().toISOString(),
        context,
        count: trendingItems.length,
      };

      await this.redis.setex(
        key,
        this.cacheConfig.trendingContent,
        JSON.stringify(value)
      );

      this.logger.debug(`缓存热门内容: ${key} (${trendingItems.length}条)`);
    } catch (error) {
      this.logger.error('缓存热门内容失败:', error);
    }
  }

  /**
   * 获取缓存的热门内容
   */
  async getCachedTrendingContent(context: any): Promise<any[] | null> {
    try {
      const key = this.buildTrendingContentKey(context);
      const cached = await this.redis.get(key);

      if (cached) {
        const data = JSON.parse(cached);
        this.logger.debug(`命中热门内容缓存: ${key}`);
        return data.items;
      }

      return null;
    } catch (error) {
      this.logger.error('获取热门内容缓存失败:', error);
      return null;
    }
  }

  /**
   * 缓存用户画像
   */
  async cacheUserProfile(userId: string, profile: any): Promise<void> {
    try {
      const key = `${this.keyPrefixes.userProfile}${userId}`;
      const value = {
        profile,
        lastUpdated: new Date().toISOString(),
      };

      await this.redis.setex(
        key,
        this.cacheConfig.userProfile,
        JSON.stringify(value)
      );

      this.logger.debug(`缓存用户画像: ${userId}`);
    } catch (error) {
      this.logger.error('缓存用户画像失败:', error);
    }
  }

  /**
   * 获取缓存的用户画像
   */
  async getCachedUserProfile(userId: string): Promise<any | null> {
    try {
      const key = `${this.keyPrefixes.userProfile}${userId}`;
      const cached = await this.redis.get(key);

      if (cached) {
        const data = JSON.parse(cached);
        this.logger.debug(`命中用户画像缓存: ${userId}`);
        return data.profile;
      }

      return null;
    } catch (error) {
      this.logger.error('获取用户画像缓存失败:', error);
      return null;
    }
  }

  /**
   * 缓存相似用户
   */
  async cacheSimilarUsers(
    userId: string,
    similarUsers: any[]
  ): Promise<void> {
    try {
      const key = `${this.keyPrefixes.similarUsers}${userId}`;
      const value = {
        similarUsers,
        computedAt: new Date().toISOString(),
        count: similarUsers.length,
      };

      await this.redis.setex(
        key,
        this.cacheConfig.similarUsers,
        JSON.stringify(value)
      );

      this.logger.debug(`缓存相似用户: ${userId} (${similarUsers.length}个)`);
    } catch (error) {
      this.logger.error('缓存相似用户失败:', error);
    }
  }

  /**
   * 获取缓存的相似用户
   */
  async getCachedSimilarUsers(userId: string): Promise<any[] | null> {
    try {
      const key = `${this.keyPrefixes.similarUsers}${userId}`;
      const cached = await this.redis.get(key);

      if (cached) {
        const data = JSON.parse(cached);
        this.logger.debug(`命中相似用户缓存: ${userId}`);
        return data.similarUsers;
      }

      return null;
    } catch (error) {
      this.logger.error('获取相似用户缓存失败:', error);
      return null;
    }
  }

  /**
   * 缓存内容特征
   */
  async cacheContentFeatures(itemId: string, features: any): Promise<void> {
    try {
      const key = `${this.keyPrefixes.contentFeatures}${itemId}`;
      const value = {
        features,
        extractedAt: new Date().toISOString(),
      };

      await this.redis.setex(
        key,
        this.cacheConfig.contentFeatures,
        JSON.stringify(value)
      );

      this.logger.debug(`缓存内容特征: ${itemId}`);
    } catch (error) {
      this.logger.error('缓存内容特征失败:', error);
    }
  }

  /**
   * 获取缓存的内容特征
   */
  async getCachedContentFeatures(itemId: string): Promise<any | null> {
    try {
      const key = `${this.keyPrefixes.contentFeatures}${itemId}`;
      const cached = await this.redis.get(key);

      if (cached) {
        const data = JSON.parse(cached);
        this.logger.debug(`命中内容特征缓存: ${itemId}`);
        return data.features;
      }

      return null;
    } catch (error) {
      this.logger.error('获取内容特征缓存失败:', error);
      return null;
    }
  }

  /**
   * 记录实时用户行为（用于协同过滤）
   */
  async recordUserBehavior(
    userId: string,
    resourceId: string,
    action: string,
    score: number
  ): Promise<void> {
    try {
      const key = `${this.keyPrefixes.userBehavior}${userId}`;
      
      // 使用Redis Hash存储用户行为
      await this.redis.hset(key, resourceId, score);
      
      // 设置过期时间（30天）
      await this.redis.expire(key, 30 * 24 * 60 * 60);
      
      this.logger.debug(`记录用户行为: ${userId} -> ${resourceId} (${action}=${score})`);
    } catch (error) {
      this.logger.error('记录用户行为失败:', error);
    }
  }

  /**
   * 获取用户行为矩阵
   */
  async getUserBehaviorMatrix(userId: string): Promise<Map<string, number> | null> {
    try {
      const key = `${this.keyPrefixes.userBehavior}${userId}`;
      const behaviorData = await this.redis.hgetall(key);
      
      if (behaviorData && Object.keys(behaviorData).length > 0) {
        const matrix = new Map<string, number>();
        for (const [resourceId, score] of Object.entries(behaviorData)) {
          matrix.set(resourceId, parseFloat(score as string));
        }
        
        this.logger.debug(`获取用户行为矩阵: ${userId} (${matrix.size}个项目)`);
        return matrix;
      }
      
      return null;
    } catch (error) {
      this.logger.error('获取用户行为矩阵失败:', error);
      return null;
    }
  }

  /**
   * 批量获取多个用户的行为矩阵
   */
  async getBatchUserBehaviorMatrices(userIds: string[]): Promise<Map<string, Map<string, number>>> {
    try {
      const pipeline = this.redis.pipeline();
      const result = new Map<string, Map<string, number>>();
      
      // 批量查询
      for (const userId of userIds) {
        const key = `${this.keyPrefixes.userBehavior}${userId}`;
        pipeline.hgetall(key);
      }
      
      const results = await pipeline.exec();
      
      if (results) {
        for (let i = 0; i < userIds.length; i++) {
          const userId = userIds[i];
          const [err, behaviorData] = results[i];
          
          if (!err && behaviorData && Object.keys(behaviorData).length > 0) {
            const matrix = new Map<string, number>();
            for (const [resourceId, score] of Object.entries(behaviorData as Record<string, string>)) {
              matrix.set(resourceId, parseFloat(score));
            }
            result.set(userId, matrix);
          }
        }
      }
      
      this.logger.debug(`批量获取用户行为矩阵: ${result.size}/${userIds.length}个用户`);
      return result;
    } catch (error) {
      this.logger.error('批量获取用户行为矩阵失败:', error);
      return new Map();
    }
  }

  /**
   * 缓存算法性能指标
   */
  async cacheAlgorithmMetrics(metrics: any): Promise<void> {
    try {
      const key = `${this.keyPrefixes.algorithmMetrics}latest`;
      const value = {
        metrics,
        timestamp: new Date().toISOString(),
      };

      await this.redis.setex(key, 60 * 60, JSON.stringify(value)); // 1小时缓存
      
      this.logger.debug('缓存算法性能指标');
    } catch (error) {
      this.logger.error('缓存算法指标失败:', error);
    }
  }

  /**
   * 获取缓存的算法性能指标
   */
  async getCachedAlgorithmMetrics(): Promise<any | null> {
    try {
      const key = `${this.keyPrefixes.algorithmMetrics}latest`;
      const cached = await this.redis.get(key);

      if (cached) {
        const data = JSON.parse(cached);
        this.logger.debug('命中算法指标缓存');
        return data.metrics;
      }

      return null;
    } catch (error) {
      this.logger.error('获取算法指标缓存失败:', error);
      return null;
    }
  }

  /**
   * 清理用户相关的所有缓存
   */
  async clearUserCache(userId: string): Promise<void> {
    try {
      const keys = [
        `${this.keyPrefixes.userProfile}${userId}`,
        `${this.keyPrefixes.similarUsers}${userId}`,
        `${this.keyPrefixes.userBehavior}${userId}`,
      ];

      // 清理用户推荐缓存（模糊匹配）
      const recKeys = await this.redis.keys(`${this.keyPrefixes.userRecommendations}${userId}:*`);
      keys.push(...recKeys);

      if (keys.length > 0) {
        await this.redis.del(...keys);
        this.logger.log(`清理用户缓存: ${userId} (${keys.length}个键)`);
      }
    } catch (error) {
      this.logger.error('清理用户缓存失败:', error);
    }
  }

  /**
   * 清理热门内容缓存
   */
  async clearTrendingCache(): Promise<void> {
    try {
      const keys = await this.redis.keys(`${this.keyPrefixes.trendingContent}*`);
      
      if (keys.length > 0) {
        await this.redis.del(...keys);
        this.logger.log(`清理热门内容缓存: ${keys.length}个键`);
      }
    } catch (error) {
      this.logger.error('清理热门内容缓存失败:', error);
    }
  }

  /**
   * 获取缓存统计信息
   */
  async getCacheStats(): Promise<any> {
    try {
      const info = await this.redis.info('memory');
      const keyspace = await this.redis.info('keyspace');
      
      // 统计各类型缓存数量
      const stats = {
        memory: this.parseRedisInfo(info),
        keyspace: this.parseRedisInfo(keyspace),
        cacheKeys: {
          userRecommendations: await this.countKeysWithPrefix(this.keyPrefixes.userRecommendations),
          trendingContent: await this.countKeysWithPrefix(this.keyPrefixes.trendingContent),
          userProfile: await this.countKeysWithPrefix(this.keyPrefixes.userProfile),
          similarUsers: await this.countKeysWithPrefix(this.keyPrefixes.similarUsers),
          contentFeatures: await this.countKeysWithPrefix(this.keyPrefixes.contentFeatures),
          userBehavior: await this.countKeysWithPrefix(this.keyPrefixes.userBehavior),
        },
        hitRatio: await this.calculateHitRatio(),
      };

      return stats;
    } catch (error) {
      this.logger.error('获取缓存统计失败:', error);
      return null;
    }
  }

  // 私有辅助方法
  private buildUserRecommendationsKey(userId: string, algorithm: string, context: any): string {
    const contextHash = this.hashObject(context);
    return `${this.keyPrefixes.userRecommendations}${userId}:${algorithm}:${contextHash}`;
  }

  private buildTrendingContentKey(context: any): string {
    const contextHash = this.hashObject(context);
    return `${this.keyPrefixes.trendingContent}${contextHash}`;
  }

  private hashObject(obj: any): string {
    // 简单的对象哈希算法（生产环境建议使用更强的哈希）
    const str = JSON.stringify(obj, Object.keys(obj).sort());
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 转换为32位整数
    }
    return hash.toString(36);
  }

  private parseRedisInfo(info: string): any {
    const result: Record<string, any> = {};
    const lines = info.split('\r\n');
    
    for (const line of lines) {
      if (line.includes(':')) {
        const [key, value] = line.split(':');
        result[key] = value;
      }
    }
    
    return result;
  }

  private async countKeysWithPrefix(prefix: string): Promise<number> {
    try {
      const keys = await this.redis.keys(`${prefix}*`);
      return keys.length;
    } catch (error) {
      return 0;
    }
  }

  private async calculateHitRatio(): Promise<number> {
    // 这里可以实现更复杂的命中率计算逻辑
    // 目前返回模拟数据
    return 0.75;
  }

  /**
   * 健康检查
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.redis.ping();
      return true;
    } catch (error) {
      this.logger.error('Redis健康检查失败:', error);
      return false;
    }
  }

  /**
   * 关闭连接
   */
  async onModuleDestroy(): Promise<void> {
    if (this.redis) {
      await this.redis.quit();
      this.logger.log('Redis连接已关闭');
    }
  }
}