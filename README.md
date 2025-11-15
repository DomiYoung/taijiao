# 胎教小程序

专为准爸爸妈妈设计的智能胎教助手，通过每日科学化的胎教计划，帮助家长轻松完成优质的胎教活动。

## 核心价值

- **每天2分钟**：给宝宝最好的声音陪伴
- **新手爸爸友好**：3步开始胎教之旅
- **科学验证**：宝宝出生后会认识爸爸的声音

## 技术栈

### 前端
- **框架**: 微信小程序原生 + TypeScript
- **UI库**: WeUI
- **状态管理**: MobX
- **音频播放**: wx.createInnerAudioContext API

### 后端
- **开发语言**: Node.js + TypeScript
- **Web框架**: Nest.js
- **推荐引擎**: Python + FastAPI
- **数据库**: MongoDB + Redis
- **对象存储**: 腾讯云COS

## 项目结构

```
taijiao/
├── miniprogram/              # 小程序源码
│   ├── app.ts               # 小程序入口
│   ├── app.json             # 小程序配置
│   ├── app.wxss             # 全局样式
│   ├── pages/               # 页面目录
│   │   ├── index/          # 首页
│   │   ├── player/         # 播放页
│   │   └── profile/        # 我的页
│   ├── components/         # 组件目录
│   ├── services/           # API服务层
│   ├── utils/              # 工具函数
│   ├── store/              # MobX状态管理
│   └── assets/             # 资源文件
├── docs/                    # 文档目录
├── package.json             # npm配置
├── tsconfig.json            # TypeScript配置
└── project.config.json      # 小程序项目配置
```

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境

在微信开发者工具中导入项目，使用测试 AppID 或申请正式 AppID。

### 3. 编译 TypeScript

```bash
# 监听模式（开发）
npm run dev

# 构建（生产）
npm run build
```

### 4. 运行项目

在微信开发者工具中点击"编译"按钮运行项目。

## 开发规范

### TypeScript

- 所有代码使用 TypeScript 编写
- 严格模式开启
- 定义清晰的接口和类型

### 代码风格

- 使用 ESLint 进行代码检查
- 遵循微信小程序最佳实践
- 保持代码简洁和可读性

### Git 提交规范

```
feat: 新功能
fix: Bug修复
docs: 文档更新
style: 代码格式调整
refactor: 重构
test: 测试相关
chore: 构建/工具链更新
```

## 主要功能

### P0+ MVP功能（3周开发）

#### Week 1: 基础功能
- 项目框架搭建 ✅
- 用户认证与孕期管理
- 新手引导系统
- 音频播放功能
- 首页计划展示

#### Week 2: 核心功能
- 每日计划生成算法
- 资源库管理系统
- MVP资源内容准备
- 智能推荐算法
- 用户反馈系统
- "换一换"功能

#### Week 3: 完善和测试
- 爸爸专属模式完善
- 统计报告功能
- 智能提醒系统
- 基础成就系统
- 连续天数保护机制
- 性能优化
- 安全措施和测试

## API 文档

详见 `docs/04_技术架构文档.md` 中的 API 设计章节。

## 性能要求

- 页面加载时间 <2秒
- 音频加载时间 <3秒
- API响应时间 <100ms
- 支持并发用户 1000+

## 安全性要求

- 用户数据加密存储
- HTTPS传输
- 敏感信息脱敏
- 定期安全审计

## 验收标准（MVP阶段）

- ✅ 新用户2分钟内完成首次胎教
- ✅ 核心流程无阻塞bug
- ✅ 内测用户完成率>60%
- ✅ 基础资源库100个资源全部上线

## 开发进度

使用 Task Master AI 进行项目管理：

```bash
# 查看所有任务
task-master list

# 查看下一个任务
task-master next

# 查看特定任务详情
task-master show 1

# 标记任务完成
task-master set-status --id=1 --status=done
```

详见：`.taskmaster/tasks/tasks.json`

## 许可证

MIT

## 联系方式

如有问题或建议，请联系开发团队。
