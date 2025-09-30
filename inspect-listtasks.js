// 这个脚本将使用Node.js的反射功能来检查taskManager.listTasks方法的完整实现
import { listTasks } from './backend/src/tasks/taskManager.js';

// 获取函数的字符串表示
const listTasksSource = listTasks.toString();
console.log('listTasks function source code:');
console.log(listTasksSource);

// 查找可能引用的辅助函数
const referencedFunctions = [];
const functionRegex = /\b[a-zA-Z0-9_]+\s*\(/g;
let match;
while ((match = functionRegex.exec(listTasksSource)) !== null) {
  const funcName = match[0].split('(')[0].trim();
  if (!['listTasks', 'await', 'return', 'console', 'catch', 'throw'].includes(funcName)) {
    referencedFunctions.push(funcName);
  }
}

console.log('\nReferenced functions in listTasks:');
console.log(referencedFunctions);