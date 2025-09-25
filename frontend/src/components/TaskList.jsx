import React from 'react';
import { Link } from 'react-router-dom';
import './TaskList.css';

function TaskList({ tasks, loading, cancelTask }) {
  if (loading && tasks.length === 0) {
    return <div className="loading">加载中...</div>;
  }

  if (tasks.length === 0) {
    return <div className="empty-list">暂无任务，请创建新任务</div>;
  }

  // 按创建时间排序，最新的在前面
  const sortedTasks = [...tasks].sort((a, b) => 
    new Date(b.createdAt) - new Date(a.createdAt)
  );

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

  return (
    <div className="task-list">
      <h2>任务列表</h2>
      <div className="task-list-header">
        <span className="task-id">ID</span>
        <span className="task-type">类型</span>
        <span className="task-status">状态</span>
        <span className="task-created">创建时间</span>
        <span className="task-actions">操作</span>
      </div>
      {sortedTasks.map(task => {
        const statusInfo = getStatusInfo(task.status);
        
        return (
          <div key={task.id} className="task-item">
            <span className="task-id">{task.id.substring(0, 8)}...</span>
            <span className="task-type">{task.type || '未知'}</span>
            <span className={`task-status ${statusInfo.className}`}>
              {statusInfo.text}
            </span>
            <span className="task-created">
              {new Date(task.createdAt).toLocaleString()}
            </span>
            <span className="task-actions">
              <Link to={`/task/${task.id}`} className="view-button">
                查看
              </Link>
              {(task.status === 'pending' || task.status === 'running') && (
                <button 
                  className="cancel-button"
                  onClick={() => cancelTask(task.id)}
                >
                  取消
                </button>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default TaskList;