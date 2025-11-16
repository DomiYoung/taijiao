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
  ValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PlanService } from './plan.service';
import {
  CreatePlanDto,
  GeneratePlanDto,
  UpdatePlanDto,
  QueryPlansDto,
  CompletePlanDto,
  SharePlanDto,
  AdjustPlanDto,
  PlanStatsDto,
} from './dto/plan.dto';

interface AuthenticatedRequest extends Request {
  user: {
    openid: string;
    pregnancyWeek?: number;
    targetAudience?: string;
  };
}

@Controller('plans')
export class PlanController {
  private readonly logger = new Logger(PlanController.name);

  constructor(private readonly planService: PlanService) {}

  /**
   * 智能生成每日胎教计划
   * POST /api/plans/generate
   */
  @Post('generate')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async generatePlan(@Body() generateDto: GeneratePlanDto, @Request() req: AuthenticatedRequest) {
    try {
      // 确保使用当前用户ID
      generateDto.userId = req.user.openid;

      const plan = await this.planService.generateDailyPlan(generateDto);
      
      this.logger.log(`计划生成成功: ${plan._id} for user ${generateDto.userId}`);
      
      return {
        message: '每日胎教计划生成成功',
        data: plan,
        meta: {
          generationTime: plan.generationMetadata?.executionTime,
          qualityScore: plan.generationMetadata?.qualityScore,
          personalizationLevel: plan.generationMetadata?.personalizationLevel,
        },
      };
    } catch (error) {
      this.logger.error('生成计划失败:', error);
      throw error;
    }
  }

  /**
   * 获取计划列表
   * GET /api/plans
   */
  @Get()
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  async findAll(@Query() queryDto: QueryPlansDto, @Request() req: AuthenticatedRequest) {
    try {
      // 只能查看自己的计划
      queryDto.userId = req.user.openid;

      const result = await this.planService.findAll(queryDto);
      
      return {
        message: '获取计划列表成功',
        data: result.plans,
        meta: {
          total: result.total,
          page: result.page,
          totalPages: result.totalPages,
          limit: queryDto.limit,
        },
      };
    } catch (error) {
      this.logger.error('获取计划列表失败:', error);
      throw error;
    }
  }

  /**
   * 获取指定日期的计划
   * GET /api/plans/by-date/:date
   */
  @Get('by-date/:date')
  @UseGuards(JwtAuthGuard)
  async findPlanByDate(@Param('date') date: string, @Request() req: AuthenticatedRequest) {
    try {
      const userId = req.user.openid;
      const plan = await this.planService.findPlanByDate(userId, date);

      if (!plan) {
        return {
          message: '该日期暂无计划',
          data: null,
        };
      }

      return {
        message: '获取每日计划成功',
        data: plan,
      };
    } catch (error) {
      this.logger.error(`获取日期计划失败: ${date}`, error);
      throw error;
    }
  }

  /**
   * 获取单个计划详情
   * GET /api/plans/:id
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    try {
      const plan = await this.planService.findOne(id);

      // 验证权限：只能查看自己的计划
      if (plan.userId !== req.user.openid) {
        return {
          statusCode: 403,
          message: '无权限查看此计划',
        };
      }

      return {
        message: '获取计划详情成功',
        data: plan,
      };
    } catch (error) {
      this.logger.error(`获取计划详情失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 更新计划
   * PUT /api/plans/:id
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdatePlanDto,
    @Request() req: AuthenticatedRequest
  ) {
    try {
      const existingPlan = await this.planService.findOne(id);
      
      // 验证权限
      if (existingPlan.userId !== req.user.openid) {
        return {
          statusCode: 403,
          message: '无权限修改此计划',
        };
      }

      const plan = await this.planService.update(id, updateDto);
      
      this.logger.log(`计划更新成功: ${id} by ${req.user.openid}`);
      
      return {
        message: '计划更新成功',
        data: plan,
      };
    } catch (error) {
      this.logger.error(`更新计划失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 删除计划
   * DELETE /api/plans/:id
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    try {
      const existingPlan = await this.planService.findOne(id);
      
      // 验证权限
      if (existingPlan.userId !== req.user.openid) {
        return {
          statusCode: 403,
          message: '无权限删除此计划',
        };
      }

      await this.planService.remove(id);
      
      this.logger.log(`计划删除成功: ${id} by ${req.user.openid}`);
    } catch (error) {
      this.logger.error(`删除计划失败: ${id}`, error);
      throw error;
    }
  }

  /**
   * 完成计划/更新执行状态
   * POST /api/plans/:id/complete
   */
  @Post(':id/complete')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async completePlan(
    @Param('id') id: string,
    @Body() completeDto: CompletePlanDto,
    @Request() req: AuthenticatedRequest
  ) {
    try {
      // 设置用户ID和计划ID
      completeDto.planId = id;
      completeDto.userId = req.user.openid;

      const plan = await this.planService.completePlan(completeDto);
      
      this.logger.log(`计划完成状态更新: ${id}, 完成率: ${plan.completion?.completionRate}%`);
      
      return {
        message: '计划执行状态更新成功',
        data: {
          planId: id,
          isCompleted: plan.completion?.isCompleted,
          completionRate: plan.completion?.completionRate,
          completedSessions: plan.completion?.completedSessions,
          completedDuration: plan.completion?.completedDuration,
        },
      };
    } catch (error) {
      this.logger.error('更新计划完成状态失败:', error);
      throw error;
    }
  }

  /**
   * 快速重新生成计划
   * POST /api/plans/:id/regenerate
   */
  @Post(':id/regenerate')
  @UseGuards(JwtAuthGuard)
  async regeneratePlan(@Param('id') id: string, @Request() req: AuthenticatedRequest) {
    try {
      const existingPlan = await this.planService.findOne(id);
      
      // 验证权限
      if (existingPlan.userId !== req.user.openid) {
        return {
          statusCode: 403,
          message: '无权限操作此计划',
        };
      }

      // 基于原有计划参数重新生成
      const generateDto: GeneratePlanDto = {
        userId: existingPlan.userId,
        planDate: existingPlan.planDate.toISOString().split('T')[0],
        pregnancyWeek: existingPlan.pregnancyWeek,
        targetAudience: existingPlan.targetAudience,
        language: existingPlan.language,
        userPreferences: existingPlan.userPreferences,
        algorithm: 'smart_v1',
      };

      // 先删除原计划，然后生成新计划
      await this.planService.remove(id);
      const newPlan = await this.planService.generateDailyPlan(generateDto);
      
      this.logger.log(`计划重新生成成功: ${id} -> ${newPlan._id}`);
      
      return {
        message: '计划重新生成成功',
        data: newPlan,
        meta: {
          oldPlanId: id,
          newPlanId: newPlan._id,
          generationTime: newPlan.generationMetadata?.executionTime,
        },
      };
    } catch (error) {
      this.logger.error('重新生成计划失败:', error);
      throw error;
    }
  }

  /**
   * 获取用户统计数据
   * GET /api/plans/stats/user
   */
  @Get('stats/user')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ transform: true }))
  async getUserStats(@Query() statsDto: PlanStatsDto, @Request() req: AuthenticatedRequest) {
    try {
      const userId = req.user.openid;
      const stats = await this.planService.getUserStats(userId, statsDto.period);

      return {
        message: '获取用户统计数据成功',
        data: stats,
        meta: {
          userId,
          period: statsDto.period,
          generatedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      this.logger.error('获取用户统计失败:', error);
      throw error;
    }
  }

  /**
   * 获取今日计划推荐
   * GET /api/plans/today/recommendation
   */
  @Get('today/recommendation')
  @UseGuards(JwtAuthGuard)
  async getTodayRecommendation(@Request() req: AuthenticatedRequest) {
    try {
      const userId = req.user.openid;
      const today = new Date().toISOString().split('T')[0];

      // 检查今日是否已有计划
      let todayPlan = await this.planService.findPlanByDate(userId, today);

      if (!todayPlan) {
        // 如果没有今日计划，提供快速生成建议
        return {
          message: '今日暂无计划',
          data: null,
          recommendation: {
            hasExistingPlan: false,
            suggestGenerate: true,
            quickGenerateParams: {
              planDate: today,
              // 这里可以基于用户历史数据提供智能参数建议
            },
          },
        };
      }

      // 如果有计划，提供执行建议
      return {
        message: '获取今日计划成功',
        data: todayPlan,
        recommendation: {
          hasExistingPlan: true,
          suggestGenerate: false,
          nextSession: this.getNextSessionRecommendation(todayPlan),
          executionTips: this.getExecutionTips(todayPlan),
        },
      };

    } catch (error) {
      this.logger.error('获取今日推荐失败:', error);
      throw error;
    }
  }

  /**
   * 获取本周计划概览
   * GET /api/plans/week/overview
   */
  @Get('week/overview')
  @UseGuards(JwtAuthGuard)
  async getWeekOverview(@Query('startDate') startDate: string, @Request() req: AuthenticatedRequest) {
    try {
      const userId = req.user.openid;
      
      // 如果没有提供起始日期，使用本周一
      let weekStart = startDate ? new Date(startDate) : new Date();
      if (!startDate) {
        const dayOfWeek = weekStart.getDay();
        const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        weekStart.setDate(weekStart.getDate() - daysToMonday);
      }

      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      const queryDto: QueryPlansDto = {
        userId,
        startDate: weekStart.toISOString().split('T')[0],
        endDate: weekEnd.toISOString().split('T')[0],
        limit: 7,
      };

      const result = await this.planService.findAll(queryDto);

      // 生成7天的完整视图
      const weekOverview = [];
      for (let i = 0; i < 7; i++) {
        const currentDate = new Date(weekStart);
        currentDate.setDate(weekStart.getDate() + i);
        const dateStr = currentDate.toISOString().split('T')[0];
        
        const planForDay = result.plans.find(p => 
          p.planDate.toISOString().split('T')[0] === dateStr
        );

        weekOverview.push({
          date: dateStr,
          dayOfWeek: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][currentDate.getDay()],
          hasPlan: !!planForDay,
          plan: planForDay || null,
          status: planForDay?.completion?.isCompleted ? 'completed' : 
                  planForDay ? 'scheduled' : 'empty',
        });
      }

      return {
        message: '获取周计划概览成功',
        data: weekOverview,
        meta: {
          weekStart: weekStart.toISOString().split('T')[0],
          weekEnd: weekEnd.toISOString().split('T')[0],
          totalPlans: result.plans.length,
          completedPlans: result.plans.filter(p => p.completion?.isCompleted).length,
        },
      };

    } catch (error) {
      this.logger.error('获取周计划概览失败:', error);
      throw error;
    }
  }

  /**
   * 批量生成一周计划
   * POST /api/plans/week/generate
   */
  @Post('week/generate')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe())
  async generateWeekPlans(
    @Body() weekGenerateDto: {
      startDate: string;
      pregnancyWeek: number;
      targetAudience: string;
      language: string;
      userPreferences?: string[];
    },
    @Request() req: AuthenticatedRequest
  ) {
    try {
      const userId = req.user.openid;
      const generatedPlans = [];
      const errors = [];

      for (let i = 0; i < 7; i++) {
        const planDate = new Date(weekGenerateDto.startDate);
        planDate.setDate(planDate.getDate() + i);
        const dateStr = planDate.toISOString().split('T')[0];

        try {
          // 检查是否已存在
          const existing = await this.planService.findPlanByDate(userId, dateStr);
          if (existing) {
            this.logger.warn(`跳过已存在的计划: ${dateStr}`);
            continue;
          }

          const generateDto: GeneratePlanDto = {
            userId,
            planDate: dateStr,
            pregnancyWeek: weekGenerateDto.pregnancyWeek,
            targetAudience: weekGenerateDto.targetAudience,
            language: weekGenerateDto.language,
            userPreferences: weekGenerateDto.userPreferences,
            algorithm: 'smart_v1',
          };

          const plan = await this.planService.generateDailyPlan(generateDto);
          generatedPlans.push(plan);

        } catch (error) {
          this.logger.error(`生成日计划失败 ${dateStr}:`, error);
          errors.push({
            date: dateStr,
            error: error.message,
          });
        }
      }

      this.logger.log(`批量生成计划完成: 成功 ${generatedPlans.length} 个，失败 ${errors.length} 个`);

      return {
        message: '批量生成一周计划完成',
        data: {
          generated: generatedPlans,
          errors,
          summary: {
            successCount: generatedPlans.length,
            errorCount: errors.length,
            totalAttempted: 7,
          },
        },
      };

    } catch (error) {
      this.logger.error('批量生成一周计划失败:', error);
      throw error;
    }
  }

  /**
   * 获取下一场会话推荐（私有辅助方法）
   */
  private getNextSessionRecommendation(plan: any): any {
    const now = new Date();
    const currentHour = now.getHours();

    // 根据当前时间推荐合适的时段
    let recommendedTimeSlot = '';
    if (currentHour >= 6 && currentHour < 8) {
      recommendedTimeSlot = 'earlyMorning';
    } else if (currentHour >= 8 && currentHour < 12) {
      recommendedTimeSlot = 'morning';
    } else if (currentHour >= 12 && currentHour < 18) {
      recommendedTimeSlot = 'afternoon';
    } else if (currentHour >= 18 && currentHour < 21) {
      recommendedTimeSlot = 'evening';
    } else {
      recommendedTimeSlot = 'bedtime';
    }

    const slotData = plan.dailySchedule?.[recommendedTimeSlot];
    if (!slotData) {
      return {
        timeSlot: recommendedTimeSlot,
        hasContent: false,
        message: '当前时段暂无安排内容',
      };
    }

    return {
      timeSlot: recommendedTimeSlot,
      hasContent: true,
      theme: slotData.theme,
      sessionCount: slotData.resourceIds?.length || 0,
      estimatedDuration: Math.round((slotData.totalDuration || 0) / 60), // 转换为分钟
      message: `当前时段建议进行${slotData.theme}主题的胎教`,
    };
  }

  /**
   * 获取执行建议（私有辅助方法）
   */
  private getExecutionTips(plan: any): string[] {
    const tips = [
      '选择安静舒适的环境进行胎教',
      '保持放松的心情，与宝宝进行心灵交流',
    ];

    const completionRate = plan.completion?.completionRate || 0;
    if (completionRate < 50) {
      tips.push('建议按照计划时间进行，保持规律性');
    }

    if (plan.planSummary?.totalSessions > 3) {
      tips.push('可以分多次完成，避免一次性时间过长');
    }

    return tips;
  }
}