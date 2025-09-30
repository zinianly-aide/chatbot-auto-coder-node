import path from "path";
import dotenv from "dotenv";
dotenv.config();

const config = {
  port: process.env.PORT || 8002,
  llmProvider: process.env.LLM_PROVIDER || 'deepseek',
  llmModel: process.env.LLM_MODEL || 'deepseek:deepseek-chat',
  deepseekApiKey: process.env.DEEPSEEK_API_KEY,
  mcpBaseUrl: process.env.MCP_BASE_URL || 'http://localhost:9000',
  mcpTimeout: parseInt(process.env.MCP_TIMEOUT, 10) || 20000,
  dataDir: process.env.DATA_DIR || './tasks',

  // Security Configurations
  allowedCommands: ["ls", "cat", "echo", "node", "npm", "git", "grep", "find", "mkdir"],
  deniedPaths: [".git", ".env", "node_modules"],
  
  // Task Execution Configuration
  maxSteps: parseInt(process.env.MAX_STEPS, 10) || 10,

  // MCP Server Management
  mcpStartingPort: 9001,
  mcpServers: {
    // The default, built-in browser automation service
    "puppeteer-browser": {
      "command": "node",
      "args": ["../../mcp/index.js"],
      "enabled": false
    },
    // Example of adding an external MCP service
    "chrome-devtools": {
      "command": "npx",
      "args": ["chrome-devtools-mcp@latest"],
      "enabled": false // Disabled by default
    }
  }
};

export default config;
