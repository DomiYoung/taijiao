# 胎教小程序后端服务

基于 Nest.js + TypeScript + MongoDB 的智能胎教助手后端服务。

## 技术栈

- **框架**: Nest.js 10.x
- **语言**: TypeScript 5.x
- **数据库**: MongoDB + Mongoose
- **认证**: JWT + WeChat OAuth 2.0
- **验证**: class-validator + class-transformer

## 项目结构

```
backend/
├── src/
│   ├── auth/                  # 认证模块
│   │   ├── dto/              # 数据传输对象
│   │   ├── guards/           # 守卫（JWT）
│   │   ├── strategies/       # Passport 策略
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   └── wechat.service.ts
│   ├── user/                  # 用户模块
│   │   ├── schemas/          # MongoDB Schema
│   │   ├── user.controller.ts
│   │   ├── user.service.ts
│   │   └── user.module.ts
│   ├── app.module.ts         # 应用主模块
│   └── main.ts               # 应用入口
├── .env.example              # 环境变量模板
├── nest-cli.json             # Nest CLI 配置
├── package.json
└── tsconfig.json
```

## 快速开始

### 1. 安装依赖

```bash
cd backend
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env` 并配置：

```bash
cp .env.example .env
```

修改以下配置：

```env
# MongoDB 连接
MONGODB_URI=mongodb://localhost:27017/taijiao

# JWT 密钥（生产环境必须修改）
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRATION=7d

# 微信小程序配置
WECHAT_APPID=your-wechat-appid
WECHAT_SECRET=your-wechat-secret
```

### 3. 启动 MongoDB

确保本地 MongoDB 服务已启动：

```bash
# macOS (Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 4. 运行开发服务器

```bash
# 开发模式（热重载）
npm run start:dev

# 调试模式
npm run start:debug

# 生产模式
npm run build
npm run start:prod
```

服务将在 `http://localhost:3000` 启动。

## API 接口

### 认证接口

#### 1. 微信登录

```http
POST /api/auth/login
Content-Type: application/json

{
  "code": "微信登录code"
}
```

**成功响应**:

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "Bearer",
  "expires_in": 604800,
  "user": {
    "openid": "o6_bmjrPTlm6_2sgVt7hMZOPfL2M",
    "nickname": "张三",
    "avatarUrl": "https://...",
    "isNewUser": true
  }
}
```

#### 2. 刷新 Token

```http
POST /api/auth/refresh
Content-Type: application/json

{
  "token": "旧的 access_token"
}
```

### 用户接口

所有用户接口需要在 Header 中携带 JWT Token：

```
Authorization: Bearer {access_token}
```

#### 1. 获取用户信息

```http
GET /api/user/info
Authorization: Bearer {access_token}
```

#### 2. 更新用户信息

```http
PUT /api/user/info
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "nickname": "新昵称",
  "avatarUrl": "https://..."
}
```

#### 3. 更新孕期信息

```http
PUT /api/user/pregnancy
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "dueDate": "2025-08-15",
  "mode": "dad"
}
```

## 数据库 Schema

### User Collection

```typescript
{
  openid: string;           // 微信 openid（唯一）
  unionid?: string;         // 微信 unionid
  nickname?: string;        // 昵称
  avatarUrl?: string;       // 头像URL
  mode: 'dad' | 'mom' | 'family';  // 模式
  dueDate?: Date;           // 预产期
  currentWeek?: number;     // 当前孕周
  currentDay?: number;      // 孕周第几天
  language: 'zh' | 'en' | 'bilingual';  // 语言
  reminderEnabled: boolean; // 提醒开关
  reminderTime: string;     // 提醒时间
  reminderDays: number[];   // 提醒日期
  totalDays: number;        // 总天数
  totalDuration: number;    // 总时长
  completedSessions: number; // 完成次数
  lastLoginAt?: Date;       // 最后登录
  createdAt: Date;          // 创建时间
  updatedAt: Date;          // 更新时间
}
```

## 错误处理

所有错误响应遵循统一格式：

```json
{
  "statusCode": 401,
  "message": "无效的访问令牌",
  "error": "Unauthorized"
}
```

常见错误码：

- `400` - 请求参数错误
- `401` - 未授权（Token 无效或过期）
- `404` - 资源不存在
- `500` - 服务器内部错误
- `503` - 微信服务不可用

## 安全特性

### 1. JWT Token 认证

- Token 有效期：7天（可配置）
- 自动过期验证
- Bearer Token 方式传递

### 2. 请求验证

- 使用 `class-validator` 进行 DTO 验证
- 自动过滤非白名单字段
- 类型转换和清洗

### 3. 错误处理

- 统一异常过滤器
- 详细错误日志
- 生产环境隐藏敏感信息

## 开发指南

### 代码规范

- 遵循 Nest.js 最佳实践
- TypeScript 严格模式
- ESLint + Prettier 代码格式化

### 测试

```bash
# 单元测试
npm run test

# 测试覆盖率
npm run test:cov

# 监听模式
npm run test:watch
```

### 调试

使用 VS Code 调试配置：

```json
{
  "type": "node",
  "request": "launch",
  "name": "Debug Nest",
  "runtimeArgs": ["--nolazy", "-r", "ts-node/register"],
  "args": ["${workspaceFolder}/src/main.ts"],
  "env": {
    "NODE_ENV": "development"
  }
}
```

## 部署

### 生产环境

```bash
# 构建
npm run build

# 启动
npm run start:prod
```

### Docker 部署

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY dist ./dist

EXPOSE 3000

CMD ["node", "dist/main"]
```

## 性能优化

- 数据库索引优化（openid, createdAt）
- MongoDB 连接池
- JWT Token 缓存
- 请求日志压缩

## 监控和日志

- 使用 Nest.js Logger
- 请求/响应日志
- 错误堆栈追踪
- 性能监控（可选集成 PM2）

## 许可证

MIT

## 联系方式

如有问题或建议，请联系开发团队。
