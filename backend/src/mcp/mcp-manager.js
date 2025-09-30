import { spawn } from 'child_process';
import config from '../config.js';

const runningServers = new Map();

function startMCP(name, serverConfig, port) {
  console.log(`[MCP Manager] Starting server: ${name}...`);
  const proc = spawn(serverConfig.command, serverConfig.args, {
    env: { ...process.env, PORT: port },
    shell: true, // Use shell to handle commands like npx correctly
  });

  proc.stdout.on('data', (data) => {
    console.log(`[MCP-${name}:${port}] ${data.toString().trim()}`);
  });

  proc.stderr.on('data', (data) => {
    console.error(`[MCP-${name}:${port}] ${data.toString().trim()}`);
  });

  proc.on('close', (code) => {
    console.log(`[MCP Manager] Server ${name} exited with code ${code}.`);
    runningServers.delete(name);
    // Automatic restart with exponential backoff
    const retryCount = (serverConfig.retryCount || 0) + 1;
    if (retryCount <= 5) { // Max 5 retries
      const delay = Math.pow(2, retryCount) * 1000; // 2s, 4s, 8s...
      console.log(`[MCP Manager] Attempting to restart ${name} in ${delay / 1000}s...`);
      setTimeout(() => {
        const newServerConfig = { ...serverConfig, retryCount };
        startMCP(name, newServerConfig, port);
      }, delay);
    }
  });

  runningServers.set(name, {
    name,
    config: serverConfig,
    port,
    process: proc,
    url: `http://localhost:${port}`,
  });
  console.log(`[MCP Manager] Server ${name} started on port ${port} with PID ${proc.pid}.`);
}

export function startAllMCPs() {
  console.log('[MCP Manager] Starting all configured MCP servers...');
  let port = config.mcpStartingPort;
  for (const [name, serverConfig] of Object.entries(config.mcpServers)) {
    if (serverConfig.enabled) {
      startMCP(name, serverConfig, port);
      port++;
    }
  }
}

export function stopAllMCPs() {
  console.log('[MCP Manager] Stopping all MCP servers...');
  const promises = [];
  
  for (const server of runningServers.values()) {
    promises.push(new Promise((resolve) => {
      try {
        console.log(`[MCP Manager] Stopping server: ${server.name} (PID: ${server.process.pid})`);
        
        // 监听进程退出事件
        server.process.once('exit', (code) => {
          console.log(`[MCP Manager] Server ${server.name} stopped with code ${code}`);
          runningServers.delete(server.name);
          resolve();
        });
        
        // 发送SIGTERM信号
        server.process.kill('SIGTERM');
        
        // 设置超时，如果进程没有在5秒内退出，强制杀死
        setTimeout(() => {
          if (server.process.exitCode === null) {
            console.log(`[MCP Manager] Force killing server: ${server.name}`);
            server.process.kill('SIGKILL');
          }
        }, 5000);
        
      } catch (e) {
        console.error(`[MCP Manager] Failed to stop process for ${server.name}:`, e.message);
        runningServers.delete(server.name);
        resolve();
      }
    }));
  }
  
  // 等待所有进程停止
  return Promise.all(promises);
}

export function getRunningServers() {
  return Array.from(runningServers.values());
}

export function getServer(name) {
  return runningServers.get(name);
}
