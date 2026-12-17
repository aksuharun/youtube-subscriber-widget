const CONFETTI_COLORS = [
    '#f5a623',
    '#3b82f6',
    '#facc15',
    '#38bdf8',
    '#a855f7',
    '#fb923c',
    '#ff4d6d',
    '#ffffff'
]

const PARTICLES_PER_BURST = 70
const BURST_DELAY_MS = 2000

export function createConfettiController() {
    let canvas = null
    let ctx = null
    let animId = null
    const particles = []
    const burstTimeouts = []

    function resize() {
        if (!canvas || !ctx) return
        const dpr = window.devicePixelRatio || 1
        canvas.width = window.innerWidth * dpr
        canvas.height = window.innerHeight * dpr
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function ensureCanvas() {
        if (canvas) return
        canvas = document.createElement('canvas')
        canvas.className = 'confetti-canvas'
        canvas.setAttribute('aria-hidden', 'true')
        document.body.append(canvas)
        ctx = canvas.getContext('2d')
        resize()
        window.addEventListener('resize', resize)
    }

    function render() {
        if (!ctx) {
            animId = null
            return
        }

        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i]
            p.age += 1

            if (p.age >= p.maxAge) {
                particles.splice(i, 1)
                continue
            }

            p.wobble += p.wobbleSpeed
            p.x += p.vx + Math.sin(p.wobble) * 0.55
            p.y += p.vy
            p.vy = Math.min(p.vy + 0.045, 2.1)
            p.vx *= 0.985
            p.rot += p.vrot

            const fadeStart = p.maxAge * 0.65
            const alpha = p.age < fadeStart
                ? 1
                : Math.max(0, 1 - (p.age - fadeStart) / (p.maxAge - fadeStart))

            ctx.save()
            ctx.globalAlpha = alpha
            ctx.translate(p.x, p.y)
            ctx.rotate(p.rot)
            ctx.scale(1, Math.cos(p.wobble * 0.8))
            ctx.fillStyle = p.color
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
            ctx.restore()
        }

        if (particles.length > 0) {
            animId = requestAnimationFrame(render)
        } else {
            animId = null
        }
    }

    function spawnWave(targetEl) {
        if (!targetEl) return
        ensureCanvas()
        const rect = targetEl.getBoundingClientRect()
        const cx = rect.left + rect.width / 2
        const cy = rect.top + rect.height / 2

        for (let i = 0; i < PARTICLES_PER_BURST; i++) {
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.45
            const speed = 1.6 + Math.random() * 3.6
            particles.push({
                x: cx + (Math.random() - 0.5) * rect.width * 0.75,
                y: cy,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 0.9,
                w: 3.5 + Math.random() * 3,
                h: 2 + Math.random() * 2.5,
                color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 0.12,
                wobble: Math.random() * Math.PI * 2,
                wobbleSpeed: 0.04 + Math.random() * 0.04,
                age: 0,
                maxAge: 230 + Math.random() * 90
            })
        }

        if (!animId) {
            animId = requestAnimationFrame(render)
        }
    }

    function clearPendingBursts() {
        while (burstTimeouts.length > 0) {
            clearTimeout(burstTimeouts.pop())
        }
    }

    function burstFromElement(targetEl, { isFinalGoal = false } = {}) {
        clearPendingBursts()
        const burstCount = isFinalGoal ? 3 : 1

        for (let b = 0; b < burstCount; b++) {
            const timeoutId = setTimeout(() => {
                spawnWave(targetEl)
            }, b * BURST_DELAY_MS)
            burstTimeouts.push(timeoutId)
        }
    }

    function dispose() {
        clearPendingBursts()
        if (animId) {
            cancelAnimationFrame(animId)
            animId = null
        }
        particles.length = 0
        window.removeEventListener('resize', resize)
        if (canvas) {
            canvas.remove()
            canvas = null
            ctx = null
        }
    }

    return {
        burstFromElement,
        clearPendingBursts,
        dispose
    }
}
