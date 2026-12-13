const express = require('express');
const path = require('path');
const fs = require('fs');

// 自动加载当前目录下的 .env 环境变量文件（如存在）
function loadLocalEnv() {
    const envPath = path.join(__dirname, '.env');
    if (fs.existsSync(envPath)) {
        try {
            const content = fs.readFileSync(envPath, 'utf8');
            content.split('\n').forEach(line => {
                const trimmed = line.trim();
                if (trimmed && !trimmed.startsWith('#')) {
                    const eqIdx = trimmed.indexOf('=');
                    if (eqIdx !== -1) {
                        const key = trimmed.substring(0, eqIdx).trim();
                        let val = trimmed.substring(eqIdx + 1).trim();
                        // 去除引号包裹
                        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
                            val = val.slice(1, -1);
                        }
                        if (!process.env[key]) {
                            process.env[key] = val;
                        }
                    }
                }
            });
            console.log('✅ 已成功自动加载 .env 配置文件');
        } catch (err) {
            console.warn('⚠️ 读取 .env 失败:', err.message);
        }
    }
}
loadLocalEnv();

// MiniMax API 配置
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY || '';
const MINIMAX_API_URL = process.env.MINIMAX_API_URL || 'https://api.minimax.io/v1/text/chatcompletion_v2';
const MINIMAX_MODEL = process.env.MINIMAX_MODEL || 'MiniMax-Text-01';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for Telegram and general WebApp access
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

// Parse JSON bodies
app.use(express.json());

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Main route - Mini App entry point
app.get('/', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ========================================
// 用户数据管理与安全写入
// ========================================

const USERS_FILE = path.join(__dirname, 'data', 'users.json');

if (!fs.existsSync(path.dirname(USERS_FILE))) {
    fs.mkdirSync(path.dirname(USERS_FILE), { recursive: true });
}

function initUsersFile() {
    if (!fs.existsSync(USERS_FILE)) {
        fs.writeFileSync(USERS_FILE, JSON.stringify({ users: {}, defaultTimes: 3 }, null, 2), 'utf8');
    }
}

function getUsersData() {
    initUsersFile();
    try {
        const content = fs.readFileSync(USERS_FILE, 'utf8');
        return JSON.parse(content);
    } catch (e) {
        console.error('读取用户数据异常，使用兜底结构:', e.message);
        return { users: {}, defaultTimes: 3 };
    }
}

function saveUsersData(data) {
    try {
        const tmpFile = `${USERS_FILE}.tmp.${Date.now()}`;
        fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
        fs.renameSync(tmpFile, USERS_FILE);
    } catch (e) {
        console.error('保存用户数据失败:', e.message);
    }
}

function getOrCreateUser(userId) {
    const data = getUsersData();
    if (!data.users[userId]) {
        data.users[userId] = {
            times: typeof data.defaultTimes === 'number' ? data.defaultTimes : 3,
            createdAt: new Date().toISOString(),
            lastDrawAt: null
        };
        saveUsersData(data);
    }
    return data.users[userId];
}

// 签种类型规范与中文别名双向映射表
const FORTUNE_KEY_MAP = {
    'guanyin': 'guanyin',
    '观音': 'guanyin',
    '观音灵签': 'guanyin',
    'guandi': 'guandi',
    '关帝': 'guandi',
    '关公': 'guandi',
    '关帝灵签': 'guandi',
    'yuelao': '月老',
    '月老': '月老',
    '月老灵签': '月老',
    'tudigong': '土地公',
    '土地公': '土地公',
    '土地公灵签': '土地公',
    'huangdaxian': '黄大仙',
    '黄大仙': '黄大仙',
    '黄大仙灵签': '黄大仙',
    'wenchang': 'wenchang',
    '文昌': 'wenchang',
    '文昌签': 'wenchang',
    'caishen': 'caishen',
    '财神': 'caishen',
    '财神签': 'caishen',
    'taisui': 'taisui',
    '太岁': 'taisui',
    '太岁签': 'taisui'
};

const FORTUNE_NAME_MAP = {
    'guanyin': '观音灵签',
    'guandi': '关帝灵签',
    '月老': '月老灵签',
    'yuelao': '月老灵签',
    '土地公': '土地公灵签',
    'tudigong': '土地公灵签',
    '黄大仙': '黄大仙灵签',
    'huangdaxian': '黄大仙灵签',
    'wenchang': '文昌帝君签',
    'caishen': '五路财神签',
    'taisui': '本命太岁签'
};

function resolveFortuneKey(fortunes, requestedType) {
    if (!requestedType) return null;
    const decoded = decodeURIComponent(requestedType);
    if (fortunes[decoded]) return decoded;
    const mapped = FORTUNE_KEY_MAP[decoded] || FORTUNE_KEY_MAP[decoded.toLowerCase()];
    if (mapped && fortunes[mapped]) return mapped;
    return null;
}

// ========================================
// 用户抽签次数 API
// ========================================

app.get('/api/user/:userId/times', (req, res) => {
    const userId = req.params.userId;
    const user = getOrCreateUser(userId);
    res.json({
        success: true,
        times: user.times,
        lastDrawAt: user.lastDrawAt
    });
});

app.post('/api/user/:userId/draw', (req, res) => {
    const userId = req.params.userId;
    const data = getUsersData();
    let user = data.users[userId];
    if (!user) {
        user = {
            times: typeof data.defaultTimes === 'number' ? data.defaultTimes : 3,
            createdAt: new Date().toISOString(),
            lastDrawAt: null
        };
        data.users[userId] = user;
    }

    if (user.times <= 0) {
        return res.json({
            success: false,
            error: '今日诚心求签次数已满，欲再占需等心静神定',
            times: 0
        });
    }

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
// 掷筊验签 API（传统民俗仪轨求圣筊）
// ========================================
app.post('/api/bwa-bwei', (req, res) => {
    const r1 = Math.random() < 0.5 ? 'yang' : 'yin';
    const r2 = Math.random() < 0.5 ? 'yang' : 'yin';
    let result = '';
    let description = '';
    let isGranted = false;

    if (r1 !== r2) {
        result = '圣筊';
        description = '一阴一阳，神灵感应，允纳所求。此签真确！';
        isGranted = true;
    } else if (r1 === 'yang' && r2 === 'yang') {
        result = '笑筊';
        description = '双阳朝天，神明笑而不答，所求尚在两可之间，或心思未定。';
        isGranted = false;
    } else {
        result = '阴筊';
        description = '双阴朝地，神明示警不允，当前不可妄动，宜守正修德。';
        isGranted = false;
    }

    res.json({
        success: true,
        result,
        description,
        isGranted,
        details: [r1, r2]
    });
});

// ========================================
// Admin 管理面板 API
// ========================================
function checkAdminAuth(req, res, next) {
    if (!ADMIN_TOKEN) {
        return next();
    }
    const token = req.headers['authorization'] || req.query.token;
    if (token === ADMIN_TOKEN || token === `Bearer ${ADMIN_TOKEN}`) {
        return next();
    }
    return res.status(401).json({ success: false, error: '未授权：请提供有效的管理令牌' });
}

app.get('/api/admin/users', checkAdminAuth, (req, res) => {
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

app.post('/api/admin/user/:userId/times', checkAdminAuth, (req, res) => {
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
            times,
            createdAt: new Date().toISOString(),
            lastDrawAt: null
        };
    } else {
        data.users[userId].times = times;
    }

    saveUsersData(data);
    res.json({
        success: true,
        userId,
        times: data.users[userId].times
    });
});

app.post('/api/admin/default-times', checkAdminAuth, (req, res) => {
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
// MiniMax AI 专业易学解签系统
// ========================================

async function generateInterpretation(fortune, userQuestion = '') {
    if (!MINIMAX_API_KEY) {
        return null;
    }

    const typeName = FORTUNE_NAME_MAP[fortune.type] || fortune.type;

    const systemPrompt = `你是一位精通易经象数、周易六十四卦、传统道佛灵签规制的国学宗师与资深解签大师。
解签风格要求：
1. 语言典雅庄重、蕴含传统智慧与禅机哲理，既符合古法灵签断案规范，又能结合现代人生处境给出中肯、积极、温和的化解指引。
2. 严禁敷衍和生硬占位词，对所问事项进行深入的易理推演（顺应天时、地理、人和）。
3. 严格按照指定的 JSON 结构输出，不可包含任何外部多余说明或 markdown 代码块标签。`;

    const userPrompt = `请为求签缘主解签：
【签种】：${typeName}
【签位】：${fortune.title || `第${fortune.index}签`}
【吉凶】：${fortune.level || '中吉'}
【签诗原文】：${fortune.poem || '签诗流转，天机自现'}
${fortune.shiYue && fortune.shiYue !== '（无）' ? `【原诗曰】：${fortune.shiYue}` : ''}
${fortune.xianJi && fortune.xianJi !== '（无）' ? `【原仙机】：${fortune.xianJi}` : ''}
${fortune.dianGu && fortune.dianGu !== '（无）' ? `【原典故】：${fortune.dianGu}` : ''}
${userQuestion ? `【缘主心诚所求】：${userQuestion}` : '【缘主心诚所求】：未指定具体事项，求问整体近况运势与吉凶福祸'}

请严格输出以下 JSON 格式：
{
  "shiYue": "诗意总评（概括签意所含天机与吉凶走势，50-80字）",
  "xianJi": "仙机总断（行动进退指引，如：求财利市、姻缘审慎、谋事待时等，80-120字）",
  "dianGu": "历史典故与喻意（讲述本签蕴含的古贤历史故事及启示，80-120字）",
  "interpretation": "玄机详断（300-500字，针对事业升迁、财运商机、姻缘情感、健康平安等关键维度进行剖析，并提供修德改运与行动建议）"
}`;

    try {
        const response = await fetch(MINIMAX_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${MINIMAX_API_KEY}`
            },
            body: JSON.stringify({
                model: MINIMAX_MODEL,
                tokens_to_generate: 1500,
                temperature: 0.65,
                messages: [
                    {
                        role: 'system',
                        content: systemPrompt
                    },
                    {
                        role: 'user',
                        content: userPrompt
                    }
                ]
            })
        });

        if (!response.ok) {
            console.error('MiniMax API response not ok:', response.status, response.statusText);
            return null;
        }

        const responseData = await response.json();
        const content = responseData.choices?.[0]?.message?.content || 
                        responseData.choices?.[0]?.messages?.[0]?.text || 
                        responseData.choices?.[0]?.messages?.[0]?.content;

        if (content) {
            const cleanContent = content.replace(/```json/gi, '').replace(/```/g, '').trim();
            const jsonMatch = cleanContent.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const parsed = JSON.parse(jsonMatch[0]);
                if (parsed.interpretation || parsed.shiYue) {
                    return parsed;
                }
            }
        }

        return null;
    } catch (error) {
        console.error('MiniMax API 请求异常:', error.message);
        return null;
    }
}

// API: AI 解签
app.post('/api/interpret', async (req, res) => {
    const { fortune, userQuestion } = req.body;

    if (!fortune) {
        return res.status(400).json({ error: '缺少签文信息' });
    }

    if (!MINIMAX_API_KEY) {
        return res.json({
            success: true,
            useAI: false,
            interpretation: {
                shiYue: fortune.shiYue || '签诗蕴含吉凶玄机，行善积德天必佑之。',
                xianJi: fortune.xianJi || '谋事顺天应时，待人宽厚自得安康。',
                dianGu: fortune.dianGu || '自古诚意通神明，心正何愁运不通。',
                interpretation: fortune.interpretation || '此签示人修身养性，持重待机。若遇困惑，宜沉着应对，莫争一时之长短，福慧自增。'
            }
        });
    }

    const aiResult = await generateInterpretation(fortune, userQuestion);

    if (aiResult) {
        res.json({
            success: true,
            useAI: true,
            interpretation: {
                shiYue: aiResult.shiYue || fortune.shiYue,
                xianJi: aiResult.xianJi || fortune.xianJi,
                dianGu: aiResult.dianGu || fortune.dianGu,
                interpretation: aiResult.interpretation || fortune.interpretation
            }
        });
    } else {
        res.json({
            success: true,
            useAI: false,
            fallbackNotice: 'AI大师正在闭关神会，已为您展现传统古传秘典解签：',
            interpretation: {
                shiYue: fortune.shiYue || '签诗蕴含吉凶玄机，行善积德天必佑之。',
                xianJi: fortune.xianJi || '谋事顺天应时，待人宽厚自得安康。',
                dianGu: fortune.dianGu || '自古诚意通神明，心正何愁运不通。',
                interpretation: fortune.interpretation || '此签示人修身养性，持重待机。若遇困惑，宜沉着应对，莫争一时之长短，福慧自增。'
            }
        });
    }
});

// API: 八大签种矩阵
app.get('/api/fortune-types', (req, res) => {
    const fortuneTypes = [
        {
            id: 'guanyin',
            name: '观音灵签',
            description: '祈求观世音菩萨指点迷津',
            icon: '🙏',
            totalCount: 100,
            themeColor: '#F59E0B'
        },
        {
            id: 'guandi',
            name: '关帝灵签',
            description: '关圣帝君灵签，百求百应',
            icon: '⚔️',
            totalCount: 100,
            themeColor: '#EF4444'
        },
        {
            id: '月老',
            name: '月老灵签',
            description: '求姻缘红线，觅得良缘',
            icon: '💕',
            totalCount: 60,
            themeColor: '#EC4899'
        },
        {
            id: '土地公',
            name: '土地公灵签',
            description: '祈求五谷丰登，平安吉祥',
            icon: '🏠',
            totalCount: 32,
            themeColor: '#10B981'
        },
        {
            id: '黄大仙',
            name: '黄大仙灵签',
            description: '趋吉避凶，指点迷津',
            icon: '✨',
            totalCount: 61,
            themeColor: '#FBBF24'
        },
        {
            id: 'wenchang',
            name: '文昌签',
            description: '学业进步，金榜题名',
            icon: '📚',
            totalCount: 36,
            isPro: true,
            themeColor: '#6366F1'
        },
        {
            id: 'caishen',
            name: '财神签',
            description: '招财进宝，财运亨通',
            icon: '💰',
            totalCount: 36,
            isPro: true,
            themeColor: '#EAB308'
        },
        {
            id: 'taisui',
            name: '太岁签',
            description: '化解流年冲煞，趋吉避凶',
            icon: '🐰',
            totalCount: 36,
            isPro: true,
            themeColor: '#8B5CF6'
        }
    ];
    res.json(fortuneTypes);
});

// API: 随机抽签
app.get('/api/draw/:type', (req, res) => {
    const rawType = req.params.type;
    const fortunes = require('./data/fortunes.json');
    const matchedKey = resolveFortuneKey(fortunes, rawType);

    if (!matchedKey || !fortunes[matchedKey] || fortunes[matchedKey].length === 0) {
        return res.status(404).json({ error: '签种不存在或暂无签文' });
    }

    const typeFortunes = fortunes[matchedKey];
    const randomIndex = Math.floor(Math.random() * typeFortunes.length);
    const fortune = typeFortunes[randomIndex];

    res.json({
        success: true,
        fortune: {
            ...fortune,
            type: matchedKey
        }
    });
});

// API: 获取指定签号
app.get('/api/fortune/:type/:index', (req, res) => {
    const rawType = req.params.type;
    const index = parseInt(req.params.index, 10);
    const fortunes = require('./data/fortunes.json');
    const matchedKey = resolveFortuneKey(fortunes, rawType);

    if (!matchedKey || !fortunes[matchedKey]) {
        return res.status(404).json({ error: '签种不存在' });
    }

    const typeFortunes = fortunes[matchedKey];
    if (isNaN(index) || index < 1 || index > typeFortunes.length) {
        return res.status(404).json({ error: `签号不存在，该签种范围为第1签至第${typeFortunes.length}签` });
    }

    res.json({
        success: true,
        fortune: {
            ...typeFortunes[index - 1],
            type: matchedKey
        }
    });
});

// Health check endpoint for Render
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const TelegramBotManager = require('./bot');

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🔮 AI灵签 Mini App 运行中: http://localhost:${PORT}`);
    console.log(`🚀 服务就绪 (端口: ${PORT})`);

    // 启动 Telegram Bot 守护服务（若配置了 TELEGRAM_BOT_TOKEN）
    const bot = new TelegramBotManager({
        token: process.env.TELEGRAM_BOT_TOKEN,
        webAppUrl: process.env.WEBAPP_URL
    });
    bot.startPolling();
});
