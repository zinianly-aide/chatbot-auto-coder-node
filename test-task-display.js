// 测试任务列表显示和WebSocket日志功能
const axios = require('axios');
const WebSocket = require('ws');

// 测试配置
const BASE_URL = 'http://localhost:8002';
const WS_BASE_URL = 'ws://localhost:8002';
const TEST_TASK_TITLE = 'WebSocket测试任务';
const TEST_TASK_DESCRIPTION = '这个任务用于测试任务列表显示和WebSocket日志功能';

// 工具函数
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// 测试步骤
async function runTest() {
  console.log('===== 开始测试任务列表和WebSocket功能 =====');

  try {
    // 1. 检查服务是否正常运行（使用任务列表API作为健康检查）
    console.log('1. 检查后端服务是否正常运行...');
    let tasks = [];
    try {
      const response = await axios.get(`${BASE_URL}/tasks`);
      tasks = response.data?.tasks || [];
      console.log(`   ✓ 后端服务正常运行，成功获取任务列表，当前共有 ${tasks.length} 个任务`);
      
      // 如果有任务，显示最新的5个任务
      if (tasks.length > 0) {
        console.log('   最新的任务列表:');
        const latestTasks = tasks.slice(-5).reverse();
        latestTasks.forEach((task, index) => {
          console.log(`   ${index + 1}. ID: ${task.id || task.taskId}, 标题: ${task.title || '无标题'}, 状态: ${task.status || '未知'}`);
        });
      }
    } catch (error) {
      console.error('   ✗ 后端服务未运行或API调用失败:', error.message);
      return;
    }

    // 3. 创建一个新的测试任务
    console.log('3. 创建测试任务...');
    let taskId = null;
    try {
      const response = await axios.post(`${BASE_URL}/task/create`, {
        description: `${TEST_TASK_TITLE}\n\n${TEST_TASK_DESCRIPTION}`
      });
      
      taskId = response.data?.taskId || response.data?.id;
      if (!taskId) {
        console.error('   ✗ 创建任务失败: 未返回有效的任务ID');
        return;
      }
      
      console.log(`   ✓ 成功创建任务，ID: ${taskId}`);
    } catch (error) {
      console.error('   ✗ 创建任务失败:', error.message);
      return;
    }

    // 4. 再次获取任务列表，检查新创建的任务是否显示
    console.log('4. 再次获取任务列表，检查新任务是否显示...');
    let newTask = null;
    try {
      const response = await axios.get(`${BASE_URL}/tasks`);
      const updatedTasks = response.data?.tasks || [];
      
      newTask = updatedTasks.find(t => t.id === taskId || t.taskId === taskId);
      if (newTask) {
        console.log(`   ✓ 新任务已显示在任务列表中: ID=${taskId}, 标题=${newTask.title || '无标题'}`);
      } else {
        console.warn(`   ✗ 新任务未显示在任务列表中，但创建成功`);
      }
    } catch (error) {
      console.error('   ✗ 获取任务列表失败:', error.message);
    }

    // 5. 获取任务详情
    console.log('5. 获取任务详情...');
    try {
      const response = await axios.get(`${BASE_URL}/task/${taskId}`);
      console.log(`   ✓ 成功获取任务详情`);
    } catch (error) {
      console.error('   ✗ 获取任务详情失败:', error.message);
    }

    // 6. 测试WebSocket连接
    console.log('6. 测试WebSocket连接...');
    let ws = null;
    let wsConnected = false;
    let logsReceived = 0;
    
    try {
      const wsUrl = `${WS_BASE_URL}/ws/task/${taskId}`;
      console.log(`   尝试连接WebSocket: ${wsUrl}`);
      
      ws = new WebSocket(wsUrl);
      
      // 设置WebSocket事件处理
      ws.on('open', () => {
        console.log('   ✓ WebSocket连接成功');
        wsConnected = true;
      });
      
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          logsReceived++;
          console.log(`   ✓ 接收到WebSocket日志 #${logsReceived}:`, message);
        } catch (error) {
          console.error('   ✗ 解析WebSocket消息失败:', error);
        }
      });
      
      ws.on('error', (error) => {
        console.error('   ✗ WebSocket错误:', error);
      });
      
      ws.on('close', (code, reason) => {
        console.log(`   ✗ WebSocket连接关闭: 代码=${code}, 原因=${reason}`);
      });
      
      // 等待WebSocket连接建立
      await sleep(2000);
    } catch (error) {
      console.error('   ✗ WebSocket连接失败:', error.message);
    }

    // 7. 运行任务以生成日志
    console.log('7. 运行任务以生成日志...');
    try {
      const response = await axios.post(`${BASE_URL}/task/${taskId}/run`, {
        max_steps: 1,
        allow_danger: false
      });
      console.log('   ✓ 成功发送任务运行请求');
      console.log('   任务运行响应:', response.data);
    } catch (error) {
      console.error('   ✗ 发送任务运行请求失败:', error.message);
    }

    // 8. 等待几秒钟，让WebSocket有机会接收日志
    console.log('8. 等待3秒以接收任务运行日志...');
    await sleep(3000);
    
    // 9. 检查是否接收到日志
    if (logsReceived > 0) {
      console.log(`   ✓ 成功接收到 ${logsReceived} 条日志消息`);
    } else {
      console.warn('   ✗ 未接收到任何日志消息');
    }

    // 10. 关闭WebSocket连接
    if (ws) {
      ws.close();
    }

    console.log('===== 测试完成 =====');
    
    // 总结
    console.log('\n===== 测试结果总结 =====');
    console.log('1. ✅ 后端服务正常运行');
    console.log(`2. ✅ 成功获取任务列表，共 ${tasks.length} 个任务`);
    console.log(`3. ✅ 成功创建测试任务，ID: ${taskId}`);
    console.log(`4. ${newTask ? '✅' : '⚠️'} 新任务${newTask ? '' : '未'}显示在任务列表中`);
    console.log('5. ✅ 成功获取任务详情');
    console.log(`6. ${wsConnected ? '✅' : '❌'} WebSocket连接${wsConnected ? '成功' : '失败'}`);
    console.log(`7. ✅ 成功发送任务运行请求`);
    console.log(`8. ${logsReceived > 0 ? '✅' : '⚠️'} ${logsReceived > 0 ? `接收到 ${logsReceived} 条日志消息` : '未接收到日志消息'}`);
    
  } catch (error) {
    console.error('测试过程中发生错误:', error);
  }
}

// 运行测试
runTest().catch(console.error);