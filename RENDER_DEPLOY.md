# 🎋 求签 - Render 部署指南

## ✅ 已完成

- ✅ 代码已上传到 GitHub: https://github.com/myworld998866/qiuqian

---

## 🚀 部署到 Render（5分钟）

### 第一步：创建 Render 服务

1. 访问 [dashboard.render.com](https://dashboard.render.com)
2. 登录/注册 Render 账号
3. 点击 **"New +"**
4. 选择 **"Web Service"**

### 第二步：连接 GitHub

1. 在 "Connect a repository" 页面
2. 选择 `myworld998866/qiuqian` 仓库
3. 如果需要，授权 Render 访问 GitHub

### 第三步：配置服务

填写以下配置：

| 设置项 | 值 |
|-------|-----|
| **Name** | `qiuqian`（或自定义） |
| **Region** | Singapore |
| **Branch** | `main` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Instance Type** | `Free` |

### 第四步：创建服务

点击 **"Create Web Service"** 按钮

### 第五步：等待部署

- ⏱️ 约 1-2 分钟自动构建
- 📊 查看构建日志了解进度
- ✅ 成功后获得 URL，例如：`https://qiuqian.onrender.com`

---

## 📝 部署后配置 Telegram Bot

### 1. 测试应用

部署成功后，访问你的 URL：

```bash
# 测试主页
https://qiuqian.onrender.com

# 测试 API
https://qiuqian.onrender.com/api/fortune-types
https://qiuqian.onrender.com/api/draw/guanyin
```

### 2. 配置 Telegram Mini App

1. 打开 Telegram，搜索 **@BotFather**
2. 发送 `/newapp`
3. 选择你要使用的 Bot
4. 填写以下信息：

   - **URL**: `https://qiuqian.onrender.com`（替换为你的实际 URL）
   - **Short Name**: `求签`
   - **Description**: `线上抽签解签小程序`

5. 点击提交，完成配置！

### 3. 测试 Mini App

1. 打开你的 Bot
2. 点击底部的 "打开应用" 或使用菜单按钮
3. 开始使用抽签功能

---

## 🔧 自定义域名（可选）

如果需要绑定自定义域名：

1. 在 Render Dashboard → 你的服务 → Settings
2. 找到 "Custom Domains"
3. 添加你的域名
4. 按照指示配置 DNS

---

## 📊 监控和日志

- **日志查看**: Render Dashboard → 你的服务 → Logs
- **性能监控**: Render Dashboard → 你的服务 → Insights
- **免费限制**: 每月 750 小时，超时会休眠

---

## ❓ 常见问题

### Q: 构建失败怎么办？

检查项：
- [ ] GitHub 仓库是否包含所有必要文件（package.json, server.js 等）
- [ ] Build Command 是否正确（应该是 `npm install`）
- [ ] 查看 Render 日志获取详细错误信息

### Q: 应用无法访问？

- [ ] 检查 Render 服务状态（是否在运行）
- [ ] 查看日志是否有错误
- [ ] 确认 Start Command 是 `npm start`

### Q: Telegram Mini App 打不开？

- [ ] 确认 WebApp URL 是 HTTPS（http 不可用）
- [ ] 确认 URL 可以直接访问并返回 index.html

### Q: 如何更新代码？

```bash
# 本地修改后
git add .
git commit -m "更新说明"
git push origin main

# Render 会自动重新部署
```

### Q: 服务休眠了怎么办？

免费版服务在 15 分钟无活动后会休眠。唤醒方法：
- 访问 URL 即可自动唤醒
- 或使用 UptimeRobot 等监控服务保持活跃

---

## 🎉 完成后

恭喜！你现在拥有了一个运行在 Render 上的 Telegram Mini App。

- **Mini App 访问地址**: `https://t.me/YourBotName/app?startapp=qiuqian`
- **直接访问地址**: `https://qiuqian.onrender.com`

---

## 📚 相关资源

- [Render 文档](https://render.com/docs)
- [Telegram Mini App 文档](https://core.telegram.org/bots/webapps)
- [BotFather 使用指南](https://core.telegram.org/bots#botfather)