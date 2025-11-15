// 小程序入口文件
interface IAppOption {
  globalData: {
    userInfo: any;
    token: string;
    baseURL: string;
  };
  onLaunch: () => void;
  onShow: () => void;
  onHide: () => void;
}

App<IAppOption>({
  globalData: {
    userInfo: null,
    token: '',
    baseURL: 'https://api.example.com' // 后端API地址，待配置
  },

  /**
   * 小程序初始化完成时触发
   */
  onLaunch() {
    console.log('胎教小程序启动');

    // 检查是否是首次启动
    this.checkFirstLaunch();

    // 检查登录状态
    this.checkLoginStatus();

    // 获取系统信息
    this.getSystemInfo();
  },

  /**
   * 小程序显示时触发
   */
  onShow() {
    console.log('小程序显示');
  },

  /**
   * 小程序隐藏时触发
   */
  onHide() {
    console.log('小程序隐藏');
  },

  /**
   * 检查是否首次启动
   */
  checkFirstLaunch() {
    const onboardingCompleted = wx.getStorageSync('onboarding_completed');
    if (!onboardingCompleted) {
      console.log('首次启动，显示引导页面');
      // 引导页面已经设置为第一个页面，会自动显示
    } else {
      console.log('非首次启动，检查是否需要重新引导');
      
      // 检查引导版本，如果有更新可以重新显示引导
      const onboardingVersion = wx.getStorageSync('onboarding_version') || '1.0.0';
      const currentVersion = '1.0.0'; // 可以从配置或常量中获取
      
      if (onboardingVersion !== currentVersion) {
        console.log('引导版本更新，重新显示引导');
        wx.removeStorageSync('onboarding_completed');
      }
    }
  },

  /**
   * 检查登录状态
   */
  checkLoginStatus() {
    const token = wx.getStorageSync('token');
    if (token) {
      this.globalData.token = token;
      console.log('用户已登录');
    } else {
      console.log('用户未登录');
    }
  },

  /**
   * 获取系统信息
   */
  getSystemInfo() {
    wx.getSystemInfo({
      success: (res) => {
        console.log('系统信息:', res);
      },
      fail: (err) => {
        console.error('获取系统信息失败:', err);
      }
    });
  }
});
