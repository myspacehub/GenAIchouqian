# Render 部署指南 - 东方AI灵签

本指南将指导您将「东方AI灵签」一键部署到 Render 云平台上。

---

## 一、部署前准备

1. 一个 [GitHub](https://github.com/) 账号（已拥有仓库 `myworld998866/newAIchouqian`）。
2. 一个 [Render](https://render.com/) 账号。
3. （可选）MiniMax API Key 用于开启 AI 解签功能。

---

## 二、部署步骤

### 方式 A：Blueprint 一键部署（推荐）

本项目已包含预置的 `render.yaml`，进入 Render Dashboard：
1. 点击 **"Blueprints"**。
2. 点击 **"New Blueprint Instance"**。
3. 选择 GitHub 仓库 `myworld998866/newAIchouqian`。
4. 填入 `MINIMAX_API_KEY`（如暂无留空即可）。
5. 点击 **"Apply"**，Render 将自动按照配置完成构建与发布。

### 方式 B：手动创建 Web Service

1. 登录 Render 控制台，进入 **"Dashboard"**。
2. 点击右上角 **"New +"** → 选择 **"Web Service"**。
3. 连接 GitHub 仓库 `myworld998866/newAIchouqian`。
4. 基本设置：
   - **Name**: `ai-chouqian`（或自定名称）
   - **Region**: `Singapore` 或 `Oregon`
   - **Branch**: `main`
   - **Root Directory**: 留空（默认根目录）
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Instance Type**: `Free`
5. 高级设置（Advanced）：
   - **Health Check Path**: `/health`
   - **Auto-Deploy**: `Yes`
6. 环境变量（Environment Variables）：
   - `NODE_ENV` = `production`
   - `MINIMAX_API_KEY` = 你的密钥（可选）
   - `MINIMAX_MODEL` = `MiniMax-Text-01`
7. 点击 **"Create Web Service"** 即可。

---

## 三、部署后验证

部署完成后，在 Render 界面上方会显示公网分配的域名，例如：
`https://ai-chouqian.onrender.com`

1. 访问健康检查端点：`https://ai-chouqian.onrender.com/health`，应返回 `{"status":"ok"}`。
2. 访问主页：`https://ai-chouqian.onrender.com`，可体验灵签抽取与传统掷筊。
