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
   - `ADMIN_PASSWORD` = 你的管理后台密码（必须在此设置，用于解锁 `/admin` 网页端控制台）
   - `MINIMAX_API_KEY` = 你的密钥（可选）
   - `MINIMAX_MODEL` = `MiniMax-Text-01`
   - `DATABASE_URL` = 你的 Neon/Render PostgreSQL 数据库连接串（可选，用于数据永久持久化）
7. 点击 **"Create Web Service"** 即可。

---

## 三、部署后验证

部署完成后，在 Render 界面上方会显示公网分配的域名，例如：
`https://ai-chouqian.onrender.com`

1. 访问健康检查端点：`https://ai-chouqian.onrender.com/health`，应返回 `{"status":"ok"}`。
2. 访问主页：`https://ai-chouqian.onrender.com`，体验灵签抽取与传统掷筊。
3. 访问**独立管理员综合控制台**：`https://ai-chouqian.onrender.com/admin`，输入管理员口令（默认 `admin888` 或所设 `ADMIN_PASSWORD`）即可登录后台。

---

## 四、数据库持久化配置 (Render / Neon PostgreSQL)

Render 免费容器在空闲休眠或重启后本地文件会重置。为了永久持久化所有用户档案、Stars 订单及管理配置，请接入外部数据库：

### 方案 1：使用 Neon Serverless PostgreSQL（极力推荐，完全免费）
1. 访问 [Neon 官网 (neon.tech)](https://neon.tech/)，注册免费账号并创建 Project。
2. 复制生成的 PostgreSQL 连接串，形如：`postgresql://user:pass@ep-xyz.neon.tech/neondb?sslmode=require`。
3. 方式 A：直接在管理员主页 `https://your-domain/admin` 的「🗄️ 数据库连接与同步」页面粘贴连接串，点击【测试连接并热切换】。
4. 方式 B：在 Render Web Service 的 **Environment** 中添加环境变量：
   - Key: `DATABASE_URL`
   - Value: `postgresql://user:pass@ep-xyz.neon.tech/neondb?sslmode=require`

### 方案 2：使用 Render PostgreSQL
1. 在 Render Dashboard 点击 **"New +"** → 选择 **"PostgreSQL"**。
2. 创建完成后，复制 **"Internal Database URL"**（同项目内）或 **"External Database URL"**。
3. 将其填入 Web Service 的 `DATABASE_URL` 环境变量或在网页控制台热连接。

> 系统已具备自动建表与初次数据自动迁移机制，连接就绪后 Telegram 端与网页端数据将实现毫秒级持久化双向同步！
