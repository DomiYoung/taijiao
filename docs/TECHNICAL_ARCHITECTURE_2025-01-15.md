# 胎教小程序技术架构设计文档

> 版本：v1.0
> 创建日期：2025-01-15
> 文档状态：设计方案

## 📐 系统架构设计

### 1. 技术栈选型

#### 前端技术栈
```yaml
框架:
  - 原生微信小程序框架 (推荐)
  - 或 Taro 3.x (跨端需求)

语言:
  - JavaScript ES6+
  - TypeScript (推荐，更好的类型安全)

状态管理:
  - MobX-miniprogram (轻量级)
  - 或原生 globalData + eventBus

UI组件库:
  - Vant Weapp (有赞UI库)
  - 自定义组件库

工具链:
  - 微信开发者工具
  - npm/yarn 包管理
  - ESLint + Prettier 代码规范
```

#### 后端技术栈
```yaml
云服务:
  - 微信云开发 (推荐MVP阶段)
  - 或独立后端服务

数据库:
  - 云开发数据库 (NoSQL)
  - 或 MySQL + Redis

存储:
  - 云存储 (音频文件)
  - CDN 加速

接口:
  - RESTful API
  - 云函数
```

### 2. 项目目录结构

```
taijiao-miniprogram/
├── miniprogram/                 # 小程序端代码
│   ├── app.js                  # 小程序入口
│   ├── app.json               # 全局配置
│   ├── app.wxss              # 全局样式
│   │
│   ├── pages/                 # 页面文件
│   │   ├── index/            # 首页
│   │   │   ├── index.js
│   │   │   ├── index.json
│   │   │   ├── index.wxml
│   │   │   └── index.wxss
│   │   ├── player/          # 播放页
│   │   ├── library/         # 资源库页
│   │   ├── statistics/      # 统计页
│   │   └── profile/        # 个人中心页
│   │
│   ├── components/           # 自定义组件
│   │   ├── audio-player/   # 音频播放器组件
│   │   ├── plan-card/      # 计划卡片组件
│   │   ├── progress-bar/   # 进度条组件
│   │   └── touch-guide/    # 抚摸引导组件
│   │
│   ├── services/            # 业务服务层
│   │   ├── api.js         # API请求封装
│   │   ├── auth.js        # 授权服务
│   │   ├── plan.js        # 计划生成服务
│   │   └── audio.js       # 音频管理服务
│   │
│   ├── utils/               # 工具函数
│   │   ├── date.js        # 日期处理
│   │   ├── request.js     # 网络请求
│   │   └── storage.js     # 本地存储
│   │
│   ├── models/              # 数据模型
│   │   ├── user.js        # 用户模型
│   │   ├── plan.js        # 计划模型
│   │   └── resource.js    # 资源模型
│   │
│   └── styles/             # 公共样式
│       ├── variables.wxss # 变量定义
│       └── common.wxss    # 通用样式
│
├── cloudfunctions/          # 云函数目录
│   ├── login/              # 登录云函数
│   ├── getPlan/           # 获取计划云函数
│   ├── updateProgress/    # 更新进度云函数
│   └── recommend/         # 推荐算法云函数
│
├── docs/                   # 文档目录
├── tests/                  # 测试文件
└── package.json           # 项目配置
```

### 3. 核心功能模块设计

#### 3.1 用户认证模块
```javascript
// 授权登录流程
class AuthService {
  async wxLogin() {
    // 1. 调用 wx.login 获取 code
    // 2. 发送 code 到后端换取 session
    // 3. 存储用户信息到本地
    // 4. 初始化用户偏好设置
  }

  async getUserProfile() {
    // 获取用户头像昵称
  }

  async savePregnancyInfo(data) {
    // 保存孕期信息
  }
}
```

#### 3.2 胎教计划生成模块
```javascript
// 智能计划生成引擎
class PlanGenerator {
  generateDailyPlan(userInfo) {
    // 1. 计算当前孕周
    // 2. 根据孕周获取内容策略
    // 3. 结合用户偏好生成计划
    // 4. 返回今日计划列表
  }

  getContentByWeek(week) {
    // 孕周内容映射规则
  }

  applyUserPreference(plan, preference) {
    // 应用个性化偏好
  }
}
```

#### 3.3 音频播放控制模块
```javascript
// 音频播放器封装
class AudioPlayer {
  constructor() {
    this.innerAudioContext = wx.createInnerAudioContext()
  }

  play(url) {
    // 播放音频
  }

  pause() {
    // 暂停播放
  }

  onProgress(callback) {
    // 播放进度回调
  }

  trackPlayTime() {
    // 记录播放时长
  }
}
```

#### 3.4 数据存储策略
```javascript
// 本地存储 + 云端同步
class StorageManager {
  // 本地缓存
  local = {
    set: (key, value) => wx.setStorageSync(key, value),
    get: (key) => wx.getStorageSync(key),
    remove: (key) => wx.removeStorageSync(key)
  }

  // 云端同步
  cloud = {
    save: async (collection, data) => {
      // 保存到云数据库
    },
    fetch: async (collection, query) => {
      // 从云端获取数据
    }
  }
}
```

### 4. 数据库设计

#### 用户表 (users)
```json
{
  "_id": "user_id",
  "openid": "wx_openid",
  "nickName": "用户昵称",
  "avatarUrl": "头像URL",
  "pregnancyInfo": {
    "dueDate": "2025-06-01",
    "currentWeek": 20,
    "startDate": "2024-11-01"
  },
  "preferences": {
    "language": "bilingual",
    "musicType": ["classical", "nature"],
    "reminderTime": "20:00"
  },
  "statistics": {
    "totalDays": 45,
    "continuousDays": 7,
    "completionRate": 0.85
  },
  "createdAt": "2025-01-15",
  "updatedAt": "2025-01-15"
}
```

#### 胎教计划表 (plans)
```json
{
  "_id": "plan_id",
  "userId": "user_id",
  "date": "2025-01-15",
  "week": 20,
  "sessions": [
    {
      "sessionId": "s1",
      "time": "早间",
      "type": "music",
      "resourceId": "music_001",
      "duration": 300,
      "completed": true,
      "completedAt": "2025-01-15 09:00"
    },
    {
      "sessionId": "s2",
      "time": "晚间",
      "type": "story",
      "resourceId": "story_001",
      "duration": 180,
      "completed": false
    }
  ],
  "totalSessions": 3,
  "completedSessions": 1,
  "createdAt": "2025-01-15"
}
```

#### 资源库表 (resources)
```json
{
  "_id": "resource_id",
  "type": "music",
  "title": "莫扎特D大调小夜曲",
  "titleEn": "Mozart Serenade in D Major",
  "author": "Mozart",
  "duration": 300,
  "fileUrl": "https://cdn.example.com/music/001.mp3",
  "coverUrl": "https://cdn.example.com/covers/001.jpg",
  "tags": ["classical", "mozart", "prenatal"],
  "language": "instrumental",
  "weekRange": [16, 40],
  "playCount": 1520,
  "rating": 4.8,
  "createdAt": "2025-01-01"
}
```

### 5. API接口设计

#### 核心接口列表
```yaml
用户相关:
  POST   /api/auth/login          # 微信登录
  GET    /api/user/profile        # 获取用户信息
  PUT    /api/user/pregnancy      # 更新孕期信息
  PUT    /api/user/preferences    # 更新偏好设置

计划相关:
  GET    /api/plan/today          # 获取今日计划
  POST   /api/plan/generate       # 生成新计划
  PUT    /api/plan/complete       # 标记完成
  GET    /api/plan/history        # 历史计划

资源相关:
  GET    /api/resources/list      # 资源列表
  GET    /api/resources/:id       # 资源详情
  POST   /api/resources/feedback  # 资源反馈

统计相关:
  GET    /api/stats/summary       # 统计摘要
  GET    /api/stats/weekly        # 周统计
```

### 6. 性能优化策略

#### 6.1 加载优化
- 分包加载：主包 < 2MB，分包按功能模块划分
- 图片懒加载：使用 intersection-observer
- 预加载关键资源：下一曲音频预缓存

#### 6.2 渲染优化
- 虚拟列表：长列表使用 recycle-view
- 组件懒加载：非首屏组件延迟加载
- 减少 setData 调用：批量更新、局部更新

#### 6.3 网络优化
- 请求合并：减少请求次数
- 本地缓存：缓存计划和资源数据
- CDN加速：音频文件使用CDN

### 7. 安全设计

#### 7.1 数据安全
- 敏感数据加密存储
- HTTPS 传输
- 接口签名验证

#### 7.2 权限控制
- 基于角色的访问控制
- Token 有效期管理
- 操作日志记录

### 8. 监控与日志

#### 8.1 错误监控
- 前端错误上报
- 接口异常监控
- 性能监控

#### 8.2 用户行为分析
- 页面访问统计
- 功能使用分析
- 用户路径追踪

### 9. 开发规范

#### 9.1 代码规范
```javascript
// ESLint 配置
module.exports = {
  extends: ['eslint:recommended'],
  rules: {
    'indent': ['error', 2],
    'quotes': ['error', 'single'],
    'semi': ['error', 'always']
  }
}
```

#### 9.2 Git 提交规范
```
feat: 新功能
fix: 修复bug
docs: 文档更新
style: 代码格式
refactor: 重构
test: 测试
chore: 构建过程或辅助工具的变动
```

### 10. 部署方案

#### 10.1 开发环境
- 本地开发：微信开发者工具
- 调试：Chrome DevTools
- Mock数据：本地Mock服务

#### 10.2 测试环境
- 体验版小程序
- 测试云环境
- 自动化测试

#### 10.3 生产环境
- 正式版小程序
- 生产云环境
- 灰度发布策略

---

## 下一步行动

1. **环境搭建**：安装开发工具，初始化项目
2. **基础框架**：搭建项目基础结构
3. **核心功能**：实现MVP核心功能
4. **测试上线**：内测、优化、发布

---

**文档更新时间**: 2025-01-15