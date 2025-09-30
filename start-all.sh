#!/bin/bash

# 启动所有服务的脚本

# 配置变量
MCP_PORT=9000
BACKEND_PORT=8002
FRONTEND_PORT=5175

# 日志文件
LOG_FILE="service.log"

# 清理日志文件
> $LOG_FILE

# 打印带时间戳的日志
log() {
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo "[$timestamp] $1" | tee -a $LOG_FILE
}

# 检查端口是否被占用
check_port() {
    local port=$1
    if lsof -i :$port >/dev/null 2>&1; then
        return 0
    else
        return 1
    fi
}

# 停止指定端口上的进程
stop_process() {
    local port=$1
    local process=$(lsof -i :$port -t 2>/dev/null)
    if [ -n "$process" ]; then
        log "停止端口 $port 上的进程: $process"
        kill -TERM $process 2>/dev/null
        # 等待进程终止，最多等待5秒
        local counter=0
        while lsof -i :$port >/dev/null 2>&1 && [ $counter -lt 5 ]; do
            sleep 1
            counter=$((counter+1))
        done
        # 如果进程仍然存在，强制终止
        if lsof -i :$port >/dev/null 2>&1; then
            log "强制终止端口 $port 上的进程"
            kill -9 $process 2>/dev/null
        fi
    fi
}

# 检查服务是否启动成功
check_service() {
    local port=$1
    local name=$2
    local counter=0
    log "检查 $name 服务是否启动成功..."
    while [ $counter -lt 10 ]; do
        if check_port $port; then
            log "$name 服务已成功启动在端口 $port"
            return 0
        fi
        counter=$((counter+1))
        sleep 1
    done
    log "错误: $name 服务未能在端口 $port 上启动"
    return 1
}

# 清理函数，在脚本退出时执行
cleanup() {
    log "正在清理所有服务..."
    if [ -n "$FRONTEND_PID" ]; then
        kill -TERM $FRONTEND_PID 2>/dev/null || kill -9 $FRONTEND_PID 2>/dev/null
    fi
    if [ -n "$BACKEND_PID" ]; then
        kill -TERM $BACKEND_PID 2>/dev/null || kill -9 $BACKEND_PID 2>/dev/null
    fi
    if [ -n "$MCP_PID" ]; then
        kill -TERM $MCP_PID 2>/dev/null || kill -9 $MCP_PID 2>/dev/null
    fi
    log "所有服务已停止"
    exit 0
}

# 注册信号处理
log "注册信号处理..."
trap cleanup SIGINT SIGTERM

log "正在启动所有服务..."

# 清理已存在的服务
log "清理已存在的服务..."
stop_process $MCP_PORT
stop_process $BACKEND_PORT
stop_process $FRONTEND_PORT

# 等待端口释放
sleep 2

# 启动MCP服务
log "1. 启动MCP服务..."
cd mcp
npm start >../mcp.log 2>&1 &
MCP_PID=$!
cd ..

# 检查MCP服务是否启动成功
if ! check_service $MCP_PORT "MCP"; then
    log "MCP服务启动失败，查看mcp.log了解详情"
    cleanup
fi

# 启动后端服务
log "2. 启动后端服务..."
cd backend
PORT=$BACKEND_PORT npm start >../backend.log 2>&1 &
BACKEND_PID=$!
cd ..

# 检查后端服务是否启动成功
if ! check_service $BACKEND_PORT "后端"; then
    log "后端服务启动失败，查看backend.log了解详情"
    cleanup
fi

# 启动前端服务
log "3. 启动前端服务..."
cd frontend
npm run dev -- --port $FRONTEND_PORT >../frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..

# 检查前端服务是否启动成功
if ! check_service $FRONTEND_PORT "前端"; then
    log "前端服务启动失败，查看frontend.log了解详情"
    cleanup
fi

log "所有服务已启动成功!"
log "  MCP服务: http://localhost:$MCP_PORT"
log "  后端服务: http://localhost:$BACKEND_PORT"
log "  前端服务: http://localhost:$FRONTEND_PORT"
log ""
log "按 Ctrl+C 优雅停止所有服务"

# 监控进程，在任一进程退出时停止所有服务
wait $MCP_PID $BACKEND_PID $FRONTEND_PID
log "警告: 某个服务已意外退出"
cleanup