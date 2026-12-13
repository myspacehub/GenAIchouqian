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
        this.initCanvas();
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
        this.canvas.style.zIndex = '9999';
        document.body.appendChild(this.canvas);

        this.ctx = this.canvas.getContext('2d');
        this.resize();
        window.addEventListener('resize', () => this.resize());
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
}

window.FX = new FXEngine();
