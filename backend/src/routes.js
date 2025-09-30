import express from "express";
import * as taskManager from "./tasks/taskManager.js";
import { listWorkspaceFiles } from "./utils.js";
import { executeActions } from "./executor/executor.js";
import { recordAudit } from "./audit.js";
import { validateTaskCreation, validateTaskRun, validateTaskId, validateFilePath } from "./middleware/validation.js";
import { asyncHandler } from "./middleware/errorHandler.js";
import { taskCreationLimiter } from "./middleware/security.js";
import config from "./config.js";

export function configureRoutes(app, llm, broadcastLog) {
  // Health check endpoint
  app.get("/health", (req, res) => {
    res.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      services: {
        database: "file_system",
        llm: process.env.DEEPSEEK_API_KEY ? "configured" : "not_configured",
        mcp: "running"
      }
    });
  });

  app.get("/tasks", asyncHandler(async (req, res) => {
    const tasks = await taskManager.listTasks();
    res.json({ tasks });
  }));

  app.post("/task/create", taskCreationLimiter, validateTaskCreation, asyncHandler(async (req, res) => {
    const { description } = req.body;
    const plan = await llm.decomposeTask("", description);
    const { taskId, state } = await taskManager.newTaskFromPlan(plan, description);
    broadcastLog(taskId, { type: 'system', msg: `Task created: ${state.title}` });
    res.status(201).json({ taskId, state });
  }));

  app.get("/task/:id", validateTaskId, asyncHandler(async (req, res) => {
    const state = await taskManager.readTaskState(req.params.id);
    if (!state) return res.status(404).json({ error: "Task not found" });
    res.json({ state });
  }));

  app.get("/task/:id/md", validateTaskId, asyncHandler(async (req, res) => {
    const markdown = await taskManager.readTaskMarkdown(req.params.id);
    res.json({ markdown });
  }));

  app.post("/task/:id/run", validateTaskId, validateTaskRun, asyncHandler(async (req, res) => {
    const taskId = req.params.id;
    let st = await taskManager.readTaskState(taskId);
    if (!st) return res.status(404).json({ error: "Task not found" });

    const maxSteps = parseInt(req.body.max_steps || 1, 10);
    st.status = "running";
    await taskManager.writeTaskState(taskId, st);
    broadcastLog(taskId, { type: 'system', msg: `Execution started. Max steps: ${maxSteps}` });

    const results = [];
    
    for (let i = 0; i < maxSteps; i++) {
      if (st.currentStep >= st.steps.length) {
        st.status = "completed";
        broadcastLog(taskId, { type: 'system', msg: 'All steps completed!' });
        break;
      }

      const step = st.steps[st.currentStep];
      broadcastLog(taskId, { type: 'system', msg: `Executing step ${st.currentStep + 1}/${st.steps.length}: ${step.title}` });

      const files = await listWorkspaceFiles(taskId);
      const contextText = `workspace files: ${JSON.stringify(files)}`;
      const systemPrompt = `You are an automation engine...`;
      const userPrompt = `STEP: ${step.title}\nCONTEXT: ${contextText}`;
      const actions = await llm.planActions(systemPrompt, userPrompt);
      
      const execRes = await executeActions(taskId, actions, { 
        allowDanger: !!req.body.allow_danger, 
        llm, 
        logFn: (log) => broadcastLog(taskId, log) 
      });

      if (execRes.blocked) {
        st.status = "blocked";
        st.blockedAction = execRes.blockedAction;
        results.push({ stepIndex: st.currentStep, blocked: true, blockedAction: execRes.blockedAction });
        broadcastLog(taskId, { type: 'system', msg: `Execution blocked. Reason: ${execRes.blockReason}` });
        break;
      } else {
        st.currentStep += 1;
        results.push({ stepIndex: st.currentStep - 1, blocked: false, logs: execRes.logs });
      }
      await taskManager.writeTaskState(taskId, st);
    }

    if (st.status !== 'blocked') {
      st.status = (st.currentStep >= st.steps.length) ? "completed" : "ready";
    }

    await taskManager.writeTaskState(taskId, st);
    recordAudit("task_run", { taskId, maxSteps });
    res.json({ taskId, results, state: st });
  }));

  app.post("/task/:id/cancel", validateTaskId, asyncHandler(async (req, res) => {
    const state = await taskManager.cancelTask(req.params.id);
    broadcastLog(req.params.id, { type: 'system', msg: 'Task has been cancelled by the user.' });
    res.json({ state });
  }));

  app.post("/task/:id/confirm", validateTaskId, asyncHandler(async (req, res) => {
    const { confirmed } = req.body;
    const taskId = req.params.id;
    
    let state = await taskManager.readTaskState(taskId);
    if (!state) {
      return res.status(404).json({ error: "Task not found" });
    }

    // Handle confirmation logic
    if (state.status === 'blocked' && confirmed) {
      state.status = 'ready';
      state.blockedAction = null;
      await taskManager.writeTaskState(taskId, state);
      broadcastLog(taskId, { type: 'system', msg: 'Action confirmed by user. Task is ready to continue.' });
    } else if (state.status === 'blocked' && !confirmed) {
      state.status = 'cancelled';
      state.cancelledAt = new Date().toISOString();
      await taskManager.writeTaskState(taskId, state);
      broadcastLog(taskId, { type: 'system', msg: 'Action rejected by user. Task has been cancelled.' });
    }

    res.json({ state });
  }));

  app.post("/task/:id/pause", validateTaskId, asyncHandler(async (req, res) => {
    const taskId = req.params.id;
    
    let state = await taskManager.readTaskState(taskId);
    if (!state) {
      return res.status(404).json({ error: "Task not found" });
    }

    // Handle pause logic
    if (state.status === 'running') {
      state.status = 'paused';
      state.pausedAt = new Date().toISOString();
      await taskManager.writeTaskState(taskId, state);
      broadcastLog(taskId, { type: 'system', msg: 'Task has been paused by the user.' });
    }

    res.json({ state });
  }));

  app.get("/task/:id/files", validateTaskId, asyncHandler(async (req, res) => {
    const files = await listWorkspaceFiles(req.params.id);
    res.json({ files });
  }));

  app.get("/task/:id/files/*", validateTaskId, asyncHandler(async (req, res) => {
    const { id } = req.params;
    const filePath = req.params[0]; // Get the rest of the path
    try {
      const content = await taskManager.readTaskFile(id, filePath);
      res.json({ content });
    } catch (error) {
      res.status(404).json({ error: `File not found: ${filePath}` });
    }
  }));

  // Configuration endpoint
  app.get("/config", (req, res) => {
    res.json({
      maxSteps: config.maxSteps
    });
  });
}
