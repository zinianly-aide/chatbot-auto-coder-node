import { describe, it, expect, beforeEach, vi } from 'vitest';
import useStore from '../store';

// Mock axios
vi.mock('../utils/axiosConfig.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() }
    }
  },
  get: vi.fn(),
  post: vi.fn(),
  delete: vi.fn()
}));

describe('Store', () => {
  beforeEach(() => {
    // Reset the store before each test
    const { getState } = useStore;
    getState().tasks = [];
    getState().currentTask = null;
    getState().currentTaskMarkdown = '';
    getState().currentTaskFiles = [];
    getState().currentTaskLogs = [];
    getState().isLoading = false;
    getState().error = null;
    getState().isUserTyping = false;
  });

  describe('User Typing State', () => {
    it('should set user typing state', () => {
      const { setUserTyping } = useStore.getState();

      setUserTyping(true);
      expect(useStore.getState().isUserTyping).toBe(true);

      setUserTyping(false);
      expect(useStore.getState().isUserTyping).toBe(false);
    });
  });

  describe('Task Actions', () => {
    it('should handle fetchTasks success', async () => {
      const { fetchTasks } = useStore.getState();
      const mockTasks = [
        { taskId: '1', title: 'Test Task 1', status: 'ready' },
        { taskId: '2', title: 'Test Task 2', status: 'completed' }
      ];

      // Mock axios get to return tasks
      const { default: axiosInstance } = await import('../utils/axiosConfig.js');
      axiosInstance.get.mockResolvedValueOnce({ data: { tasks: mockTasks } });

      await fetchTasks();

      expect(useStore.getState().tasks).toEqual(mockTasks);
      expect(useStore.getState().isLoading).toBe(false);
      expect(useStore.getState().error).toBeNull();
    });

    it('should handle fetchTasks error', async () => {
      const { fetchTasks } = useStore.getState();

      // Mock axios get to throw error
      const { default: axiosInstance } = await import('../utils/axiosConfig.js');
      axiosInstance.get.mockRejectedValueOnce(new Error('Network error'));

      await fetchTasks();

      expect(useStore.getState().tasks).toEqual([]);
      expect(useStore.getState().isLoading).toBe(false);
      expect(useStore.getState().error).toBe('获取任务列表失败。');
    });

    it('should skip fetchTasks when user is typing and not forced', async () => {
      const { setUserTyping, fetchTasks } = useStore.getState();

      setUserTyping(true);

      const { default: axiosInstance } = await import('../utils/axiosConfig.js');
      const mockGet = vi.fn();
      axiosInstance.get = mockGet;

      await fetchTasks(false); // Not forced

      expect(mockGet).not.toHaveBeenCalled();
    });
  });

  describe('Task Creation', () => {
    it('should handle createTask success', async () => {
      const { createTask } = useStore.getState();
      const mockTask = { taskId: 'new-task', state: { title: 'New Task' } };

      // Mock axios post for task creation
      const { default: axiosInstance } = await import('../utils/axiosConfig.js');
      axiosInstance.post.mockResolvedValueOnce({ data: mockTask });

      const result = await createTask('Test task description');

      expect(result).toEqual(mockTask);
      expect(useStore.getState().isLoading).toBe(false);
      expect(useStore.getState().error).toBeNull();
    });

    it('should handle createTask error', async () => {
      const { createTask } = useStore.getState();

      // Mock axios post to throw error
      const { default: axiosInstance } = await import('../utils/axiosConfig.js');
      axiosInstance.post.mockRejectedValueOnce(new Error('Creation failed'));

      const result = await createTask('Test task description');

      expect(result).toBeNull();
      expect(useStore.getState().error).toBe('创建任务失败，请重试。');
    });
  });

  describe('Log Management', () => {
    it('should add log to current task logs', () => {
      const { addLog } = useStore.getState();
      const testLog = { type: 'info', msg: 'Test log message' };

      addLog(testLog);

      expect(useStore.getState().currentTaskLogs).toEqual([testLog]);
    });

    it('should clear current task logs', () => {
      const { addLog, clearLogs } = useStore.getState();

      addLog({ type: 'info', msg: 'Test log 1' });
      addLog({ type: 'info', msg: 'Test log 2' });

      expect(useStore.getState().currentTaskLogs).toHaveLength(2);

      clearLogs();

      expect(useStore.getState().currentTaskLogs).toEqual([]);
    });
  });

  describe('Error Handling', () => {
    it('should reset error state', () => {
      const { resetError } = useStore.getState();

      // Set an error first
      useStore.setState({ error: 'Some error occurred' });

      resetError();

      expect(useStore.getState().error).toBeNull();
    });
  });
});
