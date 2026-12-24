/* ==========================================================================
   CoffeDZ — Neon Ping Pong Arena (60/120fps Physics, Spin, Power-Ups & Smart AI)
   100% Offline, Multi-Touch Mobile + Keyboard/Mouse Desktop
   ========================================================================== */
(function () {
    'use strict';

    const canvas = document.getElementById('ppCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const LANG = (document.documentElement.lang || 'en').slice(0, 2);
    const W = 1000;
    const H = 600;

    // UI refs
    const setupOverlay = document.getElementById('ppSetupOverlay');
    const winOverlay = document.getElementById('ppWinOverlay');
    const winTitleEl = document.getElementById('ppWinTitle');
    const winStatsEl = document.getElementById('ppWinStats');
    const p1NameEl = document.getElementById('ppP1Name');
    const p2NameEl = document.getElementById('ppP2Name');
    const p1ScoreEl = document.getElementById('ppP1Score');
    const p2ScoreEl = document.getElementById('ppP2Score');
    const rallyPillEl = document.getElementById('ppRallyPill');
    const targetLblEl = document.getElementById('ppTargetLbl');
    const diffGroupEl = document.getElementById('ppDiffGroup');
    const pauseBtn = document.getElementById('ppPauseBtn');
    const soundBtn = document.getElementById('ppSoundBtn');

    // Settings
    let mode = 'bot';          // 'bot' | 'friend'
    let difficulty = 'medium'; // 'easy' | 'medium' | 'hard'
    let targetScore = 7;
    let powerUpsOn = true;
    let soundOn = localStorage.getItem('coffedz_pp_sound') !== '0';

    // Game State
    let running = false;
    let paused = false;
    let score1 = 0;
    let score2 = 0;
    let rally = 0;
    let bestRally = 0;
    let serveTimer = 0;
    let serveDir = 1;
    let screenShake = 0;
    let netRipple = 0;
    let flashBanner = { text: '', color: '#38bdf8', life: 0 };

    const PADDLE_W = 16;
    const BASE_PADDLE_H = 112;
    const PADDLE_MARGIN = 34;
    const BALL_R = 11;

    const p1 = {
        x: PADDLE_MARGIN,
        y: H / 2,
        h: BASE_PADDLE_H,
        vy: 0,
        prevY: H / 2,
        recoil: 0,
        glow: 0,
        giantTimer: 0,
        color: '#22d3ee',
        colorDark: '#0284c7',
    };

    const p2 = {
        x: W - PADDLE_MARGIN - PADDLE_W,
        y: H / 2,
        h: BASE_PADDLE_H,
        vy: 0,
        prevY: H / 2,
        recoil: 0,
        glow: 0,
        giantTimer: 0,
        color: '#fb7185',
        colorDark: '#e11d48',
    };

    const ball = {
        x: W / 2,
        y: H / 2,
        vx: 0,
        vy: 0,
        speed: 520,
        spin: 0,
        trail: [],
        lastHitBy: 0,
    };

    const particles = [];
    const shockwaves = [];
    let powerOrb = null;
    let powerSpawnTimer = 6;

    // Input State
    const keys = {};
    const pointers = new Map(); // pointerId -> { side: 1|2, y }
    let mouseControlY = null;

    // =========================================================================
    // Crisp Web Audio Ping Pong Synthesizer (100% Offline)
    // =========================================================================
    class PongAudio {
        constructor() {
            this.ctx = null;
        }
        ensure() {
            if (!soundOn) return null;
            if (!this.ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                this.ctx = new AC();
            }
            if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
            return this.ctx;
        }
        tone(freq, dur, type = 'sine', peak = 0.2, delay = 0) {
            const c = this.ensure();
            if (!c) return;
            const now = c.currentTime + delay;
            const o = c.createOscillator();
            const g = c.createGain();
            o.type = type;
            o.frequency.setValueAtTime(freq, now);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.exponentialRampToValueAtTime(peak, now + 0.006);
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            o.connect(g);
            g.connect(c.destination);
            o.start(now);
            o.stop(now + dur + 0.02);
        }
        paddleHit(speedNorm, isSmash) {
            // Authentic hollow ping-pong "TOK!" + smash crack
            const base = isSmash ? 820 : 540 + speedNorm * 220;
            this.tone(base, 0.065, 'triangle', isSmash ? 0.32 : 0.22);
            this.tone(base * 1.9, 0.04, 'sine', isSmash ? 0.2 : 0.1, 0.005);
            if (isSmash) this.tone(180, 0.12, 'sawtooth', 0.22);
        }
        wallBounce() {
            this.tone(320, 0.055, 'sine', 0.16);
            this.tone(640, 0.03, 'triangle', 0.07);
        }
        powerUp() {
            [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.16, i * 0.045));
        }
        score(isP1) {
            const notes = isP1 ? [523.25, 659.25, 1046.5] : [392, 330, 261.63];
            notes.forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.18, i * 0.07));
        }
        win() {
            [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.22, i * 0.085));
        }
    }
    const sfx = new PongAudio();

    // =========================================================================
    // Visual FX Spawners
    // =========================================================================
    function spawnSparks(x, y, color, count = 14, speedMult = 1) {
        for (let i = 0; i < count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = (90 + Math.random() * 290) * speedMult;
            particles.push({
                x, y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                r: 2.5 + Math.random() * 3.8,
                color,
                life: 1,
                decay: 1.6 + Math.random() * 1.4,
            });
        }
    }

    function spawnShockwave(x, y, color, maxR = 72) {
        shockwaves.push({ x, y, r: 8, maxR, color, life: 1 });
    }

    function showBanner(text, color = '#38bdf8') {
        flashBanner = { text, color, life: 1.1 };
    }

    // =========================================================================
    // Smart Multi-Bounce Physics Predictor AI
    // =========================================================================
    const AI_PROFILES = {
        easy:   { speed: 340, error: 68, predictBounces: 0, reactX: W * 0.42, aimAggression: 0.25 },
        medium: { speed: 510, error: 26, predictBounces: 1, reactX: W * 0.25, aimAggression: 0.58 },
        hard:   { speed: 690, error: 6,  predictBounces: 3, reactX: W * 0.08, aimAggression: 0.92 },
    };
    let aiAimOffset = 0;

    function predictBallYAtX(targetX, maxBounces) {
        if (ball.vx <= 10) return H / 2;
        let simX = ball.x;
        let simY = ball.y;
        let simVx = ball.vx;
        let simVy = ball.vy;
        let simSpin = ball.spin;
        let bounces = 0;
        const stepDt = 0.016;
        for (let i = 0; i < 180; i++) {
            simVy += simSpin * stepDt;
            simX += simVx * stepDt;
            simY += simVy * stepDt;
            if (simY - BALL_R < 0) {
                simY = BALL_R;
                simVy = Math.abs(simVy);
                bounces++;
                if (bounces > maxBounces) break;
            } else if (simY + BALL_R > H) {
                simY = H - BALL_R;
                simVy = -Math.abs(simVy);
                bounces++;
                if (bounces > maxBounces) break;
            }
            if (simX >= targetX) break;
        }
        return simY;
    }

    function updateBotAI(dt) {
        const prof = AI_PROFILES[difficulty] || AI_PROFILES.medium;
        let desiredY = H / 2;

        if (ball.vx > 0 && ball.x >= prof.reactX) {
            const predicted = predictBallYAtX(p2.x, prof.predictBounces);
            // Strategic corner aiming: offset paddle center slightly to send sharp angled returns
            const cornerDir = p1.y < H / 2 ? 1 : -1;
            const aimShift = cornerDir * (p2.h * 0.26) * prof.aimAggression;
            desiredY = predicted + aimShift + aiAimOffset;
        } else {
            // Smart center-court recovery when ball goes away
            desiredY = H / 2 + Math.sin(performance.now() * 0.002) * 18;
        }

        const halfH = p2.h / 2;
        desiredY = Math.max(halfH + 8, Math.min(H - halfH - 8, desiredY));
        const diff = desiredY - p2.y;
        const maxStep = prof.speed * dt;
        if (Math.abs(diff) > 3) {
            p2.y += Math.sign(diff) * Math.min(Math.abs(diff), maxStep);
        }
    }

    // =========================================================================
    // Serve, Scoring & Power-Ups
    // =========================================================================
    function resetBall(dir) {
        ball.x = W / 2;
        ball.y = H / 2;
        ball.vx = 0;
        ball.vy = 0;
        ball.spin = 0;
        ball.trail = [];
        ball.lastHitBy = 0;
        rally = 0;
        serveDir = dir;
        serveTimer = 0.85;
        const prof = AI_PROFILES[difficulty] || AI_PROFILES.medium;
        aiAimOffset = (Math.random() - 0.5) * 2 * prof.error;
        syncHUD();
    }

    function launchServe() {
        const baseSpeed = difficulty === 'hard' && mode === 'bot' ? 560 : 500;
        const angle = (Math.random() - 0.5) * 0.62;
        ball.speed = baseSpeed;
        ball.vx = Math.cos(angle) * baseSpeed * serveDir;
        ball.vy = Math.sin(angle) * baseSpeed;
        ball.spin = 0;
        spawnShockwave(W / 2, H / 2, '#38bdf8', 56);
    }

    function spawnPowerOrb() {
        if (!powerUpsOn || powerOrb) return;
        const types = [
            { kind: 'giant', emoji: '🛡️', color: '#10b981', label: LANG === 'ar' ? 'مضرب عملاق!' : 'GIANT PADDLE!' },
            { kind: 'turbo', emoji: '🔥', color: '#f59e0b', label: LANG === 'ar' ? 'كرة نارية!' : 'TURBO BALL!' },
            { kind: 'curve', emoji: '⚡', color: '#a855f7', label: LANG === 'ar' ? 'دوران خارق!' : 'SUPER SPIN!' },
        ];
        const chosen = types[Math.floor(Math.random() * types.length)];
        powerOrb = {
            ...chosen,
            x: W * (0.34 + Math.random() * 0.32),
            y: H * (0.2 + Math.random() * 0.6),
            r: 22,
            pulse: 0,
        };
    }

    function applyPowerOrb(orb) {
        sfx.powerUp();
        spawnSparks(orb.x, orb.y, orb.color, 22, 1.2);
        spawnShockwave(orb.x, orb.y, orb.color, 95);
        showBanner(`${orb.emoji} ${orb.label}`, orb.color);
        if (orb.kind === 'giant') {
            const target = ball.lastHitBy === 2 ? p2 : p1;
            target.giantTimer = 7.5;
        } else if (orb.kind === 'turbo') {
            ball.vx *= 1.26;
            ball.vy *= 1.15;
            ball.speed = Math.hypot(ball.vx, ball.vy);
        } else if (orb.kind === 'curve') {
            ball.spin += (Math.random() < 0.5 ? -1 : 1) * 520;
        }
        powerOrb = null;
        powerSpawnTimer = 8 + Math.random() * 5;
    }

    function syncHUD() {
        if (p1ScoreEl) p1ScoreEl.textContent = String(score1);
        if (p2ScoreEl) p2ScoreEl.textContent = String(score2);
        if (rallyPillEl) {
            const lbl = LANG === 'ar' ? 'تبادل' : 'RALLY';
            rallyPillEl.textContent = `🔥 ${lbl}: ${rally}`;
        }
        if (targetLblEl) {
            targetLblEl.textContent = LANG === 'ar'
                ? `الفوز من ${targetScore} نقاط`
                : `First to ${targetScore}`;
        }
        if (p1NameEl) p1NameEl.textContent = LANG === 'ar' ? 'اللاعب 1' : 'Player 1';
        if (p2NameEl) {
            if (mode === 'bot') {
                const diffTxt = difficulty === 'hard'
                    ? (LANG === 'ar' ? 'بوت خبير 🔴' : 'AI Master 🔴')
                    : difficulty === 'easy'
                    ? (LANG === 'ar' ? 'بوت سهل 🟢' : 'AI Rookie 🟢')
                    : (LANG === 'ar' ? 'بوت محترف 🟡' : 'AI Pro 🟡');
                p2NameEl.textContent = diffTxt;
            } else {
                p2NameEl.textContent = LANG === 'ar' ? 'اللاعب 2' : 'Player 2';
            }
        }
    }

    function handleWin(winnerNum) {
        running = false;
        sfx.win();
        const winnerName = winnerNum === 1
            ? (p1NameEl?.textContent || 'Player 1')
            : (p2NameEl?.textContent || 'Player 2');
        if (winTitleEl) {
            winTitleEl.textContent = LANG === 'ar' ? `🏆 فاز ${winnerName}!` : `🏆 ${winnerName} Wins!`;
        }
        if (winStatsEl) {
            winStatsEl.textContent = LANG === 'ar'
                ? `النتيجة النهائية: ${score1} - ${score2} · أطول تبادل: ${bestRally} ضربات 🔥`
                : `Final Score: ${score1} - ${score2} · Best Rally: ${bestRally} hits 🔥`;
        }
        winOverlay?.classList.remove('hidden');
    }

    // =========================================================================
    // Main Physics Update (Sub-Stepped for Zero Tunneling)
    // =========================================================================
    function update(dt) {
        if (!running || paused) return;

        // Paddle sizing timers
        [p1, p2].forEach((p) => {
            if (p.giantTimer > 0) {
                p.giantTimer = Math.max(0, p.giantTimer - dt);
                p.h += (BASE_PADDLE_H * 1.55 - p.h) * Math.min(1, dt * 8);
            } else {
                p.h += (BASE_PADDLE_H - p.h) * Math.min(1, dt * 8);
            }
            p.recoil *= Math.pow(0.001, dt);
            p.glow = Math.max(0, p.glow - dt * 2.4);
            p.prevY = p.y;
        });

        // Player 1 Input (Keyboard W/S + Arrow keys in bot mode + Mouse/Touch)
        const keySpeed = 680;
        if (keys['KeyW'] || (mode === 'bot' && keys['ArrowUp'])) p1.y -= keySpeed * dt;
        if (keys['KeyS'] || (mode === 'bot' && keys['ArrowDown'])) p1.y += keySpeed * dt;

        if (mode === 'bot' && mouseControlY !== null) {
            p1.y += (mouseControlY - p1.y) * Math.min(1, dt * 26);
        }
        pointers.forEach((pt) => {
            if (pt.side === 1) p1.y += (pt.y - p1.y) * Math.min(1, dt * 28);
            else if (pt.side === 2 && mode === 'friend') p2.y += (pt.y - p2.y) * Math.min(1, dt * 28);
        });

        // Player 2 Input (Bot OR Friend ArrowUp/ArrowDown)
        if (mode === 'bot') {
            updateBotAI(dt);
        } else {
            if (keys['ArrowUp']) p2.y -= keySpeed * dt;
            if (keys['ArrowDown']) p2.y += keySpeed * dt;
        }

        // Clamp paddles & compute paddle velocities (for spin!)
        [p1, p2].forEach((p) => {
            const half = p.h / 2;
            p.y = Math.max(half + 6, Math.min(H - half - 6, p.y));
            p.vy = (p.y - p.prevY) / Math.max(0.001, dt);
        });

        // FX decays
        screenShake = Math.max(0, screenShake - dt * 28);
        netRipple *= Math.pow(0.02, dt);
        if (flashBanner.life > 0) flashBanner.life = Math.max(0, flashBanner.life - dt);

        // Particles & Shockwaves
        for (let i = particles.length - 1; i >= 0; i--) {
            const pt = particles[i];
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.vx *= 0.96;
            pt.vy *= 0.96;
            pt.life -= pt.decay * dt;
            if (pt.life <= 0) particles.splice(i, 1);
        }
        for (let i = shockwaves.length - 1; i >= 0; i--) {
            const sw = shockwaves[i];
            sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 10);
            sw.life -= dt * 2.2;
            if (sw.life <= 0) shockwaves.splice(i, 1);
        }

        // Serve countdown
        if (serveTimer > 0) {
            serveTimer -= dt;
            if (serveTimer <= 0) launchServe();
            return;
        }

        // Power-up spawning
        if (powerUpsOn) {
            if (!powerOrb) {
                powerSpawnTimer -= dt;
                if (powerSpawnTimer <= 0) spawnPowerOrb();
            } else {
                powerOrb.pulse += dt * 4.5;
            }
        }

        // Sub-stepped Ball Physics (4 substeps prevents tunneling at smash speed!)
        const substeps = 4;
        const sdt = dt / substeps;
        for (let s = 0; s < substeps; s++) {
            const prevX = ball.x;
            // Magnus spin curve effect!
            ball.vy += ball.spin * sdt;
            ball.spin *= Math.pow(0.75, sdt);

            ball.x += ball.vx * sdt;
            ball.y += ball.vy * sdt;

            // Net ripple when crossing center
            if ((prevX < W / 2 && ball.x >= W / 2) || (prevX > W / 2 && ball.x <= W / 2)) {
                netRipple = Math.min(16, Math.abs(ball.vx) * 0.015);
            }

            // Top & bottom wall collisions
            if (ball.y - BALL_R <= 0) {
                ball.y = BALL_R;
                ball.vy = Math.abs(ball.vy);
                sfx.wallBounce();
                spawnSparks(ball.x, BALL_R, '#94a3b8', 6, 0.5);
            } else if (ball.y + BALL_R >= H) {
                ball.y = H - BALL_R;
                ball.vy = -Math.abs(ball.vy);
                sfx.wallBounce();
                spawnSparks(ball.x, H - BALL_R, '#94a3b8', 6, 0.5);
            }

            // Power orb pickup
            if (powerOrb && Math.hypot(ball.x - powerOrb.x, ball.y - powerOrb.y) < BALL_R + powerOrb.r) {
                applyPowerOrb(powerOrb);
            }

            // Paddle 1 collision
            if (
                ball.vx < 0 &&
                ball.x - BALL_R <= p1.x + PADDLE_W &&
                ball.x + BALL_R >= p1.x &&
                ball.y + BALL_R >= p1.y - p1.h / 2 &&
                ball.y - BALL_R <= p1.y + p1.h / 2
            ) {
                handlePaddleHit(p1, 1);
                break;
            }

            // Paddle 2 collision
            if (
                ball.vx > 0 &&
                ball.x + BALL_R >= p2.x &&
                ball.x - BALL_R <= p2.x + PADDLE_W &&
                ball.y + BALL_R >= p2.y - p2.h / 2 &&
                ball.y - BALL_R <= p2.y + p2.h / 2
            ) {
                handlePaddleHit(p2, 2);
                break;
            }
        }

        // Comet Trail
        ball.trail.push({ x: ball.x, y: ball.y });
        const maxTrail = Math.min(26, 12 + rally);
        while (ball.trail.length > maxTrail) ball.trail.shift();

        // Scoring
        if (ball.x < -BALL_R * 2) {
            score2 += 1;
            sfx.score(false);
            spawnSparks(12, Math.max(30, Math.min(H - 30, ball.y)), p2.color, 28, 1.3);
            screenShake = 8;
            syncHUD();
            if (score2 >= targetScore) handleWin(2);
            else resetBall(-1);
        } else if (ball.x > W + BALL_R * 2) {
            score1 += 1;
            sfx.score(true);
            spawnSparks(W - 12, Math.max(30, Math.min(H - 30, ball.y)), p1.color, 28, 1.3);
            screenShake = 8;
            syncHUD();
            if (score1 >= targetScore) handleWin(1);
            else resetBall(1);
        }
    }

    function handlePaddleHit(pad, playerNum) {
        const rel = Math.max(-1, Math.min(1, (ball.y - pad.y) / (pad.h / 2)));
        const maxAngle = Math.PI * 0.36;
        const bounceAngle = rel * maxAngle;

        rally += 1;
        if (rally > bestRally) bestRally = rally;
        ball.lastHitBy = playerNum;

        const isSmash = Math.abs(pad.vy) > 340 || (rally >= 6 && Math.abs(rel) < 0.25);
        const speedBoost = isSmash ? 1.13 : 1.055;
        ball.speed = Math.min(1120, Math.max(520, ball.speed * speedBoost));

        const dir = playerNum === 1 ? 1 : -1;
        ball.x = playerNum === 1 ? (pad.x + PADDLE_W + BALL_R + 1) : (pad.x - BALL_R - 1);
        ball.vx = Math.cos(bounceAngle) * ball.speed * dir;
        ball.vy = Math.sin(bounceAngle) * ball.speed;

        // Realistic Spin (Magnus curve from paddle motion!)
        ball.spin = Math.max(-540, Math.min(540, pad.vy * 0.55));

        pad.recoil = playerNum === 1 ? -9 : 9;
        pad.glow = 1;

        const prof = AI_PROFILES[difficulty] || AI_PROFILES.medium;
        aiAimOffset = (Math.random() - 0.5) * 2 * prof.error;

        const speedNorm = Math.min(1, (ball.speed - 480) / 600);
        sfx.paddleHit(speedNorm, isSmash);
        spawnSparks(ball.x, ball.y, isSmash ? '#fde047' : pad.color, isSmash ? 24 : 12, isSmash ? 1.35 : 0.9);
        if (isSmash) {
            spawnShockwave(ball.x, ball.y, '#fde047', 84);
            screenShake = 6;
            showBanner('⚡ SMASH!', '#fde047');
        }
        syncHUD();
    }

    // =========================================================================
    // Dazzling Championship Neon Renderer
    // =========================================================================
    function getBallColor() {
        if (rally >= 10 || ball.speed > 860) return '#f43f5e';
        if (rally >= 5 || ball.speed > 700) return '#fde047';
        return '#38bdf8';
    }

    function draw() {
        ctx.save();
        if (screenShake > 0.2) {
            ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
        }

        // 1. Rich Cyber-Stadium Table Surface
        const bgGrad = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.68);
        bgGrad.addColorStop(0, '#0d3142');
        bgGrad.addColorStop(0.55, '#081f2c');
        bgGrad.addColorStop(1, '#041018');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // Subtle court grid sheen
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
        ctx.lineWidth = 1;
        for (let gx = 50; gx < W; gx += 50) {
            ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
        }
        for (let gy = 50; gy < H; gy += 50) {
            ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
        }

        // Court outer boundary lines & center service line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 3;
        ctx.strokeRect(12, 12, W - 24, H - 24);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(12, H / 2); ctx.lineTo(W - 12, H / 2); ctx.stroke();

        // Center Circle
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, 68, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Holographic Score projected on table
        ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
        ctx.font = '900 130px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(score1), W * 0.28, H / 2);
        ctx.fillText(String(score2), W * 0.72, H / 2);

        // Dynamic Rippling Center Net
        ctx.save();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.moveTo(W / 2, 12);
        ctx.quadraticCurveTo(W / 2 + Math.sin(performance.now() * 0.04) * netRipple, H / 2, W / 2, H - 12);
        ctx.stroke();
        ctx.restore();

        // 2. Power-Up Orb
        if (powerOrb) {
            const s = 1 + Math.sin(powerOrb.pulse) * 0.12;
            ctx.save();
            ctx.translate(powerOrb.x, powerOrb.y);
            ctx.scale(s, s);
            ctx.shadowColor = powerOrb.color;
            ctx.shadowBlur = 24;
            ctx.fillStyle = powerOrb.color + '33';
            ctx.strokeStyle = powerOrb.color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, powerOrb.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.font = '20px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(powerOrb.emoji, 0, 1);
            ctx.restore();
        }

        // 3. Shockwaves
        shockwaves.forEach((sw) => {
            ctx.save();
            ctx.strokeStyle = sw.color;
            ctx.globalAlpha = Math.max(0, sw.life);
            ctx.lineWidth = 4 * sw.life;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        });

        // 4. Glowing Neon Paddles with Impact Recoil
        [p1, p2].forEach((p) => {
            const px = p.x + p.recoil;
            const py = p.y - p.h / 2;
            ctx.save();
            ctx.shadowColor = p.giantTimer > 0 ? '#10b981' : p.color;
            ctx.shadowBlur = 18 + p.glow * 22;
            const grad = ctx.createLinearGradient(px, py, px + PADDLE_W, py + p.h);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.25, p.giantTimer > 0 ? '#34d399' : p.color);
            grad.addColorStop(1, p.giantTimer > 0 ? '#059669' : p.colorDark);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(px, py, PADDLE_W, p.h, 8);
            ctx.fill();
            ctx.restore();
        });

        // 5. Ball Comet Trail & Glowing Ball
        const bCol = getBallColor();
        for (let i = 0; i < ball.trail.length; i++) {
            const t = ball.trail[i];
            const frac = (i + 1) / ball.trail.length;
            ctx.save();
            ctx.globalAlpha = frac * 0.42;
            ctx.fillStyle = bCol;
            ctx.beginPath();
            ctx.arc(t.x, t.y, BALL_R * frac * 0.92, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Spin aura ring if high spin
        if (Math.abs(ball.spin) > 120) {
            ctx.save();
            ctx.strokeStyle = '#e879f9';
            ctx.lineWidth = 2.5;
            ctx.globalAlpha = 0.7;
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, BALL_R + 5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        ctx.save();
        ctx.shadowColor = bCol;
        ctx.shadowBlur = 22;
        const ballGrad = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 2, ball.x, ball.y, BALL_R);
        ballGrad.addColorStop(0, '#ffffff');
        ballGrad.addColorStop(0.55, bCol);
        ballGrad.addColorStop(1, '#ffffff');
        ctx.fillStyle = ballGrad;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 6. Glowing Particles
        particles.forEach((pt) => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.life);
            ctx.shadowColor = pt.color;
            ctx.shadowBlur = 10;
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.r * pt.life, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        // 7. Flash Banner (SMASH / Power-Up)
        if (flashBanner.life > 0) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, flashBanner.life * 1.4);
            ctx.font = '900 34px Outfit, Cairo, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = flashBanner.color;
            ctx.shadowColor = flashBanner.color;
            ctx.shadowBlur = 18;
            ctx.fillText(flashBanner.text, W / 2, 76 - (1.1 - flashBanner.life) * 24);
            ctx.restore();
        }

        ctx.restore();
    }

    // =========================================================================
    // 60/120fps Animation Loop
    // =========================================================================
    let lastTs = performance.now();
    function loop(ts) {
        const dt = Math.min(0.033, (ts - lastTs) / 1000);
        lastTs = ts;
        update(dt);
        draw();
        requestAnimationFrame(loop);
    }

    // =========================================================================
    // Controls (Keyboard + Mouse + Multi-Touch)
    // =========================================================================
    function canvasCoords(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        return {
            x: ((clientX - rect.left) / rect.width) * W,
            y: ((clientY - rect.top) / rect.height) * H,
        };
    }

    canvas.addEventListener('mousemove', (e) => {
        if (mode === 'bot' && running && !paused) {
            mouseControlY = canvasCoords(e.clientX, e.clientY).y;
        }
    });

    canvas.addEventListener('pointerdown', (e) => {
        const pt = canvasCoords(e.clientX, e.clientY);
        const side = mode === 'bot' ? 1 : (pt.x < W / 2 ? 1 : 2);
        pointers.set(e.pointerId, { side, y: pt.y });
        canvas.setPointerCapture?.(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
        if (pointers.has(e.pointerId)) {
            const pt = canvasCoords(e.clientX, e.clientY);
            pointers.get(e.pointerId).y = pt.y;
        }
    });

    const releasePointer = (e) => pointers.delete(e.pointerId);
    canvas.addEventListener('pointerup', releasePointer);
    canvas.addEventListener('pointercancel', releasePointer);

    window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code) && running) e.preventDefault();
        keys[e.code] = true;
        if (e.code === 'Space' && running) togglePause();
    });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });

    // =========================================================================
    // UI Setup & Match Lifecycle
    // =========================================================================
    function startMatch() {
        score1 = 0;
        score2 = 0;
        rally = 0;
        bestRally = 0;
        p1.y = H / 2;
        p2.y = H / 2;
        p1.giantTimer = 0;
        p2.giantTimer = 0;
        p1.h = BASE_PADDLE_H;
        p2.h = BASE_PADDLE_H;
        powerOrb = null;
        powerSpawnTimer = 6;
        paused = false;
        running = true;
        setupOverlay?.classList.add('hidden');
        winOverlay?.classList.add('hidden');
        syncHUD();
        resetBall(Math.random() < 0.5 ? 1 : -1);
    }

    function togglePause() {
        if (!running) return;
        paused = !paused;
        if (pauseBtn) {
            pauseBtn.innerHTML = paused ? '<i class="fas fa-play"></i>' : '<i class="fas fa-pause"></i>';
        }
    }

    document.querySelectorAll('[data-pp-mode]').forEach((b) => {
        b.addEventListener('click', () => {
            mode = b.dataset.ppMode;
            document.querySelectorAll('[data-pp-mode]').forEach((x) => x.classList.toggle('active', x === b));
            if (diffGroupEl) diffGroupEl.style.display = mode === 'bot' ? 'block' : 'none';
            syncHUD();
        });
    });

    document.querySelectorAll('[data-pp-diff]').forEach((b) => {
        b.addEventListener('click', () => {
            difficulty = b.dataset.ppDiff;
            document.querySelectorAll('[data-pp-diff]').forEach((x) => x.classList.toggle('active', x === b));
            syncHUD();
        });
    });

    document.querySelectorAll('[data-pp-score]').forEach((b) => {
        b.addEventListener('click', () => {
            targetScore = Number(b.dataset.ppScore || 7);
            document.querySelectorAll('[data-pp-score]').forEach((x) => x.classList.toggle('active', x === b));
            syncHUD();
        });
    });

    document.querySelectorAll('[data-pp-power]').forEach((b) => {
        b.addEventListener('click', () => {
            powerUpsOn = b.dataset.ppPower === '1';
            document.querySelectorAll('[data-pp-power]').forEach((x) => x.classList.toggle('active', x === b));
        });
    });

    document.getElementById('ppStartBtn')?.addEventListener('click', startMatch);
    document.getElementById('ppRematchBtn')?.addEventListener('click', startMatch);
    document.getElementById('ppOpenSetupBtn')?.addEventListener('click', () => {
        running = false;
        winOverlay?.classList.add('hidden');
        setupOverlay?.classList.remove('hidden');
    });
    document.getElementById('ppMenuBtn')?.addEventListener('click', () => {
        running = false;
        winOverlay?.classList.add('hidden');
        setupOverlay?.classList.remove('hidden');
    });
    pauseBtn?.addEventListener('click', togglePause);

    function syncSoundBtn() {
        if (!soundBtn) return;
        soundBtn.classList.toggle('active', soundOn);
        soundBtn.innerHTML = soundOn ? '<i class="fas fa-volume-up"></i>' : '<i class="fas fa-volume-mute"></i>';
    }
    soundBtn?.addEventListener('click', () => {
        soundOn = !soundOn;
        localStorage.setItem('coffedz_pp_sound', soundOn ? '1' : '0');
        syncSoundBtn();
    });

    // Retina crisp canvas backing store
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    syncSoundBtn();
    syncHUD();
    requestAnimationFrame(loop);
})();
