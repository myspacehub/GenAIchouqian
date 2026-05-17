const express = require('express');
const path = require('path');

const app = express();
// Use PORT from environment (Render sets this automatically)
const PORT = process.env.PORT || 3000;

// Enable CORS for Telegram
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    next();
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Main route - Mini App entry point
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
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