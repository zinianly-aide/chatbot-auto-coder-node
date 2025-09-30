import React, { useEffect, useCallback, useMemo } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import TaskList from './components/TaskList';
import TaskView from './components/TaskView';
import useStore from './store';
import { debounce, PerformanceMonitor } from './utils/performance';
import './App.css';

function App() {
  const { fetchTasks } = useStore();
  
  // 优化的轮询逻辑，使用防抖和性能监控
  const debouncedFetch = useMemo(
    () => debounce((force = false) => {
      PerformanceMonitor.mark('fetchTasks-start');
      fetchTasks(force);
      PerformanceMonitor.measure('fetchTasks', 'fetchTasks-start');
    }, 1000),
    [fetchTasks]
  );
  
  // 初始化加载任务并设置定期轮询
  useEffect(() => {
    PerformanceMonitor.mark('App-mount-start');
    
    // 首次加载任务列表
    debouncedFetch(true);
    
    // 设置智能轮询，使用更长的间隔和条件检查
    const intervalId = setInterval(() => {
      // 只在页面可见时轮询
      if (!document.hidden) {
        debouncedFetch(false);
      }
    }, 15000); // 增加到15秒轮询
    
    // 组件卸载时清除定时器
    return () => {
      clearInterval(intervalId);
      PerformanceMonitor.measure('App-mount', 'App-mount-start');
    };
  }, [debouncedFetch]);
  
  // 监听页面可见性变化
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        debouncedFetch(false);
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [debouncedFetch]);

  return (
    <div className="app-container">
      <header className="app-header">
        <Link to="/" className="header-link"><h1>Chatbot Auto Coder</h1></Link>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<TaskList />} />
          <Route path="/task/:taskId" element={<TaskView />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
