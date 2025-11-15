# 优化拓展工作流 / Optimization Workflow

执行性能优化和代码改进工作流，包括性能分析、迭代优化和基准测试。

## 工作流步骤

### 1. 性能分析
```bash
superclaude review -v
```

### 2. 探索优化机会
```bash
superclaude brainstorm
```

### 3. 创建优化分支
```bash
git checkout -b enhance/{{OPTIMIZATION_TARGET}}
```

### 4. 迭代优化
执行多轮优化并验证：
```bash
# 第一轮审查
superclaude review

# 应用优化后提交
superclaude commit "perf: optimization round 1"

# 第二轮审查（如需要）
superclaude review -v
```

### 5. 更新文档
```bash
superclaude docs
```

### 6. 最终审查和提交
```bash
superclaude review -v
superclaude commit -i
```

### 7. 生成变更日志
```bash
superclaude changelog
```

## 注意事项
- 确保已安装 SuperClaude: `npm install -g superclaude`
- 优化前先进行性能基准测试
- 每次优化后验证功能完整性
- 记录优化前后的性能指标