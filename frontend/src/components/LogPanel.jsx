// frontend/src/components/LogPanel.jsx
import React, { useEffect, useRef, useState } from 'react';

function LogPanel({ logs }) {
  const logContainerRef = useRef(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [filter, setFilter] = useState('all');
  const [scrollPosition, setScrollPosition] = useState(0);

  // 格式化时间戳
  const formatTimestamp = () => {
    const now = new Date();
    return now.toLocaleTimeString();
  };

  // 获取日志类型对应的图标
  const getLogIcon = (type) => {
    switch (type) {
      case 'system':
        return '🔄';
      case 'info':
        return 'ℹ️';
      case 'warning':
        return '⚠️';
      case 'error':
        return '❌';
      case 'success':
        return '✅';
      default:
        return '📝';
    }
  };

  // 过滤日志
  const filteredLogs = filter === 'all' 
    ? logs 
    : logs.filter(log => log.type === filter);

  // 监听滚动位置以检测用户是否手动滚动
  const handleScroll = () => {
    if (!logContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = logContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 50;
    
    if (!isNearBottom && autoScroll) {
      setAutoScroll(false);
    } else if (isNearBottom && !autoScroll) {
      setAutoScroll(true);
    }
  };

  // 自动滚动到底部
  useEffect(() => {
    if (logContainerRef.current && autoScroll) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  return (
    <div className="content-box log-box">
      {/* 控制面板 */}
      <div className="log-controls">
        <div className="log-filter">
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">全部日志</option>
            <option value="system">系统</option>
            <option value="info">信息</option>
            <option value="warning">警告</option>
            <option value="error">错误</option>
            <option value="success">成功</option>
          </select>
        </div>
        <div className="log-autoscroll">
          <label>
            <input 
              type="checkbox" 
              checked={autoScroll} 
              onChange={(e) => setAutoScroll(e.target.checked)}
            />
            自动滚动
          </label>
        </div>
      </div>
      
      {/* 日志容器 */}
      <div 
        className="log-container" 
        ref={logContainerRef}
        onScroll={handleScroll}
      >
        {filteredLogs.length === 0 ? (
          <div className="log-empty">暂无日志</div>
        ) : (
          filteredLogs.map((log, i) => (
            <div key={i} className={`log-line log-${log.type}`}>
              <span className="log-time">[{formatTimestamp()}]</span>
              <span className="log-icon">{getLogIcon(log.type)}</span>
              <span className="log-message">{log.msg}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default LogPanel;
