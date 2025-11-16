import { Injectable } from '@nestjs/common';

@Injectable()
export class MockDataService {
  // 模拟用户数据
  private mockUsers = [
    {
      _id: '674123456789abcdef012345',
      openid: 'mock_user_001',
      nickname: '测试用户1',
      pregnancyWeek: 24,
      targetAudience: 'mom',
      language: 'zh'
    }
  ];

  // 模拟资源数据
  private mockResources = [
    {
      _id: '674123456789abcdef012001',
      title: '莫扎特胎教音乐',
      type: 'music',
      targetAudience: 'mom',
      language: 'zh',
      duration: 1800,
      recommendedTime: 'morning',
      weekRange: { min: 20, max: 30 },
      status: 'approved',
      analytics: { playCount: 150, likeCount: 45, skipCount: 5 }
    },
    {
      _id: '674123456789abcdef012002',
      title: '经典胎教故事',
      type: 'story',
      targetAudience: 'both',
      language: 'zh',
      duration: 1200,
      recommendedTime: 'evening',
      weekRange: { min: 16, max: 40 },
      status: 'approved',
      analytics: { playCount: 200, likeCount: 60, skipCount: 8 }
    },
    {
      _id: '674123456789abcdef012003',
      title: '英语胎教儿歌',
      type: 'music',
      targetAudience: 'mom',
      language: 'en',
      duration: 900,
      recommendedTime: 'afternoon',
      weekRange: { min: 20, max: 35 },
      status: 'approved',
      analytics: { playCount: 120, likeCount: 38, skipCount: 3 }
    },
    {
      _id: '674123456789abcdef012004',
      title: '自然声音放松',
      type: 'nature',
      targetAudience: 'mom',
      language: 'zh',
      duration: 2400,
      recommendedTime: 'bedtime',
      weekRange: { min: 12, max: 40 },
      status: 'approved',
      analytics: { playCount: 300, likeCount: 85, skipCount: 12 }
    },
    {
      _id: '674123456789abcdef012005',
      title: '孕期瑜伽指导',
      type: 'exercise',
      targetAudience: 'mom',
      language: 'zh',
      duration: 1500,
      recommendedTime: 'morning',
      weekRange: { min: 16, max: 36 },
      status: 'approved',
      analytics: { playCount: 180, likeCount: 52, skipCount: 7 }
    }
  ];

  // 模拟计划数据
  private mockPlans = [
    {
      _id: '674123456789abcdef013001',
      userId: 'mock_user_001',
      planDate: '2025-11-15',
      dailySchedule: {
        morning: {
          timeSlot: 'morning',
          resourceIds: ['674123456789abcdef012001', '674123456789abcdef012005'],
          totalDuration: 3300,
          theme: 'music_exercise'
        },
        afternoon: {
          timeSlot: 'afternoon',
          resourceIds: ['674123456789abcdef012003'],
          totalDuration: 900,
          theme: 'education'
        },
        evening: {
          timeSlot: 'evening',
          resourceIds: ['674123456789abcdef012002'],
          totalDuration: 1200,
          theme: 'story'
        },
        bedtime: {
          timeSlot: 'bedtime',
          resourceIds: ['674123456789abcdef012004'],
          totalDuration: 2400,
          theme: 'relaxation'
        }
      },
      completion: {
        isCompleted: true,
        completedSessions: 4,
        completedDuration: 7800,
        completionRate: 100,
        feedback: {
          rating: 5,
          likedResources: ['674123456789abcdef012001', '674123456789abcdef012004'],
          dislikedResources: [],
          comment: '非常喜欢这个计划'
        }
      }
    }
  ];

  // 获取用户数据
  async findUserByOpenid(openid: string) {
    return this.mockUsers.find(user => user.openid === openid);
  }

  // 获取所有资源
  async findAllResources() {
    return this.mockResources;
  }

  // 根据条件获取资源
  async findResourcesByCondition(condition: any) {
    return this.mockResources.filter(resource => {
      if (condition.status && resource.status !== condition.status) return false;
      if (condition.type && resource.type !== condition.type) return false;
      if (condition.targetAudience && resource.targetAudience !== condition.targetAudience) return false;
      return true;
    });
  }

  // 获取用户计划
  async findPlansByUser(userId: string) {
    return this.mockPlans.filter(plan => plan.userId === userId);
  }

  // 获取特定日期的计划
  async findPlanByDate(userId: string, date: string) {
    return this.mockPlans.find(plan => plan.userId === userId && plan.planDate === date);
  }

  // 获取计划统计
  async getPlansStats(userId: string, days: number = 30) {
    const userPlans = this.mockPlans.filter(plan => plan.userId === userId);
    
    return {
      totalPlans: userPlans.length,
      completedPlans: userPlans.filter(p => p.completion?.isCompleted).length,
      totalDuration: userPlans.reduce((sum, p) => sum + (p.completion?.completedDuration || 0), 0),
      averageRating: 4.5,
      preferredTimeSlots: { morning: 5, afternoon: 3, evening: 4, bedtime: 2 },
      preferredThemes: { music: 6, story: 4, nature: 3, exercise: 2 }
    };
  }

  // 模拟用户行为矩阵（用于协同过滤）
  getUserItemMatrix() {
    const matrix = new Map();
    
    // 模拟用户-资源评分矩阵
    matrix.set('mock_user_001', new Map([
      ['674123456789abcdef012001', 5.0], // 莫扎特音乐
      ['674123456789abcdef012002', 4.0], // 胎教故事
      ['674123456789abcdef012003', 3.5], // 英语儿歌
      ['674123456789abcdef012004', 5.0], // 自然声音
      ['674123456789abcdef012005', 4.5], // 孕期瑜伽
    ]));

    // 模拟相似用户
    matrix.set('mock_user_002', new Map([
      ['674123456789abcdef012001', 4.5], // 莫扎特音乐
      ['674123456789abcdef012002', 5.0], // 胎教故事
      ['674123456789abcdef012003', 3.0], // 英语儿歌
      ['674123456789abcdef012004', 4.0], // 自然声音
    ]));

    matrix.set('mock_user_003', new Map([
      ['674123456789abcdef012001', 5.0], // 莫扎特音乐
      ['674123456789abcdef012003', 4.5], // 英语儿歌
      ['674123456789abcdef012004', 3.5], // 自然声音
      ['674123456789abcdef012005', 5.0], // 孕期瑜伽
    ]));

    return matrix;
  }

  // 获取热门资源
  async getTrendingResources(limit: number = 10) {
    return this.mockResources
      .map(resource => ({
        ...resource,
        trendingScore: (resource.analytics.playCount * 0.4 + 
                       resource.analytics.likeCount * 3 + 
                       (100 - resource.analytics.skipCount * 2))
      }))
      .sort((a, b) => b.trendingScore - a.trendingScore)
      .slice(0, limit);
  }

  // 创建用户
  async createUser(userData: any) {
    const newUser = {
      _id: `mock_${Date.now()}`,
      ...userData
    };
    this.mockUsers.push(newUser);
    return newUser;
  }

  // 记录用户行为（更新模拟数据）
  async recordUserBehavior(behavior: any) {
    // 在实际应用中这里会更新数据库
    // 模拟环境中我们只是记录日志
    console.log(`记录用户行为: ${behavior.userId} -> ${behavior.resourceId} (${behavior.action})`);
    return true;
  }
}