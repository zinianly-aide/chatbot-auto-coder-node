import { listTasks } from './backend/src/tasks/taskManager.js';

// 这个脚本用于验证listTasks方法的修复是否成功

async function verifyFix() {
  try {
    console.log('验证listTasks方法的修复...');
    const tasks = await listTasks();
    console.log(`listTasks() 返回了 ${tasks.length} 个任务`);
    
    if (tasks.length > 0) {
      console.log('\n任务列表示例:');
      tasks.slice(0, 3).forEach(task => {
        console.log(`- ${task.title || 'Untitled'} (${task.taskId || task.id})`);
      });
      console.log('\n修复成功！任务列表现在可以正常显示了。');
    } else {
      console.log('\n警告：任务列表仍然为空。请检查任务目录中是否有任务。');
    }
  } catch (error) {
    console.error('验证修复时出错:', error);
  }
}

verifyFix();