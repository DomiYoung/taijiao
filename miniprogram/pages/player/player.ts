// 播放页 Page - 使用音频播放器组件

interface IPlayerPageData {
  currentResource: {
    id: string;
    type: string;
    language: string;
    title: string;
    description: string;
    coverUrl: string;
    audioUrl: string;
  };
  tips: string;
  showFeedbackModal: boolean;
}

Page({
  /**
   * 页面的初始数据
   */
  data: {
    currentResource: {
      id: '',
      type: '中文故事',
      language: '中文',
      title: '小蝌蚪找妈妈',
      description: '经典儿童故事，讲述小蝌蚪寻找妈妈的温馨故事',
      coverUrl: '/assets/images/story-cover.png',
      audioUrl: 'https://example.com/audio/story.mp3'
    },
    tips: '找个安静的地方，距离肚子50厘米，可以轻轻抚摸肚子。保持放松的心情，让宝宝感受到你的爱。',
    showFeedbackModal: false,
  } as IPlayerPageData,

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options: any) {
    console.log('播放页加载', options);

    const { resourceId, title } = options;
    if (resourceId) {
      this.loadResource(resourceId);
    }
  },

  /**
   * 加载资源信息
   */
  async loadResource(resourceId: string) {
    try {
      wx.showLoading({ title: '加载中...' });

      // TODO: 调用API获取资源详情
      // const resource = await api.getResourceDetail(resourceId);

      // 模拟数据
      const resource = {
        id: resourceId,
        type: '中文故事',
        language: '中文',
        title: '小蝌蚪找妈妈',
        description: '经典儿童故事，讲述小蝌蚪寻找妈妈的温馨故事',
        coverUrl: '/assets/images/story-cover.png',
        audioUrl: 'https://example.com/audio/story.mp3'
      };

      this.setData({
        currentResource: resource
      });

      wx.hideLoading();
    } catch (error) {
      console.error('加载资源失败:', error);
      wx.hideLoading();
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    }
  },

  /**
   * 音频播放器事件 - 上一曲
   */
  onAudioPrevious(event: any) {
    console.log('上一曲', event.detail);
    // TODO: 实现上一首逻辑
    wx.showToast({
      title: '上一首',
      icon: 'none'
    });
  },

  /**
   * 音频播放器事件 - 下一曲
   */
  onAudioNext(event: any) {
    console.log('下一曲', event.detail);
    // TODO: 实现下一首逻辑  
    wx.showToast({
      title: '下一首',
      icon: 'none'
    });
  },

  /**
   * 音频播放器事件 - 收藏
   */
  onAudioFavorite(event: any) {
    console.log('收藏状态改变', event.detail);
    const { resourceId, isFavorite } = event.detail;
    
    // TODO: 调用API保存收藏状态
    // api.toggleFavorite(resourceId, isFavorite);
  },

  /**
   * 音频播放器事件 - 播放完成
   */
  onAudioCompleted(event: any) {
    console.log('播放完成', event.detail);
    
    // 显示反馈模态框
    this.setData({ showFeedbackModal: true });
  },

  /**
   * 关闭反馈模态框
   */
  onCloseFeedbackModal() {
    this.setData({ showFeedbackModal: false });
  },

  /**
   * 提交反馈 - 喜欢
   */
  onSubmitLike() {
    this.submitFeedback('like');
  },

  /**
   * 提交反馈 - 一般
   */
  onSubmitNormal() {
    this.submitFeedback('normal');
  },

  /**
   * 提交反馈
   */
  async submitFeedback(type: 'like' | 'normal') {
    try {
      // TODO: 调用API提交反馈
      console.log('提交反馈:', type);

      const feedbackData = {
        resourceId: this.data.currentResource.id,
        rating: type === 'like' ? 5 : 3,
        feedback: type,
        timestamp: new Date().toISOString(),
      };

      // await api.submitFeedback(feedbackData);

      wx.showToast({
        title: '感谢您的反馈',
        icon: 'success'
      });

      this.setData({ showFeedbackModal: false });

      // 返回首页
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);

    } catch (error) {
      console.error('提交反馈失败:', error);
      wx.showToast({
        title: '提交失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 分享功能
   */
  onShareAppMessage() {
    return {
      title: `正在听「${this.data.currentResource.title}」`,
      path: `/pages/player/player?resourceId=${this.data.currentResource.id}`,
      imageUrl: this.data.currentResource.coverUrl,
    };
  },

  /**
   * 分享到朋友圈
   */
  onShareTimeline() {
    return {
      title: `胎教好声音：${this.data.currentResource.title}`,
      query: `resourceId=${this.data.currentResource.id}`,
      imageUrl: this.data.currentResource.coverUrl,
    };
  }
});
