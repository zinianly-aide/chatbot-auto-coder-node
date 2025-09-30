/**
 * DeepSeek Provider 实现
 */
import axios from 'axios';

export default function DeepSeekProvider({ apiKey, model = "deepseek-chat" }) {
  const baseURL = "https://api.deepseek.com/v1";

  // Helper function to extract JSON from code blocks
  function extractJsonFromResponse(text) {
    if (!text || typeof text !== 'string') {
      throw new Error("Invalid response text");
    }

    // Trim the text
    text = text.trim();

    // First, try to parse the entire text as JSON
    try {
      return JSON.parse(text);
    } catch (e) {
      // Ignore and try other methods
    }

    // Try to extract from code blocks (json or no language)
    const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch) {
      try {
        return JSON.parse(codeBlockMatch[1].trim());
      } catch (e) {
        // Continue to next method
      }
    }

    // Try to find the first JSON array or object
    // Look for patterns like [...] or {...}
    const arrayMatch = text.match(/\[\s*[\s\S]*?\s*\]/);
    if (arrayMatch) {
      try {
        return JSON.parse(arrayMatch[0]);
      } catch (e) {
        // Continue
      }
    }

    const objectMatch = text.match(/\{\s*[\s\S]*?\s*\}/);
    if (objectMatch) {
      try {
        return JSON.parse(objectMatch[0]);
      } catch (e) {
        // Continue
      }
    }

    // If nothing works, throw error with the text for debugging
    throw new Error(`LLM actions not parseable: ${text.substring(0, 100)}...`);
  }

  // improved decomposition prompt
  async function decomposeTask(prefix, description) {
    const system = `你是自动编码助理。把用户需求拆解为有序且可执行的步骤数组 (title + description)。
输出必须为纯 JSON，例如：
{"title":"...","steps":[{"title":"...","description":"..."}]}
不要输出解释文本。`;

    const response = await axios({
          method: 'post',
          url: `${baseURL}/chat/completions`,
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          data: {
                  model,
                messages: [
                    { role: "system", content: system },
                    { role: "user", content: prefix + description }
                ],
                max_tokens: 800
          }
        });
        console.log(description)
        console.log(response.data.choices[0].message.content)
        
        return extractJsonFromResponse(response.data.choices[0].message.content);
    }

  // improved stable action planner prompt
  async function planActions(stepTitle, stepDescription, contextText) {
    const system = `你是一个自动化执行引擎。根据 STEP TITLE / DESCRIPTION 以及当前工作区上下文，返回一个动作数组（纯 JSON）。
动作类型与格式：
[
  {"type":"write_file","desc":"...","params":{"path":"rel/path","content":"..."}},
  {"type":"append_file","desc":"...","params":{"path":"rel/path","content":"..."}},
  {"type":"read_file","desc":"...","params":{"path":"rel/path"}},
  {"type":"run_cmd","desc":"...","params":{"cmd":"...","danger":true|false}},
  {"type":"call_mcp","desc":"...","params":{"tool":"name","arguments":{}}},
  {"type":"noop","desc":"...","params":{}}
]

目前可用的MCP工具包括：
1. navigate_to_url - 导航到指定URL
   参数: {"url": "目标URL"}
2. click_element - 点击页面元素
   参数: {"pageId": "页面ID", "selector": "CSS选择器"}
3. fill_form - 填写表单字段
   参数: {"pageId": "页面ID", "selector": "CSS选择器", "value": "要填写的值"}
4. get_page_content - 获取页面内容
   参数: {"pageId": "页面ID"}
5. take_screenshot - 截取页面屏幕截图
   参数: {"pageId": "页面ID"}
6. web_search - 执行网络搜索
   参数: {"query": "搜索查询", "searchEngine": "搜索引擎(可选，google/bing/duckduckgo，默认duckduckgo)"}
7. execute_javascript - 在页面上执行JavaScript代码
   参数: {"pageId": "页面ID", "script": "要执行的JavaScript代码"}
8. get_console_logs - 获取浏览器控制台日志
   参数: {"pageId": "页面ID"}
9. capture_network_requests - 捕获网络请求
   参数: {"pageId": "页面ID", "filter": "URL过滤器(可选)"}
10. analyze_page_performance - 分析页面性能
    参数: {"pageId": "页面ID"}
11. get_page_cookies - 获取页面Cookies
    参数: {"pageId": "页面ID"}
12. set_page_cookies - 设置页面Cookies
    参数: {"pageId": "页面ID", "cookies": "Cookies数组"}
13. close_page - 关闭页面
    参数: {"pageId": "页面ID"}

如果一个动作潜在危险（会执行 shell、删除或改权限），在 params 中加 'danger:true' 。
仅返回 JSON 数组，不要额外文本。`;
    const user = `STEP TITLE:
${stepTitle}

STEP DESC:
${stepDescription}

CONTEXT:
${contextText}`;

        const response = await axios({
          method: 'post',
          url: `${baseURL}/chat/completions`,
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          data: {
                model,
                messages: [{ role: "system", content: system }, { role: "user", content: user }],
                max_tokens: 800
          }
        });
        
        console.log(system)
        console.log(user)
        console.log(response.data.choices[0].message.content)
        
        return extractJsonFromResponse(response.data.choices[0].message.content);
  }

  async function chat(messages) {
    // const resp = await client.chat.completions.create({ model, messages });
    // return resp.choices[0].message.content;

    const response = await axios({
      method: 'post',
      url: `${baseURL}/chat/completions`,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      data: {
        model,
        messages
      }
    });

    console.log(messages)
    console.log(response.data.choices[0].message.content)
    
    // 处理可能被 ```json ``` 包裹的回复
    return extractJsonFromResponse(response.data.choices[0].message.content);
  }

  return { decomposeTask, planActions, chat };
}
