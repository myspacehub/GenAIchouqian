/**
 * 🤖 Telegram Bot 模块 (bot.js)
 * 支持原生 Telegram 消息交互：/start, /draw, /help, /chouqian
 * 支持一键呼出 Telegram Mini App
 * 使用 Node.js 原生 https 发起 Telegram Bot API 请求，零额外三方依赖，稳定高兼容
 */

const https = require('https');

class TelegramBotManager {
    constructor(options = {}) {
        this.token = options.token || process.env.TELEGRAM_BOT_TOKEN || '';
        this.webAppUrl = options.webAppUrl || process.env.WEBAPP_URL || '';
        this.polling = false;
        this.lastUpdateId = 0;
        this.pollTimeout = null;
    }

    /**
     * 发送 Telegram Bot API 请求
     */
    apiCall(method, params = {}) {
        return new Promise((resolve, reject) => {
            if (!this.token) {
                return reject(new Error('TELEGRAM_BOT_TOKEN 未配置'));
            }

            const postData = JSON.stringify(params);
            const options = {
                hostname: 'api.telegram.org',
                port: 443,
                path: `/bot${this.token}/${method}`,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(postData)
                },
                timeout: 35000
            };

            const req = https.request(options, (res) => {
                let data = '';
                res.on('data', chunk => { data += chunk; });
                res.on('end', () => {
                    try {
                        const parsed = JSON.parse(data);
                        if (parsed.ok) {
                            resolve(parsed.result);
                        } else {
                            reject(new Error(parsed.description || 'Telegram API Error'));
                        }
                    } catch (err) {
                        reject(err);
                    }
                });
            });

            req.on('error', (err) => {
                reject(err);
            });

            req.on('timeout', () => {
                req.destroy();
                reject(new Error('Telegram API 请求超时'));
            });

            req.write(postData);
            req.end();
        });
    }

    /**
     * 发送文本消息
     */
    async sendMessage(chatId, text, extra = {}) {
        try {
            return await this.apiCall('sendMessage', {
                chat_id: chatId,
                text,
                parse_mode: 'HTML',
                ...extra
            });
        } catch (err) {
            console.error(`[Telegram Bot] 发送消息失败 (chatId: ${chatId}):`, err.message);
        }
    }

    /**
     * 启动 Long Polling 监听
     */
    async startPolling() {
        if (!this.token) {
            console.log('ℹ️ [Telegram Bot] 未检测到 TELEGRAM_BOT_TOKEN，Bot 模块处于待机状态（Mini App Web 模式正常运行）');
            return;
        }

        console.log('🤖 [Telegram Bot] 正在初始化并启动 Telegram 轮询服务...');
        this.polling = true;

        try {
            const me = await this.apiCall('getMe');
            console.log(`✅ [Telegram Bot] 机器人已连接: @${me.username} (${me.first_name})`);

            // 如果之前设置过 Webhook，getUpdates 轮询会被 Telegram 拦截导致收不到任何消息！
            // 此处主动调用 deleteWebhook 确保轮询接收顺畅
            try {
                await this.apiCall('deleteWebhook', { drop_pending_updates: false });
                console.log('✅ [Telegram Bot] Webhook 状态已清理，确保长轮询正常接收消息');
            } catch (wErr) {
                // 忽略
            }
            
            // 注册 Bot 菜单快捷指令
            await this.apiCall('setMyCommands', {
                commands: [
                    { command: 'start', description: '开启 AI好签 & 打开 Mini App' },
                    { command: 'chouqian', description: '快速随机求签' },
                    { command: 'help', description: '查看使用说明' }
                ]
            }).catch(() => {});

            this.pollLoop();
        } catch (err) {
            console.error('❌ [Telegram Bot] 初始化失败:', err.message);
            // 5秒后重试
            setTimeout(() => this.startPolling(), 5000);
        }
    }

    /**
     * 轮询循环
     */
    async pollLoop() {
        if (!this.polling) return;

        try {
            const updates = await this.apiCall('getUpdates', {
                offset: this.lastUpdateId + 1,
                timeout: 25,
                allowed_updates: ['message', 'callback_query', 'pre_checkout_query']
            });

            if (Array.isArray(updates) && updates.length > 0) {
                for (const update of updates) {
                    this.lastUpdateId = update.update_id;
                    await this.handleUpdate(update);
                }
            }
            // 立即发起下一次长轮询
            this.pollLoop();
        } catch (err) {
            if (err.message && !err.message.includes('timeout')) {
                console.warn('[Telegram Bot] 轮询异常 (将在 3 秒后重试):', err.message);
            }
            setTimeout(() => this.pollLoop(), 3000);
        }
    }

    /**
     * 处理收到的消息或回调
     */
    async handleUpdate(update) {
        if (update.message) {
            await this.handleMessage(update.message);
        } else if (update.callback_query) {
            await this.handleCallbackQuery(update.callback_query);
        } else if (update.pre_checkout_query) {
            await this.handlePreCheckoutQuery(update.pre_checkout_query);
        }
    }

    /**
     * 处理 Telegram Stars 预结算应答 (PreCheckoutQuery)
     */
    async handlePreCheckoutQuery(query) {
        try {
            await this.apiCall('answerPreCheckoutQuery', {
                pre_checkout_query_id: query.id,
                ok: true
            });
        } catch (e) {
            console.error('[Telegram Stars] 预审核应答失败:', e.message);
        }
    }

    /**
     * 创建 Telegram Stars 发票链接
     */
    async createInvoiceLink(title, description, payload, starsAmount) {
        return await this.apiCall('createInvoiceLink', {
            title: title,
            description: description,
            payload: payload,
            currency: 'XTR',
            prices: [{ label: title, amount: parseInt(starsAmount, 10) }]
        });
    }

    /**
     * 处理 Telegram Stars 支付成功
     */
    async handleSuccessfulPayment(msg) {
        const payment = msg.successful_payment;
        const chatId = msg.chat.id;
        try {
            const payload = JSON.parse(payment.invoice_payload);
            const { userId, packageId, orderId } = payload;
            if (global.fulfillStarsOrder) {
                global.fulfillStarsOrder(userId, packageId, orderId || null, payment.telegram_payment_charge_id || null);
            }
            await this.sendMessage(chatId, `🎉 感谢缘主功德布施！\n\n⭐️ 成功支付 ${payment.total_amount} Stars\n您的权益已自动生效！请点击下方进入 Mini App 畅享灵验推演。`, [
                [{ text: '🔮 进入 AI好签 2.0', web_app: { url: this.webAppUrl } }]
            ]);
        } catch (e) {
            console.error('[Telegram Stars] 履约处理异常:', e.message);
        }
    }

    /**
     * 处理用户聊天消息
     */
    async handleMessage(msg) {
        if (msg.successful_payment) {
            await this.handleSuccessfulPayment(msg);
            return;
        }
        const chatId = msg.chat.id;
        const text = (msg.text || '').trim();
        const userName = msg.from.first_name || '缘主';

        // 构造呼出 Mini App 的内联按钮
        const inlineKeyboard = [];
        // 只有当 webAppUrl 是合法的 https 开头时才设置 web_app，否则降级为普通 url 或提示
        if (this.webAppUrl && this.webAppUrl.startsWith('https://')) {
            inlineKeyboard.push([
                {
                    text: '🔮 点击进入 AI好签 2.0 (Mini App)',
                    web_app: { url: this.webAppUrl }
                }
            ]);
        } else if (this.webAppUrl) {
            inlineKeyboard.push([
                {
                    text: '🔮 访问 AI好签 2.0',
                    url: this.webAppUrl
                }
            ]);
        }
        inlineKeyboard.push([
            { text: '🎋 观音灵签', callback_data: 'draw_guanyin' },
            { text: '⚔️ 关帝灵签', callback_data: 'draw_guandi' }
        ]);
        inlineKeyboard.push([
            { text: '💕 月老灵签', callback_data: 'draw_yuelao' },
            { text: '💰 财神求财', callback_data: 'draw_caishen' }
        ]);

        if (text.startsWith('/start')) {
            const welcomeMsg = `<b>🙏 欢迎善信【${userName}】来到 AI好签 2.0</b>\n\n` +
                `融合东方易经玄学与前沿 AI 智能解签。\n` +
                `涵盖观音、关帝、月老、土地公、黄大仙、文昌、财神、太岁八方名签。\n\n` +
                `✨ <b>使用方式：</b>\n` +
                `1. 点击下方按钮，直接在 Telegram 内畅享 3D 乾坤星环与古法掷筊 Mini App！\n` +
                `2. 或直接点击下方签种按钮在聊天中快速摇签。`;

            await this.sendMessage(chatId, welcomeMsg, {
                reply_markup: {
                    inline_keyboard: inlineKeyboard
                }
            });
            return;
        }

        if (text.startsWith('/chouqian') || text === '抽签' || text === '求签') {
            await this.sendQuickDraw(chatId, 'guanyin', '观音灵签');
            return;
        }

        if (text.startsWith('/help') || text === '帮助') {
            const helpMsg = `<b>📖 AI好签 指引</b>\n\n` +
                `• 发送 /start - 打开小程序与快捷面板\n` +
                `• 发送 /chouqian - 快速抽取观音灵签\n` +
                `• 发送 签种名称（如 "月老"、"关帝"、"财神"）快速求签\n\n` +
                `<i>诚心感应，有求必应。祝您福顺安康！</i>`;
            await this.sendMessage(chatId, helpMsg, {
                reply_markup: { inline_keyboard: inlineKeyboard }
            });
            return;
        }

        // 简写关键词快速求签识别
        if (text.includes('月老')) {
            await this.sendQuickDraw(chatId, 'yuelao', '月老灵签');
        } else if (text.includes('关帝') || text.includes('关公')) {
            await this.sendQuickDraw(chatId, 'guandi', '关帝灵签');
        } else if (text.includes('财神')) {
            await this.sendQuickDraw(chatId, 'caishen', '财神签');
        } else if (text.includes('观音')) {
            await this.sendQuickDraw(chatId, 'guanyin', '观音灵签');
        } else {
            // 兜底提示
            await this.sendMessage(chatId, `善信 ${userName}，心中如有疑惑，可点击下方打开【AI好签】小程序，或直接点击签种起签：`, {
                reply_markup: { inline_keyboard: inlineKeyboard }
            });
        }
    }

    /**
     * 处理按钮点击回调
     */
    async handleCallbackQuery(query) {
        const chatId = query.message.chat.id;
        const data = query.data;

        // 回应 Telegram callback_query 防止客户端加载圈一直转
        await this.apiCall('answerCallbackQuery', {
            callback_query_id: query.id
        }).catch(() => {});

        const typeMap = {
            'draw_guanyin': { key: 'guanyin', name: '观音灵签' },
            'draw_guandi': { key: 'guandi', name: '关帝灵签' },
            'draw_yuelao': { key: 'yuelao', name: '月老灵签' },
            'draw_caishen': { key: 'caishen', name: '财神签' }
        };

        if (typeMap[data]) {
            await this.sendQuickDraw(chatId, typeMap[data].key, typeMap[data].name);
        }
    }

    /**
     * 发送快速摇签结果
     */
    async sendQuickDraw(chatId, typeKey, typeName) {
        try {
            const fortunes = require('./data/fortunes.json');
            const list = fortunes[typeKey] || fortunes['guanyin'] || [];
            if (!list.length) {
                await this.sendMessage(chatId, `抱歉，${typeName} 暂未收录。`);
                return;
            }

            const picked = list[Math.floor(Math.random() * list.length)];
            const msg = `🎋 <b>【${typeName}】第 ${picked.index || 1} 签 · ${picked.title || ''}</b>\n\n` +
                `⭐ <b>吉凶：</b> ${picked.level || '吉'}\n` +
                `📜 <b>诗曰：</b>\n<i>${(picked.poem || '').replace(/\n/g, '\n')}</i>\n\n` +
                `💡 <b>仙机断语：</b>\n${picked.meaning || picked.modern_explanation || '吉星高照，万事顺遂。'}\n\n` +
                (this.webAppUrl ? `👉 <a href="${this.webAppUrl}">打开 AI好签 Mini App 进行专业 AI 解签与掷筊</a>` : '');

            const inlineKeyboard = [];
            if (this.webAppUrl) {
                inlineKeyboard.push([{
                    text: '🔮 在 Mini App 中进行深度 AI 详解',
                    web_app: { url: this.webAppUrl }
                }]);
            }
            inlineKeyboard.push([
                { text: '🔄 再次求签', callback_data: `draw_${typeKey}` }
            ]);

            await this.sendMessage(chatId, msg, {
                reply_markup: { inline_keyboard: inlineKeyboard }
            });
        } catch (err) {
            console.error('[Telegram Bot] 抽签异常:', err);
            await this.sendMessage(chatId, '摇签出了点小状况，请稍后再试。');
        }
    }
}

module.exports = TelegramBotManager;
