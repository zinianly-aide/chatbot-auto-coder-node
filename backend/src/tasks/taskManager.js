import fs from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { ensureDataDir, taskDir, workspaceDir, dataDir } from "../utils.js";
import { recordAudit } from "../audit.js";

let taskListCache = null;
const CACHE_TTL = 5000; // 5 seconds

function invalidateCache() {
  taskListCache = null;
}

// Ensures the root data directory exists.
ensureDataDir();

/**
 * Atomically writes state to a JSON file.
 * Writes to a temporary file first, then renames it to the final destination.
 * This prevents file corruption if the process crashes during write.
 * @param {string} filePath The final path for the state file.
 * @param {object} state The state object to write.
 */
async function writeStateAtomically(filePath, state) {
  const tempPath = `${filePath}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(state, null, 2));
  await fs.rename(tempPath, filePath);
}

// === Core Task Functions (Async) ===

export async function createTaskDir(taskId) {
  const dir = taskDir(taskId);
  await fs.mkdir(dir, { recursive: true });
  const wk = workspaceDir(taskId);
  await fs.mkdir(wk, { recursive: true });
  return dir;
}

export async function writeTaskState(taskId, state) {
  const filePath = path.join(taskDir(taskId), "state.json");
  await writeStateAtomically(filePath, state);
  recordAudit("task_state_write", { taskId, status: state.status });
}

export async function readTaskState(taskId) {
  const p = path.join(taskDir(taskId), "state.json");
  try {
    const data = await fs.readFile(p, "utf8");
    return JSON.parse(data);
  } catch (e) {
    if (e.code === 'ENOENT') return null; // File not found is a valid case
    console.error(`Error reading or parsing state.json for task ${taskId}:`, e);
    return null;
  }
}

export async function appendToMarkdown(taskId, content) {
  const mdPath = path.join(taskDir(taskId), "task.md");
  await fs.appendFile(mdPath, content + "\n\n");
}

/**
 * 读取任务的markdown文件内容
 * @param {string} taskId 任务ID
 * @returns {Promise<string>} markdown文件内容
 */
export async function readTaskMarkdown(taskId) {
  const mdPath = path.join(taskDir(taskId), "task.md");
  try {
    const data = await fs.readFile(mdPath, "utf8");
    return data;
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error("markdown file not found");
    console.error(`Error reading markdown for task ${taskId}:`, e);
    throw e;
  }
}

/**
 * 读取任务工作区中的文件内容
 * @param {string} taskId 任务ID
 * @param {string} filename 文件名（相对路径）
 * @returns {Promise<string>} 文件内容
 */
export async function readTaskFile(taskId, filename) {
  const filePath = path.join(workspaceDir(taskId), filename);
  try {
    const data = await fs.readFile(filePath, "utf8");
    return data;
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error(`File not found: ${filename}`);
    console.error(`Error reading file ${filename} for task ${taskId}:`, e);
    throw e;
  }
}

export async function listTasks() {
  if (taskListCache) {
    return taskListCache;
  }

  try {
    const taskIds = await fs.readdir(dataDir);
    const taskPromises = taskIds.map(async (id) => {
      try {
        // 跳过_audit目录和系统文件
        if (id === '_audit' || id === '.DS_Store') {
          return null;
        }
        
        const taskDirPath = taskDir(id);
        const stats = await fs.stat(taskDirPath);
        if (!stats.isDirectory()) {
          return null;
        }
        
        // 尝试读取state.json文件
        const state = await readTaskState(id);
        return state;
      } catch (error) {
        console.error(`Error processing task ${id}:`, error.message);
        return null;
      }
    });
    const tasks = (await Promise.all(taskPromises)).filter(Boolean);
    tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    taskListCache = tasks;
    setTimeout(invalidateCache, CACHE_TTL);

    return tasks;
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

// ...

export async function cancelTask(taskId) {
  const state = await readTaskState(taskId);
  if (!state) {
    throw new Error(`Task ${taskId} not found`);
  }
  
  // Only allow cancellation of running or ready tasks
  if (state.status === 'running' || state.status === 'ready' || state.status === 'blocked') {
    const previousStatus = state.status;
    state.status = 'cancelled';
    state.cancelledAt = new Date().toISOString();
    await writeTaskState(taskId, state);
    recordAudit("task_cancel", { taskId, previousStatus });
  } else {
    throw new Error(`Cannot cancel task with status: ${state.status}`);
  }
  
  invalidateCache();
  return state;
}

export async function newTaskFromPlan(plan, originalDescription) {
  try {
    // 确保生成唯一的taskId
    const taskId = uuidv4();
    
    // 创建任务目录和工作区
    await createTaskDir(taskId);
    
    // 构建任务状态
    const state = {
      taskId,
      title: plan.title || '新任务',
      description: originalDescription,
      status: 'created',
      createdAt: new Date().toISOString(),
      steps: plan.steps || [],
      currentStep: 0,
      logs: [],
      files: []
    };
    
    // 写入任务状态
    await writeTaskState(taskId, state);
    
    // 写入任务markdown文件
    let markdownContent = `# ${state.title}\n\n`;
    markdownContent += `${state.description}\n\n`;
    markdownContent += '## 任务计划\n\n';
    
    if (state.steps.length > 0) {
      state.steps.forEach((step, index) => {
        markdownContent += `### ${index + 1}. ${step.title || '未命名步骤'}\n\n`;
        markdownContent += `${step.description || ''}\n\n`;
      });
    }
    
    const mdPath = path.join(taskDir(taskId), "task.md");
    await fs.writeFile(mdPath, markdownContent);
    
    invalidateCache();
    return { taskId, state };
  } catch (err) {
    console.error('Error in newTaskFromPlan:', err);
    throw err;
  }
}
