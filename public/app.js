/**
 * 东方玄学 - Telegram Mini App
 * 抽签解签应用主逻辑（含传统掷筊求证、事项提问与专业AI解签）
 */

(function() {
    'use strict';

    // ========================================
    // 应用状态管理
    // ========================================
    const AppState = {
        currentFortune: null,
        currentFortuneType: null,
        currentFortuneTypeName: '',
        isDrawing: false,
        userTimes: 3,
        userId: null,
        userQuestion: '',
        bweiResult: null
    };

    // ========================================
    // 获取用户 ID
    // ========================================
    function getUserId() {
        if (AppState.userId) return AppState.userId;
        
        const tg = window.Telegram?.WebApp;
        if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
            AppState.userId = 'tg_' + tg.initDataUnsafe.user.id;
        } else {
            let localId = localStorage.getItem('ai_chouqian_uid');
            if (!localId) {
                localId = 'user_' + Math.random().toString(36).substring(2, 10);
                localStorage.setItem('ai_chouqian_uid', localId);
            }
            AppState.userId = localId;
        }
        return AppState.userId;
    }

    // 更新界面上的剩余次数
    function updateQuotaDisplay() {
        const el = document.getElementById('user-remaining-times');
        if (el) {
            el.textContent = AppState.userTimes;
        }
    }

    // 加载用户抽签次数
    async function loadUserTimes() {
        try {
            const userId = getUserId();
            const response = await fetch(`${API_BASE}/api/user/${userId}/times`);
            const data = await response.json();
            if (data.success) {
                AppState.userTimes = data.times;
                updateQuotaDisplay();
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
            if (tg.enableClosingConfirmation) {
                tg.enableClosingConfirmation();
            }
            
            // 隐藏 Telegram 原生加载界面
            const hideSplash = () => {
                const splash = document.querySelector('tg-splash-screen');
                if (splash) {
                    splash.style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important;';
                }
                document.querySelectorAll('[class*="splash"], [id*="splash"]').forEach(el => {
                    el.style.cssText = 'display: none !important; visibility: hidden !important;';
                });
            };
            hideSplash();
            setTimeout(hideSplash, 100);
            setTimeout(hideSplash, 500);
            
            if (tg.backgroundColor) {
                document.documentElement.style.setProperty('--tg-theme-bg-color', tg.backgroundColor);
            }
            if (tg.textColor) {
                document.documentElement.style.setProperty('--tg-theme-text-color', tg.textColor);
            }
        }
        document.body.style.visibility = 'visible';
    }

    // ========================================
    // API 服务
    // ========================================
    const API_BASE = ''; // 相对路径

    const API = {
        async getFortuneTypes() {
            try {
                const response = await fetch(`${API_BASE}/api/fortune-types`);
                return await response.json();
            } catch (error) {
                console.error('获取签种失败:', error);
                return [];
            }
        },

        async drawFortune(type) {
            try {
                const response = await fetch(`${API_BASE}/api/draw/${encodeURIComponent(type)}`);
                return await response.json();
            } catch (error) {
                console.error('抽签失败:', error);
                return null;
            }
        },

        async bwaBwei() {
            try {
                const response = await fetch(`${API_BASE}/api/bwa-bwei`, { method: 'POST' });
                return await response.json();
            } catch (error) {
                console.error('掷筊调用失败:', error);
                return {
                    success: true,
                    result: '圣筊',
                    description: '一阴一阳，神灵允准。',
                    isGranted: true
                };
            }
        },

        async interpretFortune(fortune, userQuestion = '') {
            try {
                const response = await fetch(`${API_BASE}/api/interpret`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ fortune, userQuestion })
                });
                return await response.json();
            } catch (error) {
                console.error('解签失败:', error);
                return null;
            }
        }
    };

    // ========================================
    // UI 控制与交互
    // ========================================
    const UI = {
        showLoading(text = '诚心感应中...') {
            const overlay = document.getElementById('loading-overlay');
            const textEl = document.getElementById('loading-text');
            if (textEl) textEl.textContent = text;
            if (overlay) overlay.classList.add('active');
        },

        hideLoading() {
            const overlay = document.getElementById('loading-overlay');
            if (overlay) overlay.classList.remove('active');
        },

        showToast(message, duration = 2500) {
            const toast = document.createElement('div');
            toast.className = 'toast-message';
            toast.textContent = message;
            toast.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(15, 23, 42, 0.92);
                border: 1px solid #D4AF37;
                color: #F8FAFC;
                padding: 14px 24px;
                border-radius: 12px;
                z-index: 99999;
                font-size: 15px;
                box-shadow: 0 10px 25px rgba(0,0,0,0.5);
                text-align: center;
                max-width: 80%;
            `;
            document.body.appendChild(toast);
            
            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transition = 'opacity 0.4s ease';
                setTimeout(() => toast.remove(), 400);
            }, duration);
        },

        showScreen(screenId) {
            document.querySelectorAll('.screen').forEach(screen => {
                screen.classList.remove('active');
            });
            const target = document.getElementById(screenId);
            if (target) {
                target.classList.add('active');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        },

        renderFortuneTypes(types) {
            const grid = document.getElementById('fortune-grid');
            if (!grid) return;
            grid.innerHTML = '';

            types.forEach(type => {
                const card = document.createElement('div');
                card.className = 'fortune-card';
                card.dataset.type = type.id;
                card.innerHTML = `
                    <div class="card-header">
                        <span class="icon">${type.icon}</span>
                        <span class="count-tag">${type.totalCount}签</span>
                    </div>
                    <div class="name">${type.name}</div>
                    <div class="desc">${type.description}</div>
                `;
                
                card.addEventListener('click', () => {
                    this.selectFortuneType(type.id, type.name);
                });
                
                grid.appendChild(card);
            });
        },

        selectFortuneType(typeId, typeName) {
            AppState.currentFortuneType = typeId;
            AppState.currentFortuneTypeName = typeName;
            this.showScreen('drawing-screen');
            
            const badge = document.getElementById('current-deity-badge');
            if (badge) badge.textContent = `叩拜求向：${typeName}`;

            const questionInput = document.getElementById('user-question');
            if (questionInput) questionInput.value = '';
        },

        // 摇动签筒
        async performDraw() {
            if (AppState.isDrawing) return;

            const drawBtn = document.getElementById('draw-btn');
            const questionInput = document.getElementById('user-question');
            AppState.userQuestion = questionInput ? questionInput.value.trim() : '';

            if (AppState.userTimes <= 0) {
                this.showToast('今日诚心求签福报次数已满，心诚则灵，建议静修自省');
                return;
            }

            AppState.isDrawing = true;
            if (drawBtn) drawBtn.disabled = true;

            // 扣除次数
            try {
                const userId = getUserId();
                const drawResponse = await fetch(`${API_BASE}/api/user/${userId}/draw`, { method: 'POST' });
                const drawData = await drawResponse.json();
                if (drawData.success) {
                    AppState.userTimes = drawData.times;
                    updateQuotaDisplay();
                }
            } catch (e) {
                console.warn('次数扣减异常，继续本地抽签:', e);
            }

            // 摇晃动效
            const drawingContainer = document.querySelector('.drawing-container');
            if (drawingContainer) drawingContainer.classList.add('shaking');

            if (tg?.HapticFeedback) {
                tg.HapticFeedback.notificationOccurred('success');
            }

            // 延迟 1.8 秒以完整呈现仪轨仪式感
            await new Promise(resolve => setTimeout(resolve, 1800));
            if (drawingContainer) drawingContainer.classList.remove('shaking');

            this.showLoading('神明降示，灵签出筒...');
            const result = await API.drawFortune(AppState.currentFortuneType);
            this.hideLoading();

            if (result && result.success && result.fortune) {
                AppState.currentFortune = result.fortune;
                // 进入掷筊确认环节
                this.prepareBweiScreen();
            } else {
                this.showToast('神意未明，请重整心念后重试');
                if (drawBtn) drawBtn.disabled = false;
                AppState.isDrawing = false;
            }
        },

        // 进入掷筊界面
        prepareBweiScreen() {
            const verdictEl = document.getElementById('bwei-verdict');
            const descEl = document.getElementById('bwei-desc');
            const block1 = document.getElementById('bwei-1');
            const block2 = document.getElementById('bwei-2');

            if (verdictEl) verdictEl.textContent = '请诚心掷筊以定灵验';
            if (descEl) descEl.textContent = '古法仪轨：抽签后需掷筊请示神明是否赐允此签。';
            if (block1) block1.className = 'bwei-block bwei-left';
            if (block2) block2.className = 'bwei-block bwei-right';

            this.showScreen('bwei-screen');
            AppState.isDrawing = false;
            const drawBtn = document.getElementById('draw-btn');
            if (drawBtn) drawBtn.disabled = false;
        },

        // 执行掷筊
        async performBwei() {
            const btn = document.getElementById('throw-bwei-btn');
            if (btn) btn.disabled = true;

            const blocks = document.getElementById('bwei-blocks');
            if (blocks) blocks.classList.add('flipping');

            if (tg?.HapticFeedback) {
                tg.HapticFeedback.impactOccurred('heavy');
            }

            await new Promise(r => setTimeout(r, 800));
            if (blocks) blocks.classList.remove('flipping');

            const res = await API.bwaBwei();
            AppState.bweiResult = res;

            const verdictEl = document.getElementById('bwei-verdict');
            const descEl = document.getElementById('bwei-desc');
            const b1 = document.getElementById('bwei-1');
            const b2 = document.getElementById('bwei-2');

            if (res.details) {
                b1.textContent = res.details[0] === 'yang' ? '凸面' : '平面';
                b2.textContent = res.details[1] === 'yang' ? '凸面' : '平面';
            }

            if (verdictEl) verdictEl.textContent = `【${res.result}】`;
            if (descEl) descEl.textContent = res.description;

            if (btn) btn.disabled = false;

            if (res.isGranted) {
                this.showToast('神灵应准！获大吉圣筊');
                setTimeout(() => {
                    this.showFortuneResult(AppState.currentFortune, true);
                }, 1200);
            } else {
                this.showToast(`${res.result}：${res.description}`);
            }
        },

        // 显示抽签结果
        showFortuneResult(fortune, hasBwei = false) {
            const levelBadge = document.getElementById('fortune-level');
            const titleEl = document.getElementById('fortune-title');
            const poemEl = document.getElementById('fortune-poem');
            const bweiStatus = document.getElementById('bwei-status-tag');

            if (levelBadge) {
                levelBadge.textContent = fortune.level || '吉';
                levelBadge.className = 'fortune-badge';
                if (fortune.level.includes('上') || fortune.level.includes('吉')) {
                    levelBadge.classList.add('level-upper');
                } else if (fortune.level.includes('中') || fortune.level.includes('平')) {
                    levelBadge.classList.add('level-mid');
                } else {
                    levelBadge.classList.add('level-lower');
                }
            }

            if (titleEl) titleEl.textContent = fortune.title;
            if (poemEl) poemEl.textContent = fortune.poem;
            if (bweiStatus) {
                bweiStatus.textContent = hasBwei ? '✨ 圣筊允准 · 灵应非常' : '🎋 诚心相感 · 心正神随';
            }

            this.showScreen('result-screen');
        },

        // 显示深度解签
        async showInterpretation() {
            const fortune = AppState.currentFortune;
            if (!fortune) {
                this.showToast('请先抽取灵签');
                return;
            }

            this.showLoading('易学宗师与大模型参赞天机中...');

            try {
                const result = await API.interpretFortune(fortune, AppState.userQuestion);
                this.hideLoading();

                if (result && result.success) {
                    const data = result.interpretation;

                    document.getElementById('inter-level').textContent = fortune.level;
                    document.getElementById('inter-title').textContent = fortune.title;
                    document.getElementById('inter-poem').textContent = fortune.poem;
                    document.getElementById('inter-shi-yue').textContent = data.shiYue || '签诗流转，天机自现。';
                    document.getElementById('inter-xian-ji').textContent = data.xianJi || '守正行仁，待时而发。';
                    document.getElementById('inter-dian-gu').textContent = data.dianGu || '自古积善之家必有余庆。';

                    let interHtml = data.interpretation || fortune.interpretation || '';
                    if (result.useAI) {
                        interHtml += '\n\n✦ 东方易道大模型AI智能解析 · 仅供修德参鉴';
                    }
                    document.getElementById('inter-interpretation').textContent = interHtml;

                    this.showScreen('interpretation-screen');
                } else {
                    this.showToast('解签暂歇，请重试');
                }
            } catch (error) {
                this.hideLoading();
                this.showToast('解签网络微澜，请稍后重试');
            }
        },

        reshuffle() {
            this.showScreen('drawing-screen');
        },

        goHome() {
            AppState.currentFortune = null;
            AppState.currentFortuneType = null;
            AppState.isDrawing = false;
            this.showScreen('selection-screen');
        },

        shareResult() {
            const fortune = AppState.currentFortune;
            if (!fortune) return;

            const text = `🎋【${fortune.title}】(${fortune.level})\n\n📜 签诗：\n${fortune.poem}\n\n心怀善念，所愿皆安！`;
            if (navigator.clipboard) {
                navigator.clipboard.writeText(text).then(() => {
                    this.showToast('签诗已复制到剪贴板，可粘贴分享');
                }).catch(() => {
                    this.showToast('分享文案已生成');
                });
            }
        }
    };

    // ========================================
    // 事件绑定
    // ========================================
    function bindEvents() {
        const drawBtn = document.getElementById('draw-btn');
        if (drawBtn) drawBtn.addEventListener('click', () => UI.performDraw());

        const backTypesBtn = document.getElementById('back-types-btn');
        if (backTypesBtn) backTypesBtn.addEventListener('click', () => UI.goHome());

        const throwBweiBtn = document.getElementById('throw-bwei-btn');
        if (throwBweiBtn) throwBweiBtn.addEventListener('click', () => UI.performBwei());

        const skipBweiBtn = document.getElementById('skip-bwei-btn');
        if (skipBweiBtn) skipBweiBtn.addEventListener('click', () => {
            UI.showFortuneResult(AppState.currentFortune, false);
        });

        const interpretBtn = document.getElementById('interpret-btn');
        if (interpretBtn) interpretBtn.addEventListener('click', () => UI.showInterpretation());

        const reshuffleBtn = document.getElementById('reshuffle-btn');
        if (reshuffleBtn) reshuffleBtn.addEventListener('click', () => UI.reshuffle());

        const shareBtn = document.getElementById('share-btn');
        if (shareBtn) shareBtn.addEventListener('click', () => UI.shareResult());

        const homeBtn = document.getElementById('back-home-btn');
        if (homeBtn) homeBtn.addEventListener('click', () => UI.goHome());

        if (tg) {
            tg.onEvent('backButtonClicked', () => {
                const active = document.querySelector('.screen.active');
                if (!active || active.id === 'selection-screen') {
                    tg.close();
                } else if (active.id === 'drawing-screen' || active.id === 'bwei-screen') {
                    UI.goHome();
                } else if (active.id === 'result-screen') {
                    UI.showScreen('drawing-screen');
                } else if (active.id === 'interpretation-screen') {
                    UI.showScreen('result-screen');
                }
            });
        }
    }

    async function init() {
        initTelegram();
        await loadUserTimes();
        bindEvents();
        const types = await API.getFortuneTypes();
        UI.renderFortuneTypes(types);
    }

    document.addEventListener('DOMContentLoaded', init);
})();
