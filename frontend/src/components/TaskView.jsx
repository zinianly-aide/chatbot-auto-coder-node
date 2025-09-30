import React, { useState, useCallback, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import useStore from '../store';
import LogPanel from './LogPanel';
import Workspace from './Workspace';
import axiosInstance from '../utils/axiosConfig.js'; // 使用统一的axios配置
import websocketService from '../utils/websocketService.js'; // WebSocket服务
import './TaskView.css';

// 简单的防抖实现
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// 模态框组件
const Modal = ({ show, onClose, title, children, className = '' }) => {
  if (!show) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal-content ${className}`} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h4>{title}</h4>
          <button className="modal-close-btn" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
};

function TaskView() {
  const { taskId } = useParams();
  const navigate = useNavigate();

  // 从Zustand store获取状态和操作
  const {
    currentTask,
    currentTaskMarkdown,
    currentTaskFiles,
    currentTaskLogs,
    maxSteps,
    isLoading,
    error,
    fetchTaskDetails,
    fetchConfig,
    clearLogs,
    runTask,
    pauseTask,
    cancelTask,
    confirmAction,
    createTask,
    resetError,
    setUserTyping,
    addLog,
    fetchFileContent
  } = useStore();

  // 本地状态
  const [localMaxSteps, setLocalMaxSteps] = useState(1);
  const [allowDanger, setAllowDanger] = useState(false);
  const [autoRun, setAutoRun] = useState(false);
  const [blockedAction, setBlockedAction] = useState(null);
  const [showFileModal, setShowFileModal] = useState(false);
  const [fileContent, setFileContent] = useState({ name: '', content: '' });
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');

  // 防抖设置用户输入状态
  const debouncedSetUserTypingFalse = useCallback(
    debounce(() => setUserTyping(false), 1000),
    [setUserTyping]
  );

  // 获取状态显示文本
  const getStatusText = useCallback((status) => {
    const statusMap = {
      pending: '待处理',
      running: '运行中',
      completed: '已完成',
      failed: '失败',
      cancelled: '已取消',
      blocked: '已阻塞'
    };
    return statusMap[status] || status;
  }, []);

  // 加载任务详情和配置
  useEffect(() => {
    // 获取配置信息
    fetchConfig();
    
    if (taskId && taskId !== 'new') {
      fetchTaskDetails(taskId);
      clearLogs();
    }
  }, [taskId, fetchTaskDetails, clearLogs, fetchConfig]);

  // 初始化本地最大步骤为后端配置值
  useEffect(() => {
    setLocalMaxSteps(maxSteps);
  }, [maxSteps]);

  // WebSocket连接管理
  useEffect(() => {
    // 只有在查看现有任务时才建立WebSocket连接
    if (taskId && taskId !== 'new') {
      // 处理接收到的WebSocket消息
      const handleWebSocketMessage = (data) => {
        console.log('处理WebSocket消息:', data);
        
        // 处理所有类型的日志消息
        if (data.msg) {
          // 根据消息类型设置日志类型
          let logType = 'info';
          if (data.type === 'stderr' || data.type === 'error') {
            logType = 'error';
          } else if (data.type === 'system') {
            logType = 'system';
          } else if (data.type === 'stdout') {
            logType = 'info';
          }
          
          // 将接收到的日志添加到store中
          addLog({
            type: logType,
            msg: data.msg,
            timestamp: data.timestamp || Date.now()
          });
        } else if (data.type === 'status' && data.status) {
          // 可以在这里处理任务状态更新
          console.log(`任务状态更新: ${data.status}`);
        }
      };

      const handleWebSocketError = (error) => {
        console.error('WebSocket连接错误:', error);
        addLog({
          type: 'error',
          msg: `WebSocket连接失败: ${error.message || '未知错误'}`,
          timestamp: Date.now()
        });
      };

      const handleWebSocketClose = (event) => {
        console.log('WebSocket连接关闭:', event.code, event.reason);
        addLog({
          type: 'system',
          msg: `日志连接已关闭`,
          timestamp: Date.now()
        });
      };

      // 建立WebSocket连接
      websocketService.connect(
        taskId,
        handleWebSocketMessage,
        handleWebSocketError,
        handleWebSocketClose
      );

      // 组件卸载时断开连接
      return () => {
        websocketService.disconnect();
      };
    }
  }, [taskId, addLog]);

  // 自动运行逻辑
  useEffect(() => {
    let timer;
    if (autoRun && currentTask && currentTask.status === 'running' && !isLoading && !blockedAction) {
      timer = setTimeout(() => runTask(taskId, localMaxSteps, allowDanger), 2000);
    }
    return () => clearTimeout(timer);
  }, [autoRun, currentTask, isLoading, blockedAction, taskId, localMaxSteps, allowDanger, runTask]);

  // 处理后端的阻塞操作
  useEffect(() => {
    if (currentTask && currentTask.status === 'blocked' && currentTask.blockedAction) {
      console.log(`任务 ${taskId} 被阻塞，需要确认操作:`, currentTask.blockedAction);
      setBlockedAction(currentTask.blockedAction);
      setAutoRun(false); // 在阻塞操作时停止自动运行
    } else if (currentTask && currentTask.status !== 'blocked') {
      setBlockedAction(null);
    }
  }, [currentTask]);

  // 处理文件点击显示文件内容模态框
  const handleFileClick = useCallback(async (filePath) => {
    try {
      console.log(`Fetching content for file ${filePath} in task ${taskId}`);
      // 使用统一的axios配置
      const response = await axiosInstance.get(`/task/${taskId}/files/${encodeURIComponent(filePath)}`);
      console.log(`Successfully fetched file ${filePath}`, response.data);
      
      // 确保content字段存在，如果不存在则使用空字符串
      const content = response.data.content || '';
      
      setFileContent({
        name: filePath,
        content: content
      });
      setShowFileModal(true);
    } catch (err) {
      console.error('获取文件内容失败:', err);
      console.error('错误详情:', err.response?.data || err.message);
      
      // 显示错误信息给用户
      addLog({
        type: 'error',
        msg: `无法预览文件 ${filePath}: ${err.response?.data?.error || err.message}`,
        timestamp: Date.now()
      });
    }
  }, [taskId, addLog]);

  // 处理新任务创建
  const handleCreateTask = useCallback(async () => {
    if (!newTaskTitle.trim()) {
      alert('任务标题是必需的');
      return;
    }
    
    try {
      console.log('准备创建新任务:', {
        title: newTaskTitle,
        description: newTaskDescription
      });
      
      // 确保与后端API匹配：只传递description字段
      // 注意：后端只接受description参数，但我们在前端可以将title和description合并
      const taskDescription = newTaskDescription ? 
        `${newTaskTitle}\n\n${newTaskDescription}` : 
        newTaskTitle;
      
      const task = await createTask({
        description: taskDescription
      });
      
      // 防御性编程：检查task是否存在且有taskId属性（后端返回的是taskId而不是id）
      if (task && task.taskId) {
        console.log(`任务创建成功，ID: ${task.taskId}`);
        navigate(`/task/${task.taskId}`); // 修复路由路径，与App.jsx中的路由配置保持一致
      } else {
        console.warn('创建任务后返回的数据格式不正确:', task);
        // 不导航，保留在当前页面显示错误信息
      }
    } catch (err) {
      console.error('创建任务失败:', err.message);
    }
  }, [newTaskTitle, newTaskDescription, createTask, navigate]);

  // 组件卸载时清除错误
  useEffect(() => {
    return () => {
      if (error) {
        resetError();
      }
    };
  }, [error, resetError]);

  // 创建新任务视图
  if (taskId === 'new') {
    return (
      <div className="task-view-container">
        <Link to="/" className="back-to-list-link">&larr; 返回任务列表</Link>
        
        <div className="task-header">
          <h2>创建新任务</h2>
        </div>
        
        {error && (
          <div className="error-message">{error}</div>
        )}
        
        <div className="new-task-form">
          <div className="form-group">
            <label htmlFor="taskTitle">标题:</label>
            <input
              type="text"
              id="taskTitle"
              value={newTaskTitle}
              onChange={(e) => {
                setNewTaskTitle(e.target.value);
                setUserTyping(true);
                debouncedSetUserTypingFalse();
              }}
              placeholder="请输入任务标题"
              disabled={isLoading}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="taskDescription">描述:</label>
            <textarea
              id="taskDescription"
              value={newTaskDescription}
              onChange={(e) => {
                setNewTaskDescription(e.target.value);
                setUserTyping(true);
                debouncedSetUserTypingFalse();
              }}
              placeholder="请输入任务描述"
              rows={6}
              disabled={isLoading}
            />
          </div>
          
          <button 
            onClick={handleCreateTask} 
            disabled={isLoading || !newTaskTitle.trim()}
            className="create-task-btn"
          >
            {isLoading ? '创建中...' : '创建任务'}
          </button>
        </div>
      </div>
    );
  }

  // 加载状态
  if (!currentTask) {
    return (
      <div className="task-view-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>正在加载任务...</p>
        </div>
      </div>
    );
  }

  const isRunning = currentTask.status === 'running';
  const isBlocked = currentTask.status === 'blocked';

  return (
    <div className="task-view-container">
      <Link to="/" className="back-to-list-link">&larr; 返回任务列表</Link>
      
      {error && (
        <div className="error-message">{error}</div>
      )}
      
      <div className="task-header">
        <h2>{currentTask.title}</h2>
        <div className={`status-badge status-${currentTask.status}`}>{getStatusText(currentTask.status)}</div>
      </div>

      {autoRun && isRunning && (
        <div className="autorun-indicator">
          <span className="autorun-spinner"></span>
          <span>自动运行中...</span>
        </div>
      )}

      <div className="controls-panel">
        <button 
          className="control-btn run-btn"
          onClick={() => runTask(taskId, localMaxSteps, allowDanger)} 
          disabled={isLoading || isBlocked || isRunning}
          title="运行任务"
        >
          运行
        </button>
        <button 
          className="control-btn pause-btn"
          onClick={() => pauseTask(taskId)} 
          disabled={isLoading || !isRunning}
          title="暂停任务"
        >
          暂停
        </button>
        <button 
          className="control-btn cancel-btn"
          onClick={() => cancelTask(taskId)} 
          disabled={isLoading || currentTask.status === 'completed' || currentTask.status === 'cancelled'}
          title="取消任务"
        >
          取消
        </button>
        
        <label className="control-checkbox">
          <input 
            type="checkbox" 
            checked={autoRun} 
            onChange={e => setAutoRun(e.target.checked)} 
            disabled={isLoading || isBlocked || !isRunning} 
          />
          <span className="checkbox-label">自动运行</span>
        </label>
        
        <div className="control-group">
          <label htmlFor="maxSteps">最大步骤:</label>
          <input 
            type="number" 
            id="maxSteps"
            value={localMaxSteps} 
            onChange={e => setLocalMaxSteps(parseInt(e.target.value) || 1)} 
            min="1" 
            max={maxSteps}
            disabled={isLoading || isBlocked || isRunning} 
          />
        </div>
        
        <label className="control-checkbox">
          <input 
            type="checkbox" 
            checked={allowDanger} 
            onChange={e => setAllowDanger(e.target.checked)} 
            disabled={isLoading || isBlocked || isRunning} 
          />
          <span className="checkbox-label">允许危险操作</span>
        </label>
      </div>

      {isBlocked && blockedAction && (
        <div className="confirmation-panel">
          <h3 className="panel-title">危险操作需要确认</h3>
          <div className="confirmation-details">
            <p><strong>类型:</strong> {blockedAction.type}</p>
            <p><strong>描述:</strong> {blockedAction.desc}</p>
            
            {blockedAction.type === 'run_cmd' && (
              <div className="code-section">
                <strong>命令:</strong>
                <pre className="code-block"><code>$ {blockedAction.params.cmd}</code></pre>
              </div>
            )}
            
            {blockedAction.type === 'write_file' && (
              <div className="code-section">
                <p><strong>文件路径:</strong> {blockedAction.params.path}</p>
                <strong>要写入的内容:</strong>
                <pre className="code-block">{blockedAction.params.content}</pre>
              </div>
            )}
          </div>
          
          <div className="confirmation-actions">
            <button 
              className="confirm-btn"
              onClick={() => confirmAction(taskId, true)} 
              disabled={isLoading}
            >
              确认
            </button>
            <button 
              className="reject-btn"
              onClick={() => confirmAction(taskId, false)} 
              disabled={isLoading}
            >
              拒绝
            </button>
          </div>
        </div>
      )}

      <div className="main-content-grid">
        <div className="left-pane">
          <div className="content-card">
            <h3 className="card-title">计划 (task.md)</h3>
            <div className="content-box">
              <pre className="markdown-content">{currentTaskMarkdown || '暂无计划内容'}</pre>
            </div>
          </div>
          
          <div className="content-card">
            <h3 className="card-title">工作区</h3>
            <Workspace files={currentTaskFiles} onFileClick={handleFileClick} />
          </div>
        </div>

        <div className="right-pane">
          <div className="content-card">
            <h3 className="card-title">日志</h3>
            <div className="log-panel-container">
              <LogPanel logs={currentTaskLogs} />
            </div>
          </div>
        </div>
      </div>

      <Modal 
        show={showFileModal} 
        onClose={() => setShowFileModal(false)} 
        title={fileContent.name} 
        className="file-view-modal"
      >
        <pre className="file-content">{fileContent.content}</pre>
      </Modal>
    </div>
  );
}

export default TaskView;
