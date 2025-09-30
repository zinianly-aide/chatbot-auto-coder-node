import { listTasks } from './backend/src/tasks/taskManager.js';
import { dataDir, taskDir } from './backend/src/utils.js';
import fs from 'fs/promises';
import path from 'path';

// 这个脚本将提供更详细的诊断信息

async function detailedDiagnosis() {
  try {
    console.log('===== 详细诊断信息 =====\n');
    
    // 检查当前工作目录
    console.log('当前工作目录:', process.cwd());
    
    // 检查dataDir配置
    console.log('dataDir配置:', dataDir);
    const absoluteDataDir = path.resolve(dataDir);
    console.log('dataDir绝对路径:', absoluteDataDir);
    
    // 检查dataDir是否存在
    try {
      const dirStats = await fs.stat(dataDir);
      console.log('dataDir存在且是目录:', dirStats.isDirectory());
    } catch (e) {
      console.error('dataDir不存在或不可访问:', e.message);
    }
    
    // 列出dataDir中的内容
    try {
      const dirContents = await fs.readdir(dataDir);
      console.log('\ndataDir内容:', dirContents);
    } catch (e) {
      console.error('无法读取dataDir内容:', e.message);
    }
    
    // 尝试手动读取第一个任务目录
    try {
      const dirContents = await fs.readdir(dataDir);
      const taskIds = dirContents.filter(id => id !== '_audit' && id !== '.DS_Store');
      
      if (taskIds.length > 0) {
        const firstTaskId = taskIds[0];
        console.log('\n尝试读取第一个任务:', firstTaskId);
        
        const taskDirPath = taskDir(firstTaskId);
        console.log('任务目录路径:', taskDirPath);
        
        try {
          const stateFilePath = path.join(taskDirPath, 'state.json');
          const stateData = await fs.readFile(stateFilePath, 'utf8');
          const state = JSON.parse(stateData);
          console.log('成功读取任务状态:', state);
        } catch (e) {
          console.error('读取任务状态失败:', e.message);
        }
      } else {
        console.log('\n没有找到任务目录');
      }
    } catch (e) {
      console.error('检查任务目录时出错:', e.message);
    }
    
    // 运行listTasks并检查结果
    console.log('\n调用listTasks()...');
    const tasks = await listTasks();
    console.log(`listTasks() 返回了 ${tasks.length} 个任务`);
    
    console.log('\n===== 诊断完成 =====');
  } catch (error) {
    console.error('诊断过程中出错:', error);
  }
}

detailedDiagnosis();