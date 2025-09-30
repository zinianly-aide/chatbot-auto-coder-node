# MCP Browser Navigator

MCP Browser Navigator 是一个基于Puppeteer的浏览器自动化工具，作为MCP (Model Context Protocol) 服务的一部分，用于执行网页浏览和交互任务。

## 功能特性

- 网页导航
- 元素点击
- 表单填写
- 页面内容获取
- 截图功能
- 网络搜索功能
- 多页面管理

## 安装和启动

1. 进入mcp目录:
   ```bash
   cd mcp
   ```

2. 安装依赖:
   ```bash
   npm install
   ```

3. 启动服务:
   ```bash
   npm start
   ```

   或者开发模式启动:
   ```bash
   npm run dev
   ```

服务将在 `http://localhost:9000` 启动。

## API 接口

### 健康检查
```
GET /health
```

### 调用工具
```
POST /call
Content-Type: application/json

{
  "tool": "工具名称",
  "arguments": {
    // 工具参数
  }
}
```

### 关闭页面
```
POST /close-page
Content-Type: application/json

{
  "pageId": "页面ID"
}
```

## 支持的工具

### 1. navigate_to_url
导航到指定URL

参数:
- `url` (string, 必需): 要导航到的URL

示例:
```json
{
  "tool": "navigate_to_url",
  "arguments": {
    "url": "https://start.spring.io"
  }
}
```

### 2. click_element
点击页面元素

参数:
- `pageId` (string, 必需): 页面ID
- `selector` (string, 必需): CSS选择器

示例:
```json
{
  "tool": "click_element",
  "arguments": {
    "pageId": "1234567890",
    "selector": "#generate-button"
  }
}
```

### 3. fill_form
填写表单字段

参数:
- `pageId` (string, 必需): 页面ID
- `selector` (string, 必需): CSS选择器
- `value` (string, 必需): 要填写的值

示例:
```json
{
  "tool": "fill_form",
  "arguments": {
    "pageId": "1234567890",
    "selector": "#project-name",
    "value": "my-spring-app"
  }
}
```

### 4. get_page_content
获取页面内容

参数:
- `pageId` (string, 必需): 页面ID

示例:
```json
{
  "tool": "get_page_content",
  "arguments": {
    "pageId": "1234567890"
  }
}
```

### 5. take_screenshot
截取页面屏幕截图

参数:
- `pageId` (string, 必需): 页面ID

示例:
```json
{
  "tool": "take_screenshot",
  "arguments": {
    "pageId": "1234567890"
  }
}
```

### 6. web_search
执行网络搜索

参数:
- `query` (string, 必需): 搜索查询
- `searchEngine` (string, 可选): 搜索引擎 (google, bing, duckduckgo)，默认为google

示例:
```json
{
  "tool": "web_search",
  "arguments": {
    "query": "Spring Boot最新版本",
    "searchEngine": "google"
  }
}
```

## 使用示例

1. 导航到网站:
   ```bash
   curl -X POST http://localhost:9000/call \
     -H "Content-Type: application/json" \
     -d '{"tool": "navigate_to_url", "arguments": {"url": "https://start.spring.io"}}'
   ```

2. 获取页面内容:
   ```bash
   curl -X POST http://localhost:9000/call \
     -H "Content-Type: application/json" \
     -d '{"tool": "get_page_content", "arguments": {"pageId": "1234567890"}}'
   ```

3. 执行网络搜索:
   ```bash
   curl -X POST http://localhost:9000/call \
     -H "Content-Type: application/json" \
     -d '{"tool": "web_search", "arguments": {"query": "Spring Boot最新版本"}}'
   ```

## 注意事项

1. 服务默认在端口9000运行
2. 每个打开的页面都会分配一个唯一的pageId，后续操作需要使用这个ID
3. 使用完毕后请调用/close-page接口关闭页面以释放资源
4. 在生产环境中，建议添加身份验证和访问控制