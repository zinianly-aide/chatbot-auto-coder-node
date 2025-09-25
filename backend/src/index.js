import express from "express";
import bodyParser from "body-parser";
import config from "./config.js";
import { createProvider } from "./llm/provider.js";
import { newTaskFromPlan, readTaskState, writeTaskState, appendToMarkdown } from "./tasks/taskManager.js";
import { executeActions } from "./executor/executor.js";
import { listWorkspaceFiles, workspaceDir } from "./utils.js";
import { recordAudit } from "./audit.js";

const app = express();
app.use(bodyParser.json());

let llm;
(async () => {
  llm = await createProvider(config);
})();

// create task -> LLM decompose
app.post("/task/create", async (req, res) => {
  try {
    const { description } = req.body;
    if (!description) return res.status(400).json({ error: "description required" });
    const plan = await llm.decomposeTask(description);
    const { taskId, state } = await newTaskFromPlan(plan, description);
    res.json({ taskId, state });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// get task
app.get("/task/:id", (req, res) => {
  const id = req.params.id;
  const st = readTaskState(id);
  if (!st) return res.status(404).json({ error: "not found" });
  res.json({ state: st, markdown: (awaitReadMd(id)) });
});

import { existsSync, readFileSync } from 'fs';

function awaitReadMd(taskId) {
  try {
    const p = `${workspaceDir(taskId)}/../task.md`.replace(/\/workspace\/\.\./,"/..");
  } catch (e){}
  const path = `${config.dataDir}/${taskId}/task.md`;
  const md = existsSync(path) ? readFileSync(path, 'utf8') : "";
  return md;
}

// run steps
app.post("/task/:id/run", async (req, res) => {
  try {
    const taskId = req.params.id;
    const st = readTaskState(taskId);
    if (!st) return res.status(404).json({ error: "task not found" });
    const maxSteps = parseInt(req.body.max_steps || 1, 10);
    const allowDanger = !!req.body.allow_danger;

    st.status = "running";
    writeTaskState(taskId, st);

    const results = [];
    for (let i = 0; i < maxSteps; i++) {
      if (st.currentStep >= st.steps.length) {
        st.status = "done";
        writeTaskState(taskId, st);
        break;
      }
      const step = st.steps[st.currentStep];
      // build context snapshot
      const contextText = `workspace files: ${JSON.stringify(listWorkspaceFiles(taskId))}\n\nrecent logs:\n${(st.logs||[]).slice(-50).join("\n")}`;
      // plan actions
      const actions = await llm.planActions(step.title, step.description, contextText);

      // execute
      const execRes = await executeActions(taskId, actions, { allowDanger });
      st.logs.push(`Step ${st.currentStep}: ${step.title} -> ${JSON.stringify(execRes.logs || execRes)}`);
      if (execRes.blocked) {
        // blocked, ask for confirmation
        st.status = "paused";
        writeTaskState(taskId, st);
        results.push({ stepIndex: st.currentStep, blocked: true, blockedAction: execRes.blockedAction || null });
        break;
      } else {
        st.currentStep += 1;
        if (st.currentStep >= st.steps.length) st.status = "done";
        writeTaskState(taskId, st);
        results.push({ stepIndex: st.currentStep - 1, blocked: false, logs: execRes.logs });
      }
    }
    recordAudit("task_run", { taskId, maxSteps, allowDanger });
    res.json({ taskId, results, state: readTaskState(taskId) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// pause
app.post("/task/:id/pause", (req, res) => {
  const id = req.params.id;
  const st = readTaskState(id);
  if (!st) return res.status(404).json({ error: "not found" });
  st.status = "paused";
  writeTaskState(id, st);
  recordAudit("task_pause", { taskId: id });
  res.json({ ok: true });
});

// list files
app.get("/task/:id/files", (req, res) => {
  const id = req.params.id;
  const st = readTaskState(id);
  if (!st) return res.status(404).json({ error: "not found" });
  res.json({ files: listWorkspaceFiles(id) });
});

// read file
app.get("/task/:id/file", (req, res) => {
  const id = req.params.id;
  const fp = req.query.path;
  const { safePath } = import('./utils.js');
  try {
    const p = safePath(id, fp);
    const content = require('fs').existsSync(p) ? require('fs').readFileSync(p, 'utf8') : "";
    res.json({ content });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.listen(config.port, () => {
  console.log(`Backend listening at http://127.0.0.1:${config.port}`);
});
