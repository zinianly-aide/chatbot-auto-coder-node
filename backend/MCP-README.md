# MCP服务配置与故障排除

## 问题描述

在执行任务时，可能会遇到以下MCP错误：
```
执行受阻 - 访问start.spring.io时出现MCP错误
```

这是因为系统依赖MCP (Model Context Protocol) 服务来访问外部网站和执行某些操作。

## 解决方案

### 1. 安装MCP工具

首先需要安装MCP服务器：

```bash
# 全局安装MCP服务器
npm install -g @mcp-tools/server
```

如果npm安装失败，可以尝试使用yarn：
```bash
# 如果你有yarn
yarn global add @mcp-tools/server
```

### 2. 启动MCP服务

#### 方法一：使用脚本启动（推荐）

```bash
# 在backend目录下执行
./start-mcp.sh
```

#### 方法二：手动启动

```bash
# 启动MCP服务，监听8080端口
mcp-server --port 8080
```

### 3. 配置环境变量

确保在 `.env` 文件中有正确的MCP配置：

```env
# MCP 配置
MCP_BASE_URL=http://localhost:8080
MCP_API_KEY=your_mcp_api_key_here  # 可选
MCP_TIMEOUT=5000
MCP_MAX_RETRIES=3
```

### 4. 验证MCP服务

启动后，可以通过以下方式验证MCP服务是否正常运行：

```bash
# 检查MCP服务是否响应
curl http://localhost:8080/health
```

如果返回健康状态，说明MCP服务已正常运行。

### 5. 重启后端服务

在MCP服务启动后，重启后端服务以确保配置生效：

```bash
# 在backend目录下
npm run dev
```

## 常见问题排查

### 1. 端口冲突

如果8080端口已被占用，可以更改端口：

```bash
# 使用其他端口启动MCP服务
mcp-server --port 9000
```

同时需要更新 `.env` 文件中的MCP_BASE_URL：
```env
MCP_BASE_URL=http://localhost:9000
```

### 2. 网络连接问题

如果仍然遇到连接问题，请检查：

1. 防火墙设置是否阻止了端口访问
2. 是否在公司网络环境下，可能需要配置代理
3. MCP服务是否正常启动且没有报错

### 3. 权限问题

在Linux或macOS系统上，如果遇到权限问题，可能需要使用sudo：

```bash
# 使用sudo启动MCP服务
sudo mcp-server --port 8080
```

## 高级配置

### 使用Docker运行MCP服务

如果你更喜欢使用Docker，可以使用以下命令：

```bash
# 拉取MCP服务器镜像
docker pull mcp-tools/server

# 运行MCP服务器容器
docker run -p 8080:8080 mcp-tools/server
```

### 配置代理

如果需要通过代理访问外部服务，在启动MCP服务时添加代理配置：

```bash
mcp-server --port 8080 --proxy http://your-proxy:port
```

## 验证修复

完成以上步骤后，重新运行任务：

1. 确保MCP服务正在运行
2. 确保后端服务已重启并加载了新的配置
3. 在前端界面重新执行任务

如果一切配置正确，任务应该能够正常访问start.spring.io并继续执行。

## 进一步帮助

如果问题仍然存在，请检查以下日志：

1. 后端服务日志
2. MCP服务日志
3. 浏览器控制台错误信息

你也可以在GitHub上提交issue或联系技术支持获取帮助。