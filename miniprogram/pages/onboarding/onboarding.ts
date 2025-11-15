// 用户引导页面
interface OnboardingStep {
  title: string;
  description: string;
  image: string;
  animation?: string;
}

interface IOnboardingPageData {
  currentStep: number;
  totalSteps: number;
  steps: OnboardingStep[];
  isAnimating: boolean;
}

Page({
  /**
   * 页面的初始数据
   */
  data: {
    currentStep: 0,
    totalSteps: 4,
    isAnimating: false,
    steps: [
      {
        title: '欢迎来到胎教小助手',
        description: '为您和宝宝提供科学的胎教计划',
        image: '', // 暂时不使用图片
        animation: 'fadeInUp'
      },
      {
        title: '个性化胎教计划',
        description: '根据孕周和喜好，每日智能推荐',
        image: '',
        animation: 'fadeInUp'
      },
      {
        title: '优质胎教内容',
        description: '古典音乐、温馨故事、英文儿歌',
        image: '',
        animation: 'fadeInUp'
      },
      {
        title: '开始美好胎教之旅',
        description: '让我们一起为宝宝创造美好体验',
        image: '',
        animation: 'fadeInUp'
      }
    ]
  } as IOnboardingPageData,

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad() {
    console.log('引导页面加载');
    this.triggerStepAnimation();
  },

  /**
   * 下一步
   */
  onNext() {
    if (this.data.currentStep < this.data.totalSteps - 1) {
      this.setData({ 
        isAnimating: true,
        currentStep: this.data.currentStep + 1 
      });
      
      setTimeout(() => {
        this.triggerStepAnimation();
        this.setData({ isAnimating: false });
      }, 300);
    } else {
      // 最后一步，开始胎教
      this.onStartJourney();
    }
  },

  /**
   * 上一步
   */
  onPrevious() {
    if (this.data.currentStep > 0) {
      this.setData({ 
        isAnimating: true,
        currentStep: this.data.currentStep - 1 
      });
      
      setTimeout(() => {
        this.triggerStepAnimation();
        this.setData({ isAnimating: false });
      }, 300);
    }
  },

  /**
   * 跳过引导
   */
  onSkip() {
    wx.showModal({
      title: '确认跳过',
      content: '确定要跳过新手引导吗？',
      confirmText: '跳过',
      cancelText: '继续',
      success: (res) => {
        if (res.confirm) {
          this.onStartJourney();
        }
      }
    });
  },

  /**
   * 点击指示器跳转
   */
  onDotTap(event: any) {
    const index = event.currentTarget.dataset.index;
    if (index !== this.data.currentStep) {
      this.setData({ 
        isAnimating: true,
        currentStep: index 
      });
      
      setTimeout(() => {
        this.triggerStepAnimation();
        this.setData({ isAnimating: false });
      }, 300);
    }
  },

  /**
   * 开始胎教之旅
   */
  onStartJourney() {
    // 记录引导完成状态
    wx.setStorageSync('onboarding_completed', true);
    wx.setStorageSync('onboarding_completed_time', new Date().toISOString());
    
    // 显示欢迎动画
    wx.showToast({
      title: '欢迎使用！',
      icon: 'success',
      duration: 1500
    });

    // 跳转到首页
    setTimeout(() => {
      wx.reLaunch({
        url: '/pages/index/index'
      });
    }, 1500);
  },

  /**
   * 触发步骤动画
   */
  triggerStepAnimation() {
    // 这里可以添加更复杂的动画逻辑
    const currentStep = this.data.steps[this.data.currentStep];
    console.log(`显示步骤 ${this.data.currentStep + 1}: ${currentStep.title}`);
  },

  /**
   * 手势滑动处理
   */
  onSwipeLeft() {
    this.onNext();
  },

  onSwipeRight() {
    this.onPrevious();
  },

  /**
   * 触摸事件处理
   */
  onTouchStart(event: any) {
    this.startX = event.touches[0].pageX;
  },

  onTouchEnd(event: any) {
    const endX = event.changedTouches[0].pageX;
    const diff = endX - this.startX;
    
    if (Math.abs(diff) > 50) { // 滑动距离大于50px
      if (diff > 0) {
        this.onSwipeRight(); // 右滑 - 上一步
      } else {
        this.onSwipeLeft(); // 左滑 - 下一步
      }
    }
  },

  startX: 0,

  /**
   * 分享功能
   */
  onShareAppMessage() {
    return {
      title: '胎教小助手 - 科学胎教，从这里开始',
      path: '/pages/onboarding/onboarding',
      imageUrl: '/assets/images/share-onboarding.png'
    };
  }
});