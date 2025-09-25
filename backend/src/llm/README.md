# LLM 提供商模块

本模块提供了与不同 LLM (大型语言模型) 提供商交互的统一接口。

## 支持的 LLM 提供商

目前支持以下 LLM 提供商：

1. **OpenAI** - 提供 GPT-3.5 和 GPT-4 等模型
2. **DeepSeek** - 提供 DeepSeek Chat 和 DeepSeek Coder 等模型

## 使用方法

### 基本用法

```javascript
const { LLMProviderFactory } = require('./llm/provider');

// 创建默认 LLM 提供商实例（基于环境变量 LLM_PROVIDER）
const llmProvider = LLMProviderFactory.createProvider();

// 或者指定提供商
const openaiProvider = LLMProviderFactory.createProvider('openai');
const deepseekProvider = LLMProviderFactory.createProvider('deepseek');

// 发送请求
const response = await llmProvider.sendRequest('你好，请介绍一下自己', {
  model: 'gpt-4',  // 或 'deepseek-chat'
  temperature: 0.7
});

// 获取可用模型列表
const models = await llmProvider.listModels();
```

### 环境变量配置

在 `.env` 文件中配置以下环境变量：

```
# LLM 通用配置
LLM_PROVIDER=openai  # 或 'deepseek'
LLM_TIMEOUT=30000
LLM_MAX_RETRIES=3

# OpenAI 配置
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_API_BASE=https://api.openai.com/v1
OPENAI_DEFAULT_MODEL=gpt-4

# DeepSeek 配置
DEEPSEEK_API_KEY=your_deepseek_api_key_here
DEEPSEEK_API_BASE=https://api.deepseek.com/v1
DEEPSEEK_DEFAULT_MODEL=deepseek-chat
```

## 扩展新的 LLM 提供商

要添加新的 LLM 提供商，请按照以下步骤操作：

1. 创建一个新的提供商类，继承自 `LLMProvider` 基类
2. 实现 `sendRequest` 和 `listModels` 方法
3. 在 `LLMProviderFactory.createProvider` 方法中添加新的 case

示例：

```javascript
// myNewProvider.js
const { LLMProvider } = require('./provider');

class MyNewProvider extends LLMProvider {
  constructor() {
    super();
    // 初始化
  }
  
  async sendRequest(prompt, options = {}) {
    // 实现发送请求逻辑
  }
  
  async listModels() {
    // 实现获取模型列表逻辑
  }
}

module.exports = MyNewProvider;
```

然后在 `provider.js` 中更新工厂方法：

```javascript
static createProvider(providerName = config.llm.defaultProvider) {
  switch (providerName.toLowerCase()) {
    case 'openai':
      const OpenAIProvider = require('./openaiProvider');
      return new OpenAIProvider();
    case 'deepseek':
      const DeepSeekProvider = require('./deepseekProvider');
      return new DeepSeekProvider();
    case 'mynew':
      const MyNewProvider = require('./myNewProvider');
      return new MyNewProvider();
    default:
      throw new Error(`不支持的 LLM 提供商: ${providerName}`);
  }
}