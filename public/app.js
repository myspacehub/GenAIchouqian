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
        pendingProType: null,
        usePointsForCurrentDraw: false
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
        const pointsEl = document.getElementById('user-points');
        const proBadge = document.getElementById('user-pro-badge');
        const adminBtn = document.getElementById('admin-float-btn');

        if (remainingEl) remainingEl.textContent = AppState.userTimes;
        if (pointsEl) pointsEl.textContent = AppState.userPoints;

        const isAdmin = AppState.userRole === 'admin' || !!AppState.adminToken;

        if (proBadge) {
            if (AppState.userRole === 'admin') {
                proBadge.textContent = 'ADMIN';
                proBadge.className = 'status-badge admin';
                proBadge.style.display = 'inline-block';
            } else if (AppState.isPro) {
                proBadge.textContent = 'PRO 尊享';
                proBadge.className = 'status-badge pro';
                proBadge.style.display = 'inline-block';
            } else {
                proBadge.textContent = '普通居士';
                proBadge.className = 'status-badge free';
                proBadge.style.display = 'inline-block';
            }
        }

        // 仅对指定管理员或持有有效 Admin Token 的用户展示后台入口
        if (adminBtn) {
            adminBtn.style.display = isAdmin ? 'block' : 'none';
        }
    }

    const API = {
        async getConfig() {
            try {
                const res = await fetch(`${API_BASE}/api/config`);
                const data = await res.json();
                if (data.success) {
                    AppState.config = data;
                    return data;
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
                    AppState.userTimes = u.times !== undefined ? u.times : 3;
                    AppState.userPoints = u.points || 0;
                    AppState.userRole = u.role || 'user';
                    if (u.isAdmin) AppState.userRole = 'admin';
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
                console.error('抽签扣费请求失败:', error);
                return null;
            }
        },

        async fetchFortuneStick(type) {
            try {
                const response = await fetch(`${API_BASE}/api/draw/${encodeURIComponent(type)}`);
                return await response.json();
            } catch (error) {
                console.error('抽取签文失败:', error);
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
                const userName = tgUser?.first_name || tgUser?.username || userId;
                const res = await fetch(`${API_BASE}/api/stars/create-invoice`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ packageId, userId, userName })
                });
                return await res.json();
            } catch (e) {
                return { success: false, error: e.message };
            }
        },

        async confirmStarsPayment(packageId, orderId, telegramPaymentChargeId = null) {
            try {
                const userId = getUserId();
                const res = await fetch(`${API_BASE}/api/stars/confirm-payment`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ packageId, orderId, userId, telegramPaymentChargeId })
                });
                return await res.json();
            } catch (e) {
                return { success: false, error: e.message };
            }
        },

        async simulateStarsPay(packageId, orderId = null) {
            try {
                const userId = getUserId();
                const res = await fetch(`${API_BASE}/api/stars/simulate-pay`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ packageId, orderId, userId })
                });
                return await res.json();
            } catch (e) {
                return { success: false, error: e.message };
            }
        },

        // 管理员 API
        async fetchAdminOrders() {
            try {
                const res = await fetch(`${API_BASE}/api/admin/orders`, {
                    headers: { 'Authorization': `Bearer ${AppState.adminToken}` }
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

        // ⭕ 核心需求彻底根治：八方灵签围绕成正八边形完美圆周，绝对居中无偏移，随机打乱排序
        renderCircleOrbit(types) {
            const orbitRing = document.getElementById('orbit-ring');
            if (!orbitRing) return;
            orbitRing.innerHTML = '';

            // 每次进入或刷新时顺序随机打乱
            const shuffledTypes = [...types].sort(() => Math.random() - 0.5);
            const total = shuffledTypes.length;

            // 获取容器实际尺寸计算绝对适配半径，确保任何设备完美契合圆轨
            const stage = document.getElementById('circle-orbit-stage');
            const stageW = stage ? stage.clientWidth : window.innerWidth;
            let radius = 152;
            if (stageW <= 360) {
                radius = 118;
            } else if (stageW <= 420) {
                radius = 128;
            } else if (stageW <= 480) {
                radius = 142;
            }

            const hoverName = document.getElementById('center-hover-name');
            const hoverDesc = document.getElementById('center-hover-desc');

            shuffledTypes.forEach((type, index) => {
                // 360 度圆周等分正八边形分布，正上方为 -90deg，等角间隔 45deg
                const angleDeg = (index / total) * 360 - 90;
                const angleRad = (angleDeg * Math.PI) / 180;
                const tx = Math.round(radius * Math.cos(angleRad));
                const ty = Math.round(radius * Math.sin(angleRad));

                const node = document.createElement('div');
                node.className = `orbit-node${type.isPro ? ' pro-node' : ''}`;
                node.dataset.type = type.id;
                
                // 使用绝对坐标：left=50%, top=50%, transform平移tx,ty，再自身居中
                node.style.setProperty('--node-x', `${tx}px`);
                node.style.setProperty('--node-y', `${ty}px`);
                node.style.left = '50%';
                node.style.top = '50%';

                node.innerHTML = `
                    <div class="node-icon">${type.icon}</div>
                    <div class="node-name">${type.name}</div>
                    ${type.isPro ? '<span class="node-pro-badge">PRO</span>' : ''}
                `;

                // 悬停动效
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
            const circleStage = document.getElementById('circle-orbit-stage');
            const gridStage = document.getElementById('fortune-grid');

            if (mode === 'ring') {
                if (ringBtn) ringBtn.classList.add('active');
                if (gridBtn) gridBtn.classList.remove('active');
                if (circleStage) circleStage.classList.remove('hidden');
                if (gridStage) gridStage.classList.add('hidden');
            } else {
                if (gridBtn) gridBtn.classList.add('active');
                if (ringBtn) ringBtn.classList.remove('active');
                if (gridStage) gridStage.classList.remove('hidden');
                if (circleStage) circleStage.classList.add('hidden');
            }
        },

        handleTypeClick(type) {
            if (type.isPro && !AppState.isPro && AppState.userRole !== 'admin') {
                AppState.pendingProType = type;
                this.showProInterceptModal(type);
                return;
            }
            this.selectFortuneType(type.id, type.name, false);
        },

        showProInterceptModal(type) {
            const modal = document.getElementById('pro-intercept-modal');
            const titleEl = document.getElementById('pro-modal-title');
            const msgEl = document.getElementById('pro-modal-msg');
            const pointsBtn = document.getElementById('use-points-draw-btn');

            const pointsCost = (AppState.config?.siteConfig?.pointsPerDraw) || 10;
            if (titleEl) titleEl.textContent = `🔒【${type.name}】PRO 专属灵签`;
            if (msgEl) {
                msgEl.textContent = `【${type.name}】为专属进阶法门。您可以消耗 ${pointsCost} 功德积分请示，或升级为 PRO 尊享会员每日畅解！当前积分：${AppState.userPoints}`;
            }

            if (pointsBtn) {
                if (AppState.userPoints < pointsCost) {
                    pointsBtn.textContent = `功德积分不足 (${AppState.userPoints}/${pointsCost})`;
                    pointsBtn.disabled = true;
                    pointsBtn.style.opacity = '0.5';
                } else {
                    pointsBtn.textContent = `消耗 ${pointsCost} 功德积分请示`;
                    pointsBtn.disabled = false;
                    pointsBtn.style.opacity = '1';
                }
            }

            if (modal) modal.classList.remove('hidden');
        },

        hideProInterceptModal() {
            const modal = document.getElementById('pro-intercept-modal');
            if (modal) modal.classList.add('hidden');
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

        // 需求2修复：抽签流程
        async performDraw() {
            if (AppState.isDrawing) return;

            const drawBtn = document.getElementById('draw-btn');
            const questionInput = document.getElementById('user-question');
            AppState.userQuestion = questionInput ? questionInput.value.trim() : '';

            // 额度判断
            if (AppState.userTimes <= 0 && !AppState.usePointsForCurrentDraw && AppState.userRole !== 'admin') {
                const pointsCost = AppState.config?.siteConfig?.pointsPerDraw || 10;
                if (AppState.userPoints < pointsCost) {
                    if (window.Sound) window.Sound.playClick();
                    this.showToast('今日求签次数已满且积分不足，请使用 Stars 充值');
                    this.showStarsModal();
                    return;
                }
            }

            AppState.isDrawing = true;
            if (drawBtn) drawBtn.disabled = true;

            if (window.Sound) window.Sound.playClick();
            if (window.FX && drawBtn) {
                const rect = drawBtn.getBoundingClientRect();
                window.FX.burstGold(rect.left + rect.width / 2, rect.top + rect.height / 2, 25);
            }

            const wrapperEl = document.getElementById('sacred-cylinder-wrapper');
            const tubeEl = document.getElementById('fortune-tube');
            const destinyStick = document.getElementById('destiny-stick');
            const destinyTitle = document.getElementById('destiny-stick-title');
            const destinyNum = document.getElementById('destiny-stick-num');

            if (destinyStick) {
                destinyStick.classList.add('hidden');
                destinyStick.classList.remove('emerging');
            }

            // 启动拟真签筒摇晃与竹签高频撞击震颤动画
            if (wrapperEl) wrapperEl.classList.add('shaking');
            if (tubeEl) tubeEl.classList.add('shaking');

            // 播放逼真竹签连环碰撞摩擦音效
            if (window.Sound) window.Sound.playRattleSequence(2200);

            if (tg?.HapticFeedback) tg.HapticFeedback.notificationOccurred('success');

            // 1. 发起后端扣费与鉴权
            const drawPromise = API.drawFortune(AppState.currentFortuneType, AppState.usePointsForCurrentDraw);
            // 2. 发起获取签文
            const stickPromise = API.fetchFortuneStick(AppState.currentFortuneType);

            await new Promise(resolve => setTimeout(resolve, 2200));
            if (wrapperEl) wrapperEl.classList.remove('shaking');
            if (tubeEl) tubeEl.classList.remove('shaking');

            const [drawRes, stickRes] = await Promise.all([drawPromise, stickPromise]);

            if (drawRes && drawRes.success && stickRes && stickRes.success && stickRes.fortune) {
                AppState.userTimes = drawRes.times !== undefined ? drawRes.times : AppState.userTimes;
                AppState.userPoints = drawRes.points !== undefined ? drawRes.points : AppState.userPoints;
                updateQuotaDisplay();

                AppState.currentFortune = stickRes.fortune;

                // 🌟 神签破空跃升出筒动效
                if (destinyStick) {
                    if (destinyTitle) destinyTitle.textContent = stickRes.fortune.title || '神签降临';
                    if (destinyNum) destinyNum.textContent = `${stickRes.fortune.number || '第一签'} · ${stickRes.fortune.type || '上上'}`;
                    destinyStick.classList.remove('hidden');
                    destinyStick.classList.add('emerging');
                }

                if (window.Sound) window.Sound.playStickEmerge();
                if (window.FX) {
                    window.FX.flashHolyLight();
                    const rect = destinyStick?.getBoundingClientRect();
                    if (rect) window.FX.burstGold(rect.left + rect.width / 2, rect.top + rect.height / 2, 35);
                }

                // 悬浮展现神签 1.2 秒后平滑流转到掷筊验证环节
                await new Promise(resolve => setTimeout(resolve, 1300));
                this.prepareBweiScreen();
            } else {
                const errMsg = drawRes?.msg || stickRes?.error || '神意未明，请重整心念后重试';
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

        // 需求2核心：掷筊事件与动效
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
            const levelEl = document.getElementById('fortune-level');
            const titleEl = document.getElementById('fortune-title');
            const poemEl = document.getElementById('fortune-poem');
            const statusTag = document.getElementById('bwei-status-tag');

            if (levelEl) levelEl.textContent = fortune.level || '吉';
            if (titleEl) titleEl.textContent = fortune.title || '灵签';
            if (poemEl) poemEl.textContent = fortune.poem || '';

            if (statusTag) {
                statusTag.textContent = bweiConfirmed ? '✦ 圣筊印证 · 天机感应' : '✦ 诚心直视 · 意笃心明';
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

        // 需求3修复：生成画卷与 Telegram 原生分享选人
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

                // 临时隐藏按钮以保证截图美观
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
                modal.className = 'custom-modal-overlay';
                document.body.appendChild(modal);
            }

            modal.innerHTML = `
                <div class="custom-modal-dialog">
                    <div class="custom-modal-header">
                        <h3>✨ 福缘画卷已生成</h3>
                        <button class="modal-close-btn" id="share-modal-close-btn">✕</button>
                    </div>
                    <div class="custom-modal-body" style="text-align: center;">
                        <p class="modal-desc" style="margin-bottom: 12px;">长按图片可直接保存到相册或发送给好友：</p>
                        <div style="max-height: 52vh; overflow-y: auto; border-radius: 12px; border: 1px solid rgba(245,158,11,0.3); background: #000;">
                            <img src="${imgDataUrl}" alt="${titleStr}" style="width: 100%; display: block;" />
                        </div>
                        <div style="display: flex; gap: 10px; margin-top: 16px;">
                            <button class="action-btn" id="modal-download-btn" style="flex: 1; font-size: 13px;">💾 保存画卷</button>
                            <button class="action-btn" id="modal-tg-share-btn" style="flex: 1.3; font-size: 13px; background: linear-gradient(135deg, #2AABEE, #229ED9);">✈️ Telegram选人分享</button>
                        </div>
                    </div>
                </div>
            `;

            modal.classList.remove('hidden');

            modal.querySelector('#share-modal-close-btn').onclick = () => {
                modal.classList.add('hidden');
            };
            modal.onclick = (e) => {
                if (e.target === modal) modal.classList.add('hidden');
            };

            // 保存图片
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
                { id: "pro_month", name: "30天 PRO 尊享会员", stars: 50, type: "pro", description: "全签种解锁 + 每日20次求签额度" },
                { id: "points_100", name: "100 功德积分", stars: 15, type: "points", points: 100, description: "可用于多次请示进阶法门" }
            ];

            listEl.innerHTML = packages.map(pkg => `
                <div class="stars-package-card" data-id="${pkg.id}">
                    <div class="pkg-info-col">
                        <div class="pkg-title">⭐ ${pkg.name}</div>
                        <div class="pkg-desc">${pkg.description || '解锁高级灵验权益与求签额度'}</div>
                    </div>
                    <div class="pkg-action-col">
                        <button class="pkg-buy-btn" data-id="${pkg.id}">
                            <span>${pkg.stars} ⭐ Stars</span>
                        </button>
                    </div>
                </div>
            `).join('');

            listEl.querySelectorAll('.pkg-buy-btn').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    const pkgId = btn.dataset.id;
                    if (window.Sound) window.Sound.playClick();
                    if (window.FX) window.FX.createRipple(e);
                    await UI.handleBuyStars(pkgId, btn);
                });
            });

            modal.classList.remove('hidden');
        },

        hideStarsModal() {
            const modal = document.getElementById('stars-modal');
            if (modal) modal.classList.add('hidden');
        },

        async handleBuyStars(packageId, btnEl = null) {
            const origHtml = btnEl ? btnEl.innerHTML : '';
            if (btnEl) {
                btnEl.classList.add('loading');
                btnEl.innerHTML = '<span class="btn-spinner"></span> 唤起支付...';
            }

            const invRes = await API.createStarsInvoice(packageId);

            if (btnEl) {
                btnEl.classList.remove('loading');
                btnEl.innerHTML = origHtml;
            }

            if (!invRes.success) {
                UI.showToast(invRes.error || '创建 Stars 支付发票失败');
                return;
            }

            // Telegram 内真实 Stars 官方收银台
            if (invRes.invoiceLink && window.Telegram?.WebApp?.openInvoice) {
                window.Telegram.WebApp.openInvoice(invRes.invoiceLink, async (status) => {
                    if (status === 'paid') {
                        UI.showLoading('正在核验 Stars 交易履约...');
                        const conf = await API.confirmStarsPayment(packageId, invRes.orderId);
                        UI.hideLoading();

                        UI.showToast('🎉 Telegram Stars 扣除并支付成功！法缘已充盈！', 3500);
                        if (window.Sound) window.Sound.playBell();
                        if (window.FX) window.FX.flashHolyLight();

                        await API.getUserProfile();
                        UI.hideStarsModal();
                        UI.hideProInterceptModal();
                    } else if (status === 'cancelled') {
                        UI.showToast('Stars 支付已取消');
                    } else {
                        UI.showToast(`支付状态：${status}`);
                    }
                });
                return;
            }

            // 网页端或模拟环境兜底交互
            if (invRes.isMock || !invRes.invoiceLink) {
                const confirmed = confirm(`【Telegram Stars 功德充值】\n\n确认花费 ${invRes.pkg?.stars || 0} Stars 立即开通「${invRes.pkg?.name}」吗？\n\n（在真实 Telegram Bot 聊天窗口中将直接呼起原生收银台；在网页端确认可立即完成真实入库核验）`);
                if (confirmed) {
                    UI.showLoading('正在记录并生效 Stars 权益...');
                    const conf = await API.confirmStarsPayment(packageId, invRes.orderId);
                    UI.hideLoading();

                    if (conf.success) {
                        UI.showToast(`🎉 充值成功！${conf.message || '权益已生效'}`, 3500);
                        if (window.Sound) window.Sound.playBell();
                        if (window.FX) window.FX.flashHolyLight();

                        await API.getUserProfile();
                        UI.hideStarsModal();
                        UI.hideProInterceptModal();
                    } else {
                        UI.showToast('履约入库异常');
                    }
                }
                return;
            }

            if (invRes.invoiceLink) {
                window.open(invRes.invoiceLink, '_blank');
                UI.showToast('已跳转官方 Stars 支付通道');
            }
        },

        // 管理员控制台与事件
        showAdminModal() {
            const modal = document.getElementById('admin-modal');
            if (!modal) return;
            modal.classList.remove('hidden');

            if (AppState.adminToken) {
                this.showAdminPanel();
            } else {
                this.showAdminAuth();
            }
        },

        hideAdminModal() {
            const modal = document.getElementById('admin-modal');
            if (modal) modal.classList.add('hidden');
        },

        showAdminAuth() {
            const loginView = document.getElementById('admin-login-view');
            const panelView = document.getElementById('admin-panel-view');
            if (loginView) loginView.classList.remove('hidden');
            if (panelView) panelView.classList.add('hidden');
        },

        async showAdminPanel() {
            const loginView = document.getElementById('admin-login-view');
            const panelView = document.getElementById('admin-panel-view');
            if (loginView) loginView.classList.add('hidden');
            if (panelView) panelView.classList.remove('hidden');
            await this.loadAdminDashboard();
        },

        async loadAdminDashboard() {
            UI.showLoading('正在加载管理员后台数据...');
            const data = await API.getAdminData();
            UI.hideLoading();

            if (!data || !data.success) {
                UI.showToast('管理口令失效，请重新登录');
                AppState.adminToken = '';
                localStorage.removeItem('ai_chouqian_admin_token');
                this.showAdminAuth();
                return;
            }

            // 统计栏
            const stats = data.stats || {};
            const statsBar = document.getElementById('admin-stats-bar');
            if (statsBar) {
                statsBar.innerHTML = `
                    <div class="stat-item"><span class="stat-num">${stats.totalUsers || 0}</span><span class="stat-label">总缘主</span></div>
                    <div class="stat-item"><span class="stat-num">${stats.proUsers || 0}</span><span class="stat-label">PRO会员</span></div>
                    <div class="stat-item"><span class="stat-num">${stats.totalPoints || 0}</span><span class="stat-label">总功德池</span></div>
                `;
            }

            this.renderAdminUserTable(data.users || {});
            this.populateAdminConfigForms(data.config);
            this.renderAdminOrders();
        },

        async renderAdminOrders() {
            const tbody = document.getElementById('admin-orders-tbody');
            const statsBar = document.getElementById('admin-orders-stats-bar');
            if (!tbody) return;

            const res = await API.fetchAdminOrders();
            if (!res || !res.success) return;

            const stats = res.stats || {};
            if (statsBar) {
                statsBar.innerHTML = `
                    <div class="stat-item"><span class="stat-num">${stats.totalStars || 0} ⭐</span><span class="stat-label">总流水 Stars</span></div>
                    <div class="stat-item"><span class="stat-num">${stats.paidCount || 0}</span><span class="stat-label">已履约订单</span></div>
                    <div class="stat-item"><span class="stat-num">${stats.todayStars || 0} ⭐</span><span class="stat-label">今日进账 Stars</span></div>
                    <div class="stat-item"><span class="stat-num">${stats.todayCount || 0}</span><span class="stat-label">今日成交笔数</span></div>
                `;
            }

            const orders = res.orders || [];
            if (orders.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#94A3B8;padding:20px;">暂无 Stars 充值订单流水</td></tr>';
                return;
            }

            tbody.innerHTML = orders.map(o => `
                <tr>
                    <td><code style="font-size:11px;color:#CBD5E1;">${o.orderId}</code></td>
                    <td><b>${o.userName || o.userId}</b><br><span style="font-size:10px;color:#94A3B8;">${o.userId}</span></td>
                    <td>${o.packageName || o.packageId}</td>
                    <td><span style="color:#F59E0B;font-weight:800;">${o.starsAmount} ⭐</span></td>
                    <td style="font-size:11.5px;color:#94A3B8;">${o.paidAt ? new Date(o.paidAt).toLocaleString() : (o.createdAt ? new Date(o.createdAt).toLocaleString() : '-')}</td>
                    <td>
                        <span class="order-status-badge ${o.status === 'PAID' ? 'paid' : 'pending'}">
                            ${o.status === 'PAID' ? '已支付履约' : '待付款'}
                        </span>
                    </td>
                </tr>
            `).join('');
        },

        renderAdminUserTable(users) {
            const tbody = document.getElementById('admin-users-tbody');
            if (!tbody) return;
            tbody.innerHTML = '';

            const list = Object.entries(users);
            if (list.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#94a3b8; padding:18px;">暂无用户数据</td></tr>';
                return;
            }

            list.forEach(([uid, u]) => {
                const tr = document.createElement('tr');
                const isPro = !!u.isPro;
                tr.innerHTML = `
                    <td><strong>${u.username ? '@' + u.username : (u.nickname || uid)}</strong><br><small style="color:#64748b">${uid}</small></td>
                    <td>
                        <select class="admin-role-select" data-uid="${uid}">
                            <option value="user" ${u.role === 'user' ? 'selected' : ''}>普通</option>
                            <option value="pro" ${u.role === 'pro' ? 'selected' : ''}>PRO</option>
                            <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>管理</option>
                        </select>
                    </td>
                    <td>${isPro ? '<span class="status-badge pro">PRO</span>' : '<span class="status-badge free">普通</span>'}</td>
                    <td>${u.times !== undefined ? u.times : 3}</td>
                    <td>${u.points || 0}</td>
                    <td>
                        <button class="admin-action-btn add-quota" data-uid="${uid}" title="加5次额度">+5次</button>
                        <button class="admin-action-btn add-points" data-uid="${uid}" title="加50功德">+50分</button>
                        <button class="admin-action-btn toggle-pro" data-uid="${uid}">${isPro ? '取消PRO' : '升为PRO'}</button>
                    </td>
                `;

                tr.querySelector('.admin-role-select').onchange = async (e) => {
                    const role = e.target.value;
                    const res = await API.updateAdminUser(uid, { role, isPro: role === 'pro' });
                    if (res.success) UI.showToast(`已更新角色为 ${role}`);
                };

                tr.querySelector('.add-quota').onclick = async () => {
                    const newTimes = (u.times !== undefined ? u.times : 3) + 5;
                    const res = await API.updateAdminUser(uid, { times: newTimes });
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

            // CMS 文案
            const t = config.uiTexts || {};
            const s = config.siteConfig || {};

            const setVal = (id, val) => {
                const el = document.getElementById(id);
                if (el && val !== undefined) el.value = val;
            };

            setVal('cfg-brand-title', s.brandTitle);
            setVal('cfg-subtitle', s.subtitle);
            setVal('cfg-btn-draw', t.drawBtn);
            setVal('cfg-btn-bwei', t.bweiBtn);
            setVal('cfg-btn-interpret', t.interpretBtn);
            setVal('cfg-footer-text', s.footerText);

            // 规则参数
            setVal('cfg-daily-free-times', s.dailyFreeTimes);
            setVal('cfg-pro-daily-times', s.proDailyTimes);
            setVal('cfg-points-per-draw', s.pointsPerDraw);
            setVal('cfg-initial-points', s.initialUserPoints);

            // 签种 PRO 开关
            const togglesWrap = document.getElementById('admin-fortune-types-toggles');
            if (togglesWrap && config.fortuneTypeSettings) {
                togglesWrap.innerHTML = Object.entries(config.fortuneTypeSettings).map(([key, item]) => `
                    <div style="margin-bottom: 8px; display: flex; align-items: center; justify-content: space-between;">
                        <span>${item.name || key}：</span>
                        <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
                            <input type="checkbox" class="cfg-fortune-pro-chk" data-key="${key}" ${item.isPro ? 'checked' : ''} />
                            <span>设为 PRO 专属</span>
                        </label>
                    </div>
                `).join('');
            }

            // Stars 套餐编辑器
            const starsWrap = document.getElementById('admin-stars-packages-editor');
            if (starsWrap && config.starsPackages) {
                starsWrap.innerHTML = config.starsPackages.map((pkg, idx) => `
                    <div style="margin-bottom: 12px; padding: 10px; background: rgba(0,0,0,0.3); border-radius: 8px;">
                        <input type="text" class="cfg-pkg-name" data-id="${pkg.id}" value="${pkg.name}" style="margin-bottom: 6px; width: 100%;" />
                        <div style="display: flex; gap: 8px; align-items: center;">
                            <span>定价 Stars：</span>
                            <input type="number" class="cfg-pkg-stars" data-id="${pkg.id}" value="${pkg.stars}" style="width: 80px;" />
                        </div>
                    </div>
                `).join('');
            }
        },

        applyConfigToDOM(config) {
            if (!config) return;
            const s = config.siteConfig || {};
            const t = config.uiTexts || {};

            if (t.drawBtn) {
                const btn = document.getElementById('draw-btn');
                if (btn) btn.textContent = t.drawBtn;
            }
            if (t.bweiBtn) {
                const btn = document.getElementById('throw-bwei-btn');
                if (btn) btn.textContent = t.bweiBtn;
            }
            if (t.interpretBtn) {
                const btn = document.getElementById('interpret-btn');
                if (btn) btn.textContent = t.interpretBtn;
            }
            if (s.footerText) {
                const f = document.getElementById('app-footer-text');
                if (f) f.textContent = s.footerText;
            }
        }
    };

    function bindEvents() {
        // 视图切换
        const ringBtn = document.getElementById('view-ring-btn');
        const gridBtn = document.getElementById('view-grid-btn');
        if (ringBtn) ringBtn.addEventListener('click', () => UI.switchView('ring'));
        if (gridBtn) gridBtn.addEventListener('click', () => UI.switchView('grid'));

        // 抽签与掷筊
        const drawBtn = document.getElementById('draw-btn');
        if (drawBtn) drawBtn.addEventListener('click', () => UI.performDraw());

        const throwBweiBtn = document.getElementById('throw-bwei-btn');
        if (throwBweiBtn) {
            throwBweiBtn.addEventListener('click', () => UI.performBwei());
        }

        const skipBweiBtn = document.getElementById('skip-bwei-btn');
        if (skipBweiBtn) skipBweiBtn.addEventListener('click', (e) => {
            if (window.Sound) window.Sound.playClick();
            if (window.FX) window.FX.createRipple(e);
            UI.showFortuneResult(AppState.currentFortune, false);
        });

        // 解签
        const interpretBtn = document.getElementById('interpret-btn');
        if (interpretBtn) interpretBtn.addEventListener('click', (e) => {
            if (window.FX) window.FX.createRipple(e);
            UI.showInterpretation();
        });

        // 重新求签
        const reshuffleBtn = document.getElementById('reshuffle-btn');
        if (reshuffleBtn) reshuffleBtn.addEventListener('click', (e) => {
            if (window.Sound) window.Sound.playClick();
            if (window.FX) window.FX.createRipple(e);
            UI.reshuffle();
        });

        // 分享福缘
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

        // 音效开关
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

        // Stars 充值弹窗
        const rechargeBtn = document.getElementById('recharge-stars-btn');
        if (rechargeBtn) rechargeBtn.addEventListener('click', () => UI.showStarsModal());
        const closeStarsBtn = document.getElementById('stars-modal-close');
        if (closeStarsBtn) closeStarsBtn.addEventListener('click', () => UI.hideStarsModal());

        // PRO 拦截弹窗按钮
        const proCloseBtn = document.getElementById('pro-modal-close');
        if (proCloseBtn) proCloseBtn.addEventListener('click', () => UI.hideProInterceptModal());

        const usePointsDrawBtn = document.getElementById('use-points-draw-btn');
        if (usePointsDrawBtn) {
            usePointsDrawBtn.addEventListener('click', () => {
                UI.hideProInterceptModal();
                if (AppState.pendingProType) {
                    UI.selectFortuneType(AppState.pendingProType.id, AppState.pendingProType.name, true);
                }
            });
        }

        const openStarsFromProBtn = document.getElementById('open-stars-from-pro-btn');
        if (openStarsFromProBtn) {
            openStarsFromProBtn.addEventListener('click', () => {
                UI.hideProInterceptModal();
                UI.showStarsModal();
            });
        }

        // 管理员悬浮球
        const adminFloatBtn = document.getElementById('admin-float-btn');
        if (adminFloatBtn) adminFloatBtn.addEventListener('click', () => UI.showAdminModal());
        const adminCloseBtn = document.getElementById('admin-modal-close');
        if (adminCloseBtn) adminCloseBtn.addEventListener('click', () => UI.hideAdminModal());

        // 管理员登录
        const adminLoginSubmit = document.getElementById('admin-login-submit');
        if (adminLoginSubmit) {
            adminLoginSubmit.addEventListener('click', async () => {
                const pwdInput = document.getElementById('admin-pwd-input');
                const errText = document.getElementById('admin-login-err');
                const pwd = pwdInput ? pwdInput.value.trim() : '';
                if (!pwd) {
                    if (errText) errText.textContent = '请输入管理密码';
                    return;
                }
                const res = await API.adminLogin(pwd);
                if (res.success && res.token) {
                    AppState.adminToken = res.token;
                    AppState.userRole = 'admin';
                    localStorage.setItem('ai_chouqian_admin_token', res.token);
                    if (errText) errText.textContent = '';
                    updateQuotaDisplay();
                    UI.showToast('管理员验证成功');
                    UI.showAdminPanel();
                } else {
                    if (errText) errText.textContent = '管理密码错误，请重试';
                }
            });
        }

        // 后台 Tabs 切换
        document.querySelectorAll('.admin-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.admin-tab-content').forEach(c => c.classList.add('hidden'));
                tab.classList.add('active');
                const targetId = tab.dataset.tab;
                const content = document.getElementById(targetId);
                if (content) content.classList.remove('hidden');
                if (targetId === 'tab-orders') {
                    UI.renderAdminOrders();
                }
            });
        });

        // 后台搜索
        const userSearchInput = document.getElementById('user-search-input');
        if (userSearchInput) {
            userSearchInput.addEventListener('input', (e) => {
                const keyword = e.target.value.toLowerCase();
                const rows = document.querySelectorAll('#admin-users-tbody tr');
                rows.forEach(r => {
                    const text = r.textContent.toLowerCase();
                    r.style.display = text.includes(keyword) ? '' : 'none';
                });
            });
        }

        // 保存 CMS 文案
        const saveCmsBtn = document.getElementById('save-cms-btn');
        if (saveCmsBtn) {
            saveCmsBtn.addEventListener('click', async () => {
                const newTexts = {
                    drawBtn: document.getElementById('cfg-btn-draw')?.value || '',
                    bweiBtn: document.getElementById('cfg-btn-bwei')?.value || '',
                    interpretBtn: document.getElementById('cfg-btn-interpret')?.value || ''
                };
                const newSiteConfig = {
                    brandTitle: document.getElementById('cfg-brand-title')?.value || '',
                    subtitle: document.getElementById('cfg-subtitle')?.value || '',
                    footerText: document.getElementById('cfg-footer-text')?.value || ''
                };
                const res = await API.updateAdminConfig({ uiTexts: newTexts, siteConfig: newSiteConfig });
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
        const saveParamsBtn = document.getElementById('save-params-btn');
        if (saveParamsBtn) {
            saveParamsBtn.addEventListener('click', async () => {
                const newSiteConfig = {
                    dailyFreeTimes: parseInt(document.getElementById('cfg-daily-free-times')?.value) || 3,
                    proDailyTimes: parseInt(document.getElementById('cfg-pro-daily-times')?.value) || 20,
                    pointsPerDraw: parseInt(document.getElementById('cfg-points-per-draw')?.value) || 10,
                    initialUserPoints: parseInt(document.getElementById('cfg-initial-points')?.value) || 50
                };
                const newSettings = {};
                document.querySelectorAll('.cfg-fortune-pro-chk').forEach(chk => {
                    const key = chk.dataset.key;
                    newSettings[key] = { isPro: chk.checked };
                });

                const res = await API.updateAdminConfig({ siteConfig: newSiteConfig, fortuneTypeSettings: newSettings });
                if (res.success) {
                    UI.showToast('✅ 规则与签种权限已更新');
                    AppState.config = res.config;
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
        const saveStarsCfgBtn = document.getElementById('save-stars-cfg-btn');
        if (saveStarsCfgBtn) {
            saveStarsCfgBtn.addEventListener('click', async () => {
                const newPackages = [];
                document.querySelectorAll('.cfg-pkg-name').forEach(nameInput => {
                    const id = nameInput.dataset.id;
                    const name = nameInput.value;
                    const starsInput = document.querySelector(`.cfg-pkg-stars[data-id="${id}"]`);
                    const stars = parseInt(starsInput?.value) || 50;
                    newPackages.push({
                        id,
                        name,
                        stars,
                        type: id.includes('pro') ? 'pro' : 'points',
                        description: id.includes('pro') ? '全签种解锁 + 每日20次求签额度' : '用于多次请示进阶法门'
                    });
                });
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

        // 1. 加载系统配置并应用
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
