// 简化版测试脚本 - 直接测试任务创建API
const axios = require('axios');

// 直接连接后端服务
const API_BASE_URL = 'http://localhost:8002';

async function testTaskCreation() {
  console.log('测试任务创建API...');
  try {
    const response = await axios.post(`${API_BASE_URL}/task/create`, {
      description: '这是一个测试任务'
    });
    console.log('任务创建成功:', response.data);
  } catch (error) {
    console.error('任务创建失败:');
    console.error('错误响应状态:', error.response?.status);
    console.error('错误响应数据:', error.response?.data);
    console.error('错误配置:', error.config);
  }
}

testTaskCreation();