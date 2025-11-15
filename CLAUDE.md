# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This repository contains an automated installation and configuration script for Claude Code CLI with custom API endpoint support. The script is designed to work across multiple platforms including macOS, Linux, WSL, and provides intelligent detection and repair of common installation issues.

## Key Script Features

### Installation Script (`install.sh`)

**Purpose**: Comprehensive Claude Code CLI installer with multi-platform support and intelligent configuration management.

**Key Capabilities**:
- Multi-platform detection (macOS, Linux, WSL, Windows Git Bash)
- Automatic dependency installation (Node.js, npm, jq, Python)
- Claude CLI installation problem detection and repair
- nvm vs Homebrew npm conflict resolution
- Custom API endpoint configuration
- Automatic environment variable setup
- Configuration backup and restore functionality

**Critical Architecture Points**:

1. **Environment Detection System** (Lines 43-104)
   - Detects OS type: macOS, Linux, WSL, Windows bash
   - Identifies Linux distribution for package manager selection
   - Handles special cases like WSL with PowerShell fallback

2. **Claude CLI Detection & Repair** (Lines 282-710)
   - `detect_claude_installation()`: Identifies installation method (nvm, Homebrew, native)
   - `detect_and_fix_claude()`: Main orchestration for fixing nvm-related issues
   - `complete_cleanup_claude()`: Backup configs before cleanup
   - `backup_claude_configs()`: Comprehensive config backup with timestamps

3. **Installation Methods**:
   - **nvm npm** (problematic): Breaks when Node.js version switches
   - **Homebrew npm** (recommended for macOS): Stable, independent of nvm
   - **System npm** (Linux): Standard global installation
   - **Native** (`.local/bin`): User-level installation without npm

4. **Configuration Strategy** (Lines 836-1161):
   - Environment variables: `ANTHROPIC_BASE_URL`, `ANTHROPIC_AUTH_TOKEN`
   - Shell config files: `.zshrc`, `.bashrc`, `.bash_profile`, `.profile`
   - Immediate application without logout via wrapper script
   - Smart wrapper (`/usr/bin/claude`) auto-loads config on each run

5. **API Configuration**:
   - API keys stored ONLY in environment variables (security best practice)
   - Custom base URL support (default: `https://api5.ai`)
   - Auto-removal of API keys from JSON config files if found

## Running the Installation Script

```bash
# Download and execute remotely
curl -sSL https://1.api5.ai/install.sh | bash

# Or with environment variables
export CLAUDE_API_KEY="your-key-here"
export CLAUDE_API_URL="https://api5.ai"
curl -sSL https://1.api5.ai/install.sh | bash

# Local execution
bash install.sh
```

## Important Behavioral Notes

### For macOS Systems
- Skips creation of `~/.claude.json` file (uses only environment variables)
- Detects default shell (zsh vs bash) for config file selection
- Prefers `.zshrc` for zsh, `.bash_profile` for bash
- Skips system-level `/etc/environment` modifications

### For Linux/WSL Systems
- Creates `~/.claude.json` with API base URL configuration
- Writes to `/etc/environment` when sudo available
- Updates multiple shell config files for root users
- Handles various package managers (apt, yum, pacman, zypper)

### nvm Conflict Resolution
The script detects when Claude CLI is installed via nvm's npm, which causes issues:
- **Problem**: Claude becomes unavailable when switching Node.js versions
- **Solution**: Offers to reinstall via Homebrew npm (macOS) or system npm (Linux)
- **Process**: Backup configs → Complete cleanup → Install via stable method → Restore configs

### Immediate Configuration Application
Uses a wrapper script approach to avoid requiring logout:
1. Backs up original `claude` binary to `claude.original`
2. Creates wrapper script at `/usr/bin/claude` that:
   - Reads configuration from environment/files
   - Exports variables
   - Executes original binary with config
3. Fallback to `~/.local/bin/claude` for non-sudo users

## Configuration File Locations

**User-level configs** (checked by script):
- `~/.claude/settings.json`
- `~/.claude/claude.json`
- `.claude/settings.json`
- `.claude/settings.local.json`

**Shell configs** (modified by script):
- `~/.zshrc` (macOS default for zsh)
- `~/.bash_profile` (macOS bash, login shells)
- `~/.bashrc` (Linux bash, interactive shells)
- `~/.profile` (root user fallback)

**System configs**:
- `/etc/environment` (Linux only, requires sudo)

## Security Considerations

1. **API Key Storage**: Only stored in environment variables, never in JSON files
2. **Config Backup**: Timestamped backups created before any cleanup operation
3. **Permission Checks**: Validates sudo access before system-level modifications
4. **Wrapper Security**: Wrapper script validates config presence before execution

## Troubleshooting Common Issues

**Claude command not found after installation**:
```bash
# Reload shell configuration
source ~/.zshrc  # or ~/.bashrc

# Or restart terminal
```

**nvm version switching breaks Claude**:
- Script detects this automatically and offers repair
- Choose option 1 (Homebrew npm) when prompted
- Installs Homebrew Node.js alongside nvm without conflicts

**Config not taking effect**:
- Script creates wrapper for immediate effect
- Check `echo $ANTHROPIC_BASE_URL` to verify environment variables
- Run `claude --version` to test

**Restore original Claude**:
```bash
claude-restore  # Restores pre-wrapper installation
```

## Code Quality Notes

- Extensive error handling with colored output (RED, GREEN, YELLOW, CYAN)
- Defensive programming: checks command existence before use
- Timeout handling for potentially hanging commands
- Backup before destructive operations
- Platform-specific logic well-separated
- Root user special handling throughout

## SuperClaude Integration and Intelligent Workflows

### 🚀 真实可执行的 SC 指令集

**完整的 SuperClaude 指令系统** - 所有命令均可真实执行，支持智能调度和专家角色自动激活：

#### 核心开发指令
- `/sc:implement` - 功能实现，自动激活相关专家（Frontend/Backend/Security）
- `/sc:build` - 项目构建，自动检测框架和优化
- `/sc:design` - 系统设计，架构和API接口设计
- `/sc:test` - 测试执行，生成覆盖率报告

#### 分析优化指令
- `/sc:analyze` - 多维度代码分析（质量/安全/性能/架构）
- `/sc:improve` - 系统性代码改进，基于证据的增强
- `/sc:cleanup` - 技术债务清理，代码优化
- `/sc:troubleshoot` - 问题诊断和解决

#### 项目管理指令
- `/sc:task` - 复杂任务管理，跨会话持久化
- `/sc:workflow` - 生成结构化实施工作流
- `/sc:estimate` - 开发工作量估算
- `/sc:spawn` - 任务分解和并行执行

#### 文档知识指令
- `/sc:document` - 创建专注的文档
- `/sc:explain` - 清晰解释代码和概念
- `/sc:index` - 生成项目知识库
- `/sc:load` - 加载项目上下文

#### 版本控制指令
- `/sc:git` - Git操作和智能提交消息

### 🎭 智能专家调度系统

当我分析你的需求后，会自动调度合适的专家角色和指令序列：

#### 工作流 1: 功能开发 (Feature Development)
**触发**: "实现功能", "添加功能", "开发新功能", "create feature"

**有序调度流程**：
```bash
1. /sc:load          # 加载项目上下文，理解现有代码结构
2. /sc:design        # 设计系统架构和API接口
3. /sc:implement     # 实现功能（自动激活Frontend/Backend专家）
4. /sc:test          # 生成测试用例并执行
5. /sc:document      # 创建功能文档
6. /sc:git           # 智能提交和版本控制
```

#### 工作流 2: Bug修复 (Bug Fix)
**触发**: "修复bug", "解决问题", "fix issue", "debug"

**有序调度流程**：
```bash
1. /sc:analyze --focus security   # 分析问题根源
2. /sc:troubleshoot               # 诊断和定位问题
3. /sc:implement --type fix       # 实现修复（激活相关专家）
4. /sc:test                       # 验证修复和回归测试
5. /sc:git                        # 提交修复
```

#### 工作流 3: 优化拓展 (Optimization)
**触发**: "优化性能", "重构代码", "改进", "optimize"

**有序调度流程**：
```bash
1. /sc:analyze --focus performance  # 性能分析
2. /sc:improve                      # 系统性改进
3. /sc:cleanup                      # 清理技术债务
4. /sc:test                         # 性能测试
5. /sc:document                     # 更新文档
6. /sc:git                          # 提交优化
```

### 🤖 自动专家角色激活

每个 SC 指令会根据上下文自动激活相应的专家角色：

| 指令 | 自动激活的专家角色 | 专注领域 |
|------|-------------------|----------|
| `/sc:implement` | Frontend, Backend, Security | 根据功能类型动态选择 |
| `/sc:analyze` | Analyzer, Security, Performance | 深度分析和问题识别 |
| `/sc:design` | Architect, Frontend, Backend | 系统架构和接口设计 |
| `/sc:improve` | Refactorer, Performance, QA | 代码质量和性能优化 |
| `/sc:troubleshoot` | Analyzer, QA, DevOps | 问题诊断和解决 |
| `/sc:test` | QA, Security | 测试策略和执行 |
| `/sc:document` | Scribe, Mentor | 文档创建和知识传递 |

### 📊 真实执行示例

当你描述需求时，我会：

1. **需求分析** - 理解你要做什么
2. **选择工作流** - 确定是功能开发、Bug修复还是优化
3. **有序调度** - 按顺序执行相应的 SC 指令
4. **专家协作** - 每个指令自动激活合适的专家角色
5. **结果整合** - 综合所有专家输出，完成任务

**实际执行示例**：
```bash
# 你说："帮我实现用户认证功能"
# 我会依次执行：
/sc:load          # 1. 加载项目上下文
/sc:design        # 2. 设计认证架构（激活Architect + Security专家）
/sc:implement     # 3. 实现功能（激活Backend + Security专家）
/sc:test          # 4. 测试（激活QA + Security专家）
/sc:document      # 5. 文档（激活Scribe专家）
/sc:git           # 6. 提交（激活DevOps专家）

# 你说："API响应太慢了"
# 我会依次执行：
/sc:analyze --focus performance  # 1. 性能分析（激活Performance专家）
/sc:troubleshoot                 # 2. 问题诊断（激活Analyzer专家）
/sc:improve                      # 3. 改进（激活Refactorer + Performance专家）
/sc:test                         # 4. 性能测试（激活QA专家）
```

### 🔧 手动触发

你也可以直接执行特定指令：
```bash
/sc:analyze          # 直接执行代码分析
/sc:implement        # 直接执行功能实现
/sc:troubleshoot     # 直接执行问题诊断
```

所有这些都是**真实可执行**的命令，不是模拟。每个命令都会激活相应的专家角色，并按需求有序调度执行。

### SuperClaude Advanced Commands with MCP Integration

**Core Commands with MCP Flags**:
- `superclaude commit` - AI-powered commit messages
  - With `--seq` / `--sequential` - Enable Sequential thinking for complex analysis
  - With `--c7` / `--context7` - Enable Context7 for library documentation
  - With `--think` - Multi-file analysis (~4K tokens)
  - With `--think-hard` - Deep architectural analysis (~10K tokens)

- `superclaude review` - Code review with security and quality analysis
  - With `--magic` - UI component analysis
  - With `--play` / `--playwright` - E2E testing validation

- `superclaude brainstorm` - Feature ideation and architecture planning
  - With `--task` - Task master AI for complex project management
  - With `--delegate` - Sub-agent delegation for parallel processing

### Workflow 1: Feature Development (功能开发)

**Trigger Patterns**: "实现功能", "添加功能", "开发新功能", "create feature", "implement", "add capability"

**Real Executable Commands**:
```bash
# 1. Requirements Analysis - 真实可执行
superclaude brainstorm

# 2. Create Feature Branch - 真实可执行
git checkout -b feature/new-feature

# 3. Development Phase
# Claude Code will assist with implementation

# 4. Code Review - 真实可执行
superclaude review -v

# 5. Documentation Generation - 真实可执行
superclaude readme
superclaude docs

# 6. Smart Commit - 真实可执行 (交互式)
superclaude commit -i

# 7. Changelog Generation - 真实可执行
superclaude changelog
```

**MCP Server Activation**:
- **Sequential**: For complex feature logic and multi-step implementation
- **Context7**: For framework patterns and best practices
- **Magic**: For UI components (if frontend feature)
- **Task Master**: For breaking down complex features into subtasks

### Workflow 2: Bug Fix (Bug修复)

**Trigger Patterns**: "修复bug", "解决问题", "fix issue", "debug", "repair", "故障排查"

**Real Executable Commands**:
```bash
# 1. Bug Analysis - 真实可执行
superclaude review -v

# 2. Create Hotfix Branch - 真实可执行
git checkout -b hotfix/bug-fix

# 3. Debug with Claude Code assistance
# I'll help analyze and fix the bug

# 4. Test and Validate Fix - 真实可执行
superclaude review

# 5. Add Annotations - 真实可执行
superclaude annotate

# 6. Commit Fix - 真实可执行 (交互式)
superclaude commit -i

# 7. Generate Release Notes - 真实可执行
superclaude changelog
```

**MCP Server Activation**:
- **Sequential**: Root cause analysis and systematic debugging
- **Playwright**: Automated testing and regression validation
- **Think Modes**: Deep analysis for complex bugs

### Workflow 3: Optimization & Enhancement (优化拓展)

**Trigger Patterns**: "优化性能", "重构代码", "改进", "enhance", "optimize", "refactor", "improve"

**Real Executable Commands**:
```bash
# 1. Performance Analysis - 真实可执行
superclaude review -v

# 2. Identify Opportunities - 真实可执行
superclaude brainstorm

# 3. Create Enhancement Branch - 真实可执行
git checkout -b enhance/optimization

# 4. Iterative Optimization
# Multiple optimization passes with Claude Code
superclaude review
superclaude commit "perf: optimization pass 1"

# 5. Documentation Update - 真实可执行
superclaude docs

# 6. Final Review and Commit - 真实可执行
superclaude review -v
superclaude commit -i

# 7. Changelog - 真实可执行
superclaude changelog
```

**MCP Server Activation**:
- **Sequential**: Systematic optimization analysis
- **Context7**: Best practices and performance patterns
- **Magic**: UI/UX improvements
- **Playwright**: Performance benchmarking
- **Delegate**: Parallel analysis of multiple files

### Intelligent Command Selection

When you describe a task, I will:

1. **Analyze Intent**: Determine if it's feature development, bug fix, or optimization
2. **Execute Real Commands**: Run actual SuperClaude commands (not simulated)
3. **Use Slash Commands**: Execute `/feature`, `/bugfix`, or `/optimize` as appropriate
4. **Run Workflow**: Execute the complete workflow sequence with real commands

**Real Examples - I will actually execute these**:

```bash
# User: "帮我实现一个用户认证功能"
# I'll execute:
/feature  # 或者直接运行 superclaude brainstorm

# User: "这个API响应太慢了，需要优化"
# I'll execute:
/optimize  # 或者直接运行 superclaude review -v

# User: "登录功能有bug，用户无法登录"
# I'll execute:
/bugfix  # 或者直接运行 superclaude review -v
```

**Direct Command Execution**:
我会根据你的需求直接执行以下命令：
- `superclaude commit` - 智能生成提交信息
- `superclaude review` - 代码审查
- `superclaude brainstorm` - 功能设计和方案探索
- `superclaude readme` - 生成README文档
- `superclaude docs` - 生成技术文档
- `superclaude changelog` - 生成变更日志
- `superclaude annotate` - 添加代码注释

### Advanced MCP Server Usage

**Sequential Thinking Levels**:
- `--think` (4K tokens): Module-level analysis
- `--think-hard` (10K tokens): System-wide analysis
- `--ultrathink` (32K tokens): Critical redesign (rarely needed)

**Context7 Integration**:
- Auto-activates for library imports and framework questions
- Provides official documentation and best practices
- Pattern matching for implementation

**Magic UI Server**:
- Component generation for React/Vue/Angular
- Design system integration
- Accessibility compliance

**Playwright Testing**:
- E2E test execution
- Performance benchmarking
- Cross-browser validation

**Task Master AI**:
- Complex project breakdown
- Multi-session task management
- Dependency tracking

### Parallel Processing with Delegation

For large-scale operations, I'll use delegation flags:
- `--delegate files`: Parallel file analysis
- `--delegate folders`: Directory-level parallel processing
- `--concurrency [n]`: Control parallel agent count
- `--aggregate-results`: Combine parallel analysis results

### Custom Workflow Triggers

You can also explicitly request a workflow:
- "运行功能开发流程" → Feature Development Workflow
- "执行bug修复流程" → Bug Fix Workflow
- "启动优化流程" → Optimization Workflow

I'll adapt the workflow based on your project context and automatically select the most appropriate MCP servers and thinking depth.

## Task Master AI MCP Server Configuration

This project is configured with **Task Master AI**, an advanced MCP server for AI-driven project management and task orchestration.

### What is Task Master AI?

Task Master AI is a comprehensive task management system specifically designed for AI-assisted development workflows. It provides:

✅ **Intelligent Task Breakdown** - Automatically decompose PRDs (Product Requirements Documents) into manageable tasks
✅ **Dependency Management** - Track task dependencies and optimal execution order
✅ **Complexity Analysis** - Assess task difficulty and estimate effort
✅ **Multi-Model Support** - Leverage Claude, Google Gemini, OpenAI, and other AI providers
✅ **Workflow Tracking** - Monitor development progress and task status
✅ **44 MCP Tools** - Rich toolset for comprehensive project management

### Configuration

The Task Master AI MCP server is configured in this project's `.clauderc` file:

```json
{
  "mcpServers": {
    "taskmaster-ai": {
      "command": "npx",
      "args": ["-y", "--package=task-master-ai", "task-master-ai"],
      "env": {
        "GOOGLE_API_KEY": "AIzaSyAtAwELd5hqRPuxYqRoOn1-adyfCjNxmfA"
      }
    }
  }
}
```

### Installation

Task Master AI is installed via npm and runs through npx:

```bash
# Verify installation
npx -y --package=task-master-ai task-master-ai --version

# Check MCP server status in Claude Code
claude mcp list
```

### Usage with SuperClaude Commands

Task Master AI integrates seamlessly with SuperClaude commands:

```bash
# Project planning with Task Master AI
/sc:task "Implement user authentication system"

# Complex feature breakdown
superclaude brainstorm --task "Add payment integration"

# Multi-session task management
/sc:workflow "Build e-commerce checkout flow"
```

### Available Tools

Task Master AI provides 44 specialized tools including:
- **Task Management**: Create, update, delete, search tasks
- **Dependency Tracking**: Define and visualize task dependencies
- **Progress Monitoring**: Track completion status and blockers
- **PRD Parsing**: Extract tasks from requirements documents
- **Complexity Analysis**: Estimate effort and identify risks
- **Workflow Orchestration**: Coordinate multi-stage development processes

### When to Use Task Master AI

**Ideal Scenarios**:
- 📋 Breaking down complex features into implementation tasks
- 🔗 Managing tasks with multiple dependencies
- 📊 Tracking long-term project progress across sessions
- 🎯 Planning multi-stage development workflows
- 📈 Analyzing project complexity and estimating timelines

**Auto-Activation**:
Task Master AI automatically activates when:
- Using `/sc:task` command
- Executing workflows with `--task` flag
- Complex project planning scenarios detected
- Multi-session task management required

### API Configuration

The current configuration uses Google Gemini as the AI provider. To add additional providers, update `.clauderc`:

```json
{
  "mcpServers": {
    "taskmaster-ai": {
      "command": "npx",
      "args": ["-y", "--package=task-master-ai", "task-master-ai"],
      "env": {
        "ANTHROPIC_API_KEY": "your-claude-key",
        "GOOGLE_API_KEY": "your-gemini-key",
        "OPENAI_API_KEY": "your-openai-key"
      }
    }
  }
}
```

### Troubleshooting

**Connection Timeout**:
- First run may take 30+ seconds as npx downloads the package
- Restart Claude Code session to reload MCP configuration
- Check API keys are correctly configured

**Verify Installation**:
```bash
# Test Task Master AI directly
npx -y --package=task-master-ai task-master-ai --help

# Check Claude Code MCP server status
claude mcp list
```

**Update Task Master AI**:
```bash
# Clear npx cache and reinstall
npm cache clean --force
npx -y --package=task-master-ai@latest task-master-ai --version
```

### Integration with Other MCP Servers

Task Master AI works alongside other MCP servers:

- **Sequential** + Task Master: Complex analysis with task decomposition
- **Context7** + Task Master: Framework patterns with task planning
- **Magic** + Task Master: UI component development with task tracking
- **Playwright** + Task Master: Test execution with progress monitoring

## Task Master AI Instructions
**Import Task Master's development workflow commands and guidelines, treat as if import is in the main CLAUDE.md file.**
@./.taskmaster/CLAUDE.md
