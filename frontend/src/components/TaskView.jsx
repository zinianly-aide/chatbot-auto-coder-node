import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import './TaskView.css';

function TaskView({ tasks, loading }) {
  const { taskId } = useParams();
  const [task, setTask] = useState(null);
  const [error, setError] = useState(null);
  const [localLoading, setLocalLoading] = useState(true);

  // 从任务列表中查找任务或从 API 获取
  useEffect(() => {
    const fetchTask = async () => {
      // 首先尝试从传入的任务列表中查找
      const foundTask = tasks.find(t => t.id === taskId);
      
      if (foundTask) {
        setTask(foundTask);
        setLocalLoading(false);
        return;
      }
      
      // 如果在列表中找不到，则从 API 获取
      try {
        setLocalLoading(true);
        const response = await fetch(`http://localhost:3000/api/tasks/${taskId}`);
        
        if (!response.ok) {
          throw new Error(`API 请求失败: ${response.status}`);
        }
        
        const data = await response.json();
        setTask(data);
        setError(null);
      } catch (err) {
        setError(`获取任务失败: ${err.message}`);
      } finally {
        setLocalLoading(false);
      }
    };

    fetchTask();
  }, [taskId, tasks]);

  // 获取任务状态的显示文本和样式
  const getStatusInfo = (status) => {
    switch (status) {
      case 'pending':
        return { text: '等待中', className: 'status-pending' };
      case 'running':
        return { text: '运行中', className: 'status-running' };
      case 'completed':
        return { text: '已完成', className: 'status-completed' };
      case 'failed':
        return { text: '失败', className: 'status-failed' };
      case 'cancelled':
        return { text: '已取消', className: 'status-cancelled' };
      default:
        return { text: status, className: '' };
    }
  };

  if (loading || localLoading) {
    return <div className="loading">加载中...</div>;
  }

  if (error) {
    return (
      <div className="error">
        <p>{error}</p>
        <Link to="/" className="back-button">返回任务列表</Link>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="not-found">
        <p>找不到任务 ID: {taskId}</p>
        <Link to="/" className="back-button">返回任务列表</Link>
      </div>
    );
  }

  const statusInfo = getStatusInfo(task.status);

  return (
    <div className="task-view">
      <div className="task-view-header">
        <h2>任务详情</h2>
        <Link to="/" className="back-button">返回任务列表</Link>
      </div>
      
      <div className="task-details">
        <div className="detail-row">
          <span className="detail-label">ID:</span>
          <span className="detail-value">{task.id}</span>
        </div>
        
        <div className="detail-row">
          <span className="detail-label">类型:</span>
          <span className="detail-value">{task.type || '未知'}</span>
        </div>
        
        <div className="detail-row">
          <span className="detail-label">状态:</span>
          <span className={`detail-value status ${statusInfo.className}`}>
            {statusInfo.text}
          </span>
        </div>
        
        <div className="detail-row">
          <span className="detail-label">创建时间:</span>
          <span className="detail-value">
            {new Date(task.createdAt).toLocaleString()}
          </span>
        </div>
        
        {task.startedAt && (
          <div className="detail-row">
            <span className="detail-label">开始时间:</span>
            <span className="detail-value">
              {new Date(task.startedAt).toLocaleString()}
            </span>
          </div>
        )}
        
        {task.completedAt && (
          <div className="detail-row">
            <span className="detail-label">完成时间:</span>
            <span className="detail-value">
              {new Date(task.completedAt).toLocaleString()}
            </span>
          </div>
        )}
      </div>
      
      {/* 任务内容 */}
      <div className="task-content">
        <h3>任务内容</h3>
        {task.type === 'llm_request' && (
          <div className="llm-request">
            <h4>提示内容</h4>
            <pre>{JSON.stringify(task.prompt, null, 2)}</pre>
            
            {task.options && (
              <>
                <h4>选项</h4>
                <pre>{JSON.stringify(task.options, null, 2)}</pre>
              </>
            )}
          </div>
        )}
        
        {task.type === 'file_operation' && (
          <div className="file-operation">
            <h4>文件操作: {task.operation}</h4>
            <p>文件路径: {task.filePath}</p>
            {task.content && (
              <>
                <h4>文件内容</h4>
                <pre>{task.content}</pre>
              </>
            )}
          </div>
        )}
        
        {task.type === 'command_execution' && (
          <div className="command-execution">
            <h4>命令</h4>
            <pre>{task.command}</pre>
          </div>
        )}
        
        {task.type === 'mcp_action' && (
          <div className="mcp-action">
            <h4>MCP 动作: {task.action}</h4>
            {task.params && (
              <>
                <h4>参数</h4>
                <pre>{JSON.stringify(task.params, null, 2)}</pre>
              </>
            )}
          </div>
        )}
      </div>
      
      {/* 任务结果 */}
      {(task.status === 'completed' || task.status === 'failed') && (
        <div className="task-result">
          <h3>任务结果</h3>
          {task.status === 'completed' && task.result && (
            <pre>{JSON.stringify(task.result, null, 2)}</pre>
          )}
          
          {task.status === 'failed' && task.error && (
            <div className="error-message">
              <h4>错误信息</h4>
              <pre>{task.error}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default TaskView;