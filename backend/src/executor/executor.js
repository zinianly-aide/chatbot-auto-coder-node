import fs from "fs/promises";
import path from "path";
import { exec } from "child_process";
import { safePath, workspaceDir } from "../utils.js";
import { callMCP } from "../mcp/mcpClient.js";
import { appendToMarkdown } from "../tasks/taskManager.js";
import { recordAudit } from "../audit.js";
import config from "../config.js"; // Import config for security rules

export async function executeActions(taskId, actions, { allowDanger, llm, logFn }) {
  const log = logFn || ((log) => console.log(log.msg));
  const results = [];

  for (const act of actions) {
    log({ type: 'system', msg: `Executing action: ${act.type}` });

    try {
      switch (act.type) {
        case "write_file": {
          if (config.deniedPaths.some(p => act.params.path.includes(p))) {
            throw new Error(`Security: Access to path '${act.params.path}' is denied.`);
          }
          const p = safePath(taskId, act.params.path);
          await fs.mkdir(path.dirname(p), { recursive: true });
          await fs.writeFile(p, act.params.content || "");
          await appendToMarkdown(taskId, `- [WRITE] ${act.params.path}`);
          recordAudit("file_write", { taskId, path: act.params.path });
          results.push({ type: act.type, path: act.params.path, status: "success" });
          break;
        }

        case "append_file": {
          const p = safePath(taskId, act.params.path);
          await fs.mkdir(path.dirname(p), { recursive: true });
          await fs.appendFile(p, act.params.content || "");
          await appendToMarkdown(taskId, `- [APPEND] ${act.params.path}`);
          recordAudit("file_append", { taskId, path: act.params.path });
          results.push({ type: act.type, path: act.params.path, status: "success" });
          break;
        }

        case "read_file": {
          const p = safePath(taskId, act.params.path);
          let content = null;
          try {
            content = await fs.readFile(p, "utf8");
          } catch (e) {
            if (e.code !== 'ENOENT') throw e;
          }
          await appendToMarkdown(taskId, `- [READ] ${act.params.path}`);
          recordAudit("file_read", { taskId, path: act.params.path });
          results.push({ type: act.type, path: act.params.path, content, status: "success" });
          break;
        }

        case "run_cmd": {
          const { cmd, danger } = act.params;
          const commandBase = cmd.split(' ')[0];
          if (!config.allowedCommands.includes(commandBase)) {
            throw new Error(`Security: Command '${commandBase}' is not allowed.`);
          }
          if (danger && !allowDanger) {
            recordAudit("run_cmd_blocked", { taskId, cmd });
            return { blocked: true, blockedAction: act, blockReason: "danger_command" };
          }

          const execResult = await new Promise((resolve) => {
            const child = exec(cmd, { cwd: workspaceDir(taskId) });
            let output = '';
            log({ type: 'system', msg: `Running command: ${cmd}` });

            child.stdout.on('data', (data) => {
              const msg = data.toString();
              log({ type: 'stdout', msg });
              output += msg;
            });
            child.stderr.on('data', (data) => {
              const msg = data.toString();
              log({ type: 'stderr', msg });
              output += msg;
            });

            child.on('close', async (code) => {
              log({ type: 'system', msg: `Command finished with exit code ${code}` });
              recordAudit("run_cmd", { taskId, cmd });
              await appendToMarkdown(taskId, `- [CMD] ${cmd}\n\
\
${output}\
\
\
`);
              if (code === 0) {
                resolve({ status: "success", output });
              } else {
                resolve({ status: "error", error: `Command failed with exit code ${code}`, output });
              }
            });

            child.on('error', async (err) => {
              log({ type: 'stderr', msg: `Command execution error: ${err.message}` });
              recordAudit("run_cmd_error", { taskId, cmd, error: err.message });
              resolve({ status: "error", error: err.message, output });
            });
          });

          results.push({ type: act.type, cmd, ...execResult });
          break;
        }

        case "call_mcp": {
          const { server, tool, arguments: args } = act.params;
          if (!server || !tool) {
            results.push({ type: act.type, status: "error", error: "'server' and 'tool' are required for call_mcp" });
            break;
          }
          try {
            const res = await callMCP(server, tool, args || {});
            await appendToMarkdown(taskId, `- [MCP] ${server}.${tool} => ${JSON.stringify(res)}`);
            recordAudit("mcp_result", { taskId, server, tool });
            results.push({ type: act.type, server, tool, result: res, status: "success" });
          } catch (err) {
            results.push({ type: act.type, server, tool, error: err.message, status: "error" });
          }
          break;
        }

        default: {
          log({ type: 'system', msg: `Unknown or unsupported action type: ${act.type}` });
          results.push({ type: act.type, status: "unknown" });
          break;
        }
      }
    } catch (err) {
      log({ type: 'stderr', msg: `Error executing action ${act.type}: ${err.message}` });
      recordAudit("action_error", { taskId, action: act, error: err.message });
      results.push({ type: act.type, status: "error", error: err.message });
    }
  }

  return { blocked: false, logs: results };
}