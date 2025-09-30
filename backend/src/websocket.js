import { WebSocketServer } from 'ws';

const clients = new Map();

// 调试信息记录器
function logDebug(message) {
  console.log(`[WS-DEBUG] ${new Date().toISOString()} ${message}`);
}

export function initializeWebSocket(server) {
  const wss = new WebSocketServer({ 
    noServer: true, // 不直接附加到HTTP服务器，手动处理升级
    perMessageDeflate: false, // 禁用压缩以提高兼容性
    maxPayload: 1024 * 1024, // 1MB 最大消息大小
  });

  // 手动处理WebSocket升级请求
  server.on('upgrade', (request, socket, head) => {
    logDebug(`收到WebSocket升级请求: ${request.url}`);
    
    try {
      // 检查路径是否以/ws开头
      if (request.url && request.url.startsWith('/ws')) {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      } else {
        logDebug(`拒绝WebSocket升级请求，路径不匹配: ${request.url}`);
        socket.destroy();
      }
    } catch (error) {
      logDebug(`处理WebSocket升级时发生错误: ${error.message}`);
      socket.destroy();
    }
  });

  logDebug('WebSocket服务器初始化完成');

  wss.on('connection', (ws, req) => {
    logDebug(`接收到新的WebSocket连接请求`);
    logDebug(`请求URL: ${req.url}`);
    logDebug(`客户端地址: ${req.socket.remoteAddress}:${req.socket.remotePort}`);
    
    // 在try-catch外部定义taskId，确保在close事件处理程序中可以访问
    let taskId = null;
    let isAlive = true;
    
    // 心跳检测
    const heartbeat = () => {
      isAlive = true;
    };
    
    ws.on('pong', heartbeat);
    
    // 定期心跳检测
    const pingInterval = setInterval(() => {
      if (!isAlive) {
        logDebug(`客户端${taskId}心跳检测失败，断开连接`);
        ws.terminate();
        return;
      }
      
      isAlive = false;
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      }
    }, 30000); // 30秒心跳间隔
    
    try {
      // 解析URL获取任务ID
      const url = new URL(req.url, `ws://${req.headers.host}`);
      logDebug(`解析后的URL: ${url.toString()}`);
      logDebug(`路径名: ${url.pathname}`);
      
      // 从路径中提取任务ID: /ws/task/{taskId}
      const pathParts = url.pathname.split('/');
      logDebug(`路径分割结果: ${JSON.stringify(pathParts)}`);
      
      if (pathParts.length >= 4 && pathParts[1] === 'ws' && pathParts[2] === 'task') {
        taskId = pathParts[3];
      } else {
        // 兼容旧格式: /ws/{taskId}
        taskId = pathParts[pathParts.length - 1];
      }
      
      logDebug(`提取的任务ID: ${taskId}`);
      
      if (!taskId || taskId === 'undefined' || taskId === 'null') {
        logDebug('无法从URL中提取有效的任务ID，关闭连接');
        ws.close(1008, 'Valid Task ID is required');
        return;
      }
      
      // 验证任务ID格式（UUID）
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(taskId)) {
        logDebug(`任务ID格式无效: ${taskId}，关闭连接`);
        ws.close(1008, 'Invalid Task ID format');
        return;
      }
      
      console.log(`[WS] 收到WebSocket连接请求，路径: ${req.url}，提取的任务ID: ${taskId}`);

      if (!clients.has(taskId)) {
        clients.set(taskId, new Set());
        logDebug(`为任务${taskId}创建新的客户端集合`);
      }
      
      clients.get(taskId).add(ws);
      logDebug(`客户端已添加到任务${taskId}的集合中，当前客户端数量: ${clients.get(taskId).size}`);
      console.log(`[WS] Client connected for task ${taskId} from ${req.socket.remoteAddress}`);
      
      // 发送连接成功的消息给客户端
      ws.send(JSON.stringify({ 
        type: 'connection', 
        status: 'connected', 
        taskId: taskId,
        timestamp: Date.now()
      }));
      
    } catch (error) {
      logDebug(`处理连接请求时发生错误: ${error.message}`);
      logDebug(`错误堆栈: ${error.stack}`);
      ws.close(1011, `Internal server error: ${error.message}`);
      return; // 发生错误时提前返回，避免执行后续代码
    }

    ws.on('close', (code, reason) => {
      clearInterval(pingInterval);
      
      logDebug(`WebSocket连接关闭，代码: ${code}, 原因: ${reason}`);
      
      // 确保taskId已定义且存在于clients中
      if (!taskId || !clients.has(taskId)) return;
      
      clients.get(taskId).delete(ws);
      if (clients.get(taskId).size === 0) {
        clients.delete(taskId);
        logDebug(`任务${taskId}的所有客户端已断开连接，清理客户端集合`);
      } else {
        logDebug(`任务${taskId}的一个客户端已断开连接，剩余客户端数量: ${clients.get(taskId).size}`);
      }
      
      console.log(`[WS] Client disconnected for task ${taskId}, code: ${code}`);
    });

    ws.on('error', (error) => {
      logDebug(`WebSocket错误: ${error.message}`);
      clearInterval(pingInterval);
    });

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        logDebug(`收到客户端消息: ${JSON.stringify(message)}`);
        
        // 处理心跳响应
        if (message.type === 'pong') {
          isAlive = true;
          return;
        }
        
        // 可以在这里处理其他客户端消息
        
      } catch (error) {
        logDebug(`解析客户端消息失败: ${error.message}`);
      }
    });
  });

  // 处理服务器错误
  wss.on('error', (error) => {
    logDebug(`WebSocket服务器错误: ${error.message}`);
  });

  console.log("[WS] WebSocket server initialized on path: /ws");
}

export function broadcastLog(taskId, log) {
  if (!clients.has(taskId)) {
    logDebug(`没有任务${taskId}的连接客户端，跳过广播`);
    return;
  }
  
  const message = JSON.stringify({
    ...log,
    timestamp: Date.now()
  });
  
  let sentCount = 0;
  let deadClients = [];
  
  for (const client of clients.get(taskId)) {
    try {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
        sentCount++;
      } else {
        deadClients.push(client);
      }
    } catch (error) {
      logDebug(`发送消息到客户端失败: ${error.message}`);
      deadClients.push(client);
    }
  }
  
  // 清理死连接
  if (deadClients.length > 0) {
    logDebug(`清理${deadClients.length}个死连接`);
    deadClients.forEach(client => {
      clients.get(taskId).delete(client);
      try {
        client.terminate();
      } catch (e) {
        // 忽略终止错误
      }
    });
    
    if (clients.get(taskId).size === 0) {
      clients.delete(taskId);
    }
  }
  
  logDebug(`向任务${taskId}的${sentCount}个客户端广播了日志消息`);
}

export function getConnectedClients(taskId) {
  if (!clients.has(taskId)) return 0;
  return clients.get(taskId).size;
}
