import { Injectable, Logger, NotFoundException, BadRequestException, Inject, forwardRef, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, FilterQuery } from 'mongoose';
import { Plan, PlanDocument } from './schemas/plan.schema';
import { ResourceService } from '../resources/resource.service';
import { CreatePlanDto, GeneratePlanDto, UpdatePlanDto, QueryPlansDto, CompletePlanDto, AdjustPlanDto } from './dto/plan.dto';

@Injectable()
export class PlanService {
  private readonly logger = new Logger(PlanService.name);

  constructor(
    @Optional() @InjectModel(Plan.name) private planModel: Model<PlanDocument>,
    @Inject(forwardRef(() => ResourceService))
    private resourceService: ResourceService,
  ) {
    // 检查数据库连接状态
    if (!this.planModel) {
      this.logger.log('PlanService: 使用Mock数据模式（数据库不可用）');
    }
  }

  /**
   * 智能生成每日胎教计划
   */
  async generateDailyPlan(generateDto: GeneratePlanDto): Promise<PlanDocument> {
    const startTime = Date.now();
    
    try {
      this.logger.log(`开始生成每日计划: 用户 ${generateDto.userId}, 孕周 ${generateDto.pregnancyWeek}`);

      // 1. 检查是否已存在当天计划
      const existingPlan = await this.findPlanByDate(generateDto.userId, generateDto.planDate);
      if (existingPlan) {
        throw new BadRequestException('该日期已存在计划，请选择其他日期或更新现有计划');
      }

      // 2. 分析用户偏好和历史数据
      const userProfile = await this.analyzeUserProfile(generateDto.userId);
      
      // 3. 获取适合的资源池
      const availableResources = await this.getAvailableResources(generateDto);
      
      // 4. 执行计划生成算法
      const dailySchedule = await this.executePlanGenerationAlgorithm(
        generateDto,
        userProfile,
        availableResources
      );

      // 5. 计算计划摘要
      const planSummary = this.calculatePlanSummary(dailySchedule, availableResources);

      // 6. 生成计划质量评分
      const qualityScore = this.calculateQualityScore(dailySchedule, generateDto, userProfile);

      // 7. 创建计划文档
      const plan = new this.planModel({
        userId: generateDto.userId,
        planDate: new Date(generateDto.planDate),
        pregnancyWeek: generateDto.pregnancyWeek,
        pregnancyDay: this.calculatePregnancyDay(generateDto.pregnancyWeek),
        targetAudience: generateDto.targetAudience,
        language: generateDto.language,
        userPreferences: generateDto.userPreferences || [],
        planType: 'ai_generated',
        dailySchedule,
        planSummary,
        completion: {
          isCompleted: false,
          completedSessions: 0,
          completedDuration: 0,
          completionRate: 0,
        },
        generationMetadata: {
          algorithm: generateDto.algorithm || 'smart_v1',
          parameters: generateDto.customParams || {},
          executionTime: Date.now() - startTime,
          dataVersion: '2.0',
          qualityScore,
          personalizationLevel: this.calculatePersonalizationLevel(userProfile),
        },
        isActive: true,
        adjustments: [],
      });

      const savedPlan = await plan.save();
      
      this.logger.log(`每日计划生成成功: ${savedPlan._id}, 耗时: ${Date.now() - startTime}ms`);
      
      return savedPlan;

    } catch (error) {
      this.logger.error('生成每日计划失败:', error);
      throw error;
    }
  }

  /**
   * 核心算法：智能计划生成
   */
  private async executePlanGenerationAlgorithm(
    generateDto: GeneratePlanDto,
    userProfile: any,
    availableResources: any[]
  ): Promise<any> {
    
    // 定义时段和对应的推荐策略
    const timeSlotStrategies = {
      earlyMorning: {
        timeSlot: '06:00-08:00',
        themes: ['awakening', 'energy', 'motivation'],
        preferredTypes: ['nature', 'music'],
        targetDuration: 900, // 15分钟
        sessionCount: 2,
      },
      morning: {
        timeSlot: '08:00-12:00',
        themes: ['activity', 'learning', 'development'],
        preferredTypes: ['english', 'music', 'story'],
        targetDuration: 1800, // 30分钟
        sessionCount: 3,
      },
      afternoon: {
        timeSlot: '12:00-18:00',
        themes: ['relaxation', 'creativity', 'imagination'],
        preferredTypes: ['story', 'music', 'nature'],
        targetDuration: 1200, // 20分钟
        sessionCount: 2,
      },
      evening: {
        timeSlot: '18:00-21:00',
        themes: ['bonding', 'communication', 'interaction'],
        preferredTypes: ['music', 'story'],
        targetDuration: 1500, // 25分钟
        sessionCount: 3,
      },
      bedtime: {
        timeSlot: '21:00-23:00',
        themes: ['sleep', 'calm', 'peaceful'],
        preferredTypes: ['music', 'nature'],
        targetDuration: 600, // 10分钟
        sessionCount: 1,
      },
    };

    const schedule: Record<string, any> = {};

    // 为每个时段生成内容
    for (const [timeSlot, strategy] of Object.entries(timeSlotStrategies)) {
      const slotResources = this.selectResourcesForTimeSlot(
        availableResources,
        strategy,
        generateDto,
        userProfile
      );

      if (slotResources.length > 0) {
        schedule[timeSlot] = {
          timeSlot: strategy.timeSlot,
          resourceIds: slotResources.map(r => r._id),
          totalDuration: slotResources.reduce((sum, r) => sum + r.duration, 0),
          theme: this.selectThemeForTimeSlot(strategy.themes, userProfile),
        };
      }
    }

    return schedule;
  }

  /**
   * 为特定时段选择合适的资源
   */
  private selectResourcesForTimeSlot(
    availableResources: any[],
    strategy: any,
    generateDto: GeneratePlanDto,
    userProfile: any
  ): any[] {
    // 1. 按类型过滤
    let filteredResources = availableResources.filter(resource => 
      strategy.preferredTypes.includes(resource.type)
    );

    // 2. 按推荐时间过滤
    const timeSlotMap: Record<string, string> = {
      earlyMorning: 'early_morning',
      morning: 'morning',
      afternoon: 'afternoon', 
      evening: 'evening',
      bedtime: 'bedtime'
    };
    
    const currentTimeSlot = Object.keys(timeSlotMap).find(key => 
      strategy.timeSlot === timeSlotMap[key]
    );

    if (currentTimeSlot) {
      filteredResources = filteredResources.filter(resource => 
        resource.recommendedTime === timeSlotMap[currentTimeSlot] || 
        resource.recommendedTime === 'anytime'
      );
    }

    // 3. 按用户偏好排序
    filteredResources = this.rankResourcesByUserPreference(filteredResources, userProfile);

    // 4. 多样性控制：避免重复类型
    const selectedResources = [];
    const usedTypes = new Set();
    let totalDuration = 0;

    for (const resource of filteredResources) {
      // 检查时长限制
      if (totalDuration + resource.duration > strategy.targetDuration * 1.5) {
        break;
      }

      // 多样性检查：同类型最多2个
      if (usedTypes.has(resource.type) && 
          selectedResources.filter(r => r.type === resource.type).length >= 2) {
        continue;
      }

      selectedResources.push(resource);
      usedTypes.add(resource.type);
      totalDuration += resource.duration;

      // 达到目标场次
      if (selectedResources.length >= strategy.sessionCount) {
        break;
      }
    }

    return selectedResources;
  }

  /**
   * 根据用户偏好对资源排序
   */
  private rankResourcesByUserPreference(resources: any[], userProfile: any): any[] {
    return resources.sort((a, b) => {
      let scoreA = 0;
      let scoreB = 0;

      // 偏好标签匹配
      const userPrefs = userProfile.preferences || [];
      scoreA += this.calculateTagMatchScore(a.tags, userPrefs);
      scoreB += this.calculateTagMatchScore(b.tags, userPrefs);

      // 历史喜好
      scoreA += userProfile.likedResources?.includes(a._id) ? 10 : 0;
      scoreB += userProfile.likedResources?.includes(b._id) ? 10 : 0;

      // 避免不喜欢的资源
      scoreA -= userProfile.dislikedResources?.includes(a._id) ? 20 : 0;
      scoreB -= userProfile.dislikedResources?.includes(b._id) ? 20 : 0;

      // 质量评分
      scoreA += (a.analytics?.averageRating || 0) * 2;
      scoreB += (b.analytics?.averageRating || 0) * 2;

      // 热度加权
      scoreA += Math.log(Math.max(1, a.analytics?.playCount || 0));
      scoreB += Math.log(Math.max(1, b.analytics?.playCount || 0));

      return scoreB - scoreA;
    });
  }

  /**
   * 计算标签匹配分数
   */
  private calculateTagMatchScore(resourceTags: string[], userPrefs: string[]): number {
    if (!resourceTags || !userPrefs || userPrefs.length === 0) return 0;
    
    const matches = resourceTags.filter(tag => userPrefs.includes(tag));
    return matches.length * 5; // 每个匹配标签5分
  }

  /**
   * 为时段选择主题
   */
  private selectThemeForTimeSlot(themes: string[], userProfile: any): string {
    // 根据用户历史偏好选择主题
    const userThemePrefs = userProfile.themePreferences || {};
    
    return themes.reduce((selected, theme) => {
      const currentScore = userThemePrefs[selected] || 0;
      const themeScore = userThemePrefs[theme] || 0;
      return themeScore > currentScore ? theme : selected;
    }, themes[0]);
  }

  /**
   * 分析用户档案
   */
  private async analyzeUserProfile(userId: string): Promise<any> {
    try {
      // 获取用户历史计划
      const recentPlans = await this.planModel.find({
        userId,
        createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // 30天内
      }).sort({ createdAt: -1 }).limit(10).exec();

      // 分析偏好
      const preferences = [];
      const likedResources = [];
      const dislikedResources = [];
      const themePreferences: Record<string, number> = {};

      for (const plan of recentPlans) {
        if (plan.completion?.feedback) {
          const feedback = plan.completion.feedback;
          if (feedback.likedResources) {
            likedResources.push(...feedback.likedResources);
          }
          if (feedback.dislikedResources) {
            dislikedResources.push(...feedback.dislikedResources);
          }
        }

        // 分析主题偏好
        if (plan.dailySchedule) {
          for (const slot of Object.values(plan.dailySchedule) as any[]) {
            if (slot.theme) {
              themePreferences[slot.theme] = (themePreferences[slot.theme] || 0) + 1;
            }
          }
        }

        if (plan.userPreferences) {
          preferences.push(...plan.userPreferences);
        }
      }

      return {
        preferences: [...new Set(preferences)],
        likedResources: [...new Set(likedResources)],
        dislikedResources: [...new Set(dislikedResources)],
        themePreferences,
        planCount: recentPlans.length,
        avgCompletionRate: recentPlans.reduce((sum, p) => sum + (p.completion?.completionRate || 0), 0) / Math.max(recentPlans.length, 1),
      };

    } catch (error) {
      this.logger.error('分析用户档案失败:', error);
      return {
        preferences: [],
        likedResources: [],
        dislikedResources: [],
        themePreferences: {},
        planCount: 0,
        avgCompletionRate: 0,
      };
    }
  }

  /**
   * 获取可用资源池
   */
  private async getAvailableResources(generateDto: GeneratePlanDto): Promise<any[]> {
    try {
      const resources = await this.resourceService.getRecommendations(
        generateDto.pregnancyWeek,
        generateDto.targetAudience,
        'anytime', // 获取所有时段的资源
        100, // 大资源池
        [] // 不排除任何资源
      );

      // 按语言过滤
      return resources.filter(resource => {
        if (generateDto.language === 'bilingual') {
          return true; // 双语用户接受所有语言
        }
        return resource.language === generateDto.language;
      });

    } catch (error) {
      this.logger.error('获取可用资源失败:', error);
      return [];
    }
  }

  /**
   * 计算计划摘要
   */
  private calculatePlanSummary(dailySchedule: any, availableResources: any[]): any {
    const allResourceIds = [];
    let totalDuration = 0;
    let totalSessions = 0;
    const themes: string[] = [];
    const typeCounts: Record<string, number> = {
      music: 0,
      story: 0,
      english: 0,
      nature: 0,
    };

    // 收集所有资源ID
    for (const slot of Object.values(dailySchedule) as any[]) {
      allResourceIds.push(...slot.resourceIds);
      totalDuration += slot.totalDuration;
      totalSessions += slot.resourceIds.length;
      if (slot.theme && !themes.includes(slot.theme)) {
        themes.push(slot.theme);
      }
    }

    // 统计资源类型
    for (const resourceId of allResourceIds) {
      const resource = availableResources.find(r => r._id.toString() === resourceId);
      if (resource && typeCounts.hasOwnProperty(resource.type)) {
        typeCounts[resource.type]++;
      }
    }

    // 计算平均难度
    const difficulties = allResourceIds.map(id => {
      const resource = availableResources.find(r => r._id.toString() === id);
      return resource?.difficulty || 3;
    });
    const avgDifficulty = difficulties.length > 0 
      ? difficulties.reduce((sum, d) => sum + d, 0) / difficulties.length 
      : 3;

    return {
      totalSessions,
      totalDuration,
      musicCount: typeCounts.music,
      storyCount: typeCounts.story,
      englishCount: typeCounts.english,
      natureCount: typeCounts.nature,
      difficultyLevel: Math.round(avgDifficulty * 10) / 10,
      themes,
    };
  }

  /**
   * 计算计划质量评分
   */
  private calculateQualityScore(dailySchedule: any, generateDto: GeneratePlanDto, userProfile: any): number {
    let score = 0;
    
    // 时段覆盖度 (0-30分)
    const timeSlotCount = Object.keys(dailySchedule).length;
    score += Math.min(30, timeSlotCount * 6);

    // 内容多样性 (0-25分)
    const resourceIds = [];
    for (const slot of Object.values(dailySchedule) as any[]) {
      resourceIds.push(...slot.resourceIds);
    }
    const uniqueResources = new Set(resourceIds).size;
    score += Math.min(25, uniqueResources * 3);

    // 用户偏好匹配度 (0-25分)
    const userPrefs = generateDto.userPreferences || [];
    if (userPrefs.length > 0) {
      // 这里需要资源详情来计算匹配度，简化处理
      score += 20; // 假设较高匹配度
    } else {
      score += 10; // 无偏好时给基础分
    }

    // 算法执行完整性 (0-20分)
    const hasAllRequiredSlots = ['morning', 'afternoon', 'evening'].every(slot => 
      dailySchedule[slot] && dailySchedule[slot].resourceIds.length > 0
    );
    score += hasAllRequiredSlots ? 20 : 10;

    return Math.round(score);
  }

  /**
   * 计算个性化程度
   */
  private calculatePersonalizationLevel(userProfile: any): number {
    let level = 0;
    
    // 历史数据丰富度 (0-40分)
    level += Math.min(40, userProfile.planCount * 4);
    
    // 偏好明确度 (0-30分)
    level += Math.min(30, userProfile.preferences.length * 5);
    
    // 反馈数据 (0-30分)
    const feedbackItems = userProfile.likedResources.length + userProfile.dislikedResources.length;
    level += Math.min(30, feedbackItems * 3);

    return Math.round(level);
  }

  /**
   * 计算孕期天数
   */
  private calculatePregnancyDay(week: number): number {
    // 简化处理：返回周内第几天 (1-7)
    return ((week - 1) % 7) + 1;
  }

  /**
   * 查找指定日期的计划
   */
  async findPlanByDate(userId: string, planDate: string): Promise<PlanDocument | null> {
    try {
      const startOfDay = new Date(planDate);
      startOfDay.setHours(0, 0, 0, 0);
      
      const endOfDay = new Date(planDate);
      endOfDay.setHours(23, 59, 59, 999);

      return await this.planModel.findOne({
        userId,
        planDate: {
          $gte: startOfDay,
          $lte: endOfDay,
        },
        isActive: true,
      }).exec();

    } catch (error) {
      this.logger.error('查找计划失败:', error);
      return null;
    }
  }

  /**
   * 获取计划列表
   */
  async findAll(queryDto: QueryPlansDto): Promise<{
    plans: PlanDocument[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      const filter: FilterQuery<PlanDocument> = {};

      if (queryDto.userId) filter.userId = queryDto.userId;
      if (queryDto.pregnancyWeek) filter.pregnancyWeek = queryDto.pregnancyWeek;
      if (queryDto.targetAudience) filter.targetAudience = queryDto.targetAudience;
      if (queryDto.planType) filter.planType = queryDto.planType;
      if (queryDto.isActive !== undefined) filter.isActive = queryDto.isActive;

      // 完成状态过滤
      if (queryDto.isCompleted !== undefined) {
        filter['completion.isCompleted'] = queryDto.isCompleted;
      }

      // 日期范围过滤
      if (queryDto.startDate || queryDto.endDate) {
        filter.planDate = {};
        if (queryDto.startDate) {
          filter.planDate['$gte'] = new Date(queryDto.startDate);
        }
        if (queryDto.endDate) {
          filter.planDate['$lte'] = new Date(queryDto.endDate);
        }
      }

      // 排序
      const sortOptions: any = {};
      switch (queryDto.sortBy) {
        case 'planDate':
          sortOptions.planDate = queryDto.sortOrder === 'desc' ? -1 : 1;
          break;
        case 'completionRate':
          sortOptions['completion.completionRate'] = queryDto.sortOrder === 'desc' ? -1 : 1;
          break;
        case 'totalDuration':
          sortOptions['planSummary.totalDuration'] = queryDto.sortOrder === 'desc' ? -1 : 1;
          break;
        default:
          sortOptions.createdAt = queryDto.sortOrder === 'desc' ? -1 : 1;
      }

      // 分页
      const page = queryDto.page || 1;
      const limit = queryDto.limit || 10;
      const skip = (page - 1) * limit;

      const [plans, total] = await Promise.all([
        this.planModel
          .find(filter)
          .sort(sortOptions)
          .skip(skip)
          .limit(limit)
          .exec(),
        this.planModel.countDocuments(filter).exec(),
      ]);

      const totalPages = Math.ceil(total / limit);

      this.logger.log(`查询计划: ${plans.length}/${total} 条记录`);

      return {
        plans,
        total,
        page: page,
        totalPages,
      };

    } catch (error) {
      this.logger.error('查询计划列表失败:', error);
      throw error;
    }
  }

  /**
   * 获取单个计划详情
   */
  async findOne(id: string): Promise<PlanDocument> {
    try {
      const plan = await this.planModel.findById(id).exec();
      if (!plan) {
        throw new NotFoundException(`计划不存在: ${id}`);
      }
      return plan;
    } catch (error) {
      this.logger.error(`获取计划详情失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 更新计划
   */
  async update(id: string, updateDto: UpdatePlanDto): Promise<PlanDocument> {
    try {
      const plan = await this.planModel
        .findByIdAndUpdate(id, updateDto, { new: true })
        .exec();

      if (!plan) {
        throw new NotFoundException(`计划不存在: ${id}`);
      }

      this.logger.log(`计划更新成功: ${id}`);
      return plan;
    } catch (error) {
      this.logger.error(`更新计划失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 删除计划（软删除）
   */
  async remove(id: string): Promise<void> {
    try {
      const plan = await this.planModel.findByIdAndUpdate(
        id,
        { isActive: false },
        { new: true }
      ).exec();

      if (!plan) {
        throw new NotFoundException(`计划不存在: ${id}`);
      }

      this.logger.log(`计划删除成功: ${id}`);
    } catch (error) {
      this.logger.error(`删除计划失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 完成计划
   */
  async completePlan(completeDto: CompletePlanDto): Promise<PlanDocument> {
    try {
      const plan = await this.planModel.findById(completeDto.planId).exec();
      if (!plan) {
        throw new NotFoundException(`计划不存在: ${completeDto.planId}`);
      }

      if (plan.userId !== completeDto.userId) {
        throw new BadRequestException('无权限操作此计划');
      }

      // 计算完成率
      const totalSessions = plan.planSummary?.totalSessions || 1;
      const completionRate = Math.round((completeDto.completedSessions / totalSessions) * 100);

      const updateData: Record<string, any> = {
        'completion.isCompleted': completionRate >= 80, // 80%以上算完成
        'completion.completedSessions': completeDto.completedSessions,
        'completion.completedDuration': completeDto.completedDuration,
        'completion.completionRate': completionRate,
      };

      if (completeDto.feedback) {
        updateData['completion.feedback'] = completeDto.feedback;
      }

      const updatedPlan = await this.planModel
        .findByIdAndUpdate(completeDto.planId, updateData, { new: true })
        .exec();

      if (!updatedPlan) {
        throw new Error('计划更新失败');
      }

      this.logger.log(`计划完成记录更新: ${completeDto.planId}, 完成率: ${completionRate}%`);
      return updatedPlan;

    } catch (error) {
      this.logger.error('更新计划完成状态失败:', error);
      throw error;
    }
  }

  /**
   * 获取用户统计数据
   */
  async getUserStats(userId: string, period: string = 'month'): Promise<any> {
    try {
      // 计算时间范围
      const now = new Date();
      const periodMap: Record<string, number> = {
        week: 7,
        month: 30,
        quarter: 90,
        year: 365,
      };
      const days = periodMap[period] || 30;
      const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

      const plans = await this.planModel.find({
        userId,
        planDate: { $gte: startDate },
        isActive: true,
      }).exec();

      const stats = {
        totalPlans: plans.length,
        completedPlans: plans.filter(p => p.completion?.isCompleted).length,
        avgCompletionRate: 0,
        totalDuration: 0,
        avgQualityScore: 0,
        preferredTimeSlots: {} as Record<string, number>,
        preferredThemes: {} as Record<string, number>,
        typeDistribution: {
          music: 0,
          story: 0,
          english: 0,
          nature: 0,
        },
      };

      if (plans.length > 0) {
        stats.avgCompletionRate = Math.round(
          plans.reduce((sum, p) => sum + (p.completion?.completionRate || 0), 0) / plans.length
        );

        stats.totalDuration = plans.reduce((sum, p) => sum + (p.planSummary?.totalDuration || 0), 0);

        stats.avgQualityScore = Math.round(
          plans.reduce((sum, p) => sum + (p.generationMetadata?.qualityScore || 0), 0) / plans.length
        );

        // 分析偏好时段和主题
        for (const plan of plans) {
          if (plan.dailySchedule) {
            for (const [timeSlot, slotData] of Object.entries(plan.dailySchedule) as any[]) {
              stats.preferredTimeSlots[timeSlot] = (stats.preferredTimeSlots[timeSlot] || 0) + 1;
              if (slotData.theme) {
                stats.preferredThemes[slotData.theme] = (stats.preferredThemes[slotData.theme] || 0) + 1;
              }
            }
          }

          if (plan.planSummary) {
            stats.typeDistribution.music += plan.planSummary.musicCount || 0;
            stats.typeDistribution.story += plan.planSummary.storyCount || 0;
            stats.typeDistribution.english += plan.planSummary.englishCount || 0;
            stats.typeDistribution.nature += plan.planSummary.natureCount || 0;
          }
        }
      }

      return stats;

    } catch (error) {
      this.logger.error('获取用户统计失败:', error);
      throw error;
    }
  }
}