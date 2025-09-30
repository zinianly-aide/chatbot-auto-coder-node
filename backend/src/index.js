import express from "express";
import bodyParser from "body-parser";
import http from "http";
import config from "./config.js";
import { startAllMCPs, stopAllMCPs } from "./mcp/mcp-manager.js";
import { createProvider } from "./llm/provider.js";
import { configureRoutes } from "./routes.js";
import { initializeWebSocket, broadcastLog } from "./websocket.js";
import { setupSecurity } from "./middleware/security.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { logger } from "./utils/logger.js";

const app = express();
const server = http.createServer(app);

// Validate required environment variables
function validateEnvironment() {
  const required = ['DEEPSEEK_API_KEY'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    logger.error(`Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
}

// --- Middleware ---
setupSecurity(app);
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// --- Initialization ---
let llm;
let wss;

(async () => {
  logger.info("=== Backend Service Starting ===");
  
  // Validate environment variables
  validateEnvironment();
  
  // Initialize WebSocket server
  wss = initializeWebSocket(server);
  startAllMCPs();

  try {
    llm = await createProvider(config);
    logger.info(`[LLM] Provider initialized successfully.`);
  } catch (err) {
    logger.error(`[LLM] Failed to initialize provider: ${err.message}`);
    process.exit(1);
  }

  // Pass dependencies to the router
  configureRoutes(app, llm, broadcastLog);
  
  // 404 handler (must be after routes)
  app.use(notFoundHandler);
  
  // Global error handler (must be last)
  app.use(errorHandler);

})();

// --- Server Startup ---
server.listen(config.port, () => {
  console.log(`🚀 Backend server listening at http://127.0.0.1:${config.port}`);
});

// --- Graceful Shutdown ---
process.on('SIGINT', async () => {
  console.log('\n[Backend] Shutting down gracefully...');
  
  // 先停止所有MCP服务器
  await stopAllMCPs();
  
  // 然后关闭HTTP服务器
  server.close(() => {
    console.log('[Backend] Server closed.');
    process.exit(0);
  });
  
  // 设置超时，如果10秒内没有正常关闭，强制退出
  setTimeout(() => {
    console.log('[Backend] Forcing shutdown after timeout...');
    process.exit(1);
  }, 10000);
});
