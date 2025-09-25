import dotenv from "dotenv";
import path from "path";
dotenv.config();

export default {
  port: process.env.PORT || 8001,
  openaiKey: process.env.DEEPSEEK_API_KEY || "sk-7decd34b1f264fa4bc9f5d35c82b2b4b",
  mcpBaseUrl: process.env.MCP_BASE_URL || "http://localhost:9000",
  dataDir: path.resolve(process.cwd(), process.env.DATA_DIR || "tasks"),
  llmModel: process.env.LLM_MODEL || "openai:deepseek-chat" // format provider:identifier
};
