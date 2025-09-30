// 任务创建测试脚本
// 这个脚本用于验证任务创建功能是否正常工作
const axios = require('axios');

// 配置API基础URL - 直接连接后端服务
const API_BASE_URL = 'http://localhost:8002'; // 根据实际情况调整

// 测试用例1: 创建一个简单任务
async function testCreateSimpleTask() {
  try {
    console.log('===== 测试用例1: 创建简单任务 =====');
    const taskDescription = '这是一个测试任务';
    console.log(`发送请求: POST ${API_BASE_URL}/task/create, 数据:`, { description: taskDescription });
    
    const response = await axios.post(`${API_BASE_URL}/task/create`, {
      description: taskDescription
    });
    
    console.log('响应状态码:', response.status);
    console.log('响应数据:', response.data);
    
    if (response.status === 201 && response.data.taskId) {
      console.log('✅ 测试用例1 成功: 简单任务创建成功');
      return response.data.taskId;
    } else {
      console.log('❌ 测试用例1 失败: 任务创建未返回正确的数据格式');
      return null;
    }
  } catch (error) {
    console.log('❌ 测试用例1 失败: 任务创建出错');
    console.error('错误详情:', error.response?.data || error.message);
    return null;
  }
}

// 测试用例2: 创建一个包含标题和描述的任务
async function testCreateDetailedTask() {
  try {
    console.log('\n===== 测试用例2: 创建包含标题和描述的任务 =====');
    // 注意：后端只接受description参数，但我们可以在前端将标题和描述合并
    const title = '详细测试任务';
    const description = '这是任务的详细描述内容';
    const taskDescription = `${title}\n\n${description}`;
    
    console.log(`发送请求: POST ${API_BASE_URL}/task/create, 数据:`, { description: taskDescription });
    
    const response = await axios.post(`${API_BASE_URL}/task/create`, {
      description: taskDescription
    });
    
    console.log('响应状态码:', response.status);
    console.log('响应数据:', response.data);
    
    if (response.status === 201 && response.data.taskId) {
      console.log('✅ 测试用例2 成功: 详细任务创建成功');
      return response.data.taskId;
    } else {
      console.log('❌ 测试用例2 失败: 任务创建未返回正确的数据格式');
      return null;
    }
  } catch (error) {
    console.log('❌ 测试用例2 失败: 任务创建出错');
    console.error('错误详情:', error.response?.data || error.message);
    return null;
  }
}

// 测试用例3: 获取任务列表
async function testFetchTasks() {
  try {
    console.log('\n===== 测试用例3: 获取任务列表 =====');
    console.log(`发送请求: GET ${API_BASE_URL}/tasks`);
    
    const response = await axios.get(`${API_BASE_URL}/tasks`);
    
    console.log('响应状态码:', response.status);
    console.log('任务数量:', response.data.tasks?.length || 0);
    
    if (response.status === 200 && Array.isArray(response.data.tasks)) {
      console.log('✅ 测试用例3 成功: 任务列表获取成功');
      return response.data.tasks;
    } else {
      console.log('❌ 测试用例3 失败: 任务列表获取失败或数据格式不正确');
      return [];
    }
  } catch (error) {
    console.log('❌ 测试用例3 失败: 任务列表获取出错');
    console.error('错误详情:', error.response?.data || error.message);
    return [];
  }
}

// 测试用例4: 获取单个任务详情
async function testFetchTaskDetails(taskId) {
  if (!taskId) {
    console.log('\n===== 测试用例4: 获取单个任务详情 =====');
    console.log('❌ 测试用例4 跳过: 没有有效的任务ID');
    return;
  }
  
  try {
    console.log('\n===== 测试用例4: 获取单个任务详情 =====');
    console.log(`发送请求: GET ${API_BASE_URL}/task/${taskId}`);
    
    const response = await axios.get(`${API_BASE_URL}/task/${taskId}`);
    
    console.log('响应状态码:', response.status);
    console.log('任务标题:', response.data.state?.title || '未知');
    console.log('任务状态:', response.data.state?.status || '未知');
    
    if (response.status === 200 && response.data.state) {
      console.log('✅ 测试用例4 成功: 任务详情获取成功');
    } else {
      console.log('❌ 测试用例4 失败: 任务详情获取失败或数据格式不正确');
    }
  } catch (error) {
    console.log('❌ 测试用例4 失败: 任务详情获取出错');
    console.error('错误详情:', error.response?.data || error.message);
  }
}

// 运行所有测试用例
async function runAllTests() {
  console.log('开始运行任务创建功能测试...');
  
  // 运行测试用例1
  const taskId1 = await testCreateSimpleTask();
  
  // 运行测试用例2
  const taskId2 = await testCreateDetailedTask();
  
  // 运行测试用例3
  await testFetchTasks();
  
  // 运行测试用例4（使用第一个成功创建的任务ID）
  const validTaskId = taskId1 || taskId2;
  await testFetchTaskDetails(validTaskId);
  
  console.log('\n所有测试用例执行完毕');
}

// 运行测试
runAllTests().catch(err => {
  console.error('测试运行过程中出现未捕获的错误:', err);
});