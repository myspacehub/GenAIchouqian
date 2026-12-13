# 🔮 东方AI灵签 - Telegram Mini App & Web 抽签解签系统

🎋 **东方AI灵签** 是一款深度融合中华传统易经玄学（观音灵签、关帝灵签、月老灵签、土地公灵签、黄大仙灵签）与前沿大语言模型（MiniMax）的专业求签解签系统。项目既严格遵循古法仪轨规制（洗手静心、默祷所求、摇筒摇签、古法掷筊圣筊确证），又依托大模型深厚的象数哲理与现代心理学疏导能力，为缘主提供通俗明晰、见解深刻的运势剖析与行动建议。

---

## ✨ 核心特色与专业规制

1. **五大古传名签全覆盖**：
   - 🌸 **观音灵签 (100签)**：大慈大悲观世音菩萨智慧灵签，指引迷津，慈航普渡。
   - ⚔️ **关帝灵签 (100签)**：忠义武圣关圣帝君灵签，断案明晰，百求百应。
   - 💕 **月老灵签 (60签)**：柴道煌月下老人姻缘红线签，指点尘世良缘。
   - 🏠 **土地公灵签 (32签)**：福德正神土地公灵签，保境安民，庇佑家宅与财帛。
   - ✨ **黄大仙灵签 (61签)**：赤松黄大仙有求必应灵签，趋吉避凶，前程指津。
2. **严格的传统规制与数据清洗**：
   - 全签种规范自“第一签”始（杜绝数字偏位与“第0签”谬误）。
   - 剔除机械占位符（如“签号1显灵验”等残留），还原本真典雅签文。
3. **古法掷筊验签仪轨**：
   - 独创 **圣筊（一阴一阳，神明允纳）**、**笑筊（双阳，吉凶未明）**、**阴筊（双阴，不允守静）** 的验签仪式，重塑虔诚求签体验。
4. **MiniMax 专业国学宗师提示词架构**：
   - 结构化输出：**诗意总评**、**仙机指引（功名/求财/婚姻/疾病/出行）**、**历史典故**、**玄机详断（结合现代情境化解指引）**。
   - 支持缘主输入具体求问事项（事业/姻缘/财运等），实现因人而异、有的放矢的灵性解签。
5. **用户额度与并发安全管理**：
   - 原子化写入防护，保障并发用户数据不丢失。
   - 提供后台管理接口，支持针对性充能与全局默认求签次数配置。

---

## 🚀 快速开始

### 1. 本地运行

```bash
# 1. 克隆代码仓库
git clone https://github.com/myworld998866/newAIchouqian.git
cd newAIchouqian

# 2. 安装项目依赖
npm install

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入你的 MINIMAX_API_KEY

# 4. 启动服务
npm start

# 5. 访问主界面
# 打开浏览器访问 http://localhost:3000
```

### 2. 环境变量配置说明 (`.env`)

| 配置项 | 必填 | 默认值 | 说明 |
| :--- | :---: | :---: | :--- |
| `MINIMAX_API_KEY` | 推荐 | 空 | MiniMax 开放平台申请的 API 密钥。未配置时自动降级为内置古传秘典解签 |
| `MINIMAX_MODEL` | 否 | `MiniMax-Text-01` | 调用的模型名称（支持 `MiniMax-Text-01` 等） |
| `MINIMAX_API_URL` | 否 | `https://api.minimax.io/v1/text/chatcompletion_v2` | MiniMax 对齐的 ChatCompletion v2 接口地址 |
| `TELEGRAM_BOT_TOKEN` | 否 | 空 | Telegram Bot API 凭证（填入后自动开启 Telegram Bot 对话、快捷起签与唤起小程序功能） |
| `WEBAPP_URL` | 否 | 空 | Telegram Mini App 公网地址（如 `https://your-service.onrender.com`） |
| `ADMIN_TOKEN` | 否 | 空 | 管理员接口鉴权密钥（用于防刷与用户次数配额管理） |
| `PORT` | 否 | `3000` | HTTP 服务监听端口 |

---

## ☁️ 部署到 Render

1. 登录 [Render 控制台](https://dashboard.render.com)。
2. 点击 **"New +"** → 选择 **"Web Service"**。
3. 关联 GitHub 仓库：`myworld998866/newAIchouqian`。
4. 构建与启动指令配置：
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Health Check Path**: `/health`
5. 在 **Environment Variables** 中添加：
   - `MINIMAX_API_KEY` = 你的 MiniMax API Key
   - `NODE_ENV` = `production`
6. 点击 **"Create Web Service"**，部署成功后获得专属域名。

---

## 🤖 接入 Telegram Bot Mini App

1. 在 Telegram 中搜索并联系 [@BotFather](https://t.me/botfather)。
2. 发送 `/newapp` 命令，选择你的 Bot。
3. 按照提示输入 App 标题、简介并上传 640x360 封面图。
4. 在 **Web App URL** 中填入你在 Render 部署好的 HTTPS 域名（例如 `https://your-service.onrender.com`）。
5. 设置短链名称（如 `fortune`），即可在聊天中直接唤起 Mini App！

---

## 🔌 API 核心接口

- `GET /api/fortune-types` - 获取所有支持的传统签种信息及数量
- `GET /api/draw/:type` - 随机求取指定签种灵签
- `POST /api/bwa-bwei` - 古法掷筊（圣筊/笑筊/阴筊判定）
- `POST /api/interpret` - MiniMax AI 专业易经解签
- `GET /api/user/:userId/times` - 查询用户剩余求签福报次数
- `POST /api/user/:userId/draw` - 消耗一次求签机会
- `GET /health` - 服务健康度探针

---

## 📜 声明

灵签文化为中华传统民俗与象数哲理之载体，签文旨在于顺境中警戒浮躁、逆境中给予抚慰。福由己造，命由心转，积善成德，万事顺遂。
