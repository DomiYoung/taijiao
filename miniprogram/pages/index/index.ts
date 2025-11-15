// 首页 Page
interface IIndexPageData {
  userInfo: {
    avatarUrl: string;
    nickName: string;
  };
  currentWeek: number;
  currentDay: number;
  todayPlan: {
    id: string;
    scheduledTime: string;
    contentType: string;
    title: string;
    duration: number;
    resourceId: string;
  };
  completionRate: number;
  completedCount: number;
  totalCount: number;
  otherSessions: Array<{
    id: string;
    scheduledTime: string;
    title: string;
    completed: boolean;
  }>;
}

Page({
  /**
   * 页面的初始数据
   */
  data: {
    userInfo: {
      avatarUrl: '',
      nickName: ''
    },
    currentWeek: 24,
    currentDay: 3,
    todayPlan: {
      id: '1',
      scheduledTime: '晚上8:00',
      contentType: '中文故事',
      title: '小蝌蚪找妈妈',
      duration: 15,
      resourceId: 'res_001'
    },
    completionRate: 50,
    completedCount: 2,
    totalCount: 4,
    otherSessions: [
      {
        id: '2',
        scheduledTime: '上午10:00',
        title: '莫扎特钢琴曲',
        completed: true
      },
      {
        id: '3',
        scheduledTime: '下午3:00',
        title: 'Twinkle Twinkle Little Star',
        completed: false
      },
      {
        id: '4',
        scheduledTime: '睡前9:30',
        title: '海浪声',
        completed: false
      }
    ]
  } as IIndexPageData,

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad() {
    console.log('首页加载');
    
    // 检查是否完成了引导流程
    this.checkOnboardingStatus();
    
    this.loadUserInfo();
    this.loadTodayPlan();
  },

  /**
   * 检查引导完成状态
   */
  checkOnboardingStatus() {
    const onboardingCompleted = wx.getStorageSync('onboarding_completed');
    if (!onboardingCompleted) {
      // 如果用户没有完成引导，跳转到引导页面
      console.log('用户未完成引导，跳转到引导页面');
      wx.reLaunch({
        url: '/pages/onboarding/onboarding'
      });
      return false;
    }
    console.log('用户已完成引导');
    return true;
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    console.log('首页显示');
    // 刷新数据
    this.loadTodayPlan();
  },

  /**
   * 加载用户信息
   */
  loadUserInfo() {
    // TODO: 从服务器获取用户信息
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      this.setData({
        userInfo: userInfo
      });
    }

    // 计算孕周
    this.calculatePregnancyWeek();
  },

  /**
   * 计算孕周
   */
  calculatePregnancyWeek() {
    // TODO: 根据预产期计算孕周
    const dueDate = wx.getStorageSync('dueDate');
    if (dueDate) {
      // 计算逻辑待实现
      console.log('计算孕周:', dueDate);
    }
  },

  /**
   * 加载今日计划
   */
  loadTodayPlan() {
    // TODO: 从服务器获取今日计划
    wx.showLoading({
      title: '加载中...'
    });

    // 模拟API调用
    setTimeout(() => {
      wx.hideLoading();
      console.log('今日计划加载完成');
    }, 500);
  },

  /**
   * 点击设置按钮
   */
  onSettingsTap() {
    wx.navigateTo({
      url: '/pages/settings/settings'
    });
  },

  /**
   * 点击播放按钮
   */
  onPlayTap() {
    const { todayPlan } = this.data;
    wx.navigateTo({
      url: `/pages/player/player?resourceId=${todayPlan.resourceId}&title=${todayPlan.title}`
    });
  },

  /**
   * 查看全部场次
   */
  onShowAllSessions() {
    wx.showToast({
      title: '查看全部场次',
      icon: 'none'
    });
  },

  /**
   * 刷新场次（换一换）
   */
  onRefreshSession(e: any) {
    const { id } = e.currentTarget.dataset;
    console.log('刷新场次:', id);

    wx.showLoading({
      title: '正在刷新...'
    });

    // TODO: 调用API重新推荐
    setTimeout(() => {
      wx.hideLoading();
      wx.showToast({
        title: '已换新内容',
        icon: 'success'
      });
    }, 500);
  },

  /**
   * 点击资源库
   */
  onResourcesTap() {
    wx.navigateTo({
      url: '/pages/resources/resources'
    });
  },

  /**
   * 点击统计
   */
  onStatisticsTap() {
    wx.navigateTo({
      url: '/pages/statistics/statistics'
    });
  },

  /**
   * 点击历史
   */
  onHistoryTap() {
    wx.navigateTo({
      url: '/pages/history/history'
    });
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '胎教小程序 - 给宝宝最好的声音陪伴',
      path: '/pages/index/index'
    };
  }
});
