/**
 * MiniMax API 测试脚本
 * 
 * 使用方法:
 *   1. 设置环境变量: export MINIMAX_API_KEY=your_key_here
 *   2. 运行测试: node test_minimax.js
 */

// 手动读取 .env 文件
const fs = require('fs');
const path = require('path');

function loadEnv() {
    const envPath = path.join(__dirname, '.env');
    if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf8');
        content.split('\n').forEach(line => {
            const [key, ...values] = line.split('=');
            if (key && values.length > 0) {
                const value = values.join('=').trim();
                if (value && !process.env[key.trim()]) {
                    process.env[key.trim()] = value;
                }
            }
        });
    }
}

loadEnv();

const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY;
const MINIMAX_API_URL = 'https://api.minimax.io/v1/text/chatcompletion_v2';

async function testMiniMax() {
    console.log('🔍 MiniMax API 测试工具\n');

    if (!MINIMAX_API_KEY) {
        console.error('❌ 错误: 缺少 MINIMAX_API_KEY 环境变量');
        console.log('\n📋 使用方法:');
        console.log('  1. 创建一个 .env 文件，内容如下:');
        console.log('     MINIMAX_API_KEY=你的API密钥');
        console.log('  2. 运行测试: node test_minimax.js');
        console.log('\n💡 或者直接在命令行设置:');
        console.log('  MINIMAX_API_KEY=你的API密钥 node test_minimax.js');
        process.exit(1);
    }

    console.log(`✅ 已读取 API Key: ${MINIMAX_API_KEY.substring(0, 10)}...`);
    console.log('');

    const prompt = `你是东方玄学大师，擅长解签。请为以下观音灵签进行详细解读：

签号：第1签
签名：第一签
签级：上上
签诗：云开月出见分明，此身不染世间尘

请输出 JSON 格式的解签内容，包含以下字段：
- shiYue: 诗曰内容
- xianJi: 仙机内容
- dianGu: 典故内容
- interpretation: 详细解签（300字以上）`;

    try {
        console.log('📤 正在发送请求到 MiniMax API...');
        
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
                messages: [{ role: 'user', content: prompt }]
            })
        });

        console.log(`📥 响应状态: ${response.status} ${response.statusText}`);

        if (!response.ok) {
            const error = await response.text();
            console.error('❌ API 请求失败:');
            console.error(`   状态码: ${response.status}`);
            console.error(`   错误信息: ${error}`);
            process.exit(1);
        }

        const data = await response.json();
        console.log('✅ API 调用成功！\n');

        const content = data.choices?.[0]?.messages?.[0]?.text || 
                        data.choices?.[0]?.messages?.[0]?.content;

        if (content) {
            console.log('📜 AI 响应内容:\n');
            console.log(content);
            console.log('');

            // 尝试解析 JSON
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const parsed = JSON.parse(jsonMatch[0]);
                console.log('\n📖 结构化解签结果:');
                console.log('━'.repeat(40));
                console.log('诗曰:', parsed.shiYue || '（无）');
                console.log('仙机:', parsed.xianJi || '（无）');
                console.log('典故:', parsed.dianGu || '（无）');
                console.log('─'.repeat(40));
                console.log('详细解读:', parsed.interpretation || '（无）');
                console.log('━'.repeat(40));
            }
        } else {
            console.log('⚠️  响应中未找到有效内容');
            console.log('完整响应:', JSON.stringify(data, null, 2));
        }

        console.log('\n🎉 MiniMax API 测试完成！');

    } catch (error) {
        console.error('❌ 测试过程中发生错误:', error.message);
        console.error('错误详情:', error);
        process.exit(1);
    }
}

testMiniMax();