import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { safePath, workspaceDir, listWorkspaceFiles } from "../utils.js";
import { callMCP } from "../mcp/mcpClient.js";
import { appendToMarkdown, writeTaskState, readTaskState } from "../tasks/taskManager.js";
import { recordAudit } from "../audit.js";

/**
 * executeActions(taskId, actions, { allowDanger })
 * returns array of logs and whether blocked by danger
 */
export async function executeActions(taskId, actions, { allowDanger = false } = {}) {
  const logs = [];
  for (const act of actions) {
    try {
      const type = act.type;
      if (type === "write_file") {
        const p = safePath(taskId, act.params.path);
        fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.writeFileSync(p, act.params.content || "");
        logs.push({type, path: act.params.path});
        appendToMarkdown(taskId, `- [WRITE] ${act.params.path}\n\`\`\`\n${act.params.content}\n\`\`\``);
        recordAudit("file_write", { taskId, path: act.params.path });
      } else if (type === "append_file") {
        const p = safePath(taskId, act.params.path);
        fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.appendFileSync(p, act.params.content || "");
        logs.push({type, path: act.params.path});
        appendToMarkdown(taskId, `- [APPEND] ${act.params.path}\n\`\`\`\n${act.params.content}\n\`\`\``);
        recordAudit("file_append", { taskId, path: act.params.path });
      } else if (type === "read_file") {
        const p = safePath(taskId, act.params.path);
        const content = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
        logs.push({type, path: act.params.path, contentSample: content ? content.slice(0,200) : null});
        appendToMarkdown(taskId, `- [READ] ${act.params.path}\n\`\`\`\n${content}\n\`\`\``);
        recordAudit("file_read", { taskId, path: act.params.path });
      } else if (type === "run_cmd") {

        try{
            const danger = act.params?.danger === true;
            if (danger && !allowDanger) {
            // blocked
            recordAudit("run_cmd_blocked", { taskId, cmd: act.params.cmd });
            return { blocked: true, blockedAction: act, logs };
            }
            const cwd = workspaceDir(taskId);
            const out = execSync(act.params.cmd, { cwd, stdio: "pipe", timeout: 60_000 }).toString();
            logs.push({type, cmd: act.params.cmd, output: out.slice(0,1000)});
            appendToMarkdown(taskId, `- [CMD] ${act.params.cmd}\n\`\`\`\n${out}\n\`\`\``);
            recordAudit("run_cmd", { taskId, cmd: act.params.cmd });

        }catch (err) {
            logs.push({type, cmd: act.params.cmd, output: err.message});
            appendToMarkdown(taskId, `- [CMD] ${act.params.cmd}\n\`\`\`\n${err.message}\n\`\`\``);
            recordAudit("run_cmd", { taskId, cmd: act.params.cmd });
            return { blocked: true, blockedAction: act, logs };
        }

      } else if (type === "call_mcp") {
        const res = await callMCP(act.params.tool, act.params.arguments || {});
        logs.push({type, tool: act.params.tool, result: res});
        appendToMarkdown(taskId, `- [MCP] ${act.params.tool} ${JSON.stringify(act.params.arguments)} => ${JSON.stringify(res)}`);
        recordAudit("mcp_result", { taskId, tool: act.params.tool });
      } else if (type === "noop") {
        logs.push({type});
      } else {
        logs.push({type: "unknown", raw: act});
      }
    } catch (err) {
      recordAudit("action_error", { taskId, action: act, error: err.message });
      throw err;
    }
  }
  return { blocked: false, logs };
}
