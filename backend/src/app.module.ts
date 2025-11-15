import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { ResourceModule } from './resources/resource.module';
import { UploadModule } from './upload/upload.module';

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

    // 数据库连接
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI'),
        useNewUrlParser: true,
        useUnifiedTopology: true,
      }),
      inject: [ConfigService],
    }),

    // 功能模块
    AuthModule,
    UserModule,
    ResourceModule,
    UploadModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
