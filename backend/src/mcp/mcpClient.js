// mcpClient.js - simple HTTP client with retry and timeout + audit hook
import axios from "axios";
import config from "../config.js";
import { recordAudit } from "../audit.js";

export async function callMCP(tool, args = {}, options = {}) {
  // options: { timeoutMs, retries }
  const url = `${config.mcpBaseUrl}/call`; // expecting POST {tool, args}
  const payload = { tool, arguments: args };
  const timeout = options.timeoutMs || 5000;
  const retries = options.retries || 2;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const resp = await axios.post(url, payload, { timeout });
      recordAudit("mcp_call", { tool, args, attempt, responseStatus: resp.status });
      return resp.data;
    } catch (err) {
      recordAudit("mcp_call_error", { tool, args, attempt, err: err.message });
      if (attempt === retries) throw err;
      // simple exponential backoff
      await new Promise(r => setTimeout(r, 200 * Math.pow(2, attempt)));
    }
  }
}
