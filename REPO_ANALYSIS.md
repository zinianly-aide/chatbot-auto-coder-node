# 仓库分析

本仓库实现了“Chatbot Auto Coder”全栈应用，聚焦于以自然语言创建并运行自动化开发任务，包含后端、前端和MCP浏览器自动化工具。

## 后端（backend）
- 基于 Express 的服务入口在 `backend/src/index.js`，负责环境变量校验、WebSocket 初始化、MCP 服务启动以及路由装配，同时在退出时优雅地关闭所有服务。对应环境变量目前要求 `DEEPSEEK_API_KEY`。【F:backend/src/index.js†L1-L62】【F:backend/src/index.js†L65-L85】
- 路由定义集中在 `backend/src/routes.js`，提供任务生命周期相关接口：创建与分解任务、查询状态与 Markdown、运行/暂停/取消/确认步骤、工作区文件遍历与读取等，并暴露健康检查及最大步数配置端点。【F:backend/src/routes.js†L1-L95】【F:backend/src/routes.js†L97-L174】
- 任务持久化由 `backend/src/tasks/taskManager.js` 负责，使用文件系统存储任务目录、状态 JSON、Markdown 以及工作区文件，包含原子写入、防缓存失效、任务排序与取消逻辑。创建任务时会写入 Markdown 规划并缓存列表以降低频繁读取开销。【F:backend/src/tasks/taskManager.js†L1-L93】【F:backend/src/tasks/taskManager.js†L110-L196】
- LLM 提供方由 `backend/src/llm/provider.js` 选择，目前支持 DeepSeek，通过 `llm.decomposeTask` 生成任务计划、`llm.planActions` 规划步骤动作。【F:backend/src/llm/provider.js†L1-L15】
- 一键启动脚本 `start-all.sh` 负责在指定端口启动 MCP、后端与前端服务，并带有端口占用检查、日志输出和信号清理逻辑，便于本地快速验证。端口默认分别为 MCP 9000、后端 8002、前端 5175。【F:start-all.sh†L1-L104】【F:start-all.sh†L106-L147】

## 前端（frontend）
- React + Vite 应用入口在 `frontend/src/App.jsx`，使用 React Router 提供任务列表与任务详情视图，并通过防抖轮询与可见性检测减少请求压力。性能监控与防抖逻辑集中于组件挂载阶段与可见性监听中。【F:frontend/src/App.jsx†L1-L60】【F:frontend/src/App.jsx†L62-L83】
- 状态管理基于 Zustand，`frontend/src/store.js` 定义了任务、日志、文件、配置等状态及动作。数据获取统一经 `axiosConfig`，并支持并行请求任务详情、防抖刷新列表、运行/暂停/取消/确认任务、获取文件内容等操作，同时包含用户输入阻塞轮询的优化。最大步数默认 10，可从后端配置拉取覆盖。【F:frontend/src/store.js†L1-L77】【F:frontend/src/store.js†L79-L197】

## MCP 工具（mcp）
- 虽未展开代码细节，仓库提供 `mcp` 目录与 `backend/src/mcp/mcp-manager.js` 的调用入口，可通过启动脚本运行，承担浏览器自动化辅助任务。后端在启动时会 `startAllMCPs` 并在退出时 `stopAllMCPs`，体现对 MCP 生命周期的集中管理。【F:backend/src/index.js†L5-L14】【F:backend/src/index.js†L65-L82】

## 测试与脚本
- 根目录包含多份端到端/诊断脚本（如 `test-task-creation.js`、`test-task-display.js` 等）与诊断报告文件，可用于验证功能或回归检查。未发现集中化的测试运行器；前后端子项目自带各自的 npm 配置与依赖。

## 优化建议
- **统一最大步数限制**：前端从 `/api/config` 拉取 `maxSteps` 作为默认值，但后端的运行接口直接采用用户输入的 `max_steps`，未在服务端侧与配置上限对齐，可能被绕过限制。建议在 `/task/:id/run` 路由中将传入值与 `config.maxSteps` 做最小值裁剪，确保运行步数受控。【F:backend/src/routes.js†L49-L103】【F:backend/src/config.js†L5-L38】【F:frontend/src/store.js†L26-L35】
- **任务列表缓存时效**：`listTasks` 以 5 秒 TTL 缓存结果，但状态写入（如运行、暂停、确认）未触发缓存失效，导致列表在短时间内显示旧状态。可在 `writeTaskState` 内或相关路由更新任务时调用 `invalidateCache`，保证状态变更后立刻对外可见。【F:backend/src/tasks/taskManager.js†L7-L37】【F:backend/src/tasks/taskManager.js†L98-L136】【F:backend/src/tasks/taskManager.js†L140-L206】
- **前端加载状态颗粒度**：Zustand store 采用全局 `isLoading` 表征所有操作，运行/暂停/确认等动作会让列表或详情同时进入 Loading，影响交互流畅度。可拆分为 `tasksLoading` 与 `actionLoading` 等独立状态，避免在用户浏览时因后台动作刷新导致页面整体闪烁。【F:frontend/src/store.js†L7-L183】
