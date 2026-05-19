# AI灵签 - MiniMax AI 解签配置指南

## 功能说明

AI灵签项目已集成 MiniMax 大模型来实现智能解签功能。当用户点击"解签"按钮时，系统会调用 MiniMax API 生成详细的解签内容。

## 获取 MiniMax API Key

1. 访问 [MiniMax 开放平台](https://www.minimax.io/)
2. 注册并登录账号
3. 进入控制台创建 API Key
4. 复制 API Key 并配置到环境中

## 配置方式

### 本地开发

1. 复制环境变量模板：
```bash
cp .env.example .env
```

2. 编辑 `.env` 文件，填入你的 MiniMax API Key：
```
MINIMAX_API_KEY=your_minimax_api_key_here
```

3. 重启服务：
```bash
npm start
```

### 部署到 Render

1. 在 Render Dashboard 中设置环境变量：
   - 进入你的 Web Service
   - 点击 Environment 选项卡
   - 添加 `MINIMAX_API_KEY` 环境变量，值为你从 MiniMax 获取的 API Key
   - 点击 Save Changes

2. 重新部署（如果需要）

## 工作原理

1. 用户抽签后，点击"解签"按钮
2. 前端调用 `/api/interpret` 接口
3. 后端将签文信息发送给 MiniMax API（模型：abab6.5s）
4. MiniMax 生成详细的解签内容（诗曰、仙机、典故、详细解读）
5. 前端显示 AI 生成的解签结果

## 降级策略

- 如果未配置 `MINIMAX_API_KEY`，系统会使用签库中预存的解签内容
- 如果 MiniMax API 调用失败，系统会自动降级到预存内容
- 用户体验不会受到影响

## API 接口

### POST /api/interpret

请求体：
```json
{
  "fortune": {
    "type": "guanyin",
    "index": 1,
    "title": "第一签",
    "level": "上上",
    "poem": "签诗内容..."
  },
  "userQuestion": "可选的用户求问内容"
}
```

响应：
```json
{
  "success": true,
  "useAI": true,
  "interpretation": {
    "shiYue": "诗曰内容",
    "xianJi": "仙机内容",
    "dianGu": "典故内容",
    "interpretation": "详细解签内容"
  }
}
```

## 模型说明

- **模型**：abab6.5s（MiniMax 推荐模型）
- **温度**：0.7（适中创造力）
- **最大 Token**：1024

## 安全提示

⚠️ 请勿将 API Key 提交到 Git 仓库！
- `.env` 文件已添加到 `.gitignore`
- Render 环境变量应设置为 `sync: false`