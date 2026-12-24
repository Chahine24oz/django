/* ==========================================================================
   CoffeDZ — Royal Chess 2D Engine, Alpha-Beta AI, Vector Pieces & 60fps FX
   100% Offline, Full FIDE Rules (Castling, En Passant, Promotion, Check/Mate)
   ========================================================================== */
(function () {
    'use strict';

    const gridEl = document.getElementById('chGrid');
    if (!gridEl) return;

    const LANG = (document.documentElement.lang || 'en').slice(0, 2);
    const T = {
        ar: {
            whiteTurn: 'دور الأبيض ♔',
            blackTurn: 'دور الأسود ♚',
            aiThinking: 'الذكاء الاصطناعي يفكر... 🤔',
            check: '⚠️ كش ملك!',
            mateWhite: '🏆 كش مات! فاز الأبيض!',
            mateBlack: '🏆 كش مات! فاز الأسود!',
            stalemate: '🤝 تعادل (خنق / Stalemate)',
            drawMat: '🤝 تعادل لعدم كفاية القطع',
            timeWhite: '⏱️ انتهى وقت الأسود! فاز الأبيض!',
            timeBlack: '⏱️ انتهى وقت الأبيض! فاز الأسود!',
            youWhite: 'أنت (أبيض)',
            aiBlack: 'الذكاء الاصطناعي (أسود)',
            p1White: 'اللاعب 1 (أبيض)',
            p2Black: 'اللاعب 2 (أسود)',
            movesCount: 'عدد النقلات',
        },
        fr: {
            whiteTurn: 'Trait aux Blancs ♔',
            blackTurn: 'Trait aux Noirs ♚',
            aiThinking: 'L’IA réfléchit… 🤔',
            check: '⚠️ Échec au roi !',
            mateWhite: '🏆 Échec et mat ! Les Blancs gagnent !',
            mateBlack: '🏆 Échec et mat ! Les Noirs gagnent !',
            stalemate: '🤝 Pat (Match nul)',
            drawMat: '🤝 Nulle (matériel insuffisant)',
            timeWhite: '⏱️ Temps écoulé ! Les Blancs gagnent !',
            timeBlack: '⏱️ Temps écoulé ! Les Noirs gagnent !',
            youWhite: 'Vous (Blancs)',
            aiBlack: 'IA (Noirs)',
            p1White: 'Joueur 1 (Blancs)',
            p2Black: 'Joueur 2 (Noirs)',
            movesCount: 'Coups joués',
        },
        en: {
            whiteTurn: 'White to move ♔',
            blackTurn: 'Black to move ♚',
            aiThinking: 'AI is thinking… 🤔',
            check: '⚠️ Check!',
            mateWhite: '🏆 Checkmate! White wins!',
            mateBlack: '🏆 Checkmate! Black wins!',
            stalemate: '🤝 Draw by Stalemate',
            drawMat: '🤝 Draw — Insufficient Material',
            timeWhite: '⏱️ Time out! White wins!',
            timeBlack: '⏱️ Time out! Black wins!',
            youWhite: 'You (White)',
            aiBlack: 'AI Engine (Black)',
            p1White: 'Player 1 (White)',
            p2Black: 'Player 2 (Black)',
            movesCount: 'Total moves',
        },
    }[LANG] || {
        whiteTurn: 'White to move ♔',
        blackTurn: 'Black to move ♚',
        aiThinking: 'AI thinking…',
        check: '⚠️ Check!',
        mateWhite: '🏆 Checkmate! White wins!',
        mateBlack: '🏆 Checkmate! Black wins!',
        stalemate: '🤝 Stalemate',
        drawMat: '🤝 Insufficient Material',
        timeWhite: '⏱️ White wins on time!',
        timeBlack: '⏱️ Black wins on time!',
        youWhite: 'You (White)',
        aiBlack: 'AI (Black)',
        p1White: 'Player 1 (White)',
        p2Black: 'Player 2 (Black)',
        movesCount: 'Moves',
    };

    // =========================================================================
    // Crisp 2D Vector Staunton Chess Pieces (SVG)
    // =========================================================================
    function pieceSVG(piece) {
        const isW = piece[0] === 'w';
        const type = piece[1];
        const fill = isW ? '#fffdf7' : '#1e293b';
        const fill2 = isW ? '#f3e5c8' : '#0f172a';
        const stroke = isW ? '#291c11' : '#e2e8f0';
        const accent = isW ? '#d97706' : '#f5c451';

        const shapes = {
            P: `<path d="M22.5,9 C20.3,9 18.5,10.8 18.5,13 C18.5,14.5 19.3,15.8 20.5,16.5 C18.4,17.7 17,19.9 17,22.5 C17,24.7 18.1,26.6 19.8,27.8 C16.3,29.3 12.5,33.3 12.5,39.5 L32.5,39.5 C32.5,33.3 28.7,29.3 25.2,27.8 C26.9,26.6 28,24.7 28,22.5 C28,19.9 26.6,17.7 24.5,16.5 C25.7,15.8 26.5,14.5 26.5,13 C26.5,10.8 24.7,9 22.5,9 Z" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>
                <rect x="10.5" y="39" width="24" height="3.5" rx="1.6" fill="${fill2}" stroke="${stroke}" stroke-width="1.8"/>`,
            R: `<path d="M9,39 L36,39 L36,36 L9,36 Z M12,36 L12,32 L33,32 L33,36 Z M14,32 L14,17 L31,17 L31,32 Z M11,14 L11,9 L15,9 L15,11.5 L20,11.5 L20,9 L25,9 L25,11.5 L30,11.5 L30,9 L34,9 L34,14 L31,17 L14,17 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round"/>
                <line x1="14" y1="29.5" x2="31" y2="29.5" stroke="${accent}" stroke-width="1.6"/>`,
            N: `<path d="M22,10 C32.5,11 38.5,18 38,39 L15,39 C15,30 25,32.5 23,18" fill="${fill}" stroke="${stroke}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M24,18 C24.4,20.9 18.4,25.4 16,27 C13,29 13.2,31.3 11,31 C10,30.1 12.4,28 11,28 C10,28 11.2,29.2 10,30 C9,30 6,31 6,26 C6,24 12,14 12,14 C12,14 13.9,12.1 14,10.5 C13.3,9.5 13.5,8.5 13.5,7.5 C14.5,6.5 16.5,10 16.5,10 L18.5,10 C18.5,10 19.3,8 21,7 C22,7 22,10 22,10" fill="${fill}" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round"/>
                <circle cx="15" cy="15.5" r="1.4" fill="${accent}"/>
                <rect x="11" y="38.5" width="27" height="3.5" rx="1.6" fill="${fill2}" stroke="${stroke}" stroke-width="1.8"/>`,
            B: `<path d="M9,36 C12.4,35 19.1,36.4 22.5,34 C25.9,36.4 32.6,35 36,36 C36,36 37.6,36.5 39,38 C38.3,39 37.4,39 36,38.5 C32.6,37.5 25.9,39 22.5,37.5 C19.1,39 12.4,37.5 9,38.5 C7.6,39 6.7,39 6,38 C7.4,36.5 9,36 9,36 Z" fill="${fill2}" stroke="${stroke}" stroke-width="1.8"/>
                <path d="M15,32 C17.5,34.5 27.5,34.5 30,32 C30.5,30.5 30,30 30,30 C30,27.5 27.5,26 27.5,26 C33,24.5 33.5,14.5 22.5,10.5 C11.5,14.5 12,24.5 17.5,26 C17.5,26 15,27.5 15,30 C15,30 14.5,30.5 15,32 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round"/>
                <circle cx="22.5" cy="8" r="2.6" fill="${accent}" stroke="${stroke}" stroke-width="1.6"/>
                <path d="M22.5,15.5 L22.5,22 M19.5,18.5 L25.5,18.5" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>`,
            Q: `<path d="M9,26 C17.5,24.5 30,24.5 36,26 L38.5,13.5 L31,25 L30.7,10.9 L25.5,24.5 L22.5,10 L19.5,24.5 L14.3,10.9 L14,25 L6.5,13.5 L9,26 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round"/>
                <path d="M9,26 C9,28 10.5,28 11.5,30 C12.5,31.5 12.5,31 12,33.5 C10.5,34.5 11,36 11,36 C9.5,37.5 11,38.5 11,38.5 C17.5,39.5 27.5,39.5 34,38.5 C34,38.5 35.5,37.5 34,36 C34,36 34.5,34.5 33,33.5 C32.5,31 32.5,31.5 33.5,30 C34.5,28 36,28 36,26 C27.5,24.5 17.5,24.5 9,26 Z" fill="${fill2}" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round"/>
                <circle cx="6" cy="12" r="2.2" fill="${accent}" stroke="${stroke}" stroke-width="1.4"/>
                <circle cx="14" cy="9.5" r="2.2" fill="${accent}" stroke="${stroke}" stroke-width="1.4"/>
                <circle cx="22.5" cy="8.2" r="2.4" fill="${accent}" stroke="${stroke}" stroke-width="1.4"/>
                <circle cx="31" cy="9.5" r="2.2" fill="${accent}" stroke="${stroke}" stroke-width="1.4"/>
                <circle cx="39" cy="12" r="2.2" fill="${accent}" stroke="${stroke}" stroke-width="1.4"/>`,
            K: `<path d="M22.5,11.6 L22.5,5.5 M19.5,8.2 L25.5,8.2" stroke="${accent}" stroke-width="2.6" stroke-linecap="round"/>
                <path d="M22.5,25 C22.5,25 27,17.5 25.5,14.5 C25.5,14.5 24.5,12 22.5,12 C20.5,12 19.5,14.5 19.5,14.5 C18,17.5 22.5,25 22.5,25" fill="${fill}" stroke="${stroke}" stroke-width="1.9"/>
                <path d="M11.5,37 C17,40.5 27,40.5 32.5,37 L32.5,30 C32.5,30 41.5,25.5 38.5,19.5 C34.5,13 25,16 22.5,23.5 L22.5,27 L22.5,23.5 C19,16 9.5,13 6.5,19.5 C3.5,25.5 11.5,29.5 11.5,29.5 L11.5,37 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.9" stroke-linejoin="round"/>
                <path d="M11.5,30 C17,27 27,27 32.5,30 M11.5,33.5 C17,30.5 27,30.5 32.5,33.5 M11.5,37 C17,34 27,34 32.5,37" fill="none" stroke="${accent}" stroke-width="1.6"/>`,
        };
        return `<svg viewBox="0 0 45 45" aria-hidden="true">${shapes[type] || ''}</svg>`;
    }

    const UNI_ICONS = {
        wP: '♙', wN: '♘', wB: '♗', wR: '♖', wQ: '♕', wK: '♔',
        bP: '♟', bN: '♞', bB: '♝', bR: '♜', bQ: '♛', bK: '♚',
    };

    // =========================================================================
    // Mastered Web Audio Chess Sound Engine (Stereo Room Reverb + Weighted Wood)
    // =========================================================================
    class ChessAudio {
        constructor() {
            this.ctx = null;
            this.master = null;
            this.noiseBuf = null;
            this.muted = localStorage.getItem('coffedz_chess_mute') === '1';
        }
        ensure() {
            if (this.muted) return null;
            if (!this.ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                this.ctx = new AC();
                const comp = this.ctx.createDynamicsCompressor();
                comp.threshold.value = -14;
                comp.ratio.value = 5;
                const gain = this.ctx.createGain();
                gain.gain.value = 1.25;
                gain.connect(comp);
                // Procedural warm wooden hall reverb
                try {
                    const sr = this.ctx.sampleRate;
                    const ir = this.ctx.createBuffer(2, Math.floor(sr * 0.45), sr);
                    for (let ch = 0; ch < 2; ch++) {
                        const d = ir.getChannelData(ch);
                        for (let i = 0; i < d.length; i++) {
                            d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.6);
                        }
                    }
                    const conv = this.ctx.createConvolver();
                    conv.buffer = ir;
                    const wet = this.ctx.createGain();
                    wet.gain.value = 0.2;
                    gain.connect(conv);
                    conv.connect(wet);
                    wet.connect(comp);
                } catch (_) {}
                comp.connect(this.ctx.destination);
                this.master = gain;

                const sr = this.ctx.sampleRate;
                const nb = this.ctx.createBuffer(1, sr, sr);
                const nd = nb.getChannelData(0);
                for (let i = 0; i < sr; i++) nd[i] = Math.random() * 2 - 1;
                this.noiseBuf = nb;
            }
            if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
            return this.ctx;
        }
        woodThock(freq = 165, peak = 0.34, delay = 0) {
            const c = this.ensure();
            if (!c) return;
            const now = c.currentTime + delay;
            // Warm weighted wood resonance
            const o = c.createOscillator();
            const g = c.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(freq * 1.45, now);
            o.frequency.exponentialRampToValueAtTime(freq * 0.62, now + 0.065);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.exponentialRampToValueAtTime(peak, now + 0.005);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
            o.connect(g); g.connect(this.master);
            o.start(now); o.stop(now + 0.1);

            // Crisp click transient
            if (this.noiseBuf) {
                const s = c.createBufferSource();
                s.buffer = this.noiseBuf;
                const f = c.createBiquadFilter();
                f.type = 'bandpass';
                f.frequency.setValueAtTime(1400, now);
                f.Q.value = 2.2;
                const ng = c.createGain();
                ng.gain.setValueAtTime(peak * 0.65, now);
                ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
                s.connect(f); f.connect(ng); ng.connect(this.master);
                s.start(now); s.stop(now + 0.04);
            }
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
            g.gain.exponentialRampToValueAtTime(peak, now + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            o.connect(g); g.connect(this.master);
            o.start(now); o.stop(now + dur + 0.02);
        }
        move() { this.woodThock(175, 0.32, 0); }
        capture() {
            this.woodThock(240, 0.36, 0);
            this.woodThock(125, 0.40, 0.045);
            this.tone(92, 0.14, 'sine', 0.26, 0.02);
        }
        castle() {
            this.woodThock(180, 0.32, 0);
            this.woodThock(215, 0.32, 0.11);
            this.tone(659.25, 0.18, 'triangle', 0.14, 0.14);
            this.tone(987.77, 0.24, 'triangle', 0.14, 0.21);
        }
        check() {
            // Resonant royal brass warning sting
            this.tone(440, 0.26, 'sawtooth', 0.12, 0);
            this.tone(554.37, 0.28, 'triangle', 0.18, 0.05);
            this.tone(880, 0.38, 'sine', 0.18, 0.1);
        }
        promote() {
            [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
                this.tone(f, 0.3, 'triangle', 0.2, i * 0.06);
            });
        }
        checkmate() {
            const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
            chord.forEach((f, i) => this.tone(f, 0.65, 'triangle', 0.18, i * 0.07));
        }
    }
    const sfx = new ChessAudio();

    // =========================================================================
    // 60fps Canvas Visual FX Engine (Capture Sparks, Check Pulse, Fireworks)
    // =========================================================================
    class ChessFX {
        constructor() {
            this.particles = [];
            this.rings = [];
            this.running = false;
            this.lastTs = 0;
        }
        getCanvas() {
            const c = document.getElementById('chFxCanvas');
            if (!c) return null;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = Math.max(100, c.clientWidth);
            const h = Math.max(100, c.clientHeight);
            if (c.width !== Math.floor(w * dpr) || c.height !== Math.floor(h * dpr)) {
                c.width = Math.floor(w * dpr);
                c.height = Math.floor(h * dpr);
            }
            return { c, ctx: c.getContext('2d'), w, h, dpr };
        }
        sqCenter(r, col, w, h) {
            const vr = flipped ? 7 - r : r;
            const vc = flipped ? 7 - col : col;
            return { x: ((vc + 0.5) / 8) * w, y: ((vr + 0.5) / 8) * h };
        }
        wake() {
            if (this.running) return;
            this.running = true;
            this.lastTs = performance.now();
            requestAnimationFrame((t) => this.tick(t));
        }
        burstAt(r, col, colors, count = 28, ringColor = '#fde047', maxR = 72) {
            const info = this.getCanvas();
            if (!info) return;
            const pt = this.sqCenter(r, col, info.w, info.h);
            this.rings.push({ x: pt.x, y: pt.y, r: 6, maxR, color: ringColor, life: 1 });
            for (let i = 0; i < count; i++) {
                const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
                const spd = 80 + Math.random() * 210;
                this.particles.push({
                    x: pt.x, y: pt.y,
                    vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 20,
                    r: 2.8 + Math.random() * 3.8,
                    color: colors[i % colors.length],
                    life: 1, decay: 1.35 + Math.random() * 0.9,
                });
            }
            this.wake();
        }
        fireworks() {
            const colors = ['#fde047', '#38bdf8', '#f43f5e', '#22c55e', '#ffffff'];
            [[3, 3], [2, 5], [5, 2], [4, 4]].forEach(([r, c], idx) => {
                setTimeout(() => this.burstAt(r, c, colors, 36, colors[idx % colors.length], 110), idx * 180);
            });
        }
        tick(ts) {
            const info = this.getCanvas();
            if (!info) { this.running = false; return; }
            const { ctx, w, h, dpr } = info;
            const dt = Math.min(0.033, (ts - this.lastTs) / 1000);
            this.lastTs = ts;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);

            for (let i = this.rings.length - 1; i >= 0; i--) {
                const rg = this.rings[i];
                rg.r += (rg.maxR - rg.r) * Math.min(1, dt * 10);
                rg.life -= dt * 2.1;
                if (rg.life <= 0) { this.rings.splice(i, 1); continue; }
                ctx.save();
                ctx.globalAlpha = Math.max(0, rg.life);
                ctx.strokeStyle = rg.color;
                ctx.shadowColor = rg.color;
                ctx.shadowBlur = 14;
                ctx.lineWidth = 4 * rg.life;
                ctx.beginPath();
                ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.vy += 260 * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vx *= 0.95;
                p.vy *= 0.95;
                p.life -= p.decay * dt;
                if (p.life <= 0) { this.particles.splice(i, 1); continue; }
                ctx.save();
                ctx.globalAlpha = Math.max(0, p.life);
                ctx.fillStyle = p.color;
                ctx.shadowColor = p.color;
                ctx.shadowBlur = 9;
                ctx.beginPath();
                ctx.arc(p.x, p.y, Math.max(0.8, p.r * p.life), 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            if (this.particles.length || this.rings.length) requestAnimationFrame((t) => this.tick(t));
            else { ctx.clearRect(0, 0, w, h); this.running = false; }
        }
    }
    const fx = new ChessFX();

    // =========================================================================
    // Complete FIDE Chess Rules Engine
    // =========================================================================
    const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const PIECE_VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

    // Piece-Square Tables (from White's perspective; mirrored for Black)
    const PST = {
        P: [
            [0,0,0,0,0,0,0,0],[50,50,50,50,50,50,50,50],[10,10,20,30,30,20,10,10],
            [5,5,10,25,25,10,5,5],[0,0,0,20,20,0,0,0],[5,-5,-10,0,0,-10,-5,5],
            [5,10,10,-20,-20,10,10,5],[0,0,0,0,0,0,0,0]
        ],
        N: [
            [-50,-40,-30,-30,-30,-30,-40,-50],[-40,-20,0,0,0,0,-20,-40],[-30,0,10,15,15,10,0,-30],
            [-30,5,15,20,20,15,5,-30],[-30,0,15,20,20,15,0,-30],[-30,5,10,15,15,10,5,-30],
            [-40,-20,0,5,5,0,-20,-40],[-50,-40,-30,-30,-30,-30,-40,-50]
        ],
        B: [
            [-20,-10,-10,-10,-10,-10,-10,-20],[-10,0,0,0,0,0,0,-10],[-10,0,5,10,10,5,0,-10],
            [-10,5,5,10,10,5,5,-10],[-10,0,10,10,10,10,0,-10],[-10,10,10,10,10,10,10,-10],
            [-10,5,0,0,0,0,5,-10],[-20,-10,-10,-10,-10,-10,-10,-20]
        ],
        R: [
            [0,0,0,0,0,0,0,0],[5,10,10,10,10,10,10,5],[-5,0,0,0,0,0,0,-5],
            [-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],[-5,0,0,0,0,0,0,-5],
            [-5,0,0,0,0,0,0,-5],[0,0,0,5,5,0,0,0]
        ],
        Q: [
            [-20,-10,-10,-5,-5,-10,-10,-20],[-10,0,0,0,0,0,0,-10],[-10,0,5,5,5,5,0,-10],
            [-5,0,5,5,5,5,0,-5],[0,0,5,5,5,5,0,-5],[-10,5,5,5,5,5,0,-10],
            [-10,0,5,0,0,0,0,-10],[-20,-10,-10,-5,-5,-10,-10,-20]
        ],
        K: [
            [-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],
            [-30,-40,-40,-50,-50,-40,-40,-30],[-30,-40,-40,-50,-50,-40,-40,-30],
            [-20,-30,-30,-40,-40,-30,-30,-20],[-10,-20,-20,-20,-20,-20,-20,-10],
            [20,20,0,0,0,0,20,20],[20,30,10,0,0,10,30,20]
        ],
    };

    let board = [];
    let turn = 'w';
    let castling = { wK: true, wQ: true, bK: true, bQ: true };
    let epTarget = null; // { r, c } or null
    let history = [];    // stack of snapshots for Undo + SAN
    let selected = null;
    let legalForSelected = [];
    let lastMove = null;
    let hintMove = null;
    let pendingPromo = null;
    let gameOver = false;
    let aiBusy = false;

    // Settings
    let mode = 'bot';
    let difficulty = 'medium';
    let baseTimeSec = 600;
    let clocks = { w: 600, b: 600 };
    let clockInterval = null;
    let flipped = false;

    function initialBoard() {
        return [
            ['bR','bN','bB','bQ','bK','bB','bN','bR'],
            ['bP','bP','bP','bP','bP','bP','bP','bP'],
            [null,null,null,null,null,null,null,null],
            [null,null,null,null,null,null,null,null],
            [null,null,null,null,null,null,null,null],
            [null,null,null,null,null,null,null,null],
            ['wP','wP','wP','wP','wP','wP','wP','wP'],
            ['wR','wN','wB','wQ','wK','wB','wN','wR'],
        ];
    }

    function inBounds(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
    function opp(color) { return color === 'w' ? 'b' : 'w'; }

    function findKing(b, color) {
        const target = color + 'K';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (b[r][c] === target) return { r, c };
            }
        }
        return null;
    }

    function isSquareAttacked(b, tr, tc, byColor) {
        // Pawn attacks
        const pDir = byColor === 'w' ? 1 : -1;
        for (const dc of [-1, 1]) {
            const r = tr + pDir, c = tc + dc;
            if (inBounds(r, c) && b[r][c] === byColor + 'P') return true;
        }
        // Knight attacks
        const kDeltas = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
        for (const [dr, dc] of kDeltas) {
            const r = tr + dr, c = tc + dc;
            if (inBounds(r, c) && b[r][c] === byColor + 'N') return true;
        }
        // King attacks
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (!dr && !dc) continue;
                const r = tr + dr, c = tc + dc;
                if (inBounds(r, c) && b[r][c] === byColor + 'K') return true;
            }
        }
        // Sliding (Rook/Queen orthogonal, Bishop/Queen diagonal)
        const dirs = [
            [-1,0,'R'],[1,0,'R'],[0,-1,'R'],[0,1,'R'],
            [-1,-1,'B'],[-1,1,'B'],[1,-1,'B'],[1,1,'B']
        ];
        for (const [dr, dc, kind] of dirs) {
            let r = tr + dr, c = tc + dc;
            while (inBounds(r, c)) {
                const p = b[r][c];
                if (p) {
                    if (p[0] === byColor && (p[1] === kind || p[1] === 'Q')) return true;
                    break;
                }
                r += dr; c += dc;
            }
        }
        return false;
    }

    function inCheck(b, color) {
        const k = findKing(b, color);
        return k ? isSquareAttacked(b, k.r, k.c, opp(color)) : false;
    }

    function pseudoMoves(b, r, c, cast, ep) {
        const p = b[r][c];
        if (!p) return [];
        const color = p[0], type = p[1], enemy = opp(color);
        const moves = [];

        if (type === 'P') {
            const dir = color === 'w' ? -1 : 1;
            const startR = color === 'w' ? 6 : 1;
            const promoR = color === 'w' ? 0 : 7;
            if (inBounds(r + dir, c) && !b[r + dir][c]) {
                moves.push({ fr: r, fc: c, tr: r + dir, tc: c, promo: r + dir === promoR });
                if (r === startR && !b[r + 2 * dir][c]) {
                    moves.push({ fr: r, fc: c, tr: r + 2 * dir, tc: c, doublePush: true });
                }
            }
            for (const dc of [-1, 1]) {
                const nr = r + dir, nc = c + dc;
                if (!inBounds(nr, nc)) continue;
                if (b[nr][nc] && b[nr][nc][0] === enemy) {
                    moves.push({ fr: r, fc: c, tr: nr, tc: nc, capture: true, promo: nr === promoR });
                } else if (ep && ep.r === nr && ep.c === nc) {
                    moves.push({ fr: r, fc: c, tr: nr, tc: nc, capture: true, enPassant: true });
                }
            }
        } else if (type === 'N') {
            for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
                const nr = r + dr, nc = c + dc;
                if (inBounds(nr, nc) && (!b[nr][nc] || b[nr][nc][0] === enemy)) {
                    moves.push({ fr: r, fc: c, tr: nr, tc: nc, capture: Boolean(b[nr][nc]) });
                }
            }
        } else if (type === 'B' || type === 'R' || type === 'Q') {
            const dirs = [];
            if (type !== 'B') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
            if (type !== 'R') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
            for (const [dr, dc] of dirs) {
                let nr = r + dr, nc = c + dc;
                while (inBounds(nr, nc)) {
                    if (!b[nr][nc]) {
                        moves.push({ fr: r, fc: c, tr: nr, tc: nc });
                    } else {
                        if (b[nr][nc][0] === enemy) moves.push({ fr: r, fc: c, tr: nr, tc: nc, capture: true });
                        break;
                    }
                    nr += dr; nc += dc;
                }
            }
        } else if (type === 'K') {
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    if (!dr && !dc) continue;
                    const nr = r + dr, nc = c + dc;
                    if (inBounds(nr, nc) && (!b[nr][nc] || b[nr][nc][0] === enemy)) {
                        moves.push({ fr: r, fc: c, tr: nr, tc: nc, capture: Boolean(b[nr][nc]) });
                    }
                }
            }
            // Castling
            const homeR = color === 'w' ? 7 : 0;
            if (r === homeR && c === 4 && !inCheck(b, color)) {
                if (cast[color + 'K'] && !b[homeR][5] && !b[homeR][6] && b[homeR][7] === color + 'R') {
                    if (!isSquareAttacked(b, homeR, 5, enemy) && !isSquareAttacked(b, homeR, 6, enemy)) {
                        moves.push({ fr: r, fc: c, tr: homeR, tc: 6, castle: 'K' });
                    }
                }
                if (cast[color + 'Q'] && !b[homeR][3] && !b[homeR][2] && !b[homeR][1] && b[homeR][0] === color + 'R') {
                    if (!isSquareAttacked(b, homeR, 3, enemy) && !isSquareAttacked(b, homeR, 2, enemy)) {
                        moves.push({ fr: r, fc: c, tr: homeR, tc: 2, castle: 'Q' });
                    }
                }
            }
        }
        return moves;
    }

    function applyMoveClone(b, cast, m, promoPiece = 'Q') {
        const nb = b.map((row) => row.slice());
        const nc = { ...cast };
        const p = nb[m.fr][m.fc];
        const color = p[0];
        nb[m.fr][m.fc] = null;
        if (m.enPassant) nb[m.fr][m.tc] = null;
        nb[m.tr][m.tc] = m.promo ? (color + promoPiece) : p;
        if (m.castle === 'K') { nb[m.tr][5] = nb[m.tr][7]; nb[m.tr][7] = null; }
        if (m.castle === 'Q') { nb[m.tr][3] = nb[m.tr][0]; nb[m.tr][0] = null; }

        if (p === 'wK') { nc.wK = false; nc.wQ = false; }
        if (p === 'bK') { nc.bK = false; nc.bQ = false; }
        if ((m.fr === 7 && m.fc === 0) || (m.tr === 7 && m.tc === 0)) nc.wQ = false;
        if ((m.fr === 7 && m.fc === 7) || (m.tr === 7 && m.tc === 7)) nc.wK = false;
        if ((m.fr === 0 && m.fc === 0) || (m.tr === 0 && m.tc === 0)) nc.bQ = false;
        if ((m.fr === 0 && m.fc === 7) || (m.tr === 0 && m.tc === 7)) nc.bK = false;

        const nextEp = m.doublePush ? { r: (m.fr + m.tr) / 2, c: m.fc } : null;
        return { board: nb, castling: nc, epTarget: nextEp };
    }

    function generateLegalMoves(b, color, cast, ep) {
        const legal = [];
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (b[r][c] && b[r][c][0] === color) {
                    const pMoves = pseudoMoves(b, r, c, cast, ep);
                    for (const m of pMoves) {
                        const res = applyMoveClone(b, cast, m, 'Q');
                        if (!inCheck(res.board, color)) legal.push(m);
                    }
                }
            }
        }
        return legal;
    }

    function isInsufficientMaterial(b) {
        const pieces = [];
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (b[r][c] && b[r][c][1] !== 'K') pieces.push(b[r][c][1]);
            }
        }
        if (pieces.length === 0) return true;
        if (pieces.length === 1 && (pieces[0] === 'N' || pieces[0] === 'B')) return true;
        return false;
    }

    // =========================================================================
    // Smart Alpha-Beta Minimax Chess AI
    // =========================================================================
    function evaluateBoard(b) {
        let score = 0;
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = b[r][c];
                if (!p) continue;
                const color = p[0], type = p[1];
                const pstR = color === 'w' ? r : 7 - r;
                const val = PIECE_VAL[type] + (PST[type]?.[pstR]?.[c] || 0);
                score += color === 'w' ? val : -val;
            }
        }
        return score;
    }

    function orderMoves(b, moves) {
        return moves.sort((a, z) => {
            const va = (a.capture ? 10 * (PIECE_VAL[b[a.tr][a.tc]?.[1] || 'P']) : 0) + (a.promo ? 800 : 0) + (a.castle ? 60 : 0);
            const vz = (z.capture ? 10 * (PIECE_VAL[b[z.tr][z.tc]?.[1] || 'P']) : 0) + (z.promo ? 800 : 0) + (z.castle ? 60 : 0);
            return vz - va;
        });
    }

    function alphaBeta(b, depth, alpha, beta, maximizing, cast, ep) {
        const color = maximizing ? 'w' : 'b';
        const moves = generateLegalMoves(b, color, cast, ep);
        if (moves.length === 0) {
            if (inCheck(b, color)) return maximizing ? (-100000 - depth) : (100000 + depth);
            return 0; // stalemate
        }
        if (depth === 0) return evaluateBoard(b);

        orderMoves(b, moves);
        if (maximizing) {
            let best = -Infinity;
            for (const m of moves) {
                const next = applyMoveClone(b, cast, m, 'Q');
                const val = alphaBeta(next.board, depth - 1, alpha, beta, false, next.castling, next.epTarget);
                if (val > best) best = val;
                if (best > alpha) alpha = best;
                if (beta <= alpha) break;
            }
            return best;
        } else {
            let best = Infinity;
            for (const m of moves) {
                const next = applyMoveClone(b, cast, m, 'Q');
                const val = alphaBeta(next.board, depth - 1, alpha, beta, true, next.castling, next.epTarget);
                if (val < best) best = val;
                if (best < beta) beta = best;
                if (beta <= alpha) break;
            }
            return best;
        }
    }

    function computeBestMove(color, level) {
        const moves = generateLegalMoves(board, color, castling, epTarget);
        if (!moves.length) return null;
        orderMoves(board, moves);

        const depth = level === 'hard' ? 3 : level === 'medium' ? 2 : 1;
        const maximizing = color === 'w';
        const scored = moves.map((m) => {
            const next = applyMoveClone(board, castling, m, 'Q');
            const val = alphaBeta(next.board, depth - 1, -Infinity, Infinity, !maximizing, next.castling, next.epTarget);
            const jitter = level === 'easy' ? (Math.random() - 0.5) * 140 : level === 'medium' ? (Math.random() - 0.5) * 18 : 0;
            return { move: m, score: val + jitter };
        });

        scored.sort((a, b) => maximizing ? (b.score - a.score) : (a.score - b.score));
        return scored[0].move;
    }

    // =========================================================================
    // Execute Move, Algebraic SAN, Clocks & Rendering
    // =========================================================================
    function formatSAN(b, m, promoPiece, gaveCheck, gaveMate) {
        if (m.castle === 'K') return 'O-O' + (gaveMate ? '#' : gaveCheck ? '+' : '');
        if (m.castle === 'Q') return 'O-O-O' + (gaveMate ? '#' : gaveCheck ? '+' : '');
        const p = b[m.fr][m.fc];
        const pt = p[1] === 'P' ? (m.capture ? FILES[m.fc] : '') : p[1];
        const cap = m.capture ? 'x' : '';
        const sq = FILES[m.tc] + (8 - m.tr);
        const pr = m.promo ? '=' + promoPiece : '';
        const chk = gaveMate ? '#' : gaveCheck ? '+' : '';
        return `${pt}${cap}${sq}${pr}${chk}`;
    }

    function commitMove(m, promoPiece = 'Q') {
        const prevBoard = board.map((row) => row.slice());
        const capturedPiece = m.enPassant ? prevBoard[m.fr][m.tc] : prevBoard[m.tr][m.tc];
        const movingColor = turn;
        const res = applyMoveClone(board, castling, m, promoPiece);

        const nextTurn = opp(turn);
        const nextMoves = generateLegalMoves(res.board, nextTurn, res.castling, res.epTarget);
        const gaveCheck = inCheck(res.board, nextTurn);
        const gaveMate = gaveCheck && nextMoves.length === 0;
        const san = formatSAN(prevBoard, m, promoPiece, gaveCheck, gaveMate);

        history.push({
            board: prevBoard,
            castling: { ...castling },
            epTarget: epTarget ? { ...epTarget } : null,
            turn,
            lastMove,
            capturedPiece,
            san,
        });

        board = res.board;
        castling = res.castling;
        epTarget = res.epTarget;
        turn = nextTurn;
        lastMove = m;
        selected = null;
        legalForSelected = [];
        hintMove = null;

        // Pro Sound & 60fps Visual FX!
        if (gaveMate) {
            sfx.checkmate();
            fx.fireworks();
            shakeFrame();
        } else if (m.promo) {
            sfx.promote();
            fx.burstAt(m.tr, m.tc, ['#fde047', '#ffffff', '#f59e0b'], 38, '#fde047', 96);
        } else if (gaveCheck) {
            sfx.check();
            const k = findKing(board, nextTurn);
            if (k) fx.burstAt(k.r, k.c, ['#ef4444', '#fca5a5', '#fde047'], 30, '#ef4444', 86);
            shakeFrame();
        } else if (m.castle) {
            sfx.castle();
            fx.burstAt(m.tr, m.tc, ['#fde047', '#ffffff', '#38bdf8'], 24, '#fde047', 74);
        } else if (m.capture) {
            sfx.capture();
            fx.burstAt(m.tr, m.tc, ['#ef4444', '#fde047', '#ffffff'], 32, '#f59e0b', 78);
            shakeFrame();
        } else {
            sfx.move();
        }

        renderAll();

        // Check Endgames
        if (nextMoves.length === 0) {
            endGame(
                gaveCheck ? (movingColor === 'w' ? T.mateWhite : T.mateBlack) : T.stalemate,
                gaveCheck ? '👑' : '🤝'
            );
            return;
        }
        if (isInsufficientMaterial(board)) {
            endGame(T.drawMat, '🤝');
            return;
        }

        // Trigger AI turn if vs Bot
        if (mode === 'bot' && turn === 'b' && !gameOver) {
            aiBusy = true;
            updateStatusBanner();
            setTimeout(() => {
                const best = computeBestMove('b', difficulty);
                aiBusy = false;
                if (best && !gameOver && turn === 'b') commitMove(best, 'Q');
            }, 340);
        }
    }

    function shakeFrame() {
        const frame = document.getElementById('chBoardFrame');
        if (!frame) return;
        frame.classList.remove('shake');
        void frame.offsetWidth;
        frame.classList.add('shake');
    }

    function endGame(titleText, icon = '🏆') {
        gameOver = true;
        clearInterval(clockInterval);
        const modal = document.getElementById('chEndModal');
        document.getElementById('chEndIcon').textContent = icon;
        document.getElementById('chEndTitle').textContent = titleText;
        document.getElementById('chEndSub').textContent = `${T.movesCount}: ${history.length}`;
        modal?.classList.add('open');
        updateStatusBanner(titleText);
    }

    // =========================================================================
    // Rendering Board, Pieces, Captured Material, History & Clocks
    // =========================================================================
    function buildGridSquares() {
        gridEl.innerHTML = '';
        for (let vr = 0; vr < 8; vr++) {
            for (let vc = 0; vc < 8; vc++) {
                const r = flipped ? 7 - vr : vr;
                const c = flipped ? 7 - vc : vc;
                const sq = document.createElement('div');
                sq.className = `ch-sq ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
                sq.dataset.r = r;
                sq.dataset.c = c;
                if (vc === 0) {
                    const rk = document.createElement('span');
                    rk.className = 'ch-coord-rank';
                    rk.textContent = String(8 - r);
                    sq.appendChild(rk);
                }
                if (vr === 7) {
                    const fl = document.createElement('span');
                    fl.className = 'ch-coord-file';
                    fl.textContent = FILES[c];
                    sq.appendChild(fl);
                }
                sq.addEventListener('click', () => onSquareClick(r, c));
                gridEl.appendChild(sq);
            }
        }
    }

    function renderSquaresState() {
        const kingInCheck = inCheck(board, turn) ? findKing(board, turn) : null;
        gridEl.querySelectorAll('.ch-sq').forEach((sq) => {
            const r = Number(sq.dataset.r), c = Number(sq.dataset.c);
            sq.classList.remove('selected', 'last-from', 'last-to', 'legal-move', 'legal-capture', 'in-check', 'hint-sq');
            if (selected && selected.r === r && selected.c === c) sq.classList.add('selected');
            if (lastMove) {
                if (lastMove.fr === r && lastMove.fc === c) sq.classList.add('last-from');
                if (lastMove.tr === r && lastMove.tc === c) sq.classList.add('last-to');
            }
            if (hintMove && ((hintMove.fr === r && hintMove.fc === c) || (hintMove.tr === r && hintMove.tc === c))) {
                sq.classList.add('hint-sq');
            }
            if (kingInCheck && kingInCheck.r === r && kingInCheck.c === c) sq.classList.add('in-check');
            const lm = legalForSelected.find((m) => m.tr === r && m.tc === c);
            if (lm) sq.classList.add(lm.capture ? 'legal-capture' : 'legal-move');
        });
    }

    function renderPieces() {
        const layer = document.getElementById('chPiecesLayer');
        if (!layer) return;
        layer.innerHTML = '';
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = board[r][c];
                if (!p) continue;
                const vr = flipped ? 7 - r : r;
                const vc = flipped ? 7 - c : c;
                const el = document.createElement('div');
                el.className = 'ch-piece' + (selected && selected.r === r && selected.c === c ? ' lifted' : '');
                el.style.transform = `translate3d(${vc * 100}%, ${vr * 100}%, 0)`;
                el.innerHTML = pieceSVG(p);
                layer.appendChild(el);
            }
        }
    }

    function renderCapturedAndBars() {
        const capW = [], capB = [];
        let matW = 0, matB = 0;
        const pts = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = board[r][c];
                if (!p) continue;
                if (p[0] === 'w') matW += pts[p[1]];
                else matB += pts[p[1]];
            }
        }
        history.forEach((h) => {
            if (!h.capturedPiece) return;
            if (h.capturedPiece[0] === 'b') capW.push(UNI_ICONS[h.capturedPiece]);
            else capB.push(UNI_ICONS[h.capturedPiece]);
        });

        const topColor = flipped ? 'w' : 'b';
        const botColor = flipped ? 'b' : 'w';
        const nameFor = (col) => col === 'w'
            ? (mode === 'bot' ? T.youWhite : T.p1White)
            : (mode === 'bot' ? T.aiBlack : T.p2Black);

        document.getElementById('chTopName').textContent = nameFor(topColor);
        document.getElementById('chBottomName').textContent = nameFor(botColor);
        document.getElementById('chTopAvatar').textContent = topColor === 'w' ? '♔' : '♚';
        document.getElementById('chBottomAvatar').textContent = botColor === 'w' ? '♔' : '♚';
        document.getElementById('chTopAvatar').className = `ch-avatar ${topColor === 'w' ? 'white-av' : 'black-av'}`;
        document.getElementById('chBottomAvatar').className = `ch-avatar ${botColor === 'w' ? 'white-av' : 'black-av'}`;

        document.getElementById('chTopBar').classList.toggle('active-turn', !gameOver && turn === topColor);
        document.getElementById('chBottomBar').classList.toggle('active-turn', !gameOver && turn === botColor);

        const renderCap = (elId, list, adv) => {
            const el = document.getElementById(elId);
            if (!el) return;
            el.innerHTML = list.join('') + (adv > 0 ? `<span class="ch-adv-pill">+${adv}</span>` : '');
        };
        renderCap('chTopCaptured', topColor === 'w' ? capW : capB, topColor === 'w' ? matW - matB : matB - matW);
        renderCap('chBottomCaptured', botColor === 'w' ? capW : capB, botColor === 'w' ? matW - matB : matB - matW);
    }

    function renderHistory() {
        const box = document.getElementById('chHistoryBox');
        if (!box) return;
        let html = '';
        for (let i = 0; i < history.length; i += 2) {
            const num = Math.floor(i / 2) + 1;
            const wSan = history[i]?.san || '';
            const bSan = history[i + 1]?.san || '';
            html += `<div class="ch-move-row"><span class="ch-move-num">${num}.</span><span class="ch-move-san">${wSan}</span><span class="ch-move-san">${bSan}</span></div>`;
        }
        box.innerHTML = html;
        box.scrollTop = box.scrollHeight;
    }

    function updateStatusBanner(overrideText = '') {
        const el = document.getElementById('chStatusBanner');
        if (!el) return;
        const chk = !gameOver && inCheck(board, turn);
        el.classList.toggle('check', chk);
        if (overrideText) { el.textContent = overrideText; return; }
        if (aiBusy) { el.textContent = T.aiThinking; return; }
        const base = turn === 'w' ? T.whiteTurn : T.blackTurn;
        el.textContent = chk ? `${T.check} · ${base}` : base;
    }

    function fmtClock(sec) {
        if (baseTimeSec <= 0) return '∞';
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function renderClocks() {
        const topColor = flipped ? 'w' : 'b';
        const botColor = flipped ? 'b' : 'w';
        const tEl = document.getElementById('chTopClock');
        const bEl = document.getElementById('chBottomClock');
        if (tEl) {
            tEl.textContent = fmtClock(clocks[topColor]);
            tEl.classList.toggle('low', baseTimeSec > 0 && clocks[topColor] <= 30);
        }
        if (bEl) {
            bEl.textContent = fmtClock(clocks[botColor]);
            bEl.classList.toggle('low', baseTimeSec > 0 && clocks[botColor] <= 30);
        }
    }

    function renderAll() {
        renderSquaresState();
        renderPieces();
        renderCapturedAndBars();
        renderHistory();
        updateStatusBanner();
        renderClocks();
    }

    // =========================================================================
    // Interaction & Promotion Picker
    // =========================================================================
    function onSquareClick(r, c) {
        if (gameOver || aiBusy || pendingPromo) return;
        if (mode === 'bot' && turn === 'b') return;

        // If clicking a legal target for the selected piece -> move!
        const chosen = legalForSelected.find((m) => m.tr === r && m.tc === c);
        if (chosen) {
            if (chosen.promo) {
                openPromotionModal(chosen, turn);
            } else {
                commitMove(chosen);
            }
            return;
        }

        // Otherwise select own piece
        const p = board[r][c];
        if (p && p[0] === turn) {
            selected = { r, c };
            const allLegal = generateLegalMoves(board, turn, castling, epTarget);
            legalForSelected = allLegal.filter((m) => m.fr === r && m.fc === c);
        } else {
            selected = null;
            legalForSelected = [];
        }
        renderSquaresState();
        renderPieces();
    }

    function openPromotionModal(move, color) {
        pendingPromo = move;
        const modal = document.getElementById('chPromoModal');
        const grid = document.getElementById('chPromoGrid');
        if (!modal || !grid) return;
        grid.innerHTML = ['Q', 'R', 'B', 'N'].map((pt) =>
            `<button type="button" class="ch-promo-btn" data-pt="${pt}">${pieceSVG(color + pt)}</button>`
        ).join('');
        grid.querySelectorAll('.ch-promo-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const pt = btn.dataset.pt;
                modal.classList.remove('open');
                const m = pendingPromo;
                pendingPromo = null;
                if (m) commitMove(m, pt);
            });
        });
        modal.classList.add('open');
    }

    // =========================================================================
    // Controls & Game Reset
    // =========================================================================
    function startNewGame() {
        clearInterval(clockInterval);
        board = initialBoard();
        turn = 'w';
        castling = { wK: true, wQ: true, bK: true, bQ: true };
        epTarget = null;
        history = [];
        selected = null;
        legalForSelected = [];
        lastMove = null;
        hintMove = null;
        pendingPromo = null;
        gameOver = false;
        aiBusy = false;
        clocks = { w: baseTimeSec, b: baseTimeSec };
        document.getElementById('chEndModal')?.classList.remove('open');
        document.getElementById('chPromoModal')?.classList.remove('open');
        buildGridSquares();
        renderAll();

        if (baseTimeSec > 0) {
            clockInterval = setInterval(() => {
                if (gameOver || history.length === 0) return;
                clocks[turn] = Math.max(0, clocks[turn] - 1);
                renderClocks();
                if (clocks[turn] === 0) {
                    sfx.checkmate();
                    endGame(turn === 'w' ? T.timeBlack : T.timeWhite, '⏱️');
                }
            }, 1000);
        }
    }

    document.getElementById('chNewGameTopBtn')?.addEventListener('click', startNewGame);
    document.getElementById('chPlayAgainBtn')?.addEventListener('click', startNewGame);

    document.getElementById('chFlipBtn')?.addEventListener('click', () => {
        flipped = !flipped;
        buildGridSquares();
        renderAll();
    });

    document.getElementById('chUndoBtn')?.addEventListener('click', () => {
        if (aiBusy || history.length === 0) return;
        const steps = (mode === 'bot' && turn === 'w' && history.length >= 2) ? 2 : 1;
        for (let i = 0; i < steps; i++) {
            const snap = history.pop();
            if (!snap) break;
            board = snap.board;
            castling = snap.castling;
            epTarget = snap.epTarget;
            turn = snap.turn;
            lastMove = snap.lastMove;
        }
        gameOver = false;
        selected = null;
        legalForSelected = [];
        hintMove = null;
        document.getElementById('chEndModal')?.classList.remove('open');
        renderAll();
    });

    document.getElementById('chHintBtn')?.addEventListener('click', () => {
        if (gameOver || aiBusy) return;
        const best = computeBestMove(turn, 'medium');
        if (best) {
            hintMove = best;
            sfx.tone(880, 0.14, 'sine', 0.14);
            renderSquaresState();
        }
    });

    const soundBtn = document.getElementById('chSoundBtn');
    function syncSoundBtn() {
        if (!soundBtn) return;
        soundBtn.classList.toggle('active', !sfx.muted);
        soundBtn.innerHTML = sfx.muted ? '<i class="fas fa-volume-mute"></i>' : '<i class="fas fa-volume-up"></i>';
    }
    soundBtn?.addEventListener('click', () => {
        sfx.muted = !sfx.muted;
        localStorage.setItem('coffedz_chess_mute', sfx.muted ? '1' : '0');
        syncSoundBtn();
    });

    document.querySelectorAll('[data-ch-mode]').forEach((b) => {
        b.addEventListener('click', () => {
            mode = b.dataset.chMode;
            document.querySelectorAll('[data-ch-mode]').forEach((x) => x.classList.toggle('active', x === b));
            document.getElementById('chDiffWrap').style.display = mode === 'bot' ? 'block' : 'none';
            startNewGame();
        });
    });

    document.querySelectorAll('[data-ch-diff]').forEach((b) => {
        b.addEventListener('click', () => {
            difficulty = b.dataset.chDiff;
            document.querySelectorAll('[data-ch-diff]').forEach((x) => x.classList.toggle('active', x === b));
        });
    });

    document.querySelectorAll('[data-ch-time]').forEach((b) => {
        b.addEventListener('click', () => {
            baseTimeSec = Number(b.dataset.chTime || 0);
            document.querySelectorAll('[data-ch-time]').forEach((x) => x.classList.toggle('active', x === b));
            startNewGame();
        });
    });

    document.querySelectorAll('[data-ch-theme]').forEach((b) => {
        b.addEventListener('click', () => {
            const th = b.dataset.chTheme;
            document.querySelectorAll('[data-ch-theme]').forEach((x) => x.classList.toggle('active', x === b));
            const frame = document.getElementById('chBoardFrame');
            if (frame) {
                frame.className = `ch-board-frame theme-${th}`;
            }
            localStorage.setItem('coffedz_chess_theme', th);
        });
    });

    // Restore board theme & boot
    const savedTheme = localStorage.getItem('coffedz_chess_theme');
    if (savedTheme) {
        document.querySelector(`[data-ch-theme="${savedTheme}"]`)?.click();
    }
    syncSoundBtn();
    startNewGame();
})();
