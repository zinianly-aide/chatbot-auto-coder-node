import { create } from 'zustand';
import axiosInstance from './utils/axiosConfig.js';
// 重命名axios方法以避免与Zustand的get方法冲突
const apiGet = (url, config) => axiosInstance.get(`${url}`, config);
const apiPost = (url, data, config) => axiosInstance.post(`${url}`, data, config);

const useStore = create((set, get) => ({
  // === State ===
  tasks: [],
  currentTask: null,
  currentTaskMarkdown: '',
  currentTaskFiles: [],
  currentTaskLogs: [],
  isLoading: false,
  error: null,
  isUserTyping: false,
  maxSteps: 10, // Default max steps from backend

  // === Actions ===

  // 设置用户输入状态
  setUserTyping: (isTyping) => {
    set({ isUserTyping: isTyping });
  },

  // 获取配置信息
  fetchConfig: async () => {
    try {
      const response = await apiGet('/api/config');
      set({ maxSteps: response.data.maxSteps || 10 });
    } catch (error) {
      console.error('获取配置失败:', error);
      // 保持默认值
    }
  },

  // 获取文件内容
  fetchFileContent: async (taskId, filePath) => {
    try {
      const response = await apiGet(`/api/task/${taskId}/files/${encodeURIComponent(filePath)}`);
      return response.data.content;
    } catch (error) {
      console.error('获取文件内容失败:', error);
      throw error;
    }
  },

  // 获取任务列表
  fetchTasks: async (force = false) => {
    // 如果用户正在输入且不是强制刷新，则不执行
    if (!force && get().isUserTyping) {
      return;
    }
    
    set({ isLoading: true, error: null });
    try {
      // 使用统一的axios配置
      const response = await apiGet('/api/tasks');
      // 添加防御性编程，确保即使数据格式不符合预期，应用也不会崩溃
      set({ 
        tasks: Array.isArray(response?.data?.tasks) ? response.data.tasks : [], 
        isLoading: false 
      });
    } catch (error) {
      console.error('获取任务列表时出错:', error);
      set({ error: '获取任务列表失败。', isLoading: false });
    }
  },

  fetchTaskDetails: async (taskId) => {
    set({ isLoading: true, currentTask: null, currentTaskMarkdown: '', currentTaskFiles: [], error: null });
    try {
      // 并行请求以提高性能
      const [stateRes, mdRes, filesRes] = await Promise.all([
        // 使用统一的axios配置
        apiGet(`/api/task/${taskId}`),
        apiGet(`/api/task/${taskId}/md`),
        apiGet(`/api/task/${taskId}/files`)
      ]);
      
      set({
        currentTask: stateRes.data.state,
        currentTaskMarkdown: mdRes.data.markdown,
        currentTaskFiles: filesRes.data.files,
        isLoading: false,
      });
    } catch (error) {
      console.error(`Error fetching details for task ${taskId}:`, error);
      set({ error: `获取任务详情失败。`, isLoading: false });
    }
  },

  createTask: async (taskData) => {
    set({ isLoading: true, error: null });
    try {
      // 支持旧的和新的参数格式
      const payload = typeof taskData === 'string' ? { description: taskData } : taskData;
      console.log('Creating task with payload:', payload);
      // 使用统一的axios配置
      const response = await apiPost('/api/task/create', payload);
      console.log('Task created successfully:', response.data);
      await get().fetchTasks(); // Refresh the list
      return response.data; // Return new task data to navigate
    } catch (error) {
      console.error('Error creating task:', error.response?.data || error.message);
      set({ error: '创建任务失败，请重试。', isLoading: false });
      return null;
    }
  },

  runTask: async (taskId, maxSteps, allowDanger) => {
    set({ isLoading: true, error: null });
    try {
      console.log(`Running task ${taskId} with maxSteps=${maxSteps}, allowDanger=${allowDanger}`);
      // 使用统一的axios配置
      const { data } = await apiPost(`/api/task/${taskId}/run`, { max_steps: maxSteps, allow_danger: allowDanger });
      console.log(`Task ${taskId} started running:`, data);
      set({ currentTask: data.state, isLoading: false });
      get().fetchTaskDetails(taskId); // Refresh details after run
    } catch (error) {
      console.error(`Error running task ${taskId}:`, error);
      set({ error: '运行任务失败。', isLoading: false });
    }
  },

  cancelTask: async (taskId) => {
    set({ isLoading: true, error: null });
    try {
      console.log(`Cancelling task ${taskId}`);
      // 使用统一的axios配置
      const { data } = await apiPost(`/api/task/${taskId}/cancel`);
      console.log(`Task ${taskId} cancelled:`, data);
      set({ currentTask: data.state, isLoading: false });
      // 使用setTimeout避免立即刷新导致的UI闪烁
      setTimeout(() => {
        get().fetchTaskDetails(taskId);
        get().fetchTasks();
      }, 300);
    } catch (error) {
      console.error(`Error cancelling task ${taskId}:`, error);
      set({ error: '取消任务失败。', isLoading: false });
    }
  },

  pauseTask: async (taskId) => {
    set({ isLoading: true, error: null });
    try {
      console.log(`Pausing task ${taskId}`);
      // 使用统一的axios配置
      const { data } = await apiPost(`/api/task/${taskId}/pause`);
      console.log(`Task ${taskId} paused:`, data);
      set({ currentTask: data.state, isLoading: false });
      get().fetchTaskDetails(taskId); // Refresh details after pause
    } catch (error) {
      console.error(`Error pausing task ${taskId}:`, error);
      set({ error: '暂停任务失败。', isLoading: false });
    }
  },

  confirmAction: async (taskId, confirmed) => {
    set({ isLoading: true, error: null });
    try {
      console.log(`Confirming action for task ${taskId}: ${confirmed ? 'confirmed' : 'rejected'}`);
      // 使用统一的axios配置
      const { data } = await apiPost(`/api/task/${taskId}/confirm`, { confirmed });
      console.log(`Action for task ${taskId} confirmed:`, data);
      set({ currentTask: data.state, isLoading: false });
      get().fetchTaskDetails(taskId); // Refresh details after confirmation
    } catch (error) {
      console.error(`Error confirming action for task ${taskId}:`, error);
      set({ error: '确认操作失败。', isLoading: false });
    }
  },

  // For WebSocket logs
  addLog: (log) => {
    set(state => ({ currentTaskLogs: [...state.currentTaskLogs, log] }));
  },
  clearLogs: () => set({ currentTaskLogs: [] }),
  
  // 重置错误状态
  resetError: () => set({ error: null }),
}));

export default useStore;
