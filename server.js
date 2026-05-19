const express = require('express');
const path = require('path');
const fs = require('fs');

// MiniMax API 配置
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY || '';
const MINIMAX_API_URL = 'https://api.minimax.io/v1/text/chatcompletion_v2';

// 缓存管理 - 确保每次解签都是新鲜的
const interpretationCache = new Map();

function getCacheKey(fortune) {
    return `${fortune.type}-${fortune.index}`;
}

const app = express();
// Use PORT from environment (Render sets this automatically)
const PORT = process.env.PORT || 3000;

// Enable CORS for Telegram
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    next();
});

// Parse JSON bodies
app.use(express.json());

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Main route - Mini App entry point
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ========================================
// 用户数据管理
// ========================================

const USERS_FILE = path.join(__dirname, 'data', 'users.json');

// 确保 data 目录存在
if (!fs.existsSync(path.dirname(USERS_FILE))) {
    fs.mkdirSync(path.dirname(USERS_FILE), { recursive: true });
}

// 初始化用户数据文件
function initUsersFile() {
    if (!fs.existsSync(USERS_FILE)) {
        fs.writeFileSync(USERS_FILE, JSON.stringify({ users: {}, defaultTimes: 3 }, null, 2));
    }
}

// 读取用户数据
function getUsersData() {
    initUsersFile();
    try {
        return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    } catch (e) {
        return { users: {}, defaultTimes: 3 };
    }
}

// 保存用户数据
function saveUsersData(data) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2));
}

// 获取或创建用户
function getOrCreateUser(userId) {
    const data = getUsersData();
    if (!data.users[userId]) {
        data.users[userId] = {
            times: data.defaultTimes,
            createdAt: new Date().toISOString(),
            lastDrawAt: null
        };
        saveUsersData(data);
    }
    return data.users[userId];
}

// 更新用户次数
function updateUserTimes(userId, times) {
    const data = getUsersData();
    if (data.users[userId]) {
        data.users[userId].times = times;
        saveUsersData(data);
        return true;
    }
    return false;
}

// ========================================
// 用户次数 API
// ========================================

// API: 获取用户抽签次数
app.get('/api/user/:userId/times', (req, res) => {
    const userId = req.params.userId;
    const user = getOrCreateUser(userId);
    
    res.json({
        success: true,
        times: user.times,
        lastDrawAt: user.lastDrawAt
    });
});

// API: 使用抽签次数
app.post('/api/user/:userId/draw', (req, res) => {
    const userId = req.params.userId;
    const data = getUsersData();
    
    let user = data.users[userId];
    if (!user) {
        user = {
            times: data.defaultTimes,
            createdAt: new Date().toISOString(),
            lastDrawAt: null
        };
        data.users[userId] = user;
    }
    
    if (user.times <= 0) {
        return res.json({
            success: false,
            error: '抽签次数已用完',
            times: 0
        });
    }
    
    // 扣除次数
    user.times -= 1;
    user.lastDrawAt = new Date().toISOString();
    saveUsersData(data);
    
    res.json({
        success: true,
        times: user.times,
        lastDrawAt: user.lastDrawAt
    });
});

// ========================================
// Admin 管理面板 API
// ========================================

// API: 获取所有用户
app.get('/api/admin/users', (req, res) => {
    const data = getUsersData();
    
    const usersList = Object.entries(data.users).map(([id, info]) => ({
        userId: id,
        times: info.times,
        createdAt: info.createdAt,
        lastDrawAt: info.lastDrawAt
    }));
    
    res.json({
        success: true,
        users: usersList,
        total: usersList.length,
        defaultTimes: data.defaultTimes
    });
});

// API: 设置用户抽签次数
app.post('/api/admin/user/:userId/times', (req, res) => {
    const userId = req.params.userId;
    const { times } = req.body;
    
    if (typeof times !== 'number' || times < 0) {
        return res.status(400).json({
            success: false,
            error: '次数必须是大于等于0的数字'
        });
    }
    
    const data = getUsersData();
    
    if (!data.users[userId]) {
        data.users[userId] = {
            times: times,
            createdAt: new Date().toISOString(),
            lastDrawAt: null
        };
    } else {
        data.users[userId].times = times;
    }
    
    saveUsersData(data);
    
    res.json({
        success: true,
        userId: userId,
        times: data.users[userId].times
    });
});

// API: 设置默认抽签次数
app.post('/api/admin/default-times', (req, res) => {
    const { times } = req.body;
    
    if (typeof times !== 'number' || times < 0) {
        return res.status(400).json({
            success: false,
            error: '次数必须是大于等于0的数字'
        });
    }
    
    const data = getUsersData();
    data.defaultTimes = times;
    saveUsersData(data);
    
    res.json({
        success: true,
        defaultTimes: times
    });
});

// ========================================
// MiniMax AI 解签功能
// ========================================

async function generateInterpretation(fortune, userQuestion = '') {
    if (!MINIMAX_API_KEY) {
        return null;
    }

    const fortuneTypeNames = {
        'guanyin': '观音灵签',
        'guandi': '关帝灵签',
        '月老': '月老灵签',
        '土地公': '土地公灵签',
        '黄大仙': '黄大仙灵签'
    };

    const typeName = fortuneTypeNames[fortune.type] || fortune.type;

    const prompt = `你是东方玄学大师，擅长解签。请为以下${typeName}进行详细解读：

签号：第${fortune.index}签
签名：${fortune.title}
签级：${fortune.level}
签诗：${fortune.poem}
${userQuestion ? `用户求问：${userQuestion}` : ''}

请从以下几个方面进行解读（输出JSON格式）：
{
  "shiYue": "诗曰内容（简洁的运势描述）",
  "xianJi": "仙机内容（行动指引）",
  "dianGu": "典故内容（历史典故或故事背景）",
  "interpretation": "详细解签（300-500字，涵盖事业、感情、财运、健康等方面）"
}`;

    try {
        const response = await fetch(MINIMAX_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${MINIMAX_API_KEY}`
            },
            body: JSON.stringify({
                model: 'MiniMax-M2.7',
                tokens_to_generate: 1024,
                temperature: 0.7,
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ]
            })
        });

        if (!response.ok) {
            console.error('MiniMax API error:', response.status);
            return null;
        }

        const responseData = await response.json();
        
        // 新的 API 响应格式
        const content = responseData.choices?.[0]?.messages?.[0]?.text || 
                        responseData.choices?.[0]?.messages?.[0]?.content;

        if (content) {
            // 尝试解析 JSON
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
        }

        return null;
    } catch (error) {
        console.error('MiniMax API error:', error);
        return null;
    }
}

// API: AI 解签
app.post('/api/interpret', async (req, res) => {
    const { fortune, userQuestion } = req.body;

    if (!fortune) {
        return res.status(400).json({ error: '缺少签文信息' });
    }

    // 每次解签都强制调用 AI，不使用缓存
    // 这确保了每次解签都是新鲜的、基于最新的签文

    // 如果没有配置 MiniMax API，返回原有数据
    if (!MINIMAX_API_KEY) {
        return res.json({
            success: true,
            useAI: false,
            interpretation: {
                shiYue: fortune.shiYue || '（无）',
                xianJi: fortune.xianJi || '（无）',
                dianGu: fortune.dianGu || '（无）',
                interpretation: fortune.interpretation
            }
        });
    }

    // 清除该签的缓存（确保每次都是新的 AI 调用）
    const cacheKey = getCacheKey(fortune);
    interpretationCache.delete(cacheKey);

    // 调用 MiniMax API 生成解签
    const aiResult = await generateInterpretation(fortune, userQuestion);

    if (aiResult) {
        res.json({
            success: true,
            useAI: true,
            interpretation: {
                shiYue: aiResult.shiYue,
                xianJi: aiResult.xianJi,
                dianGu: aiResult.dianGu,
                interpretation: aiResult.interpretation
            }
        });
    } else {
        // AI 生成失败，返回原有数据
        res.json({
            success: true,
            useAI: false,
            interpretation: {
                shiYue: fortune.shiYue || '（无）',
                xianJi: fortune.xianJi || '（无）',
                dianGu: fortune.dianGu || '（无）',
                interpretation: fortune.interpretation
            }
        });
    }
});

// API: Get all fortune types
app.get('/api/fortune-types', (req, res) => {
    const fortuneTypes = [
        {
            id: 'guanyin',
            name: '观音灵签',
            description: 'AI解读观音菩萨智慧，指点迷津',
            icon: '🙏',
            totalCount: 100
        },
        {
            id: 'guandi',
            name: '关帝灵签',
            description: 'AI解读关圣帝君，百求百应',
            icon: '⚔️',
            totalCount: 100
        },
        {
            id: '月老',
            name: '月老灵签',
            description: 'AI解读姻缘红线，觅得良缘',
            icon: '💕',
            totalCount: 60
        },
        {
            id: '土地公',
            name: '土地公灵签',
            description: 'AI解读五谷丰登，平安吉祥',
            icon: '🏠',
            totalCount: 32
        },
        {
            id: '黄大仙',
            name: '黄大仙灵签',
            description: 'AI解读趋吉避凶，指点迷津',
            icon: '✨',
            totalCount: 61
        }
    ];
    res.json(fortuneTypes);
});

// API: Get random fortune
app.get('/api/draw/:type', (req, res) => {
    const fortuneType = req.params.type;
    const fortunes = require('./data/fortunes.json');
    
    if (!fortunes[fortuneType]) {
        return res.status(404).json({ error: '签种不存在' });
    }
    
    const typeFortunes = fortunes[fortuneType];
    const randomIndex = Math.floor(Math.random() * typeFortunes.length);
    const fortune = typeFortunes[randomIndex];
    
    res.json({
        success: true,
        fortune: {
            ...fortune,
            type: fortuneType
        }
    });
});

// API: Get specific fortune by index
app.get('/api/fortune/:type/:index', (req, res) => {
    const fortuneType = req.params.type;
    const index = parseInt(req.params.index);
    const fortunes = require('./data/fortunes.json');
    
    if (!fortunes[fortuneType]) {
        return res.status(404).json({ error: '签种不存在' });
    }
    
    const typeFortunes = fortunes[fortuneType];
    if (index < 1 || index > typeFortunes.length) {
        return res.status(404).json({ error: '签号不存在' });
    }
    
    res.json({
        success: true,
        fortune: {
            ...typeFortunes[index - 1],
            type: fortuneType
        }
    });
});

// Health check endpoint for Render
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🔮 AI灵签 Mini App 运行中: http://localhost:${PORT}`);
    console.log(`🚀 已部署到 Render`);
});