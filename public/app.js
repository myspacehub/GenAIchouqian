/**
 * 东方玄学 - Telegram Mini App
 * 抽签解签应用主逻辑
 */

(function() {
    'use strict';

    // ========================================
    // 应用状态管理
    // ========================================
    const AppState = {
        currentFortune: null,
        currentFortuneType: null,
        isDrawing: false,
        userTimes: 3,
        userId: null
    };

    // ========================================
    // 获取用户 ID
    // ========================================
    function getUserId() {
        if (AppState.userId) return AppState.userId;
        
        // 尝试从 Telegram 获取用户 ID
        if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
            AppState.userId = tg.initDataUnsafe.user.id;
        } else {
            // 生成一个随机 ID 用于测试
            AppState.userId = 'test_' + Math.random().toString(36).substr(2, 9);
        }
        
        return AppState.userId;
    }

    // 加载用户抽签次数
    async function loadUserTimes() {
        try {
            const userId = getUserId();
            const response = await fetch(`${API_BASE}/api/user/${userId}/times`);
            const data = await response.json();
            if (data.success) {
                AppState.userTimes = data.times;
            }
        } catch (error) {
            console.error('获取用户次数失败:', error);
        }
    }

    // ========================================
    // Telegram WebApp 初始化
    // ========================================
    let tg = window.Telegram?.WebApp;

    function initTelegram() {
        if (tg) {
            tg.ready();
            tg.expand();
            tg.enableClosingConfirmation();
            
            // 隐藏 Telegram 原生加载界面
            const hideSplash = () => {
                const splash = document.querySelector('tg-splash-screen');
                if (splash) {
                    splash.style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important;';
                }
                // 尝试隐藏其他可能的加载元素
                document.querySelectorAll('[class*="splash"], [id*="splash"]').forEach(el => {
                    el.style.cssText = 'display: none !important; visibility: hidden !important;';
                });
            };
            hideSplash();
            // 延迟再执行一次确保
            setTimeout(hideSplash, 100);
            setTimeout(hideSplash, 500);
            
            // 设置主题色
            document.documentElement.style.setProperty('--tg-theme-bg-color', tg.backgroundColor);
            document.documentElement.style.setProperty('--tg-theme-text-color', tg.textColor);
            
            // 确保 body 可见
            document.body.style.visibility = 'visible';
        } else {
            // 非 Telegram 环境，直接显示内容
            document.body.style.visibility = 'visible';
        }
    }

    // ========================================
    // API 服务
    // ========================================
    const API_BASE = ''; // 空字符串表示同源

    const API = {
        // 获取所有签种
        async getFortuneTypes() {
            try {
                const response = await fetch(`${API_BASE}/api/fortune-types`);
                const data = await response.json();
                return data;
            } catch (error) {
                console.error('获取签种失败:', error);
                return [];
            }
        },

        // 抽签
        async drawFortune(type) {
            try {
                const response = await fetch(`${API_BASE}/api/draw/${type}`);
                const data = await response.json();
                return data;
            } catch (error) {
                console.error('抽签失败:', error);
                return null;
            }
        },

        // AI 解签
        async interpretFortune(fortune, userQuestion = '') {
            try {
                const response = await fetch(`${API_BASE}/api/interpret`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ fortune, userQuestion })
                });
                const data = await response.json();
                return data;
            } catch (error) {
                console.error('解签失败:', error);
                return null;
            }
        }
    };

    // ========================================
    // UI 组件
    // ========================================
    const UI = {
        // 显示加载中
        showLoading(text = '诚心抽取中...') {
            const overlay = document.getElementById('loading-overlay');
            const textEl = overlay.querySelector('p');
            if (textEl) textEl.textContent = text;
            overlay.classList.add('active');
        },

        // 隐藏加载中
        hideLoading() {
            const overlay = document.getElementById('loading-overlay');
            overlay.classList.remove('active');
        },

        // 显示提示
        showToast(message, duration = 2000) {
            const toast = document.createElement('div');
            toast.className = 'toast-message';
            toast.textContent = message;
            toast.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(0,0,0,0.8);
                color: white;
                padding: 15px 30px;
                border-radius: 10px;
                z-index: 9999;
                animation: fadeIn 0.3s ease;
            `;
            document.body.appendChild(toast);
            
            setTimeout(() => {
                toast.style.animation = 'fadeOut 0.3s ease';
                setTimeout(() => toast.remove(), 300);
            }, duration);
        },

        // 切换屏幕
        showScreen(screenId) {
            document.querySelectorAll('.screen').forEach(screen => {
                screen.classList.remove('active');
            });
            const targetScreen = document.getElementById(screenId);
            if (targetScreen) {
                targetScreen.classList.add('active');
            }
        },

        // 渲染签种选择
        renderFortuneTypes(types) {
            const grid = document.getElementById('fortune-grid');
            grid.innerHTML = '';

            types.forEach(type => {
                const card = document.createElement('div');
                card.className = 'fortune-card';
                card.dataset.type = type.id;
                card.innerHTML = `
                    <div class="icon">${type.icon}</div>
                    <div class="name">${type.name}</div>
                    <div class="desc">${type.description}</div>
                `;
                
                card.addEventListener('click', () => {
                    this.selectFortuneType(type.id, type.name);
                });
                
                grid.appendChild(card);
            });
        },

        // 选择签种
        selectFortuneType(typeId, typeName) {
            AppState.currentFortuneType = typeId;
            this.showScreen('drawing-screen');
            
            // 更新祈祷文字
            const prayerText = document.querySelector('.prayer-text');
            if (prayerText) {
                prayerText.textContent = `请诚心默念${typeName}，求问心中疑惑`;
            }
        },

        // 执行抽签动画
        async performDraw() {
            if (AppState.isDrawing) return;
            
            const drawBtn = document.getElementById('draw-btn');
            
            // 检查用户抽签次数
            if (AppState.userTimes <= 0) {
                this.showToast('抽签次数已用完，请联系管理员增加次数');
                return;
            }
            
            AppState.isDrawing = true;
            drawBtn.disabled = true;
            
            // 调用抽签次数 API
            try {
                const userId = getUserId();
                const drawResponse = await fetch(`${API_BASE}/api/user/${userId}/draw`, {
                    method: 'POST'
                });
                const drawData = await drawResponse.json();
                
                if (!drawData.success) {
                    this.hideLoading();
                    this.showToast(drawData.error || '抽签失败');
                    drawBtn.disabled = false;
                    AppState.isDrawing = false;
                    return;
                }
                
                // 更新剩余次数
                AppState.userTimes = drawData.times;
            } catch (error) {
                console.error('调用抽签次数 API 失败:', error);
                // 如果 API 调用失败，继续抽签（允许免费抽签）
            }
            
            // 开始摇晃动画
            const drawingContainer = document.querySelector('.drawing-container');
            drawingContainer.classList.add('shaking');
            
            // 随机延迟 1-3秒
            const delay = Math.random() * 2000 + 1000;
            
            await new Promise(resolve => setTimeout(resolve, delay));
            
            // 停止摇晃
            drawingContainer.classList.remove('shaking');
            
            // 调用API抽签
            this.showLoading('抽取中...');
            
            const result = await API.drawFortune(AppState.currentFortuneType);
            
            this.hideLoading();
            
            if (result && result.success && result.fortune) {
                AppState.currentFortune = result.fortune;
                this.showFortuneResult(result.fortune);
            } else {
                this.showToast('抽签出了点问题，请重试');
                drawBtn.disabled = false;
                AppState.isDrawing = false;
            }
        },

        // 显示抽签结果
        showFortuneResult(fortune) {
            // 更新结果页面
            const levelBadge = document.getElementById('fortune-level');
            const titleEl = document.getElementById('fortune-title');
            const poemEl = document.getElementById('fortune-poem');
            
            // 设置签级标签
            levelBadge.textContent = fortune.level;
            levelBadge.className = 'fortune-badge';
            if (fortune.level.includes('上')) {
                levelBadge.classList.add('level-upper');
            } else if (fortune.level.includes('中')) {
                levelBadge.classList.add('level-mid');
            } else {
                levelBadge.classList.add('level-lower');
            }
            
            // 设置标题
            titleEl.textContent = `${fortune.title}`;
            
            // 设置签诗
            poemEl.textContent = fortune.poem;
            
            // 切换到结果页面
            this.showScreen('result-screen');
            
            // 重置状态
            AppState.isDrawing = false;
            document.getElementById('draw-btn').disabled = false;
        },

        // 显示解签（调用 AI）
        async showInterpretation() {
            const fortune = AppState.currentFortune;
            if (!fortune) {
                this.showToast('请先抽签');
                return;
            }

            // 确保 fortune 对象包含必要的属性
            const fortuneData = {
                type: fortune.type || AppState.currentFortuneType,
                index: fortune.index,
                title: fortune.title,
                level: fortune.level,
                poem: fortune.poem,
                shiYue: fortune.shiYue,
                xianJi: fortune.xianJi,
                dianGu: fortune.dianGu,
                interpretation: fortune.interpretation
            };

            // 显示加载中
            this.showLoading('AI 解签中...');

            try {
                // 调用 AI 解签 API
                const result = await API.interpretFortune(fortuneData);

                this.hideLoading();

                if (result && result.success) {
                    // 填充解签数据
                    document.getElementById('inter-poem').textContent = fortune.poem;
                    document.getElementById('inter-shi-yue').textContent = result.interpretation.shiYue || '（无）';
                    document.getElementById('inter-xian-ji').textContent = result.interpretation.xianJi || '（无）';
                    document.getElementById('inter-dian-gu').textContent = result.interpretation.dianGu || '（无）';
                    document.getElementById('inter-interpretation').textContent = result.interpretation.interpretation;

                    // 如果使用了 AI，在解签文本后添加标识
                    if (result.useAI) {
                        const interpretationEl = document.getElementById('inter-interpretation');
                        interpretationEl.textContent += '\n\n🤖 AI智能解读';
                    }

                    // 切换到解签页面
                    this.showScreen('interpretation-screen');
                } else {
                    this.showToast('解签失败，请重试');
                }
            } catch (error) {
                this.hideLoading();
                this.showToast('解签失败，请重试');
            }
        },

        // 重新抽签
        reshuffle() {
            AppState.currentFortune = null;
            this.showScreen('drawing-screen');
        },

        // 返回首页
        goHome() {
            AppState.currentFortune = null;
            AppState.currentFortuneType = null;
            AppState.isDrawing = false;
            this.showScreen('selection-screen');
            
            // 重置按钮状态
            const drawBtn = document.getElementById('draw-btn');
            if (drawBtn) drawBtn.disabled = false;
        },

        // 分享结果
        shareResult() {
            const fortune = AppState.currentFortune;
            if (!fortune || !tg) return;
            
            const shareText = `🎋 东方玄学抽签结果\n\n${fortune.title}\n${fortune.level}\n\n签诗：\n${fortune.poem}\n\n解签：\n${fortune.interpretation}`;
            
            // 使用 Telegram 分享
            if (tg.shareUrl) {
                // 如果有分享链接功能
                tg.HapticFeedback.impactOccurred('medium');
            }
            
            // 复制到剪贴板作为备选
            if (navigator.clipboard) {
                navigator.clipboard.writeText(shareText).then(() => {
                    this.showToast('已复制到剪贴板');
                }).catch(() => {
                    this.showToast('分享功能暂不可用');
                });
            }
        }
    };

    // ========================================
    // 事件绑定
    // ========================================
    function bindEvents() {
        // 抽签按钮
        const drawBtn = document.getElementById('draw-btn');
        if (drawBtn) {
            drawBtn.addEventListener('click', () => UI.performDraw());
        }
        
        // 解签按钮
        const interpretBtn = document.getElementById('interpret-btn');
        if (interpretBtn) {
            interpretBtn.addEventListener('click', () => UI.showInterpretation());
        }
        
        // 重新抽签按钮
        const reshuffleBtn = document.getElementById('reshuffle-btn');
        if (reshuffleBtn) {
            reshuffleBtn.addEventListener('click', () => UI.reshuffle());
        }
        
        // 分享按钮
        const shareBtn = document.getElementById('share-btn');
        if (shareBtn) {
            shareBtn.addEventListener('click', () => UI.shareResult());
        }
        
        // 返回首页按钮
        const homeBtn = document.getElementById('back-home-btn');
        if (homeBtn) {
            homeBtn.addEventListener('click', () => UI.goHome());
        }
        
        // Telegram 返回按钮
        if (tg) {
            tg.onEvent('backButtonClicked', () => {
                const activeScreen = document.querySelector('.screen.active');
                if (activeScreen) {
                    if (activeScreen.id === 'selection-screen') {
                        tg.close();
                    } else if (activeScreen.id === 'drawing-screen') {
                        UI.goHome();
                    } else if (activeScreen.id === 'result-screen') {
                        UI.reshuffle();
                    } else if (activeScreen.id === 'interpretation-screen') {
                        UI.showScreen('result-screen');
                    }
                }
            });
            
            tg.onEvent('mainButtonClicked', () => {
                UI.reshuffle();
            });
        }
    }

    // ========================================
    // 应用初始化
    // ========================================
    async function init() {
        // 初始化 Telegram
        initTelegram();
        
        // 加载用户抽签次数
        await loadUserTimes();
        
        // 绑定事件
        bindEvents();
        
        // 加载签种数据
        const fortuneTypes = await API.getFortuneTypes();
        UI.renderFortuneTypes(fortuneTypes);
        
        // 添加淡出动画样式
        const style = document.createElement('style');
        style.textContent = `
            @keyframes fadeOut {
                from { opacity: 1; }
                to { opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }

    // 启动应用
    document.addEventListener('DOMContentLoaded', init);

})();