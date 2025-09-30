// 测试WebSocket连接和任务列表功能
const WebSocket = require('ws');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

// 确保axios使用正确的API基础URL
const API_BASE_URL = 'http://localhost:8002';

// 测试任务ID - 使用指定的任务ID
let testTaskId = '94661562-2bd4-42cd-b6db-ef6ec58d5b71';

// 步骤1: 验证指定的任务是否存在
async function verifyTaskExists() {
  console.log('\n=== 验证指定任务是否存在 ===');
  try {
    const response = await axios.get(`${API_BASE_URL}/task/${testTaskId}`);
    console.log(`任务 ${testTaskId} 验证成功:`);
    console.log(`  标题: ${response.data.state.title}`);
    console.log(`  状态: ${response.data.state.status}`);
    return true;
  } catch (error) {
    console.error(`任务 ${testTaskId} 不存在或无法访问:`, error.message);
    console.error('详细错误:', error.response ? error.response.data : '无响应数据');
    return false;
  }
}

// 步骤2: 测试WebSocket连接
function testWebSocket() {
  if (!testTaskId) {
    console.log('\n没有可用的任务ID，无法测试WebSocket连接');
    return;
  }
  
  // 测试直接连接后端WebSocket
  testDirectWebSocket(testTaskId);
  
  // 测试通过前端代理连接WebSocket
  setTimeout(() => {
    testProxyWebSocket(testTaskId);
  }, 3000);
}

// 测试直接连接后端WebSocket
function testDirectWebSocket(taskId) {
  console.log(`\n=== 测试直接连接后端WebSocket (任务ID: ${taskId}) ===`);
  
  // 构建WebSocket URL
  const wsUrl = `ws://localhost:8002/ws/task/${taskId}`;
  console.log(`  WebSocket URL: ${wsUrl}`);
  
  // 创建WebSocket连接
  const ws = new WebSocket(wsUrl);
  
  ws.on('open', () => {
    console.log('  WebSocket连接成功建立');
    
    // 请求后端发送一些测试日志
    setTimeout(() => {
      console.log('  请求后端发送测试日志...');
      // 发送一条测试消息（后端可能不会响应）
      ws.send(JSON.stringify({ type: 'ping', data: 'test' }));
    }, 1000);
  });
  
  ws.on('message', (data) => {
    try {
      const log = JSON.parse(data.toString());
      console.log('  收到WebSocket消息:');
      console.log(`    类型: ${log.type || 'unknown'}`);
      console.log(`    内容: ${log.content || JSON.stringify(log)}`);
    } catch (e) {
      console.log(`  收到原始消息: ${data.toString()}`);
    }
  });
  
  ws.on('error', (error) => {
    console.error('  WebSocket错误:', error.message);
  });
  
  ws.on('close', (code, reason) => {
    console.log(`  WebSocket连接关闭: 代码=${code}, 原因=${reason.toString()}`);
  });
  
  // 5秒后关闭连接
  setTimeout(() => {
    console.log('  关闭WebSocket连接...');
    ws.close();
  }, 5000);
}

// 测试通过前端代理连接WebSocket
function testProxyWebSocket(taskId) {
  console.log(`\n=== 测试通过前端代理连接WebSocket (任务ID: ${taskId}) ===`);
  
  // 构建通过前端代理的WebSocket URL
  const wsUrl = `ws://localhost:5173/api/ws/task/${taskId}`;
  console.log(`  WebSocket URL: ${wsUrl}`);
  
  // 创建WebSocket连接
  const ws = new WebSocket(wsUrl);
  
  ws.on('open', () => {
    console.log('  通过前端代理的WebSocket连接成功建立');
    
    // 请求后端发送一些测试日志
    setTimeout(() => {
      console.log('  请求后端发送测试日志...');
      // 发送一条测试消息
      ws.send(JSON.stringify({ type: 'ping', data: 'test' }));
    }, 1000);
  });
  
  ws.on('message', (data) => {
    try {
      const log = JSON.parse(data.toString());
      console.log('  通过前端代理收到WebSocket消息:');
      console.log(`    类型: ${log.type || 'unknown'}`);
      console.log(`    内容: ${log.content || JSON.stringify(log)}`);
    } catch (e) {
      console.log(`  通过前端代理收到原始消息: ${data.toString()}`);
    }
  });
  
  ws.on('error', (error) => {
    console.error('  通过前端代理的WebSocket连接错误:', error.message);
  });
  
  ws.on('close', (code, reason) => {
    console.log(`  通过前端代理的WebSocket连接关闭: 代码=${code}, 原因=${reason.toString()}`);
    
    // 如果连接关闭，结束测试
    setTimeout(() => {
      console.log('\n=== WebSocket测试完成 ===');
      console.log('\n测试总结:');
      console.log('1. 直接连接后端WebSocket: 如果成功，说明后端WebSocket服务正常');
      console.log('2. 通过前端代理连接WebSocket: 如果成功，说明vite.config.js中的ws:true配置生效');
    }, 1000);
  });
  
  // 5秒后关闭连接
  setTimeout(() => {
    console.log('  关闭通过前端代理的WebSocket连接...');
    ws.close();
  }, 5000);
}

// 步骤4: 检查任务文件是否存在
function checkTaskFiles() {
  if (!testTaskId) {
    console.log('\n没有可用的任务ID，无法检查任务文件');
    return;
  }
  
  console.log(`\n=== 检查任务文件 (任务ID: ${testTaskId}) ===`);
  
  const taskDir = path.join(__dirname, 'backend', 'tasks', testTaskId);
  console.log(`  任务目录: ${taskDir}`);
  
  try {
    if (fs.existsSync(taskDir)) {
      console.log('  任务目录存在');
      
      // 检查state.json文件
      const stateFile = path.join(taskDir, 'state.json');
      if (fs.existsSync(stateFile)) {
        console.log('  找到state.json文件');
        const stateData = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        console.log(`    任务状态: ${stateData.status}`);
        console.log(`    日志数量: ${stateData.logs ? stateData.logs.length : 0}`);
      } else {
        console.log('  未找到state.json文件');
      }
      
      // 检查task.md文件
      const mdFile = path.join(taskDir, 'task.md');
      if (fs.existsSync(mdFile)) {
        console.log('  找到task.md文件');
      } else {
        console.log('  未找到task.md文件');
      }
    } else {
      console.log('  任务目录不存在');
    }
  } catch (error) {
    console.error('  检查任务文件时出错:', error.message);
  }
}

// 步骤5: 测试手动触发任务日志
async function triggerTaskLog() {
  if (!testTaskId) {
    console.log('\n没有可用的任务ID，无法触发任务日志');
    return;
  }
  
  console.log(`\n=== 测试触发任务日志 (任务ID: ${testTaskId}) ===`);
  
  try {
    // 尝试运行任务来生成日志
    console.log('  尝试运行任务生成日志...');
    const response = await axios.post(`${API_BASE_URL}/task/${testTaskId}/run`, {
      max_steps: 1,
      allow_danger: false
    });
    
    console.log('  任务运行请求成功发送');
    console.log(`  响应: ${JSON.stringify(response.data)}`);
  } catch (error) {
    console.error('  触发任务日志失败:', error.message);
    console.error('  详细错误:', error.response ? error.response.data : '无响应数据');
  }
}

// 主函数
async function runTests() {
  console.log('开始测试指定任务的WebSocket功能...');
  
  // 验证任务是否存在
  const taskExists = await verifyTaskExists();
  
  if (taskExists) {
    // 检查任务文件
    checkTaskFiles();
    
    // 先测试直接连接后端WebSocket
    testWebSocket();
    
    // 延迟3秒后测试通过前端代理连接WebSocket
    setTimeout(() => {
      testProxyWebSocket(testTaskId);
    }, 3000);
    
    // 等待WebSocket测试完成后再尝试触发任务日志
    setTimeout(() => {
      triggerTaskLog().then(() => {
        console.log('\n测试完成！请查看结果分析问题。');
      });
    }, 10000);
  }
}

// 运行测试
runTests().catch(err => {
  console.error('测试运行失败:', err);
});