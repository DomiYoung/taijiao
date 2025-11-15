// 我的页面 Page

interface IProfilePageData {
  userInfo: {
    avatarUrl: string;
    nickName: string;
  };
  pregnancyWeek: number;
  pregnancyDay: number;
  modeText: string;
  bilingualText: string;
  stats: {
    totalDays: number;
    totalDuration: number;
    completionRate: number;
  };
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
    pregnancyWeek: 24,
    pregnancyDay: 3,
    modeText: '爸爸模式',
    bilingualText: '中文为主',
    stats: {
      totalDays: 45,
      totalDuration: 675,
      completionRate: 85
    }
  } as IProfilePageData,

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad() {
    console.log('我的页面加载');
    this.loadUserInfo();
    this.loadStats();
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    console.log('我的页面显示');
    // 刷新数据
    this.loadStats();
  },

  /**
   * 加载用户信息
   */
  loadUserInfo() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      this.setData({
        userInfo: userInfo
      });
    }

    // 加载孕期信息
    const pregnancyInfo = wx.getStorageSync('pregnancyInfo');
    if (pregnancyInfo) {
      this.setData({
        pregnancyWeek: pregnancyInfo.week,
        pregnancyDay: pregnancyInfo.day
      });
    }

    // 加载模式设置
    const mode = wx.getStorageSync('mode') || 'dad';
    const modeMap: Record<string, string> = {
      dad: '爸爸模式',
      mom: '妈妈模式',
      family: '家庭模式'
    };
    this.setData({
      modeText: modeMap[mode]
    });

    // 加载双语设置
    const bilingualMode = wx.getStorageSync('bilingualMode') || 'chinese-main';
    const bilingualMap: Record<string, string> = {
      'chinese-main': '中文为主',
      'balanced': '平衡双语',
      'english-main': '英文强化'
    };
    this.setData({
      bilingualText: bilingualMap[bilingualMode]
    });
  },

  /**
   * 加载统计数据
   */
  async loadStats() {
    try {
      // TODO: 调用API获取统计数据
      console.log('加载统计数据');
    } catch (error) {
      console.error('加载统计数据失败:', error);
    }
  },

  /**
   * 孕期信息
   */
  onPregnancyInfoTap() {
    wx.navigateTo({
      url: '/pages/pregnancy-info/pregnancy-info'
    });
  },

  /**
   * 胎教模式
   */
  onModeTap() {
    wx.showActionSheet({
      itemList: ['爸爸模式', '妈妈模式', '家庭模式'],
      success: (res) => {
        const modes = ['dad', 'mom', 'family'];
        const modeTexts = ['爸爸模式', '妈妈模式', '家庭模式'];
        const mode = modes[res.tapIndex];
        const modeText = modeTexts[res.tapIndex];

        wx.setStorageSync('mode', mode);
        this.setData({ modeText });

        wx.showToast({
          title: `已切换到${modeText}`,
          icon: 'success'
        });

        // TODO: 调用API更新模式
      }
    });
  },

  /**
   * 双语设置
   */
  onBilingualTap() {
    wx.showActionSheet({
      itemList: ['中文为主 (70%中文)', '平衡双语 (50%中文)', '英文强化 (30%中文)'],
      success: (res) => {
        const modes = ['chinese-main', 'balanced', 'english-main'];
        const modeTexts = ['中文为主', '平衡双语', '英文强化'];
        const mode = modes[res.tapIndex];
        const modeText = modeTexts[res.tapIndex];

        wx.setStorageSync('bilingualMode', mode);
        this.setData({ bilingualText: modeText });

        wx.showToast({
          title: `已切换到${modeText}`,
          icon: 'success'
        });

        // TODO: 调用API更新双语模式
      }
    });
  },

  /**
   * 统计报告
   */
  onStatisticsTap() {
    wx.navigateTo({
      url: '/pages/statistics/statistics'
    });
  },

  /**
   * 播放历史
   */
  onHistoryTap() {
    wx.navigateTo({
      url: '/pages/history/history'
    });
  },

  /**
   * 我的收藏
   */
  onFavoritesTap() {
    wx.navigateTo({
      url: '/pages/favorites/favorites'
    });
  },

  /**
   * 成就中心
   */
  onAchievementsTap() {
    wx.navigateTo({
      url: '/pages/achievements/achievements'
    });
  },

  /**
   * 提醒设置
   */
  onReminderTap() {
    wx.navigateTo({
      url: '/pages/reminder-settings/reminder-settings'
    });
  },

  /**
   * 关于我们
   */
  onAboutTap() {
    wx.navigateTo({
      url: '/pages/about/about'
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
