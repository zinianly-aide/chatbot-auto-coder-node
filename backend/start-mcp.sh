#!/bin/bash

# 启动MCP服务的脚本

echo "正在启动MCP服务..."

# 检查是否已经安装了mcp-server
if ! command -v mcp-server &> /dev/null
then
    echo "未找到mcp-server命令，正在尝试安装..."
    
    # 尝试使用npm安装
    if command -v npm &> /dev/null
    then
        echo "使用npm安装@mcp-tools/server..."
        npm install -g @mcp-tools/server
    else
        echo "未找到npm，请先安装Node.js和npm"
        exit 1
    fi
fi

# 启动MCP服务
echo "启动MCP服务，端口: 8080"
mcp-server --port 8080