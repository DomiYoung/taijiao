import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AppModule } from './app.module';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  // 验证关键环境变量
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    logger.error('JWT_SECRET 未设置或长度不足32位');
    process.exit(1);
  }

  // 安全中间件
  app.use(helmet({
    contentSecurityPolicy: false, // 小程序需要关闭CSP
    crossOriginEmbedderPolicy: false,
  }));

  // 启用全局验证管道
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // 启用 CORS - 仅允许小程序域名
  app.enableCors({
    origin: [
      'https://servicewechat.com', // 微信小程序域名
      'http://localhost:3000',     // 开发环境
      'http://127.0.0.1:3000',     // 开发环境
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // 设置全局前缀
  app.setGlobalPrefix('api');

  const port = process.env.PORT || 3000;
  await app.listen(port);

  logger.log(`🚀 胎教小程序后端服务已启动`);
  logger.log(`📍 监听端口: ${port}`);
  logger.log(`🌍 环境: ${process.env.NODE_ENV}`);
  logger.log(`📡 API地址: http://localhost:${port}/api`);
}

bootstrap();
