import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import mongoose from 'mongoose';

/**
 * 数据库连接健康检查服务
 * 提供连接状态监控和自动重连功能
 */
@Injectable()
export class DatabaseHealthService {
  private readonly logger = new Logger(DatabaseHealthService.name);
  private connectionStatus: 'connected' | 'disconnected' | 'connecting' | 'error' = 'disconnected';
  private lastConnectionAttempt: Date | null = null;
  private reconnectInterval: NodeJS.Timeout | null = null;

  constructor(private configService: ConfigService) {
    this.initializeHealthMonitoring();
  }

  /**
   * 初始化健康监控
   */
  private initializeHealthMonitoring(): void {
    // 监听MongoDB连接事件
    mongoose.connection.on('connected', () => {
      this.connectionStatus = 'connected';
      this.logger.log('✅ MongoDB连接成功');
      this.clearReconnectInterval();
    });

    mongoose.connection.on('disconnected', () => {
      this.connectionStatus = 'disconnected';
      this.logger.warn('⚠️ MongoDB连接断开，尝试重连...');
      this.startReconnectInterval();
    });

    mongoose.connection.on('error', (error) => {
      this.connectionStatus = 'error';
      this.logger.error('❌ MongoDB连接错误:', error.message);
      this.startReconnectInterval();
    });

    mongoose.connection.on('connecting', () => {
      this.connectionStatus = 'connecting';
      this.lastConnectionAttempt = new Date();
      this.logger.log('🔄 正在连接MongoDB...');
    });
  }

  /**
   * 开始重连定时器
   */
  private startReconnectInterval(): void {
    if (this.reconnectInterval) return;
    
    this.reconnectInterval = setInterval(async () => {
      if (this.connectionStatus !== 'connected') {
        await this.attemptReconnection();
      }
    }, 10000); // 每10秒尝试重连
  }

  /**
   * 清除重连定时器
   */
  private clearReconnectInterval(): void {
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
      this.reconnectInterval = null;
    }
  }

  /**
   * 尝试重新连接
   */
  private async attemptReconnection(): Promise<void> {
    try {
      this.logger.log('🔄 尝试重新连接MongoDB...');
      await mongoose.connect(
        this.configService.get<string>('MONGODB_URI') || 'mongodb://localhost:27017/taijiao'
      );
    } catch (error) {
      this.logger.error('重连失败:', error.message);
    }
  }

  /**
   * 获取连接状态
   */
  getConnectionStatus(): {
    status: string;
    isConnected: boolean;
    lastAttempt: Date | null;
    readyState: number;
    host?: string;
    port?: number;
  } {
    return {
      status: this.connectionStatus,
      isConnected: this.connectionStatus === 'connected',
      lastAttempt: this.lastConnectionAttempt,
      readyState: mongoose.connection.readyState,
      host: mongoose.connection.host,
      port: mongoose.connection.port,
    };
  }

  /**
   * 手动触发健康检查
   */
  async checkHealth(): Promise<boolean> {
    try {
      if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
        // 发送ping命令测试连接
        await mongoose.connection.db.admin().ping();
        return true;
      }
      return false;
    } catch (error) {
      this.logger.error('健康检查失败:', error.message);
      return false;
    }
  }

  /**
   * 优雅关闭连接
   */
  async onModuleDestroy(): Promise<void> {
    this.clearReconnectInterval();
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      this.logger.log('📴 MongoDB连接已关闭');
    }
  }
}