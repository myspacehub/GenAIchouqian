/**
 * 🔮 AI好签 2.0 - 赛博新国潮·琉璃玄金
 * 八卦星轨圆环围绕 · 动效控制 · 用户权限 · Telegram Stars · 全功能管理员后台
 */

(function() {
    'use strict';

    let tg = window.Telegram?.WebApp;

    const AppState = {
        currentFortune: null,
        currentFortuneType: null,
        currentFortuneTypeName: '',
        isDrawing: false,
        userTimes: 3,
        userMaxTimes: 3,
        userPoints: 0,
        userRole: 'user',
        isPro: false,
        proExpireAt: null,
        userId: null,
        userQuestion: '',
        bweiResult: null,
        fortuneTypes: [],
        currentView: 'ring', // 'ring' | 'grid'
        config: null,
        adminToken: localStorage.getItem('ai_chouqian_admin_token') || '',
        adminData: null,
        pendingProType: null
    };

    const API_BASE = '';

    function getTelegramUser() {
        if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
            return tg.initDataUnsafe.user;
        }
        return null;
    }

    function getUserId() {
        if (AppState.userId) return AppState.userId;
        
        const tgUser = getTelegramUser();
        if (tgUser && tgUser.id) {
            AppState.userId = 'tg_' + tgUser.id;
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

    function updateQuotaDisplay() {
        const remainingEl = document.getElementById('user-remaining-times');
        const maxTimesEl = document.getElementById('user-max-times');
        const pointsEl = document.getElementById('user-points-val');
        const proBadge = document.getElementById('user-pro-badge');

        if (remainingEl) remainingEl.textContent = AppState.userTimes;
        if (maxTimesEl) maxTimesEl.textContent = AppState.userMaxTimes;
        if (pointsEl) pointsEl.textContent = AppState.userPoints;

        if (proBadge) {
            if (AppState.isPro) {
                proBadge.textContent = 'PRO 尊享';
                proBadge.className = 'status-badge pro';
                proBadge.style.display = 'inline-block';
            } else if (AppState.userRole === 'admin') {
                proBadge.textContent = 'ADMIN';
                proBadge.className = 'status-badge admin';
                proBadge.style.display = 'inline-block';
            } else {
                proBadge.textContent = '普通居士';
                proBadge.className = 'status-badge free';
                proBadge.style.display = 'inline-block';
            }
        }
    }

    const API = {
        async getConfig() {
            try {
                const res = await fetch(`${API_BASE}/api/config`);
                const data = await res.json();
                if (data.success) {
                    AppState.config = data.config;
                    return data.config;
                }
            } catch (e) {
                console.warn('获取配置失败:', e);
            }
            return null;
        },

        async getFortuneTypes() {
            try {
                const response = await fetch(`${API_BASE}/api/fortune-types`);
                return await response.json();
            } catch (error) {
                console.error('获取签种失败:', error);
                return [];
            }
        },

        async getUserProfile() {
            try {
                const userId = getUserId();
                const tgUser = getTelegramUser();
                const res = await fetch(`${API_BASE}/api/user/${userId}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ tgUser })
                });
                const data = await res.json();
                if (data.success && data.user) {
                    const u = data.user;
                    AppState.userTimes = u.dailyDrawCount;
                    AppState.userMaxTimes = u.maxDailyCount;
                    AppState.userPoints = u.points;
                    AppState.userRole = u.role;
                    AppState.isPro = !!u.isPro;
                    AppState.proExpireAt = u.proExpireAt;
                    updateQuotaDisplay();
                    return u;
                }
            } catch (e) {
                console.error('获取用户信息失败:', e);
            }
            return null;
        },

        async drawFortune(type, usePoints = false) {
            try {
                const userId = getUserId();
                const response = await fetch(`${API_BASE}/api/user/${userId}/draw`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ type, usePoints })
                });
                return await response.json();
            } catch (error) {
                console.error('抽签请求失败:', error);
                return null;
            }
        },

        async bwaBwei() {
            try {
                const response = await fetch(`${API_BASE}/api/bwa-bwei`, { method: 'POST' });
                return await response.json();
            } catch (error) {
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
                return null;
            }
        },

        // Telegram Stars 支付相关
        async createStarsInvoice(packageId) {
            try {
                const userId = getUserId();
                const tgUser = getTelegramUser();
                const res = await fetch(`${API_BASE}/api/stars/create-invoice`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ packageId, userId, tgUser })
                });
                return await res.json();
            } catch (e) {
                return { success: false, error: e.message };
            }
        },

        async simulateStarsPay(packageId) {
            try {
                const userId = getUserId();
                const res = await fetch(`${API_BASE}/api/stars/simulate-pay`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ packageId, userId })
                });
                return await res.json();
            } catch (e) {
                return { success: false, error: e.message };
            }
        },

        // 管理员 API
        async adminLogin(password) {
            try {
                const res = await fetch(`${API_BASE}/api/admin/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ password })
                });
                return await res.json();
            } catch (e) {
                return { success: false, error: e.message };
            }
        },

        async getAdminData() {
            try {
                const res = await fetch(`${API_BASE}/api/admin/data`, {
                    headers: { 'Authorization': `Bearer ${AppState.adminToken}` }
                });
                return await res.json();
            } catch (e) {
                return { success: false, error: e.message };
            }
        },

        async updateAdminUser(targetUserId, updateFields) {
            try {
                const res = await fetch(`${API_BASE}/api/admin/user/update`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${AppState.adminToken}`
                    },
                    body: JSON.stringify({ targetUserId, updateFields })
                });
                return await res.json();
            } catch (e) {
                return { success: false, error: e.message };
            }
        },

        async updateAdminConfig(newConfig) {
            try {
                const res = await fetch(`${API_BASE}/api/admin/config/update`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${AppState.adminToken}`
                    },
                    body: JSON.stringify({ newConfig })
                });
                return await res.json();
            } catch (e) {
                return { success: false, error: e.message };
            }
        }
    };

    function initTelegram() {
        if (tg) {
            tg.ready();
            tg.expand();
            if (tg.enableClosingConfirmation) tg.enableClosingConfirmation();
            
            const hideSplash = () => {
                document.querySelectorAll('tg-splash-screen, [class*="splash"], [id*="splash"]').forEach(el => {
                    el.style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important;';
                });
            };
            hideSplash();
            setTimeout(hideSplash, 100);
            setTimeout(hideSplash, 500);
        }
        document.body.style.visibility = 'visible';
    }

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

        showToast(message, duration = 2400) {
            const toast = document.createElement('div');
            toast.className = 'toast-message';
            toast.textContent = message;
            toast.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(15, 23, 42, 0.94);
                border: 1px solid #F59E0B;
                color: #F8FAFC;
                padding: 13px 22px;
                border-radius: 12px;
                z-index: 99999;
                font-size: 14.5px;
                box-shadow: 0 10px 30px rgba(0,0,0,0.6);
                text-align: center;
                max-width: 82%;
                pointer-events: none;
            `;
            document.body.appendChild(toast);
            
            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transition = 'opacity 0.35s ease';
                setTimeout(() => toast.remove(), 350);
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

        // ⭕ 需求1修复：围绕成一个圆圈核心渲染函数（每次随机顺序 + 绝对居中定位）
        renderCircleOrbit(types) {
            const orbitRing = document.getElementById('orbit-ring');
            if (!orbitRing) return;
            orbitRing.innerHTML = '';

            // 每次进入或刷新时顺序随机打乱
            const shuffledTypes = [...types].sort(() => Math.random() - 0.5);

            const total = shuffledTypes.length;
            // 自适应圆盘半径：大屏 172px，手机屏 142px
            const isSmallScreen = window.innerWidth <= 440;
            const radius = isSmallScreen ? 142 : 172;

            const hoverName = document.getElementById('center-hover-name');
            const hoverDesc = document.getElementById('center-hover-desc');

            shuffledTypes.forEach((type, index) => {
                // 将每个项目均分在 360 度圆周上，从正上方 -90度 开始
                const angleDeg = (index / total) * 360 - 90;
                const angleRad = (angleDeg * Math.PI) / 180;
                const tx = Math.round(radius * Math.cos(angleRad));
                const ty = Math.round(radius * Math.sin(angleRad));

                const node = document.createElement('div');
                node.className = `orbit-node${type.isPro ? ' pro-node' : ''}`;
                node.dataset.type = type.id;
                // 设置 CSS 变量，CSS 中通过 translate(calc(-50% + var(--node-tx)), calc(-50% + var(--node-ty))) 绝对居中定位
                node.style.setProperty('--node-tx', `${tx}px`);
                node.style.setProperty('--node-ty', `${ty}px`);

                node.innerHTML = `
                    <div class="node-icon">${type.icon}</div>
                    <div class="node-name">${type.name}</div>
                    ${type.isPro ? '<span class="node-pro-badge">PRO</span>' : ''}
                `;

                // 鼠标悬停滑过交互效果
                node.addEventListener('mouseenter', (e) => {
                    if (hoverName) hoverName.textContent = type.name;
                    if (hoverDesc) hoverDesc.textContent = type.description;
                    if (window.Sound) window.Sound.playHover();
                    if (window.FX) {
                        const rect = node.getBoundingClientRect();
                        window.FX.burstGold(rect.left + rect.width / 2, rect.top + rect.height / 2, 8);
                    }
                    if (tg?.HapticFeedback) tg.HapticFeedback.selectionChanged();
                });

                node.addEventListener('mouseleave', () => {
                    if (hoverName) hoverName.textContent = '旋转星盘';
                    if (hoverDesc) hoverDesc.textContent = '悬停或点击八方灵签';
                });

                node.addEventListener('click', (e) => {
                    if (window.Sound) window.Sound.playClick();
                    if (window.FX) {
                        window.FX.createRipple(e);
                        window.FX.burstGold(e.clientX, e.clientY, 20);
                    }
                    this.handleTypeClick(type);
                });

                orbitRing.appendChild(node);
            });
        },

        // 备选经典网格渲染函数
        renderGrid(types) {
            const grid = document.getElementById('fortune-grid');
            if (!grid) return;
            grid.innerHTML = '';

            types.forEach(type => {
                const card = document.createElement('div');
                card.className = `fortune-card-item${type.isPro ? ' pro-card' : ''}`;
                card.dataset.type = type.id;
                card.innerHTML = `
                    <div class="item-icon">${type.icon}</div>
                    <div class="item-name">${type.name}</div>
                    <div class="item-desc">${type.description}</div>
                    ${type.isPro ? '<span class="item-pro-badge">PRO</span>' : ''}
                `;

                card.addEventListener('mouseenter', () => {
                    if (window.Sound) window.Sound.playHover();
                    if (window.FX) {
                        const rect = card.getBoundingClientRect();
                        window.FX.burstGold(rect.left + rect.width / 2, rect.top + rect.height / 2, 6);
                    }
                    if (tg?.HapticFeedback) tg.HapticFeedback.selectionChanged();
                });

                card.addEventListener('click', (e) => {
                    if (window.Sound) window.Sound.playClick();
                    if (window.FX) {
                        window.FX.createRipple(e);
                        window.FX.burstGold(e.clientX, e.clientY, 20);
                    }
                    this.handleTypeClick(type);
                });

                grid.appendChild(card);
            });
        },

        switchView(mode) {
            AppState.currentView = mode;
            try {
                localStorage.setItem('ai_chouqian_view_pref', mode);
            } catch (e) {}

            const ringBtn = document.getElementById('view-ring-btn');
            const gridBtn = document.getElementById('view-grid-btn');
            const ringStage = document.getElementById('ring-stage');
            const gridStage = document.getElementById('grid-stage');

            if (mode === 'ring') {
                ringBtn.classList.add('active');
                gridBtn.classList.remove('active');
                ringStage.classList.remove('hidden');
                gridStage.classList.add('hidden');
                if (window.FX) {
                    const rect = ringBtn.getBoundingClientRect();
                    window.FX.burstGold(rect.left + rect.width / 2, rect.top + rect.height / 2, 12);
                }
            } else {
                gridBtn.classList.add('active');
                ringBtn.classList.remove('active');
                gridStage.classList.remove('hidden');
                ringStage.classList.add('hidden');
                if (window.FX) {
                    const rect = gridBtn.getBoundingClientRect();
                    window.FX.burstGold(rect.left + rect.width / 2, rect.top + rect.height / 2, 12);
                }
            }
        },

        // 点击签种：处理普通 vs PRO 拦截
        handleTypeClick(type) {
            // 如果是 PRO 签种，且当前用户不是 PRO 会员，也不是管理员
            if (type.isPro && !AppState.isPro && AppState.userRole !== 'admin') {
                AppState.pendingProType = type;
                this.showProInterceptModal(type);
                return;
            }

            this.selectFortuneType(type.id, type.name);
        },

        // PRO 拦截弹窗
        showProInterceptModal(type) {
            const modal = document.getElementById('pro-intercept-modal');
            const nameEl = document.getElementById('pro-modal-type-name');
            const descEl = document.getElementById('pro-modal-desc');
            const pointsCostEl = document.getElementById('pro-points-cost');
            const userPointsEl = document.getElementById('pro-user-points');
            const usePointsBtn = document.getElementById('pro-use-points-btn');

            const pointsCost = (AppState.config?.siteConfig?.pointsPerDraw) || 10;
            if (nameEl) nameEl.textContent = type.name;
            if (descEl) descEl.textContent = `【${type.name}】为专属进阶法门，需消耗功德积分或升级 PRO 尊享会员方可请示。`;
            if (pointsCostEl) pointsCostEl.textContent = pointsCost;
            if (userPointsEl) userPointsEl.textContent = AppState.userPoints;

            if (usePointsBtn) {
                if (AppState.userPoints < pointsCost) {
                    usePointsBtn.textContent = `功德积分不足 (${AppState.userPoints}/${pointsCost})`;
                    usePointsBtn.disabled = true;
                    usePointsBtn.style.opacity = '0.5';
                } else {
                    usePointsBtn.textContent = `消耗 ${pointsCost} 功德积分请示`;
                    usePointsBtn.disabled = false;
                    usePointsBtn.style.opacity = '1';
                }
            }

            if (modal) modal.classList.add('active');
        },

        hideProInterceptModal() {
            const modal = document.getElementById('pro-intercept-modal');
            if (modal) modal.classList.remove('active');
        },

        selectFortuneType(typeId, typeName, usePoints = false) {
            AppState.currentFortuneType = typeId;
            AppState.currentFortuneTypeName = typeName;
            AppState.usePointsForCurrentDraw = usePoints;
            this.showScreen('drawing-screen');
            
            const badge = document.getElementById('current-deity-badge');
            if (badge) badge.textContent = `叩拜求向：${typeName}${usePoints ? ' (功德请示)' : ''}`;

            const questionInput = document.getElementById('user-question');
            if (questionInput) questionInput.value = '';
        },

        async performDraw() {
            if (AppState.isDrawing) return;

            const drawBtn = document.getElementById('draw-btn');
            const questionInput = document.getElementById('user-question');
            AppState.userQuestion = questionInput ? questionInput.value.trim() : '';

            // 检查次数
            if (AppState.userTimes <= 0 && !AppState.usePointsForCurrentDraw && AppState.userRole !== 'admin') {
                if (window.Sound) window.Sound.playClick();
                this.showToast('今日免费求签福报次数已满，可升级 PRO 或充值积分继续');
                this.showStarsModal();
                return;
            }

            AppState.isDrawing = true;
            if (drawBtn) drawBtn.disabled = true;

            // 播放点击音效与金色爆破光影
            if (window.Sound) window.Sound.playClick();
            if (window.FX && drawBtn) {
                const rect = drawBtn.getBoundingClientRect();
                window.FX.burstGold(rect.left + rect.width / 2, rect.top + rect.height / 2, 25);
            }

            const drawingContainer = document.querySelector('.drawing-container');
            if (drawingContainer) drawingContainer.classList.add('shaking');

            // 启动摇签筒真实竹木碰撞音效（循环连晃）
            let shakeInterval = null;
            if (window.Sound) {
                window.Sound.playShake();
                shakeInterval = setInterval(() => {
                    if (window.Sound) window.Sound.playShake();
                }, 260);
            }

            if (tg?.HapticFeedback) tg.HapticFeedback.notificationOccurred('success');

            // 真实扣除与抽签请求
            const drawPromise = API.drawFortune(AppState.currentFortuneType, AppState.usePointsForCurrentDraw);

            await new Promise(resolve => setTimeout(resolve, 1800));
            if (shakeInterval) clearInterval(shakeInterval);
            if (drawingContainer) drawingContainer.classList.remove('shaking');

            this.showLoading('神明感通，灵签出筒...');
            const result = await drawPromise;
            this.hideLoading();

            if (result && result.success && result.fortune) {
                if (result.user) {
                    AppState.userTimes = result.user.dailyDrawCount;
                    AppState.userPoints = result.user.points;
                    updateQuotaDisplay();
                }
                AppState.currentFortune = result.fortune;
                // 灵签出筒鸣响宏伟古钟与全屏圣光
                if (window.Sound) window.Sound.playBell();
                if (window.FX) window.FX.flashHolyLight();
                this.prepareBweiScreen();
            } else {
                const errMsg = result?.error || '神意未明，请重整心念后重试';
                this.showToast(errMsg);
                if (drawBtn) drawBtn.disabled = false;
                AppState.isDrawing = false;
            }
        },

        prepareBweiScreen() {
            const verdictEl = document.getElementById('bwei-verdict');
            const descEl = document.getElementById('bwei-desc');
            const block1 = document.getElementById('bwei-1');
            const block2 = document.getElementById('bwei-2');

            if (verdictEl) verdictEl.textContent = '请诚心掷筊以定灵验';
            if (descEl) descEl.textContent = '周易古法：抽签后需掷筊请示神明是否赐允此签。';
            if (block1) block1.className = 'bwei-block bwei-left';
            if (block2) block2.className = 'bwei-block bwei-right';

            this.showScreen('bwei-screen');
            AppState.isDrawing = false;
            const drawBtn = document.getElementById('draw-btn');
            if (drawBtn) drawBtn.disabled = false;
        },

        // 需求2修复：掷筊核心函数
        async performBwei() {
            const btn = document.getElementById('throw-bwei-btn');
            if (btn) btn.disabled = true;

            if (window.Sound) window.Sound.playClick();
            if (window.FX && btn) {
                const rect = btn.getBoundingClientRect();
                window.FX.burstGold(rect.left + rect.width / 2, rect.top + rect.height / 2, 20);
            }

            const blocks = document.getElementById('bwei-blocks');
            if (blocks) blocks.classList.add('flipping');

            if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred('heavy');

            await new Promise(r => setTimeout(r, 750));
            if (blocks) blocks.classList.remove('flipping');

            const res = await API.bwaBwei();
            AppState.bweiResult = res;

            // 落地真实撞击弹跳音效
            if (window.Sound) window.Sound.playBweiDrop(res.isGranted);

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
                if (window.FX) {
                    window.FX.flashHolyLight();
                    const rect = verdictEl.getBoundingClientRect();
                    window.FX.burstGold(rect.left + rect.width / 2, rect.top + rect.height / 2, 35);
                }
                this.showToast('圣筊！神明允准赐签！', 2000);
                setTimeout(() => {
                    this.showFortuneResult(AppState.currentFortune, true);
                }, 1300);
            } else {
                this.showToast(`${res.result}：${res.description}`, 2800);
            }
        },

        showFortuneResult(fortune, bweiConfirmed) {
            document.getElementById('result-badge').textContent = fortune.type || '灵签';
            document.getElementById('result-level').textContent = fortune.level;
            document.getElementById('result-title').textContent = fortune.title;
            document.getElementById('result-poem').textContent = fortune.poem;
            document.getElementById('result-quote').textContent = fortune.shiYue || '签诗流转，吉凶由心';

            const bweiStatus = document.getElementById('bwei-status');
            if (bweiStatus) {
                if (bweiConfirmed) {
                    bweiStatus.innerHTML = '<span class="status-confirmed">✦ 圣筊印证 · 天机感应</span>';
                } else {
                    bweiStatus.innerHTML = '<span class="status-skipped">✦ 诚心直视 · 意笃心明</span>';
                }
            }

            this.showScreen('result-screen');
        },

        async showInterpretation() {
            const fortune = AppState.currentFortune;
            if (!fortune) {
                this.showToast('请先抽取灵签');
                return;
            }

            if (window.Sound) {
                window.Sound.playClick();
                window.Sound.playCosmicSweep();
            }
            if (window.FX) window.FX.flashHolyLight();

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

        // 需求3修复：原生截图与Telegram原生选人分享
        async shareResult() {
            const fortune = AppState.currentFortune;
            if (!fortune) return;

            const tg = window.Telegram?.WebApp;
            if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred('medium');

            this.showLoading('正在绘制福缘灵签画卷...');

            try {
                const targetEl = document.querySelector('.interpretation-container') || document.querySelector('.result-container');
                if (!targetEl) throw new Error('未找到解签画卷容器');

                if (typeof html2canvas === 'undefined') {
                    throw new Error('截屏组件未加载，使用文字分享');
                }

                // 隐藏动作按钮以避免截进图片
                const actionsEl = targetEl.querySelector('.action-buttons') || targetEl.querySelector('.fortune-actions');
                if (actionsEl) actionsEl.style.display = 'none';

                const canvas = await html2canvas(targetEl, {
                    backgroundColor: '#0a0d18',
                    scale: 2,
                    useCORS: true,
                    logging: false,
                    allowTaint: true
                });

                if (actionsEl) actionsEl.style.display = '';
                this.hideLoading();

                const dataUrl = canvas.toDataURL('image/png');
                const titleStr = fortune.title || '灵签';
                const shareText = `🎋【AI好签 2.0】我求得了【${titleStr}】(${fortune.level || '吉'})\n\n📜 签诗：\n${fortune.poem || ''}\n\n心怀善念，所愿皆安！✨`;

                this.showShareModal(dataUrl, shareText, titleStr);

            } catch (err) {
                console.error('一键生成截图分享异常:', err);
                this.hideLoading();
                
                const text = `🎋【${fortune.title}】(${fortune.level})\n\n📜 签诗：\n${fortune.poem}\n\n心怀善念，所愿皆安！`;
                if (navigator.clipboard) {
                    await navigator.clipboard.writeText(text).catch(() => {});
                }
                this.showToast('签诗已复制，可直接发送好友');
            }
        },

        showShareModal(imgDataUrl, shareText, titleStr) {
            let modal = document.getElementById('share-preview-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'share-preview-modal';
                modal.className = 'share-modal-overlay';
                document.body.appendChild(modal);
            }

            modal.innerHTML = `
                <div class="share-modal-content">
                    <div class="share-modal-header">
                        <h3>✨ 福缘画卷已生成</h3>
                        <span class="share-modal-close" id="share-modal-close">✕</span>
                    </div>
                    <div class="share-modal-body">
                        <p class="share-tip">长按图片可直接保存到相册或发送给好友</p>
                        <div class="share-img-wrap">
                            <img src="${imgDataUrl}" alt="${titleStr}" class="share-rendered-img" />
                        </div>
                    </div>
                    <div class="share-modal-actions">
                        <button class="action-btn download-img-btn" id="modal-download-btn">💾 保存画卷图片</button>
                        <button class="action-btn tg-share-btn" id="modal-tg-share-btn">✈️ 发送到 Telegram (选择好友/群)</button>
                    </div>
                </div>
            `;

            modal.classList.add('active');

            modal.querySelector('#share-modal-close').onclick = () => {
                modal.classList.remove('active');
            };
            modal.onclick = (e) => {
                if (e.target === modal) modal.classList.remove('active');
            };

            // 下载图片
            modal.querySelector('#modal-download-btn').onclick = () => {
                const a = document.createElement('a');
                a.download = `AI好签_${titleStr}_${Date.now()}.png`;
                a.href = imgDataUrl;
                a.click();
                this.showToast('已开始保存画卷图片');
            };

            // 分享到 Telegram (关键需求3修复：优先调用 Telegram 原生选人分享)
            modal.querySelector('#modal-tg-share-btn').onclick = async () => {
                const encodedText = encodeURIComponent(shareText);
                const currentUrl = window.location.href;
                const tgShareUrl = `https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodedText}`;

                // 1. 如果在 Telegram WebApp 内部，调用官方原生 openTelegramLink 打开 t.me/share/url，直达原生联系人/群聊选择器
                if (window.Telegram?.WebApp?.openTelegramLink) {
                    window.Telegram.WebApp.openTelegramLink(tgShareUrl);
                    return;
                }

                // 2. 如果在常规手机浏览器，且支持包含文件的 Web Share API
                if (navigator.share) {
                    try {
                        const res = await fetch(imgDataUrl);
                        const blob = await res.blob();
                        const file = new File([blob], `AI好签_${titleStr}.png`, { type: 'image/png' });
                        await navigator.share({
                            title: `AI好签 · ${titleStr}`,
                            text: shareText,
                            files: [file]
                        });
                        return;
                    } catch (e) {
                        // 降级继续
                    }
                }

                // 3. 通用浏览器打开 Telegram Web 分享链接
                window.open(tgShareUrl, '_blank');
            };
        },

        // Telegram Stars 弹窗
        showStarsModal() {
            const modal = document.getElementById('stars-modal');
            const listEl = document.getElementById('stars-packages-list');
            if (!modal || !listEl) return;

            const packages = AppState.config?.starsPackages || [
                { id: "pro_monthly", name: "PRO 尊享月度会员", stars: 150, type: "pro", days: 30, description: "全签种解锁 + 每日20次求签额度" },
                { id: "points_100", name: "100 功德积分包", stars: 50, type: "points", points: 100, description: "可用于多次请示进阶法门" }
            ];

            listEl.innerHTML = packages.map(pkg => `
                <div class="stars-card" data-id="${pkg.id}">
                    <div class="stars-badge">${pkg.stars} ⭐ Stars</div>
                    <div class="stars-title">${pkg.name}</div>
                    <div class="stars-desc">${pkg.description}</div>
                    <button class="stars-buy-btn" data-id="${pkg.id}">立即请奉 (${pkg.stars} 🌟)</button>
                </div>
            `).join('');

            // 绑定购买事件
            listEl.querySelectorAll('.stars-buy-btn').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const pkgId = btn.dataset.id;
                    await UI.handleBuyStars(pkgId);
                });
            });

            modal.classList.add('active');
        },

        hideStarsModal() {
            const modal = document.getElementById('stars-modal');
            if (modal) modal.classList.remove('active');
        },

        async handleBuyStars(packageId) {
            UI.showLoading('正在开启 Telegram Stars 支付通道...');
            const invRes = await API.createStarsInvoice(packageId);
            UI.hideLoading();

            if (invRes.success && invRes.invoiceLink) {
                // 如果在 Telegram WebApp 内部，直接唤起原生 Stars 支付面板
                if (window.Telegram?.WebApp?.openInvoice) {
                    window.Telegram.WebApp.openInvoice(invRes.invoiceLink, async (status) => {
                        if (status === 'paid') {
                            UI.showToast('🎉 Telegram Stars 支付成功！法缘已充盈！', 3000);
                            await API.getUserProfile();
                            UI.hideStarsModal();
                            UI.hideProInterceptModal();
                        } else if (status === 'cancelled') {
                            UI.showToast('支付已取消');
                        } else {
                            UI.showToast(`支付状态：${status}`);
                        }
                    });
                    return;
                }
                
                // 若在外部浏览器或新标签页
                window.open(invRes.invoiceLink, '_blank');
                UI.showToast('已跳转 Telegram Stars 支付，若未绑定 Bot 将自动模拟体验');
                return;
            }

            // 模拟支付模式（本地或未配置 Bot Token 时无缝自愈）
            const simRes = await API.simulateStarsPay(packageId);
            if (simRes.success) {
                UI.showToast(`🎉 支付成功！${simRes.message}`, 3000);
                await API.getUserProfile();
                UI.hideStarsModal();
                UI.hideProInterceptModal();
                if (window.Sound) window.Sound.playBell();
                if (window.FX) window.FX.flashHolyLight();
            } else {
                UI.showToast('支付通道响应异常，请联系管理员');
            }
        },

        // 管理员控制台
        showAdminModal() {
            const modal = document.getElementById('admin-modal');
            if (!modal) return;
            modal.classList.add('active');

            if (AppState.adminToken) {
                this.showAdminPanel();
            } else {
                this.showAdminAuth();
            }
        },

        hideAdminModal() {
            const modal = document.getElementById('admin-modal');
            if (modal) modal.classList.remove('active');
        },

        showAdminAuth() {
            document.getElementById('admin-auth-view').style.display = 'block';
            document.getElementById('admin-panel-view').style.display = 'none';
        },

        async showAdminPanel() {
            document.getElementById('admin-auth-view').style.display = 'none';
            document.getElementById('admin-panel-view').style.display = 'block';
            await this.loadAdminDashboard();
        },

        async loadAdminDashboard() {
            UI.showLoading('正在加载管理员后台数据...');
            const data = await API.getAdminData();
            UI.hideLoading();

            if (!data.success) {
                UI.showToast('管理口令失效，请重新登录');
                AppState.adminToken = '';
                localStorage.removeItem('ai_chouqian_admin_token');
                this.showAdminAuth();
                return;
            }

            AppState.adminData = data;
            const stats = data.stats;
            document.getElementById('admin-stat-users').textContent = stats.totalUsers || 0;
            document.getElementById('admin-stat-pro').textContent = stats.proUsers || 0;
            document.getElementById('admin-stat-points').textContent = stats.totalPoints || 0;

            this.renderAdminUserTable(data.users);
            this.populateAdminConfigForms(data.config);
        },

        renderAdminUserTable(users) {
            const tbody = document.getElementById('admin-user-table-body');
            if (!tbody) return;
            tbody.innerHTML = '';

            const list = Object.entries(users);
            if (list.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#94a3b8; padding:18px;">暂无用户数据</td></tr>';
                return;
            }

            list.forEach(([uid, u]) => {
                const tr = document.createElement('tr');
                const isPro = !!u.isPro;
                tr.innerHTML = `
                    <td><code>${uid}</code></td>
                    <td>${u.tgUsername ? '@' + u.tgUsername : (u.name || '-')}</td>
                    <td>
                        <select class="admin-role-select" data-uid="${uid}">
                            <option value="user" ${u.role === 'user' ? 'selected' : ''}>普通用户</option>
                            <option value="pro" ${u.role === 'pro' ? 'selected' : ''}>PRO 会员</option>
                            <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>管理员</option>
                        </select>
                    </td>
                    <td>${u.dailyDrawCount || 0} / ${u.maxDailyCount || 3}</td>
                    <td>${u.points || 0}</td>
                    <td>${isPro ? '<span class="status-badge pro">PRO</span>' : '<span class="status-badge free">普通</span>'}</td>
                    <td>
                        <button class="admin-action-btn add-quota" data-uid="${uid}" title="加5次额度">+5次</button>
                        <button class="admin-action-btn add-points" data-uid="${uid}" title="加50功德">+50分</button>
                        <button class="admin-action-btn toggle-pro" data-uid="${uid}">${isPro ? '取消PRO' : '升为PRO'}</button>
                    </td>
                `;

                // 快捷操作
                tr.querySelector('.admin-role-select').onchange = async (e) => {
                    const role = e.target.value;
                    const res = await API.updateAdminUser(uid, { role, isPro: role === 'pro' });
                    if (res.success) UI.showToast(`已更新用户角色为 ${role}`);
                };

                tr.querySelector('.add-quota').onclick = async () => {
                    const newCount = (u.dailyDrawCount || 0) + 5;
                    const res = await API.updateAdminUser(uid, { dailyDrawCount: newCount });
                    if (res.success) {
                        UI.showToast('额度增加成功');
                        UI.loadAdminDashboard();
                    }
                };

                tr.querySelector('.add-points').onclick = async () => {
                    const newPts = (u.points || 0) + 50;
                    const res = await API.updateAdminUser(uid, { points: newPts });
                    if (res.success) {
                        UI.showToast('功德积分增加成功');
                        UI.loadAdminDashboard();
                    }
                };

                tr.querySelector('.toggle-pro').onclick = async () => {
                    const newPro = !isPro;
                    const res = await API.updateAdminUser(uid, { isPro: newPro, role: newPro ? 'pro' : 'user' });
                    if (res.success) {
                        UI.showToast(newPro ? '已升级为 PRO 会员' : '已取消 PRO');
                        UI.loadAdminDashboard();
                    }
                };

                tbody.appendChild(tr);
            });
        },

        populateAdminConfigForms(config) {
            if (!config) return;

            // CMS 文案表单
            const t = config.uiTexts || {};
            const setVal = (id, val) => {
                const el = document.getElementById(id);
                if (el && val !== undefined) el.value = val;
            };

            setVal('cfg-app-title', t.appTitle);
            setVal('cfg-app-subtitle', t.appSubtitle);
            setVal('cfg-draw-btn-text', t.drawButtonText);
            setVal('cfg-bwei-btn-text', t.bweiButtonText);
            setVal('cfg-interpret-btn-text', t.interpretButtonText);
            setVal('cfg-footer-text', t.footerNotice);

            // 规则参数表单
            const s = config.siteConfig || {};
            setVal('cfg-free-daily', s.freeDailyLimit);
            setVal('cfg-pro-daily', s.proDailyLimit);
            setVal('cfg-draw-points', s.pointsPerDraw);
            setVal('cfg-inter-points', s.pointsPerInterpretation);

            // PRO 签种开关
            const f = config.fortuneTypeSettings || {};
            const wc = document.getElementById('cfg-pro-wenchang');
            const cs = document.getElementById('cfg-pro-caishen');
            const ts = document.getElementById('cfg-pro-taisui');
            if (wc) wc.checked = f.wenchang?.isPro ?? true;
            if (cs) cs.checked = f.caishen?.isPro ?? true;
            if (ts) ts.checked = f.taisui?.isPro ?? true;

            // Stars 套餐配置
            const p = config.starsPackages || [];
            const pMonthly = p.find(item => item.id === 'pro_monthly');
            const pPoints = p.find(item => item.id === 'points_100');
            if (pMonthly) {
                setVal('cfg-stars-pro-price', pMonthly.stars);
                setVal('cfg-stars-pro-name', pMonthly.name);
            }
            if (pPoints) {
                setVal('cfg-stars-points-price', pPoints.stars);
                setVal('cfg-stars-points-num', pPoints.points);
            }
        },

        applyConfigToDOM(config) {
            if (!config || !config.uiTexts) return;
            const t = config.uiTexts;
            if (t.appTitle) {
                const titleEl = document.querySelector('.app-title');
                if (titleEl) titleEl.innerHTML = `<span class="orb-icon">🔮</span> ${t.appTitle} <span class="version-tag">2.0</span>`;
            }
            if (t.appSubtitle) {
                const subEl = document.querySelector('.app-subtitle');
                if (subEl) subEl.textContent = t.appSubtitle;
            }
            if (t.drawButtonText) {
                const btn = document.getElementById('draw-btn');
                if (btn) btn.textContent = t.drawButtonText;
            }
            if (t.bweiButtonText) {
                const btn = document.getElementById('throw-bwei-btn');
                if (btn) btn.textContent = t.bweiButtonText;
            }
            if (t.interpretButtonText) {
                const btn = document.getElementById('interpret-btn');
                if (btn) btn.textContent = t.interpretButtonText;
            }
            if (t.footerNotice) {
                const f = document.querySelector('.disclaimer');
                if (f) f.textContent = t.footerNotice;
            }
        }
    };

    function bindEvents() {
        // 视图切换
        const ringBtn = document.getElementById('view-ring-btn');
        const gridBtn = document.getElementById('view-grid-btn');
        if (ringBtn) ringBtn.addEventListener('click', () => UI.switchView('ring'));
        if (gridBtn) gridBtn.addEventListener('click', () => UI.switchView('grid'));

        // 摇签筒抽签
        const drawBtn = document.getElementById('draw-btn');
        if (drawBtn) drawBtn.addEventListener('click', () => UI.performDraw());

        // 需求2修复：诚心掷筊求印证 绑定事件！
        const throwBweiBtn = document.getElementById('throw-bwei-btn');
        if (throwBweiBtn) {
            throwBweiBtn.addEventListener('click', () => {
                UI.performBwei();
            });
        }

        const skipBweiBtn = document.getElementById('skip-bwei-btn');
        if (skipBweiBtn) skipBweiBtn.addEventListener('click', (e) => {
            if (window.Sound) window.Sound.playClick();
            if (window.FX) window.FX.createRipple(e);
            UI.showFortuneResult(AppState.currentFortune, false);
        });

        // 大师解签
        const interpretBtn = document.getElementById('interpret-btn');
        if (interpretBtn) interpretBtn.addEventListener('click', (e) => {
            if (window.FX) window.FX.createRipple(e);
            UI.showInterpretation();
        });

        // 重选/再求一签
        const reshuffleBtn = document.getElementById('reshuffle-btn');
        if (reshuffleBtn) reshuffleBtn.addEventListener('click', (e) => {
            if (window.Sound) window.Sound.playClick();
            if (window.FX) window.FX.createRipple(e);
            UI.reshuffle();
        });

        // 一键生成画卷并分享
        const shareBtn = document.getElementById('share-btn');
        if (shareBtn) shareBtn.addEventListener('click', (e) => {
            if (window.Sound) window.Sound.playClick();
            if (window.FX) {
                window.FX.createRipple(e);
                window.FX.burstGold(e.clientX, e.clientY, 20);
            }
            UI.shareResult();
        });

        const homeBtn = document.getElementById('back-home-btn');
        if (homeBtn) homeBtn.addEventListener('click', (e) => {
            if (window.Sound) window.Sound.playClick();
            if (window.FX) window.FX.createRipple(e);
            UI.goHome();
        });

        const backTypesBtn = document.getElementById('back-types-btn');
        if (backTypesBtn) backTypesBtn.addEventListener('click', (e) => {
            if (window.Sound) window.Sound.playClick();
            if (window.FX) window.FX.createRipple(e);
            UI.goHome();
        });

        // 灵音音效开关按钮
        const soundToggleBtn = document.getElementById('sound-toggle-btn');
        if (soundToggleBtn) {
            soundToggleBtn.addEventListener('click', (e) => {
                if (window.Sound) {
                    const isMuted = window.Sound.toggleMute();
                    soundToggleBtn.textContent = isMuted ? '🔇 静音' : '🔊 灵音';
                    soundToggleBtn.classList.toggle('muted', isMuted);
                    if (!isMuted) window.Sound.playClick();
                }
                if (window.FX) window.FX.createRipple(e);
            });
        }

        // 充值 Stars 按钮
        const rechargeBtn = document.getElementById('recharge-stars-btn');
        if (rechargeBtn) rechargeBtn.addEventListener('click', () => UI.showStarsModal());
        const closeStarsBtn = document.getElementById('stars-modal-close');
        if (closeStarsBtn) closeStarsBtn.addEventListener('click', () => UI.hideStarsModal());

        // PRO 拦截弹窗按钮
        const proCloseBtn = document.getElementById('pro-modal-close');
        if (proCloseBtn) proCloseBtn.addEventListener('click', () => UI.hideProInterceptModal());

        const proUsePointsBtn = document.getElementById('pro-use-points-btn');
        if (proUsePointsBtn) {
            proUsePointsBtn.addEventListener('click', () => {
                UI.hideProInterceptModal();
                if (AppState.pendingProType) {
                    UI.selectFortuneType(AppState.pendingProType.id, AppState.pendingProType.name, true);
                }
            });
        }

        const proUpgradeBtn = document.getElementById('pro-upgrade-btn');
        if (proUpgradeBtn) {
            proUpgradeBtn.addEventListener('click', () => {
                UI.hideProInterceptModal();
                UI.showStarsModal();
            });
        }

        // 管理员悬浮球与后台事件
        const adminFloatBtn = document.getElementById('admin-float-btn');
        if (adminFloatBtn) adminFloatBtn.addEventListener('click', () => UI.showAdminModal());
        const adminCloseBtn = document.getElementById('admin-modal-close');
        if (adminCloseBtn) adminCloseBtn.addEventListener('click', () => UI.hideAdminModal());

        // 管理员登录
        const adminLoginBtn = document.getElementById('admin-login-btn');
        if (adminLoginBtn) {
            adminLoginBtn.addEventListener('click', async () => {
                const pwdInput = document.getElementById('admin-password-input');
                const pwd = pwdInput ? pwdInput.value.trim() : '';
                if (!pwd) {
                    UI.showToast('请输入管理密码');
                    return;
                }
                const res = await API.adminLogin(pwd);
                if (res.success && res.token) {
                    AppState.adminToken = res.token;
                    localStorage.setItem('ai_chouqian_admin_token', res.token);
                    UI.showToast('管理员验证成功');
                    UI.showAdminPanel();
                } else {
                    UI.showToast('管理密码错误');
                }
            });
        }

        const adminLogoutBtn = document.getElementById('admin-logout-btn');
        if (adminLogoutBtn) {
            adminLogoutBtn.addEventListener('click', () => {
                AppState.adminToken = '';
                localStorage.removeItem('ai_chouqian_admin_token');
                UI.showToast('已安全登出');
                UI.showAdminAuth();
            });
        }

        // 后台 Tabs 切换
        document.querySelectorAll('.admin-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.admin-tab-pane').forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                const targetId = `tab-${btn.dataset.tab}`;
                const pane = document.getElementById(targetId);
                if (pane) pane.classList.add('active');
            });
        });

        // 后台用户搜索过滤
        const userSearchInput = document.getElementById('admin-user-search');
        if (userSearchInput) {
            userSearchInput.addEventListener('input', (e) => {
                const keyword = e.target.value.toLowerCase();
                const rows = document.querySelectorAll('#admin-user-table-body tr');
                rows.forEach(r => {
                    const text = r.textContent.toLowerCase();
                    r.style.display = text.includes(keyword) ? '' : 'none';
                });
            });
        }

        // 保存 CMS 文案
        const saveTextsBtn = document.getElementById('admin-save-texts-btn');
        if (saveTextsBtn) {
            saveTextsBtn.addEventListener('click', async () => {
                const newTexts = {
                    appTitle: document.getElementById('cfg-app-title')?.value || '',
                    appSubtitle: document.getElementById('cfg-app-subtitle')?.value || '',
                    drawButtonText: document.getElementById('cfg-draw-btn-text')?.value || '',
                    bweiButtonText: document.getElementById('cfg-bwei-btn-text')?.value || '',
                    interpretButtonText: document.getElementById('cfg-interpret-btn-text')?.value || '',
                    footerNotice: document.getElementById('cfg-footer-text')?.value || ''
                };
                const res = await API.updateAdminConfig({ uiTexts: newTexts });
                if (res.success) {
                    UI.showToast('✅ CMS 文案已更新生效');
                    AppState.config = res.config;
                    UI.applyConfigToDOM(res.config);
                } else {
                    UI.showToast('保存失败: ' + res.error);
                }
            });
        }

        // 保存规则与 PRO 签种
        const saveRulesBtn = document.getElementById('admin-save-rules-btn');
        if (saveRulesBtn) {
            saveRulesBtn.addEventListener('click', async () => {
                const newSiteConfig = {
                    freeDailyLimit: parseInt(document.getElementById('cfg-free-daily')?.value) || 3,
                    proDailyLimit: parseInt(document.getElementById('cfg-pro-daily')?.value) || 20,
                    pointsPerDraw: parseInt(document.getElementById('cfg-draw-points')?.value) || 10,
                    pointsPerInterpretation: parseInt(document.getElementById('cfg-inter-points')?.value) || 10
                };
                const newSettings = {
                    wenchang: { isPro: document.getElementById('cfg-pro-wenchang')?.checked ?? true },
                    caishen: { isPro: document.getElementById('cfg-pro-caishen')?.checked ?? true },
                    taisui: { isPro: document.getElementById('cfg-pro-taisui')?.checked ?? true }
                };
                const res = await API.updateAdminConfig({ siteConfig: newSiteConfig, fortuneTypeSettings: newSettings });
                if (res.success) {
                    UI.showToast('✅ 规则与签种权限已更新');
                    AppState.config = res.config;
                    // 刷新签种展示
                    const freshTypes = await API.getFortuneTypes();
                    AppState.fortuneTypes = freshTypes;
                    UI.renderCircleOrbit(freshTypes);
                    UI.renderGrid(freshTypes);
                } else {
                    UI.showToast('保存失败: ' + res.error);
                }
            });
        }

        // 保存 Stars 套餐
        const saveStarsBtn = document.getElementById('admin-save-stars-btn');
        if (saveStarsBtn) {
            saveStarsBtn.addEventListener('click', async () => {
                const newPackages = [
                    {
                        id: "pro_monthly",
                        name: document.getElementById('cfg-stars-pro-name')?.value || "PRO 尊享月度会员",
                        stars: parseInt(document.getElementById('cfg-stars-pro-price')?.value) || 150,
                        type: "pro",
                        days: 30,
                        description: "全签种解锁 + 每日20次求签额度"
                    },
                    {
                        id: "points_100",
                        name: `${document.getElementById('cfg-stars-points-num')?.value || 100} 功德积分包`,
                        stars: parseInt(document.getElementById('cfg-stars-points-price')?.value) || 50,
                        type: "points",
                        points: parseInt(document.getElementById('cfg-stars-points-num')?.value) || 100,
                        description: "可用于多次请示进阶法门"
                    }
                ];
                const res = await API.updateAdminConfig({ starsPackages: newPackages });
                if (res.success) {
                    UI.showToast('✅ Stars 套餐配置已更新生效');
                    AppState.config = res.config;
                } else {
                    UI.showToast('保存失败: ' + res.error);
                }
            });
        }

        window.addEventListener('resize', () => {
            if (AppState.fortuneTypes.length > 0) {
                UI.renderCircleOrbit(AppState.fortuneTypes);
            }
        });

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
        bindEvents();

        // 1. 加载系统配置
        const config = await API.getConfig();
        if (config) {
            UI.applyConfigToDOM(config);
        }

        // 2. 加载用户信息与额度
        await API.getUserProfile();

        // 3. 加载签种并渲染星轨与网格
        const types = await API.getFortuneTypes();
        AppState.fortuneTypes = types;
        UI.renderCircleOrbit(types);
        UI.renderGrid(types);

        try {
            const savedView = localStorage.getItem('ai_chouqian_view_pref');
            if (savedView === 'grid') {
                UI.switchView('grid');
            }
        } catch (e) {}
    }

    document.addEventListener('DOMContentLoaded', init);
})();
