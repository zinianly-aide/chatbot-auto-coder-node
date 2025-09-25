import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { ensureDataDir, taskDir, workspaceDir } from "../utils.js";
import { recordAudit } from "../audit.js";

ensureDataDir();

export function createTaskDir(taskId) {
  const dir = taskDir(taskId);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const wk = workspaceDir(taskId);
  if (!fs.existsSync(wk)) fs.mkdirSync(wk, { recursive: true });
  return dir;
}

export function writeTaskState(taskId, state) {
  const dir = taskDir(taskId);
  fs.writeFileSync(path.join(dir, "state.json"), JSON.stringify(state, null, 2));
  recordAudit("task_state_write", { taskId, status: state.status });
}

export function readTaskState(taskId) {
  const p = path.join(taskDir(taskId), "state.json");
  if (!fs.existsSync(p)) return null;
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

export function appendToMarkdown(taskId, content) {
  const md = path.join(taskDir(taskId), "task.md");
  fs.appendFileSync(md, content + "\n\n");
}

export async function newTaskFromPlan(plan, originalDescription) {
  const taskId = uuidv4();
  const dir = createTaskDir(taskId);

  const state = {
    id: taskId,
    title: plan.title || `task-${taskId.slice(0,6)}`,
    description: originalDescription,
    steps: plan.steps || [],
    currentStep: 0,
    status: "ready",
    logs: []
  };

  // write md
  const md = [`# ${state.title}`, `> ${originalDescription}`, `## Steps`];
  state.steps.forEach((s,i) => {
    md.push(`### ${i+1}. ${s.title}`);
    md.push(s.description || "");
  });
  fs.writeFileSync(path.join(dir, "task.md"), md.join("\n\n"));
  writeTaskState(taskId, state);
  recordAudit("task_created", { taskId, title: state.title });
  return { taskId, state };
}
