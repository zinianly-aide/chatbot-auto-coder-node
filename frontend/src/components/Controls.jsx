import React, { useState } from 'react';
import './Controls.css';

function Controls({ createTask }) {
  const [taskType, setTaskType] = useState('llm_request');
  const [formData, setFormData] = useState({
    // LLM 请求
    prompt: '',
    model: 'gpt-4',
    temperature: 0.7,
    
    // 文件操作
    operation: 'read',
    filePath: '',
    content: '',
    
    // 命令执行
    command: '',
    
    // MCP 动作
    action: 'status',
    params: '{}'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // 处理表单字段变化
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // 处理任务类型变化
  const handleTaskTypeChange = (e) => {
    setTaskType(e.target.value);
  };

  // 处理表单提交
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    
    try {
      let taskData = { type: taskType };
      
      // 根据任务类型准备数据
      switch (taskType) {
        case 'llm_request':
          taskData = {
            ...taskData,
            prompt: formData.prompt,
            options: {
              model: formData.model,
              temperature: parseFloat(formData.temperature)
            }
          };
          break;
          
        case 'file_operation':
          taskData = {
            ...taskData,
            operation: formData.operation,
            filePath: formData.filePath,
            content: formData.operation === 'read' ? undefined : formData.content
          };
          break;
          
        case 'command_execution':
          taskData = {
            ...taskData,
            command: formData.command
          };
          break;
          
        case 'mcp_action':
          taskData = {
            ...taskData,
            action: formData.action,
            params: JSON.parse(formData.params)
          };
          break;
          
        default:
          throw new Error(`不支持的任务类型: ${taskType}`);
      }
      
      // 创建任务
      const result = await createTask(taskData);
      
      if (result) {
        // 重置表单
        setFormData({
          ...formData,
          prompt: '',
          filePath: '',
          content: '',
          command: '',
          params: '{}'
        });
      }
    } catch (err) {
      setError(`创建任务失败: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="controls">
      <h2>创建新任务</h2>
      
      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)}>关闭</button>
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="taskType">任务类型</label>
          <select
            id="taskType"
            value={taskType}
            onChange={handleTaskTypeChange}
            disabled={isSubmitting}
          >
            <option value="llm_request">LLM 请求</option>
            <option value="file_operation">文件操作</option>
            <option value="command_execution">命令执行</option>
            <option value="mcp_action">MCP 动作</option>
          </select>
        </div>
        
        {/* LLM 请求表单 */}
        {taskType === 'llm_request' && (
          <>
            <div className="form-group">
              <label htmlFor="prompt">提示内容</label>
              <textarea
                id="prompt"
                name="prompt"
                value={formData.prompt}
                onChange={handleChange}
                rows="5"
                required
                disabled={isSubmitting}
              />
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="model">模型</label>
                <select
                  id="model"
                  name="model"
                  value={formData.model}
                  onChange={handleChange}
                  disabled={isSubmitting}
                >
                  <option value="gpt-4">GPT-4</option>
                  <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                  <option value="deepseek-chat">DeepSeek Chat</option>
                  <option value="deepseek-coder">DeepSeek Coder</option>
                </select>
              </div>
              
              <div className="form-group">
                <label htmlFor="temperature">温度</label>
                <input
                  type="number"
                  id="temperature"
                  name="temperature"
                  value={formData.temperature}
                  onChange={handleChange}
                  min="0"
                  max="1"
                  step="0.1"
                  disabled={isSubmitting}
                />
              </div>
            </div>
          </>
        )}
        
        {/* 文件操作表单 */}
        {taskType === 'file_operation' && (
          <>
            <div className="form-group">
              <label htmlFor="operation">操作类型</label>
              <select
                id="operation"
                name="operation"
                value={formData.operation}
                onChange={handleChange}
                disabled={isSubmitting}
              >
                <option value="read">读取</option>
                <option value="write">写入</option>
                <option value="append">追加</option>
                <option value="delete">删除</option>
                <option value="list">列表</option>
              </select>
            </div>
            
            <div className="form-group">
              <label htmlFor="filePath">文件路径</label>
              <input
                type="text"
                id="filePath"
                name="filePath"
                value={formData.filePath}
                onChange={handleChange}
                required
                disabled={isSubmitting}
              />
            </div>
            
            {(formData.operation === 'write' || formData.operation === 'append') && (
              <div className="form-group">
                <label htmlFor="content">文件内容</label>
                <textarea
                  id="content"
                  name="content"
                  value={formData.content}
                  onChange={handleChange}
                  rows="5"
                  required
                  disabled={isSubmitting}
                />
              </div>
            )}
          </>
        )}
        
        {/* 命令执行表单 */}
        {taskType === 'command_execution' && (
          <div className="form-group">
            <label htmlFor="command">命令</label>
            <input
              type="text"
              id="command"
              name="command"
              value={formData.command}
              onChange={handleChange}
              required
              disabled={isSubmitting}
            />
          </div>
        )}
        
        {/* MCP 动作表单 */}
        {taskType === 'mcp_action' && (
          <>
            <div className="form-group">
              <label htmlFor="action">动作类型</label>
              <select
                id="action"
                name="action"
                value={formData.action}
                onChange={handleChange}
                disabled={isSubmitting}
              >
                <option value="status">状态</option>
                <option value="execute">执行命令</option>
                <option value="getResource">获取资源</option>
              </select>
            </div>
            
            <div className="form-group">
              <label htmlFor="params">参数 (JSON)</label>
              <textarea
                id="params"
                name="params"
                value={formData.params}
                onChange={handleChange}
                rows="5"
                disabled={isSubmitting}
              />
            </div>
          </>
        )}
        
        <button
          type="submit"
          className="submit-button"
          disabled={isSubmitting}
        >
          {isSubmitting ? '提交中...' : '创建任务'}
        </button>
      </form>
    </div>
  );
}

export default Controls;