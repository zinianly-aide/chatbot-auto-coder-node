import { listTasks, readTaskState } from './backend/src/tasks/taskManager.js';
import { dataDir } from './backend/src/utils.js';
import fs from 'fs/promises';
import path from 'path';

async function diagnoseListTasks() {
  console.log('Current dataDir:', dataDir);
  console.log('Files in dataDir:');
  try {
    const files = await fs.readdir(dataDir);
    console.log(files);
    
    // 尝试直接读取一个任务的状态
    const taskIds = files.filter(id => id !== '_audit' && id !== '.DS_Store');
    if (taskIds.length > 0) {
      console.log(`\nAttempting to read task state for: ${taskIds[0]}`);
      const state = await readTaskState(taskIds[0]);
      console.log('Task state:', state);
      
      // 检查任务目录结构
      const taskDirPath = path.join(dataDir, taskIds[0]);
      console.log(`\nContents of ${taskDirPath}:`);
      const taskDirContents = await fs.readdir(taskDirPath);
      console.log(taskDirContents);
      
      // 查看state.json文件内容
      const stateFilePath = path.join(taskDirPath, 'state.json');
      try {
        const stateFileContent = await fs.readFile(stateFilePath, 'utf8');
        console.log(`\nContents of state.json:`);
        console.log(stateFileContent);
      } catch (err) {
        console.error('Error reading state.json:', err);
      }
    } else {
      console.log('No task directories found');
    }
  } catch (err) {
    console.error('Error reading dataDir:', err);
  }
  
  console.log('\nListing tasks via taskManager:');
  try {
    const tasks = await listTasks();
    console.log(`Found ${tasks.length} tasks`);
  } catch (err) {
    console.error('Error listing tasks:', err);
  }
}

diagnoseListTasks();