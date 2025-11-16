import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { ResourceModule } from './resources/resource.module';
import { UploadModule } from './upload/upload.module';
import { PlanModule } from './plans/plan.module';
import { RecommendationModule } from './recommendation/recommendation.module';
import { MockModule } from './mock/mock.module';
import { DatabaseModule, DatabaseHealthService, DatabaseHealthController } from './database';

@Module({
  imports: [
    // 配置模块
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // 限流模块
    ThrottlerModule.forRoot({
      throttlers: [
        {
          name: 'short',
          ttl: 1000,      // 1秒
          limit: 10,      // 最多10次请求
        },
        {
          name: 'medium',
          ttl: 60000,     // 1分钟
          limit: 100,     // 最多100次请求
        },
        {
          name: 'long',
          ttl: 900000,    // 15分钟
          limit: 1000,    // 最多1000次请求
        },
      ],
    }),

    // 智能数据库连接 (暂时禁用以测试无数据库模式)
    // DatabaseModule.forRoot(),

    // MongoDB连接暂时禁用 - 在Layer 2中仅测试智能降级功能
    // MongooseModule.forRootAsync({
    //   imports: [ConfigModule],
    //   useFactory: async (configService: ConfigService) => {
    //     const mongoUri = configService.get<string>('MONGODB_URI') || 'mongodb://localhost:27017/taijiao';
    //     console.log(`尝试连接MongoDB: ${mongoUri}`);
        
    //     return {
    //       uri: mongoUri,
    //       // 快速失败，允许应用继续
    //       connectTimeoutMS: 1000,
    //       serverSelectionTimeoutMS: 1000,
    //       bufferCommands: false,
    //       autoIndex: false,
    //       // 关键：允许连接失败
    //       retryWrites: false,
    //     };
    //   },
    //   inject: [ConfigService],
    //   connectionName: 'taijiao_db',
    // }),

    // 旧的数据库连接配置 (已被智能模块替代)
    /*
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI'),
        useNewUrlParser: true,
        useUnifiedTopology: true,
      }),
      inject: [ConfigService],
    }),
    */

    // 功能模块
    AuthModule,
    UserModule,
    ResourceModule,
    UploadModule,
    PlanModule,
    RecommendationModule,
    MockModule,
  ],
  controllers: [DatabaseHealthController],
  providers: [DatabaseHealthService],
})
export class AppModule {}
