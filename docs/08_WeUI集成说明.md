# WeUI 组件库集成说明

## 概述

WeUI 是微信官方的小程序 UI 组件库，本项目将集成 WeUI 来提供统一的用户界面体验。

## 安装步骤

### 方法 1: npm 安装（推荐）

```bash
npm install weui-miniprogram --save
```

### 方法 2: 手动下载

1. 访问 [WeUI 小程序版](https://github.com/wechat-miniprogram/weui-miniprogram)
2. 下载最新版本
3. 将 `dist` 目录复制到项目的 `miniprogram/` 目录下
4. 重命名为 `weui-miniprogram`

## 配置

### 1. 构建 npm（方法 1 需要）

在微信开发者工具中：
1. 点击工具 → 构建 npm
2. 等待构建完成

### 2. 在 app.json 中引入全局样式

```json
{
  "usingComponents": {},
  "style": "v2"
}
```

### 3. 在页面中使用组件

在页面的 `.json` 配置文件中引入需要的组件：

```json
{
  "usingComponents": {
    "mp-button": "weui-miniprogram/button/button",
    "mp-cells": "weui-miniprogram/cells/cells",
    "mp-cell": "weui-miniprogram/cell/cell",
    "mp-dialog": "weui-miniprogram/dialog/dialog",
    "mp-form": "weui-miniprogram/form/form",
    "mp-loading": "weui-miniprogram/loading/loading"
  }
}
```

## 常用组件

### 1. 按钮 (Button)

```xml
<mp-button type="primary" bindtap="onButtonTap">主要按钮</mp-button>
<mp-button type="default">默认按钮</mp-button>
<mp-button type="warn">警告按钮</mp-button>
```

### 2. 单元格 (Cells)

```xml
<mp-cells>
  <mp-cell title="标题" value="内容"></mp-cell>
  <mp-cell title="带图标" value="内容" icon="/assets/images/icon.png"></mp-cell>
  <mp-cell title="可点击" value="详情" link bindtap="onCellTap"></mp-cell>
</mp-cells>
```

### 3. 表单 (Form)

```xml
<mp-form id="form" models="{{formData}}">
  <mp-cells>
    <mp-cell title="输入框">
      <input class="weui-input" model:value="{{formData.name}}" />
    </mp-cell>
  </mp-cells>
</mp-form>
```

### 4. 对话框 (Dialog)

```javascript
// 在页面 JS 中
wx.showModal({
  title: '提示',
  content: '这是一个对话框',
  success: (res) => {
    if (res.confirm) {
      console.log('用户点击确定');
    }
  }
});
```

### 5. 加载提示 (Loading)

```xml
<mp-loading show="{{isLoading}}" tips="加载中..."></mp-loading>
```

## 样式定制

### 全局主题色

在 `app.wxss` 中定义主题色：

```css
page {
  --weui-BG-0: #FFFFFF;
  --weui-BG-1: #F5F5F5;
  --weui-BRAND: #6C63FF;
  --weui-REDORANGE: #FF6146;
  --weui-BLUE: #10AEFF;
  --weui-GREEN: #07C160;
  --weui-ORANGE: #FFB74D;
  --weui-RED: #F44336;
  --weui-YELLOW: #FFC107;
}
```

### 自定义组件样式

```css
/* 修改按钮样式 */
.custom-button {
  border-radius: 24rpx !important;
  box-shadow: 0 4rpx 12rpx rgba(108, 99, 255, 0.3);
}
```

## 本项目使用的 WeUI 组件

### 首页
- `mp-cells`, `mp-cell` - 用户信息和场次列表
- `mp-button` - 播放按钮和操作按钮

### 播放页
- `mp-slider` - 进度条
- `mp-dialog` - 反馈对话框
- `mp-icon` - 控制图标

### 我的页
- `mp-cells`, `mp-cell` - 菜单列表
- `mp-badge` - 徽章提示
- `mp-avatar` - 用户头像

## 注意事项

1. **版本兼容性**: 确保微信小程序基础库版本 >= 2.2.1
2. **性能优化**: 只引入需要的组件，避免全局引入
3. **样式覆盖**: 使用 `!important` 谨慎，优先使用 CSS 变量定制
4. **响应式**: WeUI 已适配不同屏幕尺寸，使用 rpx 单位

## 替代方案

如果 WeUI 不满足需求，可以考虑：

1. **Vant Weapp** - 更丰富的组件库
2. **ColorUI** - 高颜值的组件库
3. **自定义组件** - 完全控制样式和行为

## 参考资源

- [WeUI 官方文档](https://wechat-miniprogram.github.io/weui/docs/)
- [WeUI 小程序版 GitHub](https://github.com/wechat-miniprogram/weui-miniprogram)
- [WeUI 设计规范](https://weui.io/)

## 开发建议

1. **先熟悉组件**: 在使用前先阅读组件文档
2. **保持一致性**: 整个项目使用统一的组件风格
3. **合理定制**: 根据设计稿适度定制，不要过度修改
4. **测试兼容性**: 在多个设备和微信版本上测试

---

**集成状态**: ⏳ 待安装

**下一步**: 执行 `npm install weui-miniprogram --save` 并在微信开发者工具中构建 npm
