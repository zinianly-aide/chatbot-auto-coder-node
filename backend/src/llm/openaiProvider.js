/**
 * OpenAI Provider 实现
 */
const axios = require('axios');
const { LLMProvider } = require('./provider');
const config = require('../config');
const { logger } = require('../audit');

class OpenAIProvider extends LLMProvider {
  constructor() {
    super();
    this.apiKey = process.env.OPENAI_API_KEY;
    this.baseURL = process.env.OPENAI_API_BASE || 'https://api.openai.com/v1';
    this.defaultModel = process.env.OPENAI_DEFAULT_MODEL || 'gpt-4';
    
    if (!this.apiKey) {
      logger.warn('OpenAI API 密钥未设置，某些功能可能不可用');
      // 不抛出错误，允许系统继续运行
      this.apiKeyMissing = true;
    }
  }

  /**
   * 发送请求到 OpenAI
   * @param {Object} prompt - 提示信息
   * @param {Object} options - 配置选项
   * @returns {Promise<Object>} - OpenAI 响应
   */
  async sendRequest(prompt, options = {}) {
    // 检查 API 密钥是否设置
    if (this.apiKeyMissing) {
      throw new Error('OpenAI API 密钥未设置，请在环境变量中设置 OPENAI_API_KEY');
    }
    
    const model = options.model || this.defaultModel;
    const maxRetries = options.maxRetries || config.llm.maxRetries;
    const timeout = options.timeout || config.llm.timeout;
    
    let retries = 0;
    let lastError = null;

    while (retries <= maxRetries) {
      try {
        logger.debug(`发送请求到 OpenAI (model: ${model}, attempt: ${retries + 1})`);
        
        const response = await axios({
          method: 'post',
          url: `${this.baseURL}/chat/completions`,
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          data: {
            model: model,
            messages: Array.isArray(prompt) ? prompt : [{ role: 'user', content: prompt }],
            temperature: options.temperature || 0.7,
            max_tokens: options.maxTokens || 2000,
          },
          timeout: timeout
        });

        logger.debug('OpenAI 请求成功');
        return response.data;
      } catch (error) {
        lastError = error;
        retries++;
        
        const status = error.response?.status;
        const isRetryable = !status || status === 429 || status >= 500;
        
        if (!isRetryable || retries > maxRetries) {
          break;
        }
        
        const delay = Math.min(1000 * Math.pow(2, retries), 10000);
        logger.warn(`OpenAI 请求失败，${retries}/${maxRetries} 重试中... (${delay}ms 后)`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    const errorMessage = lastError.response?.data?.error?.message || lastError.message;
    logger.error(`OpenAI 请求失败: ${errorMessage}`);
    throw new Error(`OpenAI 请求失败: ${errorMessage}`);
  }

  /**
   * 获取可用模型列表
   * @returns {Promise<Array>} - 可用模型列表
   */
  async listModels() {
    try {
      const response = await axios({
        method: 'get',
        url: `${this.baseURL}/models`,
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        }
      });
      
      return response.data.data;
    } catch (error) {
      logger.error(`获取模型列表失败: ${error.message}`);
      throw new Error(`获取模型列表失败: ${error.message}`);
    }
  }
}

module.exports = OpenAIProvider;