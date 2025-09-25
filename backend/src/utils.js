import path from "path";
import fs from "fs";
import config from "./config.js";

export function ensureDataDir() {
  if (!fs.existsSync(config.dataDir)) fs.mkdirSync(config.dataDir, { recursive: true });
}

export function taskDir(taskId) {
  return path.join(config.dataDir, taskId);
}
export function workspaceDir(taskId) {
  return path.join(taskDir(taskId), "workspace");
}
export function safePath(taskId, relativePath) {
  const dest = path.normalize(path.join(workspaceDir(taskId), relativePath));
  if (!dest.startsWith(path.normalize(workspaceDir(taskId)))) throw new Error("Path outside workspace");
  return dest;
}
export function listWorkspaceFiles(taskId) {
  const wk = workspaceDir(taskId);
  const out = [];
  if (!fs.existsSync(wk)) return out;
  function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const p = path.join(dir, name);
      const rel = path.relative(wk, p);
      if (fs.statSync(p).isDirectory()) {
        walk(p);
      } else {
        out.push(rel);
      }
    }
  }
  walk(wk);
  return out;
}
