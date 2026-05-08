#!/bin/bash

# 东方玄学 - Telegram Mini App 部署脚本

echo "🎋 东方玄学 Telegram Mini App"
echo "================================"

# 颜色定义
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查依赖
if ! command -v node &> /dev/null; then
    echo -e "${YELLOW}⚠️ Node.js 未安装${NC}"
    echo "请先安装 Node.js: https://nodejs.org/"
    exit 1
fi

# 安装依赖
echo -e "${GREEN}📦 安装依赖...${NC}"
npm install

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ 依赖安装成功${NC}"
else
    echo -e "${YELLOW}⚠️ 依赖安装失败${NC}"
fi

# 创建数据目录
mkdir -p data

# 检查签诗数据
if [ ! -f "data/fortunes.json" ]; then
    echo -e "${YELLOW}⚠️ 签诗数据文件不存在${NC}"
fi

# 启动服务
echo ""
echo -e "${GREEN}🚀 启动服务...${NC}"
echo ""
echo "本地访问: http://localhost:3000"
echo "Telegram Mini App: https://t.me/YourBotName/app?startapp=chouqian"
echo ""
echo "按 Ctrl+C 停止服务"
echo ""

# 启动服务
node server.js