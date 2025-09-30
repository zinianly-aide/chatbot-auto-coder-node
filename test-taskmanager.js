import { listTasks } from './backend/src/tasks/taskManager.js';
import { dataDir } from './backend/src/utils.js';
import fs from 'fs/promises';

async function testListTasks() {
  console.log('Current dataDir:', dataDir);
  console.log('Files in dataDir:');
  try {
    const files = await fs.readdir(dataDir);
    console.log(files);
  } catch (err) {
    console.error('Error reading dataDir:', err);
  }
  
  console.log('\nListing tasks via taskManager:');
  try {
    const tasks = await listTasks();
    console.log(`Found ${tasks.length} tasks`);
    tasks.forEach(task => {
      console.log(`- ${task.title || 'Untitled task'} (${task.taskId || task.id})`);
    });
  } catch (err) {
    console.error('Error listing tasks:', err);
  }
}

testListTasks();