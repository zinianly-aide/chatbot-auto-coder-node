import path from "path";
import fs from "fs/promises";
import config from "./config.js";

// 确保 dataDir 始终指向 backend 目录下的 tasks 文件夹
// 在 ES 模块中使用 import.meta.url 替代 __dirname
const backendDir = path.dirname(new URL(import.meta.url).pathname);
export const dataDir = path.resolve(backendDir, '..', config.dataDir);

export async function ensureDataDir() {
  try {
    await fs.access(dataDir);
  } catch (e) {
    if (e.code === 'ENOENT') {
      await fs.mkdir(dataDir, { recursive: true });
    }
  }
}

export function taskDir(taskId) {
  return path.join(dataDir, taskId);
}

export function workspaceDir(taskId) {
  return path.join(taskDir(taskId), "workspace");
}

export function safePath(taskId, relativePath) {
  const dest = path.normalize(path.join(workspaceDir(taskId), relativePath));
  if (!dest.startsWith(path.normalize(workspaceDir(taskId)))) {
    throw new Error("Path outside workspace");
  }
  return dest;
}

export async function listWorkspaceFiles(taskId) {
  const wk = workspaceDir(taskId);
  const out = [];
  
  try {
    // 递归函数来遍历目录
    async function walk(dir, relativePath = '') {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relPath = relativePath ? path.join(relativePath, entry.name) : entry.name;
        
        if (entry.isDirectory()) {
          // 先添加目录，便于前端显示结构
          out.push({ type: 'directory', path: relPath });
          await walk(fullPath, relPath);
        } else {
          // 添加文件信息
          try {
            const stats = await fs.stat(fullPath);
            out.push({
              type: 'file',
              path: relPath,
              size: stats.size,
              mtime: stats.mtime.toISOString()
            });
          } catch (statError) {
            console.error(`Error getting stats for ${fullPath}:`, statError);
            out.push({ type: 'file', path: relPath });
          }
        }
      }
    }
    
    await walk(wk);
    return out;
  } catch (e) {
    if (e.code === 'ENOENT') return []; // Workspace doesn't exist yet
    console.error(`Error listing workspace files for task ${taskId}:`, e);
    throw e;
  }
}