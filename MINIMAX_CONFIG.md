# MiniMax API 配置与模型使用说明

本文档详细说明本项目中 MiniMax API 的配置方法与专业解签模型说明。

---

## 1. 获取 MiniMax API Key

1. 访问 [MiniMax 开放平台](https://platform.minimaxi.com/ 或 https://www.minimax.io/) 注册并登录账号。
2. 进入控制台 **"账户管理"** → **"API 密钥"**。
3. 点击 **"创建新的 API Key"**，并妥善复制保存。

---

## 2. 环境变量配置

在项目根目录创建或编辑 `.env` 文件：

```env
# 必填：用于启动 AI 深度解签功能
MINIMAX_API_KEY=eyJhbGciOi...你的密钥

# 选填：解签大语言模型（推荐 MiniMax-Text-01 或 abab6.5s）
MINIMAX_MODEL=MiniMax-Text-01

# 选填：MiniMax API 请求地址
MINIMAX_API_URL=https://api.minimax.io/v1/text/chatcompletion_v2

# 选填：管理员接口 Token
ADMIN_TOKEN=your_secure_admin_token

# 选填：端口号
PORT=3000
```

---

## 3. 专业解签提示词体系 (Prompt Engineering)

本项目后端经过系统级优化，采用了国学宗师级的易学解析规范：

- **System 角色设定**：精通《易经》象数、周易六十四卦卦变，以及传统道佛灵签规制的国学大师。
- **输出格式规范**：输出严格的 JSON 结构，包含四维递进断语：
  1. `shiYue`（诗意总评）：50-80字，点明吉凶走势与天时。
  2. `xianJi`（仙机总断）：80-120字，功名、财帛、姻缘、疾厄、移徙行动指引。
  3. `dianGu`（历史典故与喻意）：80-120字，典故来源与醒世寓意。
  4. `interpretation`（玄机详断）：300-500字，针对用户求问（如事业、感情等）进行细致剖析，并提供修德改运良方。

---

## 4. 容错与无密钥降级

即使未配置 `MINIMAX_API_KEY` 或网络临时抖动，系统亦会自动平滑降级，返回经过清洗的内置传统古传秘典签解，保障线上用户业务永远不中断。
