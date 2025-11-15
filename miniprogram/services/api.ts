/**
 * API 服务
 * 封装所有后端 API 接口
 */

import { get, post, put, del } from '../utils/request';

/**
 * 用户相关接口
 */
export const userAPI = {
  /**
   * 微信登录
   */
  login(code: string): Promise<any> {
    return post('/api/auth/login', { code });
  },

  /**
   * 获取用户信息
   */
  getUserInfo(): Promise<any> {
    return get('/api/user/info');
  },

  /**
   * 更新用户信息
   */
  updateUserInfo(data: any): Promise<any> {
    return put('/api/user/info', data);
  },

  /**
   * 更新孕期信息
   */
  updatePregnancyInfo(data: { dueDate: string; mode: string }): Promise<any> {
    return put('/api/user/pregnancy', data);
  }
};

/**
 * 每日计划相关接口
 */
export const planAPI = {
  /**
   * 获取今日计划
   */
  getTodayPlan(): Promise<any> {
    return get('/api/plan/today');
  },

  /**
   * 获取指定日期的计划
   */
  getPlanByDate(date: string): Promise<any> {
    return get('/api/plan/date', { date });
  },

  /**
   * 换一换（重新推荐）
   */
  refreshPlan(sessionId: string): Promise<any> {
    return post('/api/plan/refresh', { sessionId });
  }
};

/**
 * 资源相关接口
 */
export const resourceAPI = {
  /**
   * 获取资源详情
   */
  getResourceDetail(resourceId: string): Promise<any> {
    return get(`/api/resource/${resourceId}`);
  },

  /**
   * 获取资源列表
   */
  getResourceList(params: {
    type?: 'music' | 'story';
    language?: 'zh' | 'en' | 'bilingual';
    page?: number;
    pageSize?: number;
  }): Promise<any> {
    return get('/api/resource/list', params);
  },

  /**
   * 搜索资源
   */
  searchResources(keyword: string): Promise<any> {
    return get('/api/resource/search', { keyword });
  }
};

/**
 * 胎教记录相关接口
 */
export const recordAPI = {
  /**
   * 创建胎教记录
   */
  createRecord(data: {
    resourceId: string;
    duration: number;
    completedAt: string;
  }): Promise<any> {
    return post('/api/record/create', data);
  },

  /**
   * 提交反馈
   */
  submitFeedback(data: {
    resourceId: string;
    feedbackType: 'like' | 'normal' | 'skip';
  }): Promise<any> {
    return post('/api/record/feedback', data);
  },

  /**
   * 获取播放历史
   */
  getHistory(params: { page?: number; pageSize?: number }): Promise<any> {
    return get('/api/record/history', params);
  }
};

/**
 * 统计相关接口
 */
export const statsAPI = {
  /**
   * 获取统计数据
   */
  getStats(params: {
    startDate?: string;
    endDate?: string;
  }): Promise<any> {
    return get('/api/stats/summary', params);
  },

  /**
   * 获取周报
   */
  getWeeklyReport(): Promise<any> {
    return get('/api/stats/weekly');
  },

  /**
   * 获取月报
   */
  getMonthlyReport(): Promise<any> {
    return get('/api/stats/monthly');
  }
};

/**
 * 收藏相关接口
 */
export const favoriteAPI = {
  /**
   * 添加收藏
   */
  addFavorite(resourceId: string): Promise<any> {
    return post('/api/favorite/add', { resourceId });
  },

  /**
   * 取消收藏
   */
  removeFavorite(resourceId: string): Promise<any> {
    return del('/api/favorite/remove', { resourceId });
  },

  /**
   * 获取收藏列表
   */
  getFavoriteList(): Promise<any> {
    return get('/api/favorite/list');
  }
};

/**
 * 成就相关接口
 */
export const achievementAPI = {
  /**
   * 获取成就列表
   */
  getAchievements(): Promise<any> {
    return get('/api/achievement/list');
  },

  /**
   * 获取成就详情
   */
  getAchievementDetail(achievementId: string): Promise<any> {
    return get(`/api/achievement/${achievementId}`);
  }
};

/**
 * 提醒相关接口
 */
export const reminderAPI = {
  /**
   * 获取提醒设置
   */
  getReminderSettings(): Promise<any> {
    return get('/api/reminder/settings');
  },

  /**
   * 更新提醒设置
   */
  updateReminderSettings(data: {
    enabled: boolean;
    time: string;
    days: number[];
  }): Promise<any> {
    return put('/api/reminder/settings', data);
  }
};
