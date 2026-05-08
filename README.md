# 求签 - Telegram Mini App 抽签解签小程序

🎋 一个运行在 Telegram Mini App 上的线上抽签解签应用，支持观音灵签、关帝灵签、月老灵签等多种签种。

## ✨ 功能特色

- 📿 **多种签种** - 观音灵签、关帝灵签、月老灵签等
- 🎲 **摇签筒动画** - 模拟真实的抽签体验
- 📜 **签诗显示** - 精美的签诗展示
- 🔮 **解签详解** - 诗曰、仙机、典故、解签解释
- 📤 **分享功能** - 一键分享抽签结果
- 📱 **移动端优化** - 完美适配手机端

## 🚀 快速开始

### 本地运行

```bash
# 克隆项目
git clone https://github.com/myworld998866/qiuqian.git
cd qiuqian

# 安装依赖
npm install

# 启动服务
npm start

# 访问 http://localhost:3000
```

### 部署到 Render

1. 访问 [dashboard.render.com](https://dashboard.render.com)
2. 点击 **"New +"** → **"Web Service"**
3. 连接 GitHub 仓库：`myworld998866/qiuqian`
4. 配置：
   - **Name**: `qiuqian`
   - **Region**: Singapore
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. 点击 **"Create Web Service"**
6. 等待部署完成，获得 URL（如 `https://qiuqian.onrender.com`）

### Telegram Bot 配置

1. 访问 [@BotFather](https://t.me/botfather)
2. 发送 `/newapp`
3. 选择你的 Bot
4. 填入 WebApp URL：`https://qiuqian.onrender.com`
5. 完成配置

## 📂 项目结构

```
qiuqian/
├── server.js              # Express 服务器
├── package.json           # 依赖配置
├── render.yaml           # Render 部署配置
├── public/
│   ├── index.html        # Mini App 主页面
│   ├── styles.css        # 样式文件
│   ├── app.js            # 应用逻辑
│   └── manifest.json     # Mini App 配置
└── data/
    └── fortunes.json     # 签诗数据库
```

## 🔌 API 接口

| 端点 | 说明 |
|-----|-----|
| `GET /` | Mini App 主页 |
| `GET /api/fortune-types` | 获取所有签种 |
| `GET /api/draw/:type` | 随机抽签 |
| `GET /api/fortune/:type/:index` | 获取指定签 |

## 📦 签种说明

| 签种 | 简介 | 数量 |
|-----|------|-----|
| 观音灵签 | 祈求观世音菩萨指点迷津 | 100首 |
| 关帝灵签 | 关圣帝君灵签，百求百应 | 100首 |
| 月老灵签 | 求姻缘红线，觅得良缘 | 60首 |
| 土地公灵签 | 祈求五谷丰登，平安吉祥 | 32首 |
| 黄大仙灵签 | 趋吉避凶，指点迷津 | 61首 |

## 📖 使用流程

1. 用户打开 Telegram Bot 或 Mini App
2. 选择想要抽取的签种
3. 点击「摇签筒」进行抽签
4. 查看抽中的签诗
5. 点击「解签」查看详细解释
6. 可分享结果给好友

## 🎨 界面预览

- 金色 + 深红色主色调，传统文化风格
- 精美的动画效果和过渡
- 响应式设计，完美适配移动端

## ⚙️ 技术栈

- **前端**: HTML5 + CSS3 + Vanilla JavaScript
- **后端**: Node.js + Express
- **部署**: Render
- **平台**: Telegram Mini App

## 📝 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📞 联系

如有问题，请通过 GitHub Issues 联系。