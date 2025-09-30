// 测试API前缀是否正确配置的脚本
const axios = require('axios');

async function testTaskCreate() {
    try {
        console.log('测试任务创建API (带/api前缀)...');
        const response = await axios.post('http://localhost:5175/api/task/create', {
            description: '测试任务 - 验证API前缀修复'
        });
        
        console.log('任务创建成功!');
        console.log('响应数据:', response.data);
        console.log('\n修复验证成功: API前缀问题已解决!\n');
        return true;
    } catch (error) {
        console.error('任务创建失败:', error.message);
        if (error.response) {
            console.error('响应状态码:', error.response.status);
            console.error('响应数据:', error.response.data);
        }
        return false;
    }
}

// 执行测试
(async () => {
    console.log('=== 开始测试 API 代理配置 ===');
    const success = await testTaskCreate();
    
    if (success) {
        console.log('=== 测试完成，修复成功! ===');
    } else {
        console.log('=== 测试完成，修复未成功，请检查代理配置 ===');
    }
})();