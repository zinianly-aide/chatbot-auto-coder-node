/**
 * DeepSeek Provider 实现
 */
import axios from 'axios';

export default function OpenAIProvider({ apiKey, model = "deepseek-chat" }) {
  const baseURL = "https://api.deepseek.com/v1";

  // improved decomposition prompt
  async function decomposeTask(description) {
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
                    { role: "user", content: description }
                ],
                max_tokens: 800
          }
        });

        console.log(system)

        console.log(description)

        console.log(response.data.choices[0].message.content)
        const text = response.data.choices[0].message.content;
        try {
        return JSON.parse(text);
        } catch (e) {
        const m = text.match(/\[[\s\S]*\]/);
        if (m) return JSON.parse(m[0]);
        throw new Error("LLM actions not parseable");
        }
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
如果一个动作潜在危险（会执行 shell、删除或改权限），在 params 中加 'danger:true' 。
仅返回 JSON 数组，不要额外文本。`;
    const user = `STEP TITLE:\n${stepTitle}\n\nSTEP DESC:\n${stepDescription}\n\nCONTEXT:\n${contextText}`;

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
        const text = response.data.choices[0].message.content;

        try {
        return JSON.parse(text);
        } catch (e) {
        const m = text.match(/\[[\s\S]*\]/);
        if (m) return JSON.parse(m[0]);
        throw new Error("LLM actions not parseable");
        }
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
        const text = response.data.choices[0].message.content;
        try {
        return JSON.parse(text);
        } catch (e) {
        const m = text.match(/\[[\s\S]*\]/);
        if (m) return JSON.parse(m[0]);
        throw new Error("LLM actions not parseable");
        }

  }

  return { decomposeTask, planActions, chat };
}
