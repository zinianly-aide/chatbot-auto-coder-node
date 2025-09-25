import React, { useState, useEffect } from "react";
import axios from "axios";

export default function App() {
  const [desc, setDesc] = useState("");
  const [task, setTask] = useState(null);
  const [taskId, setTaskId] = useState("");
  const [md, setMd] = useState("");
  const [files, setFiles] = useState([]);
  const [allowDanger, setAllowDanger] = useState(false);

  async function createTask() {
    const resp = await axios.post("/api/task/create", { description: desc });
    setTask(resp.data.state);
    setTaskId(resp.data.taskId);
    fetchMd(resp.data.taskId);
    fetchFiles(resp.data.taskId);
  }

  async function fetchMd(id) {
    const r = await axios.get(`/api/task/${id}`);
    setMd(r.data.markdown);
  }
  async function fetchFiles(id) {
    const r = await axios.get(`/api/task/${id}/files`);
    setFiles(r.data.files);
  }

  async function runStep() {
    const r = await axios.post(`/api/task/${taskId}/run`, { max_steps: 1, allow_danger: allowDanger });
    setTask(r.data.state);
    fetchMd(taskId);
    fetchFiles(taskId);
  }

  async function pauseTask() {
    await axios.post(`/api/task/${taskId}/pause`);
    const r = await axios.get(`/api/task/${taskId}`);
    setTask(r.data.state);
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>Auto Coder</h1>
      <div>
        <textarea rows={6} cols={80} value={desc} onChange={e=>setDesc(e.target.value)} placeholder="描述你的需求..." />
      </div>
      <button onClick={createTask}>创建任务</button>
      <hr/>
      {task && (
        <>
          <h2>{task.title} ({task.id})</h2>
          <div>Status: {task.status} | CurrentStep: {task.currentStep}/{task.steps.length}</div>
          <button onClick={runStep}>执行一步</button>
          <button onClick={pauseTask}>暂停</button>
          <label style={{ marginLeft:10 }}>
            <input type="checkbox" checked={allowDanger} onChange={e=>setAllowDanger(e.target.checked)} /> 允许危险操作
          </label>
          <h3>Task.md</h3>
          <pre style={{ background:"#f6f6f6", padding:10, maxHeight:300, overflow:"auto" }}>{md}</pre>
          <h3>Workspace Files</h3>
          <ul>{files.map(f=> <li key={f}>{f}</li>)}</ul>
        </>
      )}
    </div>
  );
}
