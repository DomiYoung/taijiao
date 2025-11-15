/**
 * 音频播放器组件
 * 使用微信小程序 wx.createInnerAudioContext API
 */

export interface AudioPlayerData {
  // 播放状态
  isPlaying: boolean;
  isLoading: boolean;
  hasError: boolean;
  errorMessage: string;

  // 音频信息
  resourceId: string;
  title: string;
  coverUrl: string;
  audioUrl: string;
  duration: number;      // 总时长(秒)
  currentTime: number;   // 当前播放时间(秒)

  // UI 状态
  progress: number;      // 播放进度 0-100
  volume: number;        // 音量 0-1
  isDragging: boolean;   // 是否正在拖拽进度条

  // 控制状态
  isFavorite: boolean;   // 是否收藏
  playbackRate: number;  // 播放速率 0.5-2.0
}

export interface AudioPlayerMethods {
  onLoad(): void;
  onUnload(): void;
  
  // 播放控制
  onPlayPause(): void;
  onPrevious(): void;
  onNext(): void;
  onSeekBackward(): void;  // 后退15秒
  onSeekForward(): void;   // 前进15秒
  
  // 进度控制
  onProgressTouchStart(event: any): void;
  onProgressTouchMove(event: any): void;
  onProgressTouchEnd(event: any): void;
  
  // 其他功能
  onToggleFavorite(): void;
  onTogglePlaybackRate(): void;
  onRetry(): void;
}

let audioContext: WechatMiniprogram.InnerAudioContext | null = null;
let progressTimer: number | null = null;

Component<AudioPlayerData, {}, AudioPlayerMethods>({
  properties: {
    resourceId: {
      type: String,
      value: '',
    },
    title: {
      type: String,
      value: '未知标题',
    },
    coverUrl: {
      type: String,
      value: '/assets/images/default-cover.png',
    },
    audioUrl: {
      type: String,
      value: '',
    },
    autoPlay: {
      type: Boolean,
      value: false,
    },
  },

  data: {
    // 播放状态
    isPlaying: false,
    isLoading: false,
    hasError: false,
    errorMessage: '',

    // 音频信息
    duration: 0,
    currentTime: 0,

    // UI 状态
    progress: 0,
    volume: 1,
    isDragging: false,

    // 控制状态
    isFavorite: false,
    playbackRate: 1.0,
  },

  lifetimes: {
    attached() {
      this.onLoad();
    },

    detached() {
      this.onUnload();
    },
  },

  methods: {
    /**
     * 组件初始化
     */
    onLoad() {
      console.log('AudioPlayer: 组件加载', this.properties);
      
      this.initAudioContext();
      this.loadAudioResource();
      this.loadLocalProgress();
    },

    /**
     * 组件销毁
     */
    onUnload() {
      console.log('AudioPlayer: 组件卸载');
      
      this.saveLocalProgress();
      this.destroyAudioContext();
      this.clearProgressTimer();
    },

    /**
     * 初始化音频上下文
     */
    initAudioContext() {
      try {
        audioContext = wx.createInnerAudioContext();

        // 事件监听
        audioContext.onCanplay(() => {
          console.log('AudioPlayer: 音频可播放');
          this.setData({
            isLoading: false,
            duration: audioContext?.duration || 0,
          });
        });

        audioContext.onPlay(() => {
          console.log('AudioPlayer: 开始播放');
          this.setData({ isPlaying: true });
          this.startProgressTimer();
        });

        audioContext.onPause(() => {
          console.log('AudioPlayer: 暂停播放');
          this.setData({ isPlaying: false });
          this.clearProgressTimer();
        });

        audioContext.onStop(() => {
          console.log('AudioPlayer: 停止播放');
          this.setData({ isPlaying: false });
          this.clearProgressTimer();
        });

        audioContext.onEnded(() => {
          console.log('AudioPlayer: 播放结束');
          this.setData({ 
            isPlaying: false,
            currentTime: 0,
            progress: 0,
          });
          this.clearProgressTimer();
          this.onPlayCompleted();
        });

        audioContext.onTimeUpdate(() => {
          if (!this.data.isDragging && audioContext) {
            const currentTime = audioContext.currentTime || 0;
            const duration = audioContext.duration || 0;
            const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
            
            this.setData({
              currentTime,
              progress,
            });
          }
        });

        audioContext.onError((error) => {
          console.error('AudioPlayer: 播放错误', error);
          this.handlePlaybackError(error);
        });

        audioContext.onWaiting(() => {
          console.log('AudioPlayer: 音频缓冲中');
          this.setData({ isLoading: true });
        });

      } catch (error) {
        console.error('AudioPlayer: 初始化音频上下文失败', error);
        this.setData({
          hasError: true,
          errorMessage: '音频播放器初始化失败',
        });
      }
    },

    /**
     * 销毁音频上下文
     */
    destroyAudioContext() {
      if (audioContext) {
        audioContext.destroy();
        audioContext = null;
      }
    },

    /**
     * 加载音频资源
     */
    loadAudioResource() {
      if (!this.properties.audioUrl) {
        this.setData({
          hasError: true,
          errorMessage: '音频地址不能为空',
        });
        return;
      }

      if (!audioContext) {
        this.setData({
          hasError: true,
          errorMessage: '音频播放器未初始化',
        });
        return;
      }

      try {
        this.setData({ isLoading: true });
        audioContext.src = this.properties.audioUrl;

        // 自动播放
        if (this.properties.autoPlay) {
          setTimeout(() => {
            this.onPlayPause();
          }, 500);
        }

      } catch (error) {
        console.error('AudioPlayer: 加载音频资源失败', error);
        this.setData({
          hasError: true,
          errorMessage: '音频资源加载失败',
          isLoading: false,
        });
      }
    },

    /**
     * 播放/暂停切换
     */
    onPlayPause() {
      if (!audioContext) {
        this.setData({
          hasError: true,
          errorMessage: '音频播放器不可用',
        });
        return;
      }

      try {
        if (this.data.isPlaying) {
          audioContext.pause();
        } else {
          audioContext.play();
        }
      } catch (error) {
        console.error('AudioPlayer: 播放/暂停操作失败', error);
        this.handlePlaybackError(error);
      }
    },

    /**
     * 上一曲
     */
    onPrevious() {
      this.triggerEvent('previous', {
        resourceId: this.properties.resourceId,
      });
    },

    /**
     * 下一曲
     */
    onNext() {
      this.triggerEvent('next', {
        resourceId: this.properties.resourceId,
      });
    },

    /**
     * 后退15秒
     */
    onSeekBackward() {
      if (!audioContext) return;

      try {
        const targetTime = Math.max(0, (audioContext.currentTime || 0) - 15);
        audioContext.seek(targetTime);
        console.log(`AudioPlayer: 后退15秒 -> ${targetTime}`);
      } catch (error) {
        console.error('AudioPlayer: 后退操作失败', error);
      }
    },

    /**
     * 前进15秒
     */
    onSeekForward() {
      if (!audioContext) return;

      try {
        const duration = audioContext.duration || 0;
        const targetTime = Math.min(duration, (audioContext.currentTime || 0) + 15);
        audioContext.seek(targetTime);
        console.log(`AudioPlayer: 前进15秒 -> ${targetTime}`);
      } catch (error) {
        console.error('AudioPlayer: 前进操作失败', error);
      }
    },

    /**
     * 进度条拖拽开始
     */
    onProgressTouchStart(event: any) {
      console.log('AudioPlayer: 开始拖拽进度条');
      this.setData({ isDragging: true });
      this.clearProgressTimer();
    },

    /**
     * 进度条拖拽中
     */
    onProgressTouchMove(event: any) {
      if (!this.data.isDragging || !audioContext) return;

      try {
        // 计算拖拽位置对应的时间
        const query = wx.createSelectorQuery().in(this);
        query.select('.progress-container').boundingClientRect((rect) => {
          if (!rect) return;

          const touch = event.touches[0];
          const offsetX = touch.clientX - rect.left;
          const progressPercent = Math.max(0, Math.min(100, (offsetX / rect.width) * 100));
          const targetTime = (progressPercent / 100) * (audioContext?.duration || 0);

          this.setData({
            progress: progressPercent,
            currentTime: targetTime,
          });
        });
        query.exec();

      } catch (error) {
        console.error('AudioPlayer: 拖拽进度计算失败', error);
      }
    },

    /**
     * 进度条拖拽结束
     */
    onProgressTouchEnd(event: any) {
      console.log('AudioPlayer: 结束拖拽进度条');
      
      if (!audioContext) {
        this.setData({ isDragging: false });
        return;
      }

      try {
        const targetTime = (this.data.progress / 100) * (audioContext.duration || 0);
        audioContext.seek(targetTime);
        console.log(`AudioPlayer: 跳转到 ${targetTime} 秒`);

      } catch (error) {
        console.error('AudioPlayer: 跳转播放位置失败', error);
      } finally {
        this.setData({ isDragging: false });
        if (this.data.isPlaying) {
          this.startProgressTimer();
        }
      }
    },

    /**
     * 切换收藏状态
     */
    onToggleFavorite() {
      const isFavorite = !this.data.isFavorite;
      this.setData({ isFavorite });

      this.triggerEvent('favorite', {
        resourceId: this.properties.resourceId,
        isFavorite,
      });

      wx.showToast({
        title: isFavorite ? '已收藏' : '已取消收藏',
        icon: 'success',
      });
    },

    /**
     * 切换播放速率
     */
    onTogglePlaybackRate() {
      const rates = [0.5, 1.0, 1.25, 1.5, 2.0];
      const currentIndex = rates.indexOf(this.data.playbackRate);
      const nextRate = rates[(currentIndex + 1) % rates.length];
      
      this.setData({ playbackRate: nextRate });

      if (audioContext) {
        audioContext.playbackRate = nextRate;
      }

      wx.showToast({
        title: `播放速度 ${nextRate}x`,
        icon: 'none',
      });
    },

    /**
     * 重试播放
     */
    onRetry() {
      console.log('AudioPlayer: 重试播放');
      this.setData({
        hasError: false,
        errorMessage: '',
      });

      this.destroyAudioContext();
      this.initAudioContext();
      this.loadAudioResource();
    },

    /**
     * 播放完成处理
     */
    onPlayCompleted() {
      // 保存播放进度
      this.saveLocalProgress();

      // 触发完成事件
      this.triggerEvent('completed', {
        resourceId: this.properties.resourceId,
        duration: this.data.duration,
      });

      // 更新用户统计数据
      this.updateUserStats();
    },

    /**
     * 播放错误处理
     */
    handlePlaybackError(error: any) {
      let errorMessage = '播放出错';

      // 根据错误类型提供具体信息
      if (error.errCode === 10001) {
        errorMessage = '网络错误，请检查网络连接';
      } else if (error.errCode === 10002) {
        errorMessage = '音频格式不支持';
      } else if (error.errCode === 10003) {
        errorMessage = '音频文件损坏';
      } else if (error.errCode === 10004) {
        errorMessage = '音频文件不存在';
      }

      this.setData({
        hasError: true,
        errorMessage,
        isPlaying: false,
        isLoading: false,
      });

      this.clearProgressTimer();
    },

    /**
     * 启动进度定时器
     */
    startProgressTimer() {
      this.clearProgressTimer();
      
      progressTimer = setInterval(() => {
        if (audioContext && !this.data.isDragging) {
          const currentTime = audioContext.currentTime || 0;
          const duration = audioContext.duration || 0;
          const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
          
          this.setData({
            currentTime,
            progress,
          });

          // 每10秒自动保存进度
          if (Math.floor(currentTime) % 10 === 0) {
            this.saveLocalProgress();
          }
        }
      }, 1000) as any;
    },

    /**
     * 清除进度定时器
     */
    clearProgressTimer() {
      if (progressTimer) {
        clearInterval(progressTimer);
        progressTimer = null;
      }
    },

    /**
     * 加载本地播放进度
     */
    loadLocalProgress() {
      try {
        const key = `audio_progress_${this.properties.resourceId}`;
        const savedProgress = wx.getStorageSync(key);
        
        if (savedProgress && savedProgress.currentTime > 0) {
          console.log('AudioPlayer: 加载本地进度', savedProgress);
          
          // 如果上次播放超过90%，则从头开始
          if (savedProgress.progress < 90) {
            this.setData({
              currentTime: savedProgress.currentTime,
              progress: savedProgress.progress,
            });
          }
        }
      } catch (error) {
        console.error('AudioPlayer: 加载本地进度失败', error);
      }
    },

    /**
     * 保存本地播放进度
     */
    saveLocalProgress() {
      try {
        const key = `audio_progress_${this.properties.resourceId}`;
        const progressData = {
          resourceId: this.properties.resourceId,
          currentTime: this.data.currentTime,
          progress: this.data.progress,
          duration: this.data.duration,
          timestamp: Date.now(),
        };

        wx.setStorageSync(key, progressData);
        console.log('AudioPlayer: 保存播放进度', progressData);

      } catch (error) {
        console.error('AudioPlayer: 保存播放进度失败', error);
      }
    },

    /**
     * 更新用户统计数据
     */
    updateUserStats() {
      // TODO: 调用后端API更新用户统计
      const statsData = {
        resourceId: this.properties.resourceId,
        duration: this.data.duration,
        completedAt: new Date().toISOString(),
      };

      console.log('AudioPlayer: 更新用户统计', statsData);
      
      // 这里可以调用 services/api.ts 中的接口
      // recordAPI.createRecord(statsData);
    },

    /**
     * 格式化时间显示
     */
    formatTime(seconds: number): string {
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    },
  },
});