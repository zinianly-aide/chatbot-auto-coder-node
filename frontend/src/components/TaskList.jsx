import React, { memo, useMemo, useCallback } from 'react';
import useStore from '../store';
import { Link } from 'react-router-dom';
import { PerformanceMonitor } from '../utils/performance';
import './TaskList.css';

// Memoized task item component to prevent unnecessary re-renders
const TaskItem = memo(({ task }) => {
  const taskId = task?.taskId || task?.id || 'unknown';
  const title = task?.title || '无标题任务';
  const description = task?.description?.substring(0, 100) || '';
  const status = task?.status || 'unknown';
  
  return (
    <Link to={`/task/${taskId}`} className="task-item-link">
      <div className="task-item">
        <div className="task-info">
          <h3>{title}</h3>
          <p className="task-description">{description}...</p>
        </div>
        <span className={`status-badge status-${status}`}>
          {getStatusText(status)}
        </span>
      </div>
    </Link>
  );
});

TaskItem.displayName = 'TaskItem';

function TaskList() {
  const { tasks, isLoading, error } = useStore();

  // 防御性编程：确保tasks是数组
  const safeTasks = useMemo(() => Array.isArray(tasks) ? tasks : [], [tasks]);

  // Memoized task items - must be called before any early returns
  const taskItems = useMemo(() => {
    PerformanceMonitor.mark('TaskList-render-start');
    const items = safeTasks.map(task => (
      <TaskItem 
        key={task?.taskId || task?.id || `unknown-${Date.now()}-${Math.random()}`} 
        task={task} 
      />
    ));
    PerformanceMonitor.measure('TaskList-render', 'TaskList-render-start');
    return items;
  }, [safeTasks]);

  // 错误处理
  if (error) {
    return <div className="error-banner">{error}</div>;
  }

  // 加载状态处理
  if (isLoading && safeTasks.length === 0) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>加载任务中...</p>
      </div>
    );
  }

  return (
    <div className="task-list-container">
      <div className="task-list-header">
        <h2>任务列表</h2>
        <Link to="/task/new" className="create-task-btn">
          <span className="plus-icon">+</span> 创建新任务
        </Link>
      </div>
      
      {safeTasks.length === 0 ? (
        <div className="empty-state">
          <p>暂无任务</p>
          <Link to="/task/new" className="create-first-task-btn">
            创建第一个任务
          </Link>
        </div>
      ) : (
        <div className="task-list">
          {taskItems}
        </div>
      )}
    </div>
  );
}

// 辅助函数：将状态英文转换为中文
function getStatusText(status) {
  const statusMap = {
    pending: '待处理',
    running: '运行中',
    completed: '已完成',
    failed: '失败',
    cancelled: '已取消',
    blocked: '需确认',
    unknown: '未知'
  };
  return statusMap[status] || '未知';
}

export default memo(TaskList);
