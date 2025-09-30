import axios from 'axios';
import config from '../config.js';
import { getRunningServers, getServer } from './mcp-manager.js';

/**
 * Dynamically calls a tool on a specific MCP service.
 * @param {string} serverName The name of the MCP server (e.g., 'puppeteer-browser').
 * @param {string} tool The name of the tool to call.
 * @param {object} args The arguments for the tool.
 * @returns {Promise<any>} The result from the MCP tool.
 */
export async function callMCP(serverName, tool, args) {
  const server = getServer(serverName);
  if (!server) {
    throw new Error(`MCP server '${serverName}' is not running or does not exist.`);
  }

  try {
    console.log(`[MCP Client] Calling ${serverName}.${tool} with args:`, args);
    const response = await axios.post(`${server.url}/call`, {
      tool: tool,
      arguments: args,
    }, { timeout: config.mcpTimeout });
    return response.data.result;
  } catch (error) {
    const errorMessage = error.response ? error.response.data.error : error.message;
    console.error(`[MCP Client] Error calling ${serverName}.${tool}:`, errorMessage);
    throw new Error(`MCP tool '${serverName}.${tool}' failed: ${errorMessage}`);
  }
}

/**
 * Gets the list of all available tools from all running MCP services.
 * @returns {Promise<Array>} A consolidated list of available tools, with names prefixed.
 */
export async function getMCPTools() {
  const allTools = [];
  const servers = getRunningServers();

  for (const server of servers) {
    try {
      const response = await axios.get(`${server.url}/tools`, { timeout: 2000 });
      const toolsFromServer = response.data || [];
      for (const tool of toolsFromServer) {
        allTools.push({
          ...tool,
          name: `${server.name}.${tool.name}`, // Prefix tool name with server name
          server: server.name,
        });
      }
    } catch (error) {
      console.error(`[MCP Client] Failed to get tools from server '${server.name}':`, error.message);
    }
  }
  return allTools;
}