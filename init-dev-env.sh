#!/bin/bash

# ===================================
# 胎教小程序开发环境初始化脚本
# ===================================

echo "🚀 开始初始化胎教小程序开发环境..."

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 检查Node.js版本
check_node() {
    echo -e "${BLUE}检查 Node.js 环境...${NC}"
    if ! command -v node &> /dev/null; then
        echo -e "${RED}❌ Node.js 未安装${NC}"
        echo "请先安装 Node.js (推荐版本 16.x 或以上)"
        echo "下载地址: https://nodejs.org/"
        exit 1
    fi

    NODE_VERSION=$(node -v)
    echo -e "${GREEN}✅ Node.js 版本: $NODE_VERSION${NC}"
}

# 检查微信开发者工具
check_wechat_devtools() {
    echo -e "${BLUE}检查微信开发者工具...${NC}"
    if [[ "$OSTYPE" == "darwin"* ]]; then
        if [ -d "/Applications/wechatwebdevtools.app" ]; then
            echo -e "${GREEN}✅ 微信开发者工具已安装${NC}"
        else
            echo -e "${YELLOW}⚠️  微信开发者工具未安装${NC}"
            echo "请下载安装: https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html"
        fi
    else
        echo -e "${YELLOW}⚠️  请确保已安装微信开发者工具${NC}"
    fi
}

# 创建项目目录结构
create_project_structure() {
    echo -e "${BLUE}创建项目目录结构...${NC}"

    # 创建主目录
    mkdir -p taijiao-miniprogram
    cd taijiao-miniprogram

    # 创建小程序端目录结构
    mkdir -p miniprogram/{pages,components,services,utils,models,styles,images}
    mkdir -p miniprogram/pages/{index,player,library,statistics,profile}
    mkdir -p miniprogram/components/{audio-player,plan-card,progress-bar,touch-guide}

    # 创建云函数目录
    mkdir -p cloudfunctions/{login,getPlan,updateProgress,recommend}

    # 创建其他目录
    mkdir -p {docs,tests,config}

    echo -e "${GREEN}✅ 目录结构创建完成${NC}"
}

# 初始化npm项目
init_npm_project() {
    echo -e "${BLUE}初始化 npm 项目...${NC}"

    # 创建 package.json
    cat > package.json << 'EOF'
{
  "name": "taijiao-miniprogram",
  "version": "1.0.0",
  "description": "胎教小程序 - 新手爸妈的每日胎教助手",
  "main": "miniprogram/app.js",
  "scripts": {
    "dev": "npm run build:npm",
    "build:npm": "cd miniprogram && npm run build:npm",
    "lint": "eslint miniprogram --ext .js",
    "lint:fix": "eslint miniprogram --ext .js --fix"
  },
  "keywords": [
    "wechat",
    "miniprogram",
    "prenatal",
    "education"
  ],
  "author": "",
  "license": "MIT",
  "devDependencies": {
    "eslint": "^8.56.0",
    "eslint-config-standard": "^17.1.0",
    "miniprogram-api-typings": "^3.12.2"
  }
}
EOF

    # 创建小程序端 package.json
    cat > miniprogram/package.json << 'EOF'
{
  "name": "taijiao-miniprogram-client",
  "version": "1.0.0",
  "description": "胎教小程序客户端",
  "main": "app.js",
  "scripts": {
    "build:npm": "npm install"
  },
  "dependencies": {
    "@vant/weapp": "^1.11.5",
    "mobx-miniprogram": "^4.13.3",
    "mobx-miniprogram-bindings": "^2.1.5",
    "dayjs": "^1.11.10"
  }
}
EOF

    echo -e "${GREEN}✅ npm 项目初始化完成${NC}"
}

# 创建基础配置文件
create_config_files() {
    echo -e "${BLUE}创建基础配置文件...${NC}"

    # 创建 project.config.json
    cat > project.config.json << 'EOF'
{
  "description": "胎教小程序项目配置",
  "packOptions": {
    "ignore": [
      {
        "type": "file",
        "value": ".eslintrc.js"
      }
    ]
  },
  "miniprogramRoot": "miniprogram/",
  "cloudfunctionRoot": "cloudfunctions/",
  "setting": {
    "urlCheck": true,
    "es6": true,
    "enhance": true,
    "postcss": true,
    "preloadBackgroundData": false,
    "minified": true,
    "newFeature": false,
    "coverView": true,
    "nodeModules": true,
    "autoAudits": false,
    "showShadowRootInWxmlPanel": true,
    "scopeDataCheck": false,
    "uglifyFileName": false,
    "checkInvalidKey": true,
    "checkSiteMap": true,
    "uploadWithSourceMap": true,
    "compileHotReLoad": true,
    "lazyloadPlaceholderEnable": false,
    "useMultiFrameRuntime": true,
    "useApiHook": true,
    "useApiHostProcess": true,
    "babelSetting": {
      "ignore": [],
      "disablePlugins": [],
      "outputPath": ""
    },
    "useIsolateContext": false,
    "userConfirmedBundleSwitch": false,
    "packNpmManually": false,
    "packNpmRelationList": [],
    "minifyWXSS": true,
    "disableUseStrict": false,
    "showES6CompileOption": false,
    "useCompilerPlugins": false,
    "minifyWXML": true
  },
  "compileType": "miniprogram",
  "libVersion": "3.2.4",
  "appid": "YOUR_APPID_HERE",
  "projectname": "胎教小程序",
  "debugOptions": {
    "hidedInDevtools": []
  },
  "scripts": {},
  "staticServerOptions": {
    "baseURL": "",
    "servePath": ""
  },
  "isGameTourist": false,
  "simulatorType": "wechat",
  "simulatorPluginLibVersion": {},
  "cloudfunctionTemplateRoot": "cloudfunctionTemplate/",
  "watchOptions": {
    "ignore": []
  }
}
EOF

    # 创建 ESLint 配置
    cat > .eslintrc.js << 'EOF'
module.exports = {
  root: true,
  env: {
    es6: true,
    node: true
  },
  extends: [
    'eslint:recommended'
  ],
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module'
  },
  globals: {
    wx: 'readonly',
    App: 'readonly',
    Page: 'readonly',
    Component: 'readonly',
    getApp: 'readonly',
    getCurrentPages: 'readonly'
  },
  rules: {
    'indent': ['error', 2],
    'quotes': ['error', 'single'],
    'semi': ['error', 'always'],
    'no-console': 'off',
    'no-unused-vars': ['error', {
      'args': 'none',
      'varsIgnorePattern': '^_'
    }]
  }
};
EOF

    # 创建 .gitignore
    cat > .gitignore << 'EOF'
# Dependencies
node_modules/
miniprogram/node_modules/
miniprogram/miniprogram_npm/

# Build
dist/
build/

# IDE
.idea/
.vscode/
*.swp
*.swo
*~
.DS_Store

# Logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Local env files
.env.local
.env.*.local

# WeChat DevTools
project.private.config.json
EOF

    echo -e "${GREEN}✅ 配置文件创建完成${NC}"
}

# 创建基础小程序文件
create_miniprogram_files() {
    echo -e "${BLUE}创建基础小程序文件...${NC}"

    # 创建 app.js
    cat > miniprogram/app.js << 'EOF'
// app.js
App({
  onLaunch() {
    console.log('胎教小程序启动');

    // 初始化云开发环境
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: 'your-env-id',
        traceUser: true,
      });
    }

    // 检查更新
    this.checkUpdate();

    // 初始化全局数据
    this.initGlobalData();
  },

  checkUpdate() {
    const updateManager = wx.getUpdateManager();

    updateManager.onCheckForUpdate(function(res) {
      console.log('检查更新:', res.hasUpdate);
    });

    updateManager.onUpdateReady(function() {
      wx.showModal({
        title: '更新提示',
        content: '新版本已经准备好，是否重启应用？',
        success(res) {
          if (res.confirm) {
            updateManager.applyUpdate();
          }
        }
      });
    });
  },

  initGlobalData() {
    this.globalData = {
      userInfo: null,
      pregnancyInfo: null,
      todayPlan: null,
      audioContext: null
    };
  }
});
EOF

    # 创建 app.json
    cat > miniprogram/app.json << 'EOF'
{
  "pages": [
    "pages/index/index",
    "pages/player/player",
    "pages/library/library",
    "pages/statistics/statistics",
    "pages/profile/profile"
  ],
  "window": {
    "backgroundTextStyle": "light",
    "navigationBarBackgroundColor": "#FFB6C1",
    "navigationBarTitleText": "胎教小助手",
    "navigationBarTextStyle": "white"
  },
  "tabBar": {
    "color": "#999999",
    "selectedColor": "#FFB6C1",
    "backgroundColor": "#ffffff",
    "borderStyle": "white",
    "list": [
      {
        "pagePath": "pages/index/index",
        "text": "首页",
        "iconPath": "images/tabbar/home.png",
        "selectedIconPath": "images/tabbar/home-active.png"
      },
      {
        "pagePath": "pages/library/library",
        "text": "资源库",
        "iconPath": "images/tabbar/library.png",
        "selectedIconPath": "images/tabbar/library-active.png"
      },
      {
        "pagePath": "pages/statistics/statistics",
        "text": "统计",
        "iconPath": "images/tabbar/stats.png",
        "selectedIconPath": "images/tabbar/stats-active.png"
      },
      {
        "pagePath": "pages/profile/profile",
        "text": "我的",
        "iconPath": "images/tabbar/profile.png",
        "selectedIconPath": "images/tabbar/profile-active.png"
      }
    ]
  },
  "style": "v2",
  "sitemapLocation": "sitemap.json",
  "lazyCodeLoading": "requiredComponents"
}
EOF

    # 创建 app.wxss
    cat > miniprogram/app.wxss << 'EOF'
/**app.wxss**/
page {
  background-color: #f5f5f5;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  font-size: 14px;
  color: #333333;
}

/* 容器 */
.container {
  padding: 20rpx;
  box-sizing: border-box;
}

/* 卡片 */
.card {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.08);
}

/* 按钮 */
.btn-primary {
  background: linear-gradient(135deg, #FFB6C1 0%, #FFC0CB 100%);
  color: #ffffff;
  border-radius: 50rpx;
  padding: 20rpx 40rpx;
  font-size: 32rpx;
  font-weight: 500;
  text-align: center;
  border: none;
}

.btn-primary:active {
  opacity: 0.8;
}

/* 文本 */
.text-primary {
  color: #FFB6C1;
}

.text-secondary {
  color: #999999;
}

.text-small {
  font-size: 24rpx;
}

/* Flex布局 */
.flex {
  display: flex;
}

.flex-center {
  display: flex;
  align-items: center;
  justify-content: center;
}

.flex-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
EOF

    echo -e "${GREEN}✅ 小程序基础文件创建完成${NC}"
}

# 创建首页文件
create_index_page() {
    echo -e "${BLUE}创建首页文件...${NC}"

    # 创建 index.js
    cat > miniprogram/pages/index/index.js << 'EOF'
// pages/index/index.js
Page({
  data: {
    userInfo: null,
    pregnancyWeek: 0,
    todayPlan: [],
    completedCount: 0,
    totalCount: 3
  },

  onLoad() {
    this.checkAuth();
    this.loadTodayPlan();
  },

  // 检查授权状态
  checkAuth() {
    wx.getSetting({
      success: (res) => {
        if (res.authSetting['scope.userInfo']) {
          this.getUserInfo();
        }
      }
    });
  },

  // 获取用户信息
  getUserInfo() {
    // 实现获取用户信息逻辑
  },

  // 加载今日计划
  loadTodayPlan() {
    // 模拟数据
    this.setData({
      pregnancyWeek: 20,
      todayPlan: [
        {
          id: 1,
          time: '早间',
          type: 'music',
          title: '莫扎特胎教音乐',
          duration: 300,
          completed: false
        },
        {
          id: 2,
          time: '午间',
          type: 'story',
          title: '小王子（中英双语）',
          duration: 180,
          completed: false
        },
        {
          id: 3,
          time: '晚间',
          type: 'interaction',
          title: '爸爸的话',
          duration: 120,
          completed: false
        }
      ]
    });
  },

  // 开始胎教
  startSession(e) {
    const { id } = e.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/player/player?id=${id}`
    });
  },

  // 快速开始
  quickStart() {
    const nextSession = this.data.todayPlan.find(item => !item.completed);
    if (nextSession) {
      this.startSession({ currentTarget: { dataset: { id: nextSession.id } } });
    }
  }
});
EOF

    # 创建 index.wxml
    cat > miniprogram/pages/index/index.wxml << 'EOF'
<!--pages/index/index.wxml-->
<view class="container">
  <!-- 孕周信息卡片 -->
  <view class="week-card card">
    <view class="flex-between">
      <view>
        <text class="week-title">孕期第{{pregnancyWeek}}周</text>
        <view class="week-desc text-secondary text-small">宝宝像香蕉一样大了</view>
      </view>
      <view class="week-progress">
        <text class="text-primary">{{completedCount}}/{{totalCount}}</text>
        <text class="text-small text-secondary"> 今日完成</text>
      </view>
    </view>
  </view>

  <!-- 今日计划 -->
  <view class="plan-section">
    <view class="section-title flex-between">
      <text class="title">今日胎教计划</text>
      <text class="text-small text-primary">查看全部 ></text>
    </view>

    <view class="plan-list">
      <block wx:for="{{todayPlan}}" wx:key="id">
        <view class="plan-card card" bindtap="startSession" data-id="{{item.id}}">
          <view class="flex-between">
            <view class="plan-info">
              <view class="plan-time text-small text-secondary">{{item.time}}</view>
              <view class="plan-title">{{item.title}}</view>
              <view class="plan-duration text-small text-secondary">时长：{{item.duration/60}}分钟</view>
            </view>
            <view class="plan-status">
              <view wx:if="{{item.completed}}" class="status-completed">✓</view>
              <view wx:else class="status-pending">开始</view>
            </view>
          </view>
        </view>
      </block>
    </view>
  </view>

  <!-- 快速开始按钮 -->
  <view class="quick-start">
    <button class="btn-primary" bindtap="quickStart">
      快速开始今日胎教
    </button>
  </view>
</view>
EOF

    # 创建 index.wxss
    cat > miniprogram/pages/index/index.wxss << 'EOF'
/* pages/index/index.wxss */
.week-card {
  background: linear-gradient(135deg, #FFE4E1 0%, #FFF0F5 100%);
  margin-bottom: 30rpx;
}

.week-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}

.week-desc {
  margin-top: 8rpx;
}

.week-progress {
  text-align: center;
}

.section-title {
  padding: 20rpx 0;
}

.section-title .title {
  font-size: 32rpx;
  font-weight: 500;
}

.plan-card {
  margin-bottom: 20rpx;
}

.plan-info {
  flex: 1;
}

.plan-time {
  margin-bottom: 8rpx;
}

.plan-title {
  font-size: 30rpx;
  margin-bottom: 8rpx;
}

.plan-status {
  padding: 0 20rpx;
}

.status-completed {
  color: #52c41a;
  font-size: 36rpx;
}

.status-pending {
  background: #FFB6C1;
  color: white;
  padding: 8rpx 20rpx;
  border-radius: 20rpx;
  font-size: 26rpx;
}

.quick-start {
  position: fixed;
  bottom: 40rpx;
  left: 20rpx;
  right: 20rpx;
}
EOF

    # 创建 index.json
    cat > miniprogram/pages/index/index.json << 'EOF'
{
  "usingComponents": {},
  "navigationBarTitleText": "胎教小助手"
}
EOF

    echo -e "${GREEN}✅ 首页创建完成${NC}"
}

# 安装依赖
install_dependencies() {
    echo -e "${BLUE}安装项目依赖...${NC}"

    # 安装根目录依赖
    npm install

    # 安装小程序端依赖
    cd miniprogram
    npm install
    cd ..

    echo -e "${GREEN}✅ 依赖安装完成${NC}"
}

# 创建启动脚本
create_start_script() {
    echo -e "${BLUE}创建启动脚本...${NC}"

    cat > start.sh << 'EOF'
#!/bin/bash
echo "🚀 启动胎教小程序开发环境"
echo ""
echo "请执行以下步骤："
echo "1. 打开微信开发者工具"
echo "2. 导入项目，选择 $(pwd)/taijiao-miniprogram 目录"
echo "3. 填写 AppID (测试号或真实AppID)"
echo "4. 点击编译运行"
echo ""
echo "📚 开发文档："
echo "- 需求文档: docs/"
echo "- 技术架构: docs/TECHNICAL_ARCHITECTURE_2025-01-15.md"
echo ""
echo "💡 常用命令："
echo "- npm run dev     : 构建npm"
echo "- npm run lint    : 代码检查"
echo "- npm run lint:fix: 自动修复"
echo ""
echo "Happy Coding! 🎉"
EOF

    chmod +x start.sh

    echo -e "${GREEN}✅ 启动脚本创建完成${NC}"
}

# 主函数
main() {
    echo ""
    echo "============================================"
    echo "   胎教小程序 - 开发环境初始化工具"
    echo "============================================"
    echo ""

    # 执行检查
    check_node
    check_wechat_devtools

    # 创建项目
    create_project_structure
    init_npm_project
    create_config_files
    create_miniprogram_files
    create_index_page

    # 安装依赖
    read -p "是否立即安装依赖? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        install_dependencies
    fi

    create_start_script

    echo ""
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}🎉 胎教小程序开发环境初始化完成！${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo ""
    echo "项目位置: $(pwd)/taijiao-miniprogram"
    echo ""
    echo "下一步："
    echo "1. cd taijiao-miniprogram"
    echo "2. ./start.sh 查看启动说明"
    echo ""
}

# 执行主函数
main