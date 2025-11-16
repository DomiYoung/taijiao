import { Controller, Get } from '@nestjs/common';
import { DatabaseHealthService } from '../database/database-health.service';

/**
 * 数据库健康监控控制器
 * 提供数据库连接状态查询API
 */
@Controller('api/database')
export class DatabaseHealthController {
  constructor(private readonly databaseHealthService: DatabaseHealthService) {}

  /**
   * 获取数据库连接状态
   */
  @Get('health')
  async getDatabaseHealth() {
    const status = this.databaseHealthService.getConnectionStatus();
    const isHealthy = await this.databaseHealthService.checkHealth();

    return {
      message: '数据库健康状态查询成功',
      data: {
        ...status,
        isHealthy,
        mode: status.isConnected ? 'database' : 'mock',
        timestamp: new Date().toISOString(),
      }
    };
  }
}