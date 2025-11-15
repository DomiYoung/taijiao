# 功能开发工作流 / Feature Development Workflow

开始执行功能开发工作流，包括需求分析、代码审查、文档生成和智能提交。

## 工作流步骤

### 1. 需求分析 (Brainstorm)
执行 AI 驱动的需求分析，探索实现方案：
```bash
superclaude brainstorm
```

### 2. 创建功能分支
```bash
git checkout -b feature/{{FEATURE_NAME}}
```

### 3. 开发阶段
使用 Claude Code 协助实现功能。

### 4. 代码审查
```bash
superclaude review -v
```

### 5. 生成文档
```bash
superclaude readme
superclaude docs
```

### 6. 智能提交
```bash
superclaude commit -i
```

### 7. 生成变更日志
```bash
superclaude changelog
```

## 注意事项
- 确保已安装 SuperClaude: `npm install -g superclaude`
- 确保在 Git 仓库中执行
- 使用 `-i` 标志进行交互式确认
- 使用 `-v` 标志查看详细输出