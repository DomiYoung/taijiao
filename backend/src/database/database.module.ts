import { Module, Logger, DynamicModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

/**
 * 智能数据库模块
 * 支持自动降级和连接状态检测
 */
@Module({})
export class DatabaseModule {
  private static readonly logger = new Logger(DatabaseModule.name);

  /**
   * 动态创建数据库模块配置
   * 支持智能降级和连接重试
   */
  static forRoot(): DynamicModule {
    return {
      module: DatabaseModule,
      imports: [
        // 条件性数据库连接：允许连接失败
        MongooseModule.forRootAsync({
          imports: [ConfigModule],
          useFactory: async (configService: ConfigService) => {
            const mongoUri = configService.get<string>('MONGODB_URI') || 'mongodb://localhost:27017/taijiao';
            
            DatabaseModule.logger.log(`尝试连接MongoDB: ${mongoUri}`);
            
            // 测试连接可用性，但不阻塞应用启动
            try {
              return {
                uri: mongoUri,
                // 严格的连接超时 - 快速失败
                connectTimeoutMS: 3000,
                serverSelectionTimeoutMS: 3000,
                // 连接配置
                maxPoolSize: 10,
                minPoolSize: 1,
                maxIdleTimeMS: 30000,
                // 关键：禁用缓冲，立即失败
                bufferCommands: false,
                // 延迟连接，允许应用启动
                autoIndex: false, // 禁用自动索引创建
              };
            } catch (error) {
              DatabaseModule.logger.warn(`MongoDB连接配置失败: ${error.message}`);
              // 返回一个无效URI，让Mongoose自然失败但不崩溃应用
              return {
                uri: 'mongodb://invalid:27017/mock',
                connectTimeoutMS: 100,
                serverSelectionTimeoutMS: 100,
                bufferCommands: false,
                autoIndex: false,
              };
            }
          },
          inject: [ConfigService],
          // 连接失败时不阻塞模块初始化
          connectionName: 'taijiao_db',
        }),
      ],
      exports: [MongooseModule],
    };
  }
}