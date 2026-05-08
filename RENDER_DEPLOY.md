# Render 部署指南

## 🚀 Render 部署步骤

### 方式一：GitHub 部署（推荐）

#### 1. 上传代码到 GitHub

```bash
cd telegram-chouqian

# 初始化 Git
git init
git add .
git commit -m "东方玄学 Telegram Mini App"

# 创建 GitHub 仓库（手动在 GitHub 创建）
git remote add origin https://github.com/YOUR_USERNAME/telegram-chouqian.git
git push -u origin main
```

#### 2. 在 Render 创建服务

1. 访问 [dashboard.render.com](https://dashboard.render.com)
2. 点击 **"New +"** → **"Web Service"**
3. 连接你的 GitHub 仓库
4. 配置设置：

| 设置项 | 值 |
|-------|-----|
| **Name** | `dongfang-xuanxue` |
| **Region** | Singapore |
| **Branch** | `main` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Instance Type** | `Free` |

5. 点击 **"Create Web Service"**

#### 3. 等待部署

- 构建过程：约 1-2 分钟
- 完成后你会获得一个 URL：`https://dongfang-xuanxue.onrender.com`

---

### 方式二：使用 Render Blueprints（render.yaml）

```bash
# 在 Render Dashboard
# 点击 "New +" → "Blueprint"
# 上传 render.yaml 或连接 GitHub
```

---

## 📝 部署后配置

### 1. 测试应用

部署成功后，访问生成的 URL，例如：
```
https://dongfang-xuanxue.onrender.com
```

测试 API：
```
https://dongfang-xuanxue.onrender.com/api/fortune-types
https://dongfang-xuanxue.onrender.com/api/draw/guanyin
```

### 2. Telegram Bot 配置

1. 访问 [@BotFather](https://t.me/botfather)
2. 发送 `/newapp`
3. 选择你的 Bot
4. 填写 WebApp URL：
   ```
   https://dongfang-xuanxue.onrender.com
   ```
5. 设置应用名称和描述

### 3. 创建 Bot 菜单按钮

在 BotFather 中：
```
/setmenubutton
```
或使用 `/setcommands` 添加 `/chouqian` 命令

---

## ⚙️ 环境变量（如需要）

在 Render Dashboard → 你的服务 → Environment：
- `NODE_ENV` = `production`

---

## 🔧 本地测试

```bash
cd telegram-chouqian
npm start
# 访问 http://localhost:3000
```

---

## 📦 项目结构

```
telegram-chouqian/
├── server.js           # Express 服务器
├── package.json
├── render.yaml         # Render 部署配置
├── public/
│   ├── index.html      # Mini App 主页
│   ├── styles.css      # 样式
│   ├── app.js          # 前端逻辑
│   └── manifest.json   # Mini App 配置
└── data/
    └── fortunes.json   # 签诗数据库
```

---

## ❓ 常见问题

### 1. 构建失败
- 检查 GitHub 仓库是否完整
- 确保 package.json 在根目录

### 2. 访问 404
- 检查 Start Command 是否正确：`npm start`
- 查看 Render 日志

### 3. Telegram Mini App 无法打开
- 确保 WebApp URL 是 HTTPS
- 检查 manifest.json 配置

### 4. 签诗显示乱码
- 确保 fortunes.json 是 UTF-8 编码

---

## 🎉 完成后

获得 Render URL 后，将其提供给 Telegram Mini App 配置。

示例：
- **WebApp URL**: `https://dongfang-xuanxue.onrender.com`
- **Bot Username**: `@YourBotName`
- **Mini App**: `https://t.me/YourBotName/app?startapp=chouqian`