// WebSocket服务连接管理

class WebSocketService {
  constructor() {
    this.socket = null;
    this.taskId = null;
    this.onMessageCallback = null;
    this.onErrorCallback = null;
    this.onCloseCallback = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 3;
    this.reconnectDelay = 1000;
    this.connectionTimeout = null;
  }

  // 连接WebSocket
  connect(taskId, onMessage, onError, onClose) {
    // 先断开可能存在的连接
    this.disconnect();
    
    this.taskId = taskId;
    this.onMessageCallback = onMessage;
    this.onErrorCallback = onError;
    this.onCloseCallback = onClose;
    this.reconnectAttempts = 0;

    this.attemptConnection();
  }

  // 尝试连接
  attemptConnection() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('WebSocket重连次数已达上限，停止重连');
      if (this.onErrorCallback) {
        this.onErrorCallback(new Error('WebSocket连接失败，已达到最大重连次数'));
      }
      return;
    }

    try {
      // 尝试多种可能的WebSocket URL
      const possibleUrls = [
        `ws://localhost:8002/ws/task/${this.taskId}`,
        `ws://127.0.0.1:8002/ws/task/${this.taskId}`,
        // 如果前端运行在不同端口，可以尝试相对路径
        `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.hostname}:8002/ws/task/${this.taskId}`
      ];

      // 使用第一个可用的URL
      const wsUrl = possibleUrls[0];
      
      console.log(`尝试连接WebSocket (第${this.reconnectAttempts + 1}次): ${wsUrl}`);
      this.socket = new WebSocket(wsUrl);

      // 设置连接超时
      this.connectionTimeout = setTimeout(() => {
        if (this.socket && this.socket.readyState === WebSocket.CONNECTING) {
          console.log('WebSocket连接超时');
          this.socket.close();
        }
      }, 5000);

      // 设置事件监听器
      this.socket.onopen = this.handleOpen.bind(this);
      this.socket.onmessage = this.handleMessage.bind(this);
      this.socket.onerror = this.handleError.bind(this);
      this.socket.onclose = this.handleClose.bind(this);

    } catch (error) {
      console.error('WebSocket连接失败:', error);
      this.handleReconnect();
    }
  }

  // 处理重连
  handleReconnect() {
    this.reconnectAttempts++;
    
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      console.log(`${this.reconnectDelay}ms后尝试第${this.reconnectAttempts + 1}次重连`);
      setTimeout(() => {
        this.attemptConnection();
      }, this.reconnectDelay);
      
      // 指数退避
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, 10000);
    } else {
      console.error('WebSocket重连失败，已达到最大重连次数');
      if (this.onErrorCallback) {
        this.onErrorCallback(new Error('WebSocket连接失败'));
      }
    }
  }

  // 断开连接
  disconnect() {
    // 停止心跳
    this.stopHeartbeat();
    
    if (this.connectionTimeout) {
      clearTimeout(this.connectionTimeout);
      this.connectionTimeout = null;
    }

    if (this.socket) {
      console.log('断开WebSocket连接');
      this.socket.close(1000, 'Client disconnect');
      this.socket = null;
    }
    
    this.taskId = null;
    this.reconnectAttempts = 0;
    this.reconnectDelay = 1000;
  }

  // 发送消息
  send(message) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(message));
      return true;
    }
    console.warn('WebSocket未连接，无法发送消息');
    return false;
  }

  // 事件处理函数
  handleOpen() {
    console.log(`WebSocket连接成功，任务ID: ${this.taskId}`);
    
    // 清除连接超时
    if (this.connectionTimeout) {
      clearTimeout(this.connectionTimeout);
      this.connectionTimeout = null;
    }
    
    // 重置重连计数
    this.reconnectAttempts = 0;
    this.reconnectDelay = 1000;
    
    // 启动心跳
    this.startHeartbeat();
  }

  // 启动心跳机制
  startHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    
    this.heartbeatInterval = setInterval(() => {
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        this.socket.send(JSON.stringify({ type: 'pong' }));
      }
    }, 25000); // 25秒发送一次心跳，比服务器的30秒稍早
  }

  // 停止心跳机制
  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  handleMessage(event) {
    try {
      const data = JSON.parse(event.data);
      console.log('接收到WebSocket消息:', data);
      
      // 处理服务器心跳
      if (data.type === 'ping') {
        this.socket.send(JSON.stringify({ type: 'pong' }));
        return;
      }
      
      if (this.onMessageCallback) {
        this.onMessageCallback(data);
      }
    } catch (error) {
      console.error('解析WebSocket消息失败:', error);
    }
  }

  handleError(error) {
    console.log('WebSocket错误事件:', error);
    
    // 清除连接超时
    if (this.connectionTimeout) {
      clearTimeout(this.connectionTimeout);
      this.connectionTimeout = null;
    }
    
    // 不要立即报告错误，等待关闭事件
    console.log('WebSocket状态:', {
      readyState: this.socket ? this.socket.readyState : 'null socket',
      readyStateText: this.socket ? this.getReadyStateText(this.socket.readyState) : 'null socket',
      taskId: this.taskId,
      url: this.socket ? this.socket.url : 'null socket'
    });
  }
  
  // 获取WebSocket状态文本描述
  getReadyStateText(readyState) {
    switch(readyState) {
      case WebSocket.CONNECTING: return 'CONNECTING (0)';
      case WebSocket.OPEN: return 'OPEN (1)';
      case WebSocket.CLOSING: return 'CLOSING (2)';
      case WebSocket.CLOSED: return 'CLOSED (3)';
      default: return 'UNKNOWN';
    }
  }

  handleClose(event) {
    console.log('WebSocket连接关闭:', event.code, event.reason);
    
    // 清除连接超时
    if (this.connectionTimeout) {
      clearTimeout(this.connectionTimeout);
      this.connectionTimeout = null;
    }
    
    if (this.onCloseCallback) {
      this.onCloseCallback(event);
    }
    
    this.socket = null;
    
    // 如果不是主动断开，尝试重连
    if (event.code !== 1000 && this.taskId) {
      console.log('WebSocket异常关闭，尝试重连');
      this.handleReconnect();
    }
  }

  // 获取连接状态
  get isConnected() {
    return this.socket && this.socket.readyState === WebSocket.OPEN;
  }

  // 获取连接状态文本
  get connectionState() {
    if (!this.socket) return 'DISCONNECTED';
    return this.getReadyStateText(this.socket.readyState);
  }
}

// 导出单例实例
const wsService = new WebSocketService();
export default wsService;
