const axios = require('axios');

// 测试脚本：验证任务markdown内容获取功能
async function testMarkdownRoute() {
  try {
    console.log('开始测试任务markdown内容获取功能...');
    
    // 首先获取任务列表，找到一个现有的任务ID
    console.log('1. 获取任务列表...');
    const tasksResponse = await axios.get('http://localhost:5175/api/tasks');
    const tasks = tasksResponse.data.tasks;
    
    if (!tasks || tasks.length === 0) {
      console.log('没有找到任何任务，正在创建一个新任务用于测试...');
      // 创建一个新任务用于测试
      const newTaskResponse = await axios.post('http://localhost:5175/api/task/create', {
        description: '测试任务：验证markdown路由'
      });
      
      if (!newTaskResponse.data || !newTaskResponse.data.taskId) {
        console.error('创建测试任务失败:', newTaskResponse.data);
        process.exit(1);
      }
      
      const taskId = newTaskResponse.data.taskId;
      console.log(`已创建测试任务，ID: ${taskId}`);
      return await testTaskMarkdown(taskId);
    }
    
    // 使用第一个任务ID进行测试
    const taskId = tasks[0].taskId;
    console.log(`找到任务，使用ID: ${taskId}`);
    await testTaskMarkdown(taskId);
    
  } catch (error) {
    console.error('测试失败:', error.message);
    if (error.response) {
      console.error('状态码:', error.response.status);
      console.error('响应内容:', error.response.data);
    }
    process.exit(1);
  }
}

async function testTaskMarkdown(taskId) {
  try {
    // 测试markdown路由
    console.log(`2. 测试访问 /api/task/${taskId}/md 路由...`);
    const mdResponse = await axios.get(`http://localhost:5175/api/task/${taskId}/md`);
    
    if (mdResponse.status === 200) {
      console.log('✅ 测试成功！markdown内容获取正常！');
      console.log('markdown内容预览:', mdResponse.data.markdown.substring(0, 100) + '...');
      
      // 同时测试其他相关路由
      console.log(`3. 测试访问 /api/task/${taskId} 路由...`);
      const taskResponse = await axios.get(`http://localhost:5175/api/task/${taskId}`);
      console.log('任务信息获取成功，状态:', taskResponse.data.status);
      
      console.log('\n🎉 所有测试通过！任务详情相关API已修复！');
      process.exit(0);
    } else {
      throw new Error(`请求失败，状态码: ${mdResponse.status}`);
    }
  } catch (error) {
    console.error(`访问 /api/task/${taskId}/md 路由失败:`, error.message);
    if (error.response) {
      console.error('状态码:', error.response.status);
      console.error('响应内容:', error.response.data);
    }
    throw error;
  }
}

// 运行测试
if (require.main === module) {
  testMarkdownRoute();
}