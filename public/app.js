/**
 * 🔮 AI好签 2.0 - 八卦星轨圆环围绕 · 动效控制与主逻辑
 */

(function() {
    'use strict';

    const AppState = {
        currentFortune: null,
        currentFortuneType: null,
        currentFortuneTypeName: '',
        isDrawing: false,
        userTimes: 3,
        userId: null,
        userQuestion: '',
        bweiResult: null,
        fortuneTypes: [],
        currentView: 'ring' // 'ring' | 'grid'
    };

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

    function updateQuotaDisplay() {
        const el = document.getElementById('user-remaining-times');
        if (el) el.textContent = AppState.userTimes;
    }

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

    let tg = window.Telegram?.WebApp;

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

    const API_BASE = '';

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
        }
    };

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

        // ⭕ 围绕成一个圆圈核心渲染函数
        renderCircleOrbit(types) {
            const orbitRing = document.getElementById('orbit-ring');
            if (!orbitRing) return;
            orbitRing.innerHTML = '';

            const total = types.length;
            // 自适应圆盘半径：大屏 170px，手机屏 145px
            const isSmallScreen = window.innerWidth <= 440;
            const radius = isSmallScreen ? 145 : 172;

            const hoverName = document.getElementById('center-hover-name');
            const hoverDesc = document.getElementById('center-hover-desc');

            types.forEach((type, index) => {
                // 将每个项目均分在 360 度圆周上，从正上方 -90度 开始
                const angleDeg = (index / total) * 360 - 90;
                const angleRad = (angleDeg * Math.PI) / 180;
                const tx = Math.round(radius * Math.cos(angleRad));
                const ty = Math.round(radius * Math.sin(angleRad));

                const node = document.createElement('div');
                node.className = 'orbit-node';
                node.dataset.type = type.id;
                node.style.setProperty('--node-tx', `${tx}px`);
                node.style.setProperty('--node-ty', `${ty}px`);
                node.style.transform = `translate(${tx}px, ${ty}px)`;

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
                    this.selectFortuneType(type.id, type.name);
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
                });
                card.addEventListener('click', (e) => {
                    if (window.Sound) window.Sound.playClick();
                    if (window.FX) {
                        window.FX.createRipple(e);
                        window.FX.burstGold(e.clientX, e.clientY, 18);
                    }
                    this.selectFortuneType(type.id, type.name);
                });
                grid.appendChild(card);
            });
        },

        // 切换圆环与网格视图
        switchView(viewMode) {
            AppState.currentView = viewMode;
            try {
                localStorage.setItem('ai_chouqian_view_pref', viewMode);
            } catch (e) {}
            const ringBtn = document.getElementById('view-ring-btn');
            const gridBtn = document.getElementById('view-grid-btn');
            const ringStage = document.getElementById('circle-orbit-stage');
            const gridStage = document.getElementById('fortune-grid');

            if (window.Sound) window.Sound.playClick();

            if (viewMode === 'ring') {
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

        selectFortuneType(typeId, typeName) {
            AppState.currentFortuneType = typeId;
            AppState.currentFortuneTypeName = typeName;
            this.showScreen('drawing-screen');
            
            const badge = document.getElementById('current-deity-badge');
            if (badge) badge.textContent = `叩拜求向：${typeName}`;

            const questionInput = document.getElementById('user-question');
            if (questionInput) questionInput.value = '';
        },

        async performDraw() {
            if (AppState.isDrawing) return;

            const drawBtn = document.getElementById('draw-btn');
            const questionInput = document.getElementById('user-question');
            AppState.userQuestion = questionInput ? questionInput.value.trim() : '';

            if (AppState.userTimes <= 0) {
                if (window.Sound) window.Sound.playClick();
                this.showToast('今日求签福报次数已满，心诚则灵，建议静心修德');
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

            try {
                const userId = getUserId();
                const drawResponse = await fetch(`${API_BASE}/api/user/${userId}/draw`, { method: 'POST' });
                const drawData = await drawResponse.json();
                if (drawData.success) {
                    AppState.userTimes = drawData.times;
                    updateQuotaDisplay();
                }
            } catch (e) {
                console.warn('次数扣除异常:', e);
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

            await new Promise(resolve => setTimeout(resolve, 1800));
            if (shakeInterval) clearInterval(shakeInterval);
            if (drawingContainer) drawingContainer.classList.remove('shaking');

            this.showLoading('神明感通，灵签出筒...');
            const result = await API.drawFortune(AppState.currentFortuneType);
            this.hideLoading();

            if (result && result.success && result.fortune) {
                AppState.currentFortune = result.fortune;
                // 灵签出筒鸣响宏伟古钟与全屏圣光
                if (window.Sound) window.Sound.playBell();
                if (window.FX) window.FX.flashHolyLight();
                this.prepareBweiScreen();
            } else {
                this.showToast('神意未明，请重整心念后重试');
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
                    const rect = blocks.getBoundingClientRect();
                    window.FX.burstGold(rect.left + rect.width / 2, rect.top + rect.height / 2, 35);
                }
                this.showToast('神明允准！获大吉圣筊');
                setTimeout(() => {
                    this.showFortuneResult(AppState.currentFortune, true);
                }, 1100);
            } else {
                this.showToast(`${res.result}：${res.description}`);
            }
        },

        showFortuneResult(fortune, hasBwei = false) {
            const levelBadge = document.getElementById('fortune-level');
            const titleEl = document.getElementById('fortune-title');
            const poemEl = document.getElementById('fortune-poem');
            const bweiStatus = document.getElementById('bwei-status-tag');

            if (window.Sound) window.Sound.playQing();
            if (window.FX) window.FX.flashHolyLight();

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
                bweiStatus.textContent = hasBwei ? '✨ 圣筊印证 · 灵应非常' : '🎋 诚心相感 · 心正神随';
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

        async shareResult() {
            const fortune = AppState.currentFortune;
            if (!fortune) return;

            const tg = window.Telegram?.WebApp;
            if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred('medium');

            this.showLoading('正在绘制福缘灵签画卷...');

            try {
                const targetEl = document.querySelector('.interpretation-container') || document.querySelector('.result-container');
                if (!targetEl) throw new Error('未找到解签画卷容器');

                // 检查 html2canvas 是否加载
                if (typeof html2canvas === 'undefined') {
                    throw new Error('截屏组件未加载，使用文字分享');
                }

                // 隐藏分享和返回按钮以避免出现在截图内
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

                // 弹出截图预览模态框，供用户长按保存、直接下载或一键分享到 Telegram
                this.showShareModal(dataUrl, shareText, titleStr);

            } catch (err) {
                console.error('一键生成截图分享异常:', err);
                this.hideLoading();
                
                // 优雅降级：支持复制文案或原生分享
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
                        <button class="action-btn tg-share-btn" id="modal-tg-share-btn">✈️ 发送到 Telegram</button>
                    </div>
                </div>
            `;

            modal.classList.add('active');

            // 绑定关闭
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

            // 分享到 Telegram
            modal.querySelector('#modal-tg-share-btn').onclick = async () => {
                const encodedText = encodeURIComponent(shareText);
                const currentUrl = window.location.href;
                const tgShareUrl = `https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodedText}`;

                // 若支持原生带有文件的 Web Share API (移动端 Safari / Chrome / TG 客户端 Webview)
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
                        // 降级为打开 TG 分享链接
                    }
                }

                window.open(tgShareUrl, '_blank');
            };
        }
    };

    function bindEvents() {
        // 视图切换
        const ringBtn = document.getElementById('view-ring-btn');
        const gridBtn = document.getElementById('view-grid-btn');
        if (ringBtn) ringBtn.addEventListener('click', () => UI.switchView('ring'));
        if (gridBtn) gridBtn.addEventListener('click', () => UI.switchView('grid'));

        const drawBtn = document.getElementById('draw-btn');
        if (drawBtn) drawBtn.addEventListener('click', () => UI.performDraw());

        const skipBweiBtn = document.getElementById('skip-bwei-btn');
        if (skipBweiBtn) skipBweiBtn.addEventListener('click', (e) => {
            if (window.Sound) window.Sound.playClick();
            if (window.FX) window.FX.createRipple(e);
            UI.showFortuneResult(AppState.currentFortune, false);
        });

        const interpretBtn = document.getElementById('interpret-btn');
        if (interpretBtn) interpretBtn.addEventListener('click', (e) => {
            if (window.FX) window.FX.createRipple(e);
            UI.showInterpretation();
        });

        const reshuffleBtn = document.getElementById('reshuffle-btn');
        if (reshuffleBtn) reshuffleBtn.addEventListener('click', (e) => {
            if (window.Sound) window.Sound.playClick();
            if (window.FX) window.FX.createRipple(e);
            UI.reshuffle();
        });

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
        await loadUserTimes();
        bindEvents();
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
