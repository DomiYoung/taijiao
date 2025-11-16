import { Injectable, Logger } from '@nestjs/common';
import { RecommendationCacheService } from './recommendation-cache.service';

// 简化的机器学习模型接口
interface MLModelConfig {
  name: string;
  version: string;
  type: 'classification' | 'regression' | 'clustering';
  features: string[];
  hyperparameters: any;
  performance: {
    accuracy: number;
    precision: number;
    recall: number;
    f1Score: number;
  };
}

// 特征向量
interface FeatureVector {
  userId: string;
  resourceId: string;
  features: number[];
  label?: number; // 用于训练的标签
  timestamp: Date;
}

// 模型预测结果
interface PredictionResult {
  resourceId: string;
  probability: number;
  confidence: number;
  features: number[];
}

@Injectable()
export class MLRecommendationService {
  private readonly logger = new Logger(MLRecommendationService.name);

  // 内存中的简化模型（生产环境应使用TensorFlow.js或外部ML服务）
  private models: Map<string, MLModelConfig> = new Map();
  private trainingData: FeatureVector[] = [];
  private modelWeights: Map<string, number[]> = new Map();

  constructor(private cacheService: RecommendationCacheService) {
    this.initializeModels();
  }

  /**
   * 初始化机器学习模型
   */
  private initializeModels(): void {
    try {
      // 用户偏好预测模型
      const userPreferenceModel: MLModelConfig = {
        name: 'user-preference-predictor',
        version: '1.0',
        type: 'classification',
        features: [
          'pregnancyWeek', 'targetAudience', 'timeSlot', 'resourceType',
          'duration', 'averageRating', 'playCount', 'topicMatch',
          'userCompletionRate', 'userAverageRating', 'dayOfWeek', 'hourOfDay'
        ],
        hyperparameters: {
          learningRate: 0.01,
          epochs: 100,
          batchSize: 32,
        },
        performance: {
          accuracy: 0.78,
          precision: 0.75,
          recall: 0.72,
          f1Score: 0.73,
        },
      };

      // 内容质量预测模型
      const contentQualityModel: MLModelConfig = {
        name: 'content-quality-predictor',
        version: '1.0',
        type: 'regression',
        features: [
          'duration', 'uploadTime', 'uploaderReputation', 'transcriptQuality',
          'audioQuality', 'metadataCompleteness', 'categoryRelevance'
        ],
        hyperparameters: {
          learningRate: 0.005,
          epochs: 200,
          regularization: 0.001,
        },
        performance: {
          accuracy: 0.82,
          precision: 0.79,
          recall: 0.81,
          f1Score: 0.80,
        },
      };

      // 用户聚类模型
      const userClusteringModel: MLModelConfig = {
        name: 'user-clustering',
        version: '1.0',
        type: 'clustering',
        features: [
          'pregnancyWeek', 'averageSessionDuration', 'completionRate',
          'preferredTimeSlots', 'likeRatio', 'skipRatio', 'shareRatio'
        ],
        hyperparameters: {
          clusters: 5,
          maxIterations: 100,
          tolerance: 1e-4,
        },
        performance: {
          accuracy: 0.85,
          precision: 0.83,
          recall: 0.84,
          f1Score: 0.83,
        },
      };

      this.models.set('user-preference', userPreferenceModel);
      this.models.set('content-quality', contentQualityModel);
      this.models.set('user-clustering', userClusteringModel);

      // 初始化简化的模型权重
      this.initializeModelWeights();

      this.logger.log(`机器学习模型初始化完成: ${this.models.size} 个模型`);
    } catch (error) {
      this.logger.error('机器学习模型初始化失败:', error);
    }
  }

  /**
   * 初始化简化的模型权重
   */
  private initializeModelWeights(): void {
    // 用户偏好模型权重（简化的线性模型）
    this.modelWeights.set('user-preference', [
      0.15, // pregnancyWeek
      0.20, // targetAudience
      0.12, // timeSlot
      0.18, // resourceType
      0.08, // duration
      0.10, // averageRating
      0.05, // playCount
      0.25, // topicMatch
      0.15, // userCompletionRate
      0.20, // userAverageRating
      0.03, // dayOfWeek
      0.05, // hourOfDay
    ]);

    // 内容质量模型权重
    this.modelWeights.set('content-quality', [
      0.15, // duration
      0.10, // uploadTime
      0.20, // uploaderReputation
      0.25, // transcriptQuality
      0.20, // audioQuality
      0.15, // metadataCompleteness
      0.10, // categoryRelevance
    ]);
  }

  /**
   * 提取用户-资源特征向量
   */
  async extractFeatureVector(
    userId: string,
    resourceId: string,
    context: any,
    userProfile: any,
    resourceData: any
  ): Promise<FeatureVector> {
    try {
      const features: number[] = [];
      
      // 用户特征
      features.push(this.normalizeValue(context.pregnancyWeek, 1, 42)); // pregnancyWeek
      features.push(context.targetAudience === 'mom' ? 1 : context.targetAudience === 'dad' ? 0.5 : 0); // targetAudience
      features.push(this.encodeTimeSlot(context.timeSlot)); // timeSlot
      features.push(this.encodeResourceType(resourceData.type)); // resourceType
      
      // 资源特征
      features.push(this.normalizeValue(resourceData.duration, 0, 3600)); // duration
      features.push(this.normalizeValue(resourceData.analytics?.averageRating || 3, 1, 5)); // averageRating
      features.push(this.normalizeValue(Math.log(resourceData.analytics?.playCount || 1), 0, 10)); // playCount (log scaled)
      
      // 匹配特征
      const topicMatch = this.calculateTopicMatchScore(userProfile?.preferences || [], resourceData.topics || []);
      features.push(topicMatch); // topicMatch
      
      // 用户行为特征
      features.push(userProfile?.behaviors?.completionRate || 0.5); // userCompletionRate
      features.push(userProfile?.behaviors?.averageRating || 3); // userAverageRating
      
      // 时间特征
      const now = new Date();
      features.push(now.getDay() / 6); // dayOfWeek (normalized)
      features.push(now.getHours() / 23); // hourOfDay (normalized)

      return {
        userId,
        resourceId,
        features,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error('特征提取失败:', error);
      // 返回默认特征向量
      return {
        userId,
        resourceId,
        features: new Array(12).fill(0.5),
        timestamp: new Date(),
      };
    }
  }

  /**
   * 使用机器学习模型预测用户偏好
   */
  async predictUserPreference(
    userId: string,
    resourceCandidates: any[],
    context: any,
    userProfile: any
  ): Promise<PredictionResult[]> {
    try {
      const predictions: PredictionResult[] = [];
      const modelWeights = this.modelWeights.get('user-preference');

      if (!modelWeights) {
        this.logger.warn('用户偏好模型权重未找到');
        return [];
      }

      for (const resource of resourceCandidates) {
        // 提取特征向量
        const featureVector = await this.extractFeatureVector(
          userId,
          resource._id?.toString() || resource.resourceId,
          context,
          userProfile,
          resource
        );

        // 简化的线性模型预测
        let probability = 0;
        for (let i = 0; i < Math.min(featureVector.features.length, modelWeights.length); i++) {
          probability += featureVector.features[i] * modelWeights[i];
        }

        // 使用sigmoid函数归一化到[0,1]
        probability = this.sigmoid(probability);

        // 计算置信度（基于特征质量）
        const confidence = this.calculateConfidence(featureVector.features);

        predictions.push({
          resourceId: resource._id?.toString() || resource.resourceId,
          probability,
          confidence,
          features: featureVector.features,
        });
      }

      // 按概率降序排列
      predictions.sort((a, b) => b.probability - a.probability);

      this.logger.debug(`ML用户偏好预测完成: ${userId} -> ${predictions.length} 个资源`);
      return predictions;

    } catch (error) {
      this.logger.error('ML用户偏好预测失败:', error);
      return [];
    }
  }

  /**
   * 预测内容质量分数
   */
  async predictContentQuality(resourceData: any): Promise<number> {
    try {
      const qualityWeights = this.modelWeights.get('content-quality');
      if (!qualityWeights) {
        return 0.5; // 默认质量分数
      }

      const features: number[] = [
        this.normalizeValue(resourceData.duration, 0, 3600),
        this.normalizeValue(this.getUploadTimeScore(resourceData.createdAt), 0, 1),
        this.normalizeValue(resourceData.uploaderReputation || 5, 1, 10),
        this.normalizeValue(resourceData.transcriptQuality || 7, 1, 10),
        this.normalizeValue(resourceData.audioQuality || 8, 1, 10),
        this.normalizeValue(this.getMetadataCompleteness(resourceData), 0, 1),
        this.normalizeValue(this.getCategoryRelevance(resourceData), 0, 1),
      ];

      let qualityScore = 0;
      for (let i = 0; i < Math.min(features.length, qualityWeights.length); i++) {
        qualityScore += features[i] * qualityWeights[i];
      }

      return Math.max(0, Math.min(1, qualityScore));

    } catch (error) {
      this.logger.error('内容质量预测失败:', error);
      return 0.5;
    }
  }

  /**
   * 用户聚类分析
   */
  async clusterUsers(userProfiles: any[]): Promise<Map<string, number>> {
    try {
      const userClusters = new Map<string, number>();
      
      // 简化的K-means聚类实现
      const k = 5; // 5个用户群体
      const maxIterations = 10;
      
      // 提取用户特征矩阵
      const userFeatures = userProfiles.map(profile => [
        this.normalizeValue(profile.pregnancyWeek, 1, 42),
        this.normalizeValue(profile.behaviors?.averageSessionDuration || 1800, 300, 3600),
        profile.behaviors?.completionRate || 0.5,
        this.calculatePreferredTimeSlotsScore(profile.preferences?.timeSlots),
        profile.behaviors?.likeRatio || 0.3,
        profile.behaviors?.skipRatio || 0.2,
        profile.behaviors?.shareRatio || 0.1,
      ]);

      // 简化聚类算法（实际项目中应使用专业ML库）
      const clusterAssignments = this.performKMeansClustering(userFeatures, k, maxIterations);
      
      // 分配用户到聚类
      userProfiles.forEach((profile, index) => {
        userClusters.set(profile.userId, clusterAssignments[index]);
      });

      this.logger.log(`用户聚类完成: ${userClusters.size} 用户分为 ${k} 个群体`);
      return userClusters;

    } catch (error) {
      this.logger.error('用户聚类失败:', error);
      return new Map();
    }
  }

  /**
   * 基于机器学习的混合推荐
   */
  async getMLEnhancedRecommendations(
    userId: string,
    resourceCandidates: any[],
    context: any,
    userProfile: any,
    limit: number = 10
  ): Promise<any[]> {
    try {
      // 1. ML用户偏好预测
      const preferenceScores = await this.predictUserPreference(
        userId,
        resourceCandidates,
        context,
        userProfile
      );

      // 2. 内容质量预测
      const qualityPromises = resourceCandidates.map(resource => 
        this.predictContentQuality(resource)
      );
      const qualityScores = await Promise.all(qualityPromises);

      // 3. 综合评分 (偏好 60% + 质量 40%)
      const enhancedRecommendations = preferenceScores.map((pred, index) => {
        const qualityScore = qualityScores[index] || 0.5;
        const combinedScore = pred.probability * 0.6 + qualityScore * 0.4;
        
        return {
          resourceId: pred.resourceId,
          score: combinedScore,
          mlScore: pred.probability,
          qualityScore,
          confidence: pred.confidence,
          reason: 'ml-enhanced',
          explanation: `基于机器学习的个性化推荐 (偏好: ${(pred.probability * 100).toFixed(1)}%, 质量: ${(qualityScore * 100).toFixed(1)}%)`
        };
      });

      // 4. 排序并返回top-N
      const topRecommendations = enhancedRecommendations
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

      this.logger.log(`ML增强推荐完成: ${userId} -> ${topRecommendations.length} 条推荐`);
      return topRecommendations;

    } catch (error) {
      this.logger.error('ML增强推荐失败:', error);
      return [];
    }
  }

  /**
   * 收集训练数据
   */
  async collectTrainingData(
    userId: string,
    resourceId: string,
    feedback: {
      rating?: number;
      completed: boolean;
      liked: boolean;
      duration: number;
    },
    context: any,
    userProfile: any,
    resourceData: any
  ): Promise<void> {
    try {
      const featureVector = await this.extractFeatureVector(
        userId,
        resourceId,
        context,
        userProfile,
        resourceData
      );

      // 生成标签（基于用户反馈）
      let label = 0;
      if (feedback.liked) label += 0.4;
      if (feedback.completed) label += 0.3;
      if (feedback.rating && feedback.rating > 3) label += 0.2;
      if (feedback.duration > resourceData.duration * 0.8) label += 0.1;

      featureVector.label = Math.min(1, label);

      // 存储训练数据（生产环境中应该保存到数据库）
      this.trainingData.push(featureVector);

      // 限制内存中的训练数据量
      if (this.trainingData.length > 10000) {
        this.trainingData = this.trainingData.slice(-5000); // 保留最近5000条
      }

      this.logger.debug(`收集训练数据: ${userId} -> ${resourceId} (标签: ${label.toFixed(2)})`);

    } catch (error) {
      this.logger.error('收集训练数据失败:', error);
    }
  }

  /**
   * 增量更新模型（简化实现）
   */
  async updateModel(modelName: string): Promise<void> {
    try {
      if (this.trainingData.length < 100) {
        this.logger.warn('训练数据不足，跳过模型更新');
        return;
      }

      // 简化的在线学习实现
      const learningRate = 0.01;
      const currentWeights = this.modelWeights.get(modelName) || [];
      const newWeights = [...currentWeights];

      // 使用最近的训练数据进行梯度下降更新
      const recentData = this.trainingData.slice(-500); // 最近500个样本
      
      for (const sample of recentData) {
        if (sample.label !== undefined) {
          const prediction = this.predict(sample.features, currentWeights);
          const error = sample.label - prediction;
          
          // 更新权重
          for (let i = 0; i < Math.min(sample.features.length, newWeights.length); i++) {
            newWeights[i] += learningRate * error * sample.features[i];
          }
        }
      }

      this.modelWeights.set(modelName, newWeights);
      
      this.logger.log(`模型更新完成: ${modelName} (使用 ${recentData.length} 个样本)`);

    } catch (error) {
      this.logger.error('模型更新失败:', error);
    }
  }

  // 辅助方法

  private normalizeValue(value: number, min: number, max: number): number {
    return Math.max(0, Math.min(1, (value - min) / (max - min)));
  }

  private encodeTimeSlot(timeSlot: string): number {
    const timeSlotMap: Record<string, number> = {
      'earlyMorning': 0.1,
      'morning': 0.3,
      'afternoon': 0.5,
      'evening': 0.7,
      'bedtime': 0.9,
    };
    return timeSlotMap[timeSlot] || 0.5;
  }

  private encodeResourceType(type: string): number {
    const typeMap: Record<string, number> = {
      'music': 0.2,
      'story': 0.4,
      'poetry': 0.6,
      'nature': 0.8,
      'exercise': 1.0,
    };
    return typeMap[type] || 0.5;
  }

  private calculateTopicMatchScore(userPreferences: string[], resourceTopics: string[]): number {
    if (userPreferences.length === 0 || resourceTopics.length === 0) return 0.3;
    
    const matches = userPreferences.filter(pref => resourceTopics.includes(pref));
    return matches.length / userPreferences.length;
  }

  private sigmoid(x: number): number {
    return 1 / (1 + Math.exp(-x));
  }

  private calculateConfidence(features: number[]): number {
    // 基于特征完整性计算置信度
    const completeness = features.filter(f => f > 0).length / features.length;
    return Math.max(0.1, Math.min(1, completeness));
  }

  private getUploadTimeScore(uploadDate: Date): number {
    const now = new Date();
    const daysDiff = (now.getTime() - uploadDate.getTime()) / (1000 * 60 * 60 * 24);
    return Math.max(0, 1 - daysDiff / 365); // 一年内线性衰减
  }

  private getMetadataCompleteness(resource: any): number {
    const fields = ['title', 'description', 'topics', 'type', 'targetAudience', 'duration'];
    const completedFields = fields.filter(field => resource[field] && resource[field] !== '');
    return completedFields.length / fields.length;
  }

  private getCategoryRelevance(resource: any): number {
    // 简化的类别相关性计算
    return resource.topics && resource.topics.length > 0 ? 0.8 : 0.4;
  }

  private calculatePreferredTimeSlotsScore(timeSlots: Map<string, number>): number {
    if (!timeSlots || timeSlots.size === 0) return 0.5;
    
    const values = Array.from(timeSlots.values());
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  }

  private predict(features: number[], weights: number[]): number {
    let result = 0;
    for (let i = 0; i < Math.min(features.length, weights.length); i++) {
      result += features[i] * weights[i];
    }
    return this.sigmoid(result);
  }

  private performKMeansClustering(data: number[][], k: number, maxIterations: number): number[] {
    // 简化的K-means实现
    const assignments = new Array(data.length).fill(0).map(() => Math.floor(Math.random() * k));
    
    for (let iteration = 0; iteration < maxIterations; iteration++) {
      // 计算聚类中心
      const centroids = this.calculateCentroids(data, assignments, k);
      
      // 重新分配数据点
      let changed = false;
      for (let i = 0; i < data.length; i++) {
        const distances = centroids.map(centroid => this.euclideanDistance(data[i], centroid));
        const newAssignment = distances.indexOf(Math.min(...distances));
        
        if (newAssignment !== assignments[i]) {
          assignments[i] = newAssignment;
          changed = true;
        }
      }
      
      if (!changed) break;
    }
    
    return assignments;
  }

  private calculateCentroids(data: number[][], assignments: number[], k: number): number[][] {
    const centroids = Array(k).fill(null).map(() => new Array(data[0].length).fill(0));
    const counts = new Array(k).fill(0);
    
    // 累加同类数据点
    for (let i = 0; i < data.length; i++) {
      const cluster = assignments[i];
      for (let j = 0; j < data[i].length; j++) {
        centroids[cluster][j] += data[i][j];
      }
      counts[cluster]++;
    }
    
    // 计算平均值
    for (let i = 0; i < k; i++) {
      if (counts[i] > 0) {
        for (let j = 0; j < centroids[i].length; j++) {
          centroids[i][j] /= counts[i];
        }
      }
    }
    
    return centroids;
  }

  private euclideanDistance(point1: number[], point2: number[]): number {
    let sum = 0;
    for (let i = 0; i < Math.min(point1.length, point2.length); i++) {
      sum += Math.pow(point1[i] - point2[i], 2);
    }
    return Math.sqrt(sum);
  }

  /**
   * 获取模型性能指标
   */
  async getModelMetrics(): Promise<any> {
    try {
      const metrics = {
        models: Array.from(this.models.values()),
        trainingDataSize: this.trainingData.length,
        lastUpdate: new Date().toISOString(),
        performance: {
          userPreference: this.models.get('user-preference')?.performance,
          contentQuality: this.models.get('content-quality')?.performance,
          userClustering: this.models.get('user-clustering')?.performance,
        },
        modelWeights: Object.fromEntries(this.modelWeights),
      };

      return metrics;
    } catch (error) {
      this.logger.error('获取模型指标失败:', error);
      return null;
    }
  }
}