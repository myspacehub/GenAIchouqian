# Telegram Mini App 部署指南

## 项目结构
```
telegram-chouqian/
├── server.js           # Node.js 服务端
├── package.json        # 依赖配置
├── data/
│   └── fortunes.json  # 签诗数据库
└── public/
    ├── index.html     # 主页面
    ├── styles.css     # 样式
    ├── app.js         # 应用逻辑
    └── manifest.json  # Mini App 配置
```

## 本地运行
```bash
cd telegram-chouqian
npm install
npm start
# 访问 http://localhost:3000
```

## 部署到 Telegram Bot

### 1. 创建 Bot
1. 在 Telegram 中搜索 @BotFather
2. 发送 `/newbot` 创建新机器人
3. 记录获得的 Bot Token

### 2. 配置 Mini App
1. 发送 `/newapp` 创建 Mini App
2. 选择你的 Bot
3. 上传 Web App URL（需要 HTTPS）

### 3. 部署选项

#### 选项 A: 使用 ngrok 本地测试
```bash
# 安装 ngrok
ngrok http 3000
# 将得到的 https://xxx.ngrok.io 设置为 Web App URL
```

#### 选项 B: 部署到云服务器
推荐使用：
- **Railway** (railway.app) - 免费额度，适合小型项目
- **Render** (render.com) - 有免费套餐
- **Vercel** (vercel.com) - 前端部署，需要配置 Node.js

#### 选项 C: 使用 Cloudflare Workers
```javascript
// workers-deploy/server.js 简化版
```

### 4. 更新 Bot 配置
在 BotFather 中：
```
/setappname - 设置应用名称
/setdescription - 设置描述
/setaboutdescription - 设置关于信息
/setuserpic - 设置图标
```

## 用户使用流程
1. 用户点击 Bot 或搜索 Bot
2. 点击 "开始" 或 "打开 Mini App"
3. 选择签种 → 摇签筒 → 查看结果 → 解签

## 添加更多签诗
编辑 `data/fortunes.json`，每个签种是一个数组，格式：
```json
{
  "index": 11,
  "title": "观音灵签第十一签",
  "poem": "签诗四句...",
  "interpretation": "解签说明...",
  "shiYue": "诗曰内容...",
  "xianJi": "仙机提示...",
  "dianGu": "典故背景...",
  "level": "上上/上吉/中吉/中平/下平/下下",
  "type": "guanyin"
}
```

## API 端点
- `GET /` - Mini App 主页
- `GET /api/fortune-types` - 获取所有签种
- `GET /api/draw/:type` - 随机抽签
- `GET /api/fortune/:type/:index` - 获取指定签

## 自定义配置
在 `public/app.js` 中可以修改：
- API 基础地址
- 主题颜色
- 动画效果