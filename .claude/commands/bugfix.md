# Bug 修复工作流 / Bug Fix Workflow

执行 Bug 修复工作流，包括问题分析、修复验证和发布说明生成。

## 工作流步骤

### 1. Bug 分析
```bash
superclaude review -v
```

### 2. 创建修复分支
```bash
git checkout -b hotfix/{{BUG_DESCRIPTION}}
```

### 3. 调试和修复
使用 Claude Code 分析并修复 bug。

### 4. 验证修复
```bash
superclaude review
```

### 5. 添加注释
```bash
superclaude annotate
```

### 6. 提交修复
```bash
superclaude commit -i
```

### 7. 生成发布说明
```bash
superclaude changelog
```

## 注意事项
- 确保已安装 SuperClaude: `npm install -g superclaude`
- 确保在 Git 仓库中执行
- 建议先创建 bug 复现用例
- 修复后进行回归测试