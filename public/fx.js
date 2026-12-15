/**
 * ✨ 光影粒子与微光涟漪动效引擎 (fx.js)
 * 提供点击波纹、金色灵光粒子爆开、金光扫掠与太极光晕
 */

class FXEngine {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.particles = [];
        this.animating = false;

        // 🌌 宇宙玄幻光影引擎状态
        this.cosmicCanvas = null;
        this.cosmicCtx = null;
        this.cosmicActive = false;
        this.cosmicAnimId = null;
        this.cosmicStars = [];
        this.cosmicMeteors = [];
        this.cosmicAngle = 0;
        this.cosmicPulse = 0;

        this.initCanvas();
        this.initCosmicCanvas();
    }

    initCanvas() {
        if (typeof document === 'undefined') return;
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'fx-particle-canvas';
        this.canvas.style.position = 'fixed';
        this.canvas.style.top = '0';
        this.canvas.style.left = '0';
        this.canvas.style.width = '100vw';
        this.canvas.style.height = '100vh';
        this.canvas.style.pointerEvents = 'none';
        this.canvas.style.zIndex = '10001';
        document.body.appendChild(this.canvas);

        this.ctx = this.canvas.getContext('2d');
        this.resize();
        window.addEventListener('resize', () => {
            this.resize();
            this.resizeCosmic();
        });
    }

    initCosmicCanvas() {
        if (typeof document === 'undefined') return;
        this.cosmicCanvas = document.createElement('canvas');
        this.cosmicCanvas.id = 'fx-cosmic-canvas';
        this.cosmicCanvas.style.position = 'fixed';
        this.cosmicCanvas.style.top = '0';
        this.cosmicCanvas.style.left = '0';
        this.cosmicCanvas.style.width = '100vw';
        this.cosmicCanvas.style.height = '100vh';
        this.cosmicCanvas.style.pointerEvents = 'none';
        this.cosmicCanvas.style.zIndex = '9998';
        this.cosmicCanvas.style.opacity = '0';
        this.cosmicCanvas.style.transition = 'opacity 0.65s cubic-bezier(0.2, 0.8, 0.2, 1)';
        document.body.appendChild(this.cosmicCanvas);

        this.cosmicCtx = this.cosmicCanvas.getContext('2d');
        this.resizeCosmic();
    }

    resizeCosmic() {
        if (!this.cosmicCanvas) return;
        this.cosmicCanvas.width = window.innerWidth;
        this.cosmicCanvas.height = window.innerHeight;
    }

    resize() {
        if (!this.canvas) return;
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    /**
     * 1. 任意位置点击水波/金光涟漪
     */
    createRipple(e, customColor = 'rgba(245, 158, 11, 0.6)') {
        const x = e.clientX || (e.touches && e.touches[0]?.clientX) || window.innerWidth / 2;
        const y = e.clientY || (e.touches && e.touches[0]?.clientY) || window.innerHeight / 2;

        const ripple = document.createElement('div');
        ripple.className = 'fx-click-ripple';
        ripple.style.left = `${x}px`;
        ripple.style.top = `${y}px`;
        ripple.style.borderColor = customColor;
        document.body.appendChild(ripple);

        setTimeout(() => ripple.remove(), 700);
    }

    /**
     * 2. 金色仙气/八卦灵光粒子爆裂动效
     */
    burstGold(x, y, count = 28) {
        if (!this.canvas) return;
        const colors = ['#F59E0B', '#FBBF24', '#FDE68A', '#E5B25D', '#FFFFFF', '#6366F1'];

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 2 + Math.random() * 5.5;
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 1.2,
                size: 2.5 + Math.random() * 4.5,
                color: colors[Math.floor(Math.random() * colors.length)],
                alpha: 1,
                decay: 0.015 + Math.random() * 0.025,
                shape: Math.random() > 0.4 ? 'circle' : 'star'
            });
        }

        if (!this.animating) {
            this.animating = true;
            this.render();
        }
    }

    render() {
        if (!this.ctx || !this.canvas) return;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.08; // 微重力
            p.vx *= 0.98;
            p.alpha -= p.decay;

            if (p.alpha <= 0) {
                this.particles.splice(i, 1);
                continue;
            }

            this.ctx.save();
            this.ctx.globalAlpha = Math.max(0, p.alpha);
            this.ctx.fillStyle = p.color;
            this.ctx.shadowColor = p.color;
            this.ctx.shadowBlur = 8;

            this.ctx.beginPath();
            if (p.shape === 'star') {
                // 绘制微型四角星光芒
                const s = p.size;
                this.ctx.moveTo(p.x, p.y - s);
                this.ctx.quadraticCurveTo(p.x, p.y, p.x + s, p.y);
                this.ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + s);
                this.ctx.quadraticCurveTo(p.x, p.y, p.x - s, p.y);
                this.ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - s);
            } else {
                this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            }
            this.ctx.fill();
            this.ctx.restore();
        }

        if (this.particles.length > 0) {
            requestAnimationFrame(() => this.render());
        } else {
            this.animating = false;
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    /**
     * 3. 屏幕全景神圣金光闪烁（灵签出炉/解签展开瞬间）
     */
    flashHolyLight() {
        const flash = document.createElement('div');
        flash.className = 'fx-holy-flash';
        document.body.appendChild(flash);
        setTimeout(() => flash.remove(), 600);
    }

    /**
     * 4. 🌌 宇宙玄幻光影引擎：解签过程全屏宏大宇宙星云、八卦玄光与浩瀚星尘动效
     */
    startCosmicNebula() {
        if (!this.cosmicCanvas || !this.cosmicCtx) return;
        this.cosmicActive = true;
        this.cosmicCanvas.style.opacity = '1';
        this.resizeCosmic();

        const w = this.cosmicCanvas.width;
        const h = this.cosmicCanvas.height;

        // 初始化220颗多层星辰
        this.cosmicStars = [];
        const starColors = ['#FFFFFF', '#FDE68A', '#93C5FD', '#C4B5FD', '#F472B6', '#67E8F9', '#FDE047'];
        for (let i = 0; i < 220; i++) {
            this.cosmicStars.push({
                x: Math.random() * w,
                y: Math.random() * h,
                radius: 0.6 + Math.random() * 2.4,
                color: starColors[Math.floor(Math.random() * starColors.length)],
                alpha: 0.2 + Math.random() * 0.8,
                twinkleSpeed: 0.02 + Math.random() * 0.045,
                twinklePhase: Math.random() * Math.PI * 2,
                orbitDist: 20 + Math.random() * Math.max(w, h) * 0.6,
                orbitAngle: Math.random() * Math.PI * 2,
                orbitSpeed: (0.0008 + Math.random() * 0.002) * (Math.random() > 0.5 ? 1 : -1)
            });
        }

        // 旋转星云粒子云簇（50个柔和等离子体团）
        this.nebulaBlobs = [];
        const nebulaColors = [
            'rgba(99, 102, 241, 0.22)',   // 星际靛蓝
            'rgba(168, 85, 247, 0.25)',   // 幽邃紫霓
            'rgba(236, 72, 153, 0.18)',   // 幻彩星霞
            'rgba(245, 158, 11, 0.28)',   // 乾坤真金
            'rgba(14, 165, 233, 0.20)'    // 仙家青玄
        ];
        for (let i = 0; i < 36; i++) {
            this.nebulaBlobs.push({
                angle: (i / 36) * Math.PI * 2,
                dist: 40 + Math.random() * Math.min(w, h) * 0.45,
                radius: 60 + Math.random() * 110,
                color: nebulaColors[i % nebulaColors.length],
                pulseSpeed: 0.03 + Math.random() * 0.02,
                pulseOffset: Math.random() * Math.PI * 2
            });
        }

        this.cosmicMeteors = [];
        this.cosmicAngle = 0;
        this.cosmicPulse = 0;

        const loop = () => {
            if (!this.cosmicActive) return;
            this.renderCosmic();
            this.cosmicAnimId = requestAnimationFrame(loop);
        };
        if (this.cosmicAnimId) cancelAnimationFrame(this.cosmicAnimId);
        loop();
    }

    renderCosmic() {
        if (!this.cosmicCtx || !this.cosmicCanvas) return;
        const ctx = this.cosmicCtx;
        const w = this.cosmicCanvas.width;
        const h = this.cosmicCanvas.height;
        const cx = w / 2;
        const cy = h / 2;

        this.cosmicAngle += 0.0035;
        this.cosmicPulse += 0.03;

        // 1. 深度宇宙暗空底色（深邃玄黑+星海紫幽）
        ctx.fillStyle = 'rgba(5, 4, 15, 0.28)';
        ctx.fillRect(0, 0, w, h);

        // 2. 绘制多层旋转宇宙星云气团 (利用 globalCompositeOperation = 'screen')
        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        for (let b of this.nebulaBlobs) {
            const curAngle = b.angle + this.cosmicAngle * 0.7;
            const curPulse = Math.sin(this.cosmicPulse * b.pulseSpeed + b.pulseOffset);
            const curDist = b.dist + curPulse * 15;
            const curRadius = b.radius + curPulse * 20;
            const bx = cx + Math.cos(curAngle) * curDist;
            const by = cy + Math.sin(curAngle) * curDist;

            const grad = ctx.createRadialGradient(bx, by, 0, bx, by, curRadius);
            grad.addColorStop(0, b.color);
            grad.addColorStop(0.5, b.color.replace(/[\d\.]+\)$/, '0.08)'));
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(bx, by, curRadius, 0, Math.PI * 2);
            ctx.fill();
        }

        // 3. 核心天元太极八卦玄光与星璇灵轨
        const coreRadius = Math.min(w, h) * 0.38;
        const coreGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, coreRadius);
        coreGrad.addColorStop(0, 'rgba(253, 230, 138, 0.45)');
        coreGrad.addColorStop(0.3, 'rgba(217, 119, 6, 0.25)');
        coreGrad.addColorStop(0.7, 'rgba(124, 58, 237, 0.15)');
        coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
        ctx.fill();

        // 4. 八方神圣天机光芒射线（乾坤八卦八方灵光）
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.16)';
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 8; i++) {
            const rayAngle = (i * Math.PI / 4) + this.cosmicAngle * 0.5;
            const rayLen = Math.max(w, h) * 0.55;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(rayAngle) * rayLen, cy + Math.sin(rayAngle) * rayLen);
            ctx.stroke();
        }

        // 5. 闪烁星辰与银河环绕
        for (let s of this.cosmicStars) {
            s.orbitAngle += s.orbitSpeed;
            const sx = cx + Math.cos(s.orbitAngle) * s.orbitDist;
            const sy = cy + Math.sin(s.orbitAngle) * s.orbitDist * 0.85;

            const twinkle = (Math.sin(this.cosmicPulse + s.twinklePhase) + 1) / 2;
            const alpha = s.alpha * (0.35 + twinkle * 0.65);

            ctx.fillStyle = s.color;
            ctx.globalAlpha = Math.min(1, Math.max(0, alpha));
            ctx.beginPath();
            ctx.arc(sx, sy, s.radius * (0.8 + twinkle * 0.4), 0, Math.PI * 2);
            ctx.fill();
        }

        // 6. 随机生成穿越浩瀚星河的灵光流星
        if (Math.random() < 0.08 && this.cosmicMeteors.length < 5) {
            const meteorAngle = Math.PI / 4 + (Math.random() - 0.5) * 0.3;
            this.cosmicMeteors.push({
                x: Math.random() * w * 0.8,
                y: Math.random() * h * 0.3,
                length: 50 + Math.random() * 90,
                speed: 12 + Math.random() * 10,
                angle: meteorAngle,
                alpha: 1,
                width: 1.2 + Math.random() * 1.5,
                color: Math.random() > 0.5 ? '#FEF08A' : '#67E8F9'
            });
        }

        // 绘制流星
        for (let i = this.cosmicMeteors.length - 1; i >= 0; i--) {
            const m = this.cosmicMeteors[i];
            m.x += Math.cos(m.angle) * m.speed;
            m.y += Math.sin(m.angle) * m.speed;
            m.alpha -= 0.025;

            if (m.alpha <= 0 || m.x > w + 100 || m.y > h + 100) {
                this.cosmicMeteors.splice(i, 1);
                continue;
            }

            ctx.strokeStyle = m.color;
            ctx.globalAlpha = m.alpha;
            ctx.lineWidth = m.width;
            ctx.beginPath();
            ctx.moveTo(m.x, m.y);
            ctx.lineTo(m.x - Math.cos(m.angle) * m.length, m.y - Math.sin(m.angle) * m.length);
            ctx.stroke();
        }

        ctx.restore();
    }

    /**
     * 停止宇宙玄幻光影，平滑淡出
     */
    stopCosmicNebula() {
        if (!this.cosmicCanvas) return;
        this.cosmicCanvas.style.opacity = '0';
        setTimeout(() => {
            this.cosmicActive = false;
            if (this.cosmicAnimId) cancelAnimationFrame(this.cosmicAnimId);
            if (this.cosmicCtx) this.cosmicCtx.clearRect(0, 0, this.cosmicCanvas.width, this.cosmicCanvas.height);
        }, 650);
    }
}

window.FX = new FXEngine();
