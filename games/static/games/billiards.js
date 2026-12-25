/* ============================================================================
   Royal 8-Ball Billiards 2D — Pro Physics, Precision Aim, Smart AI & Audio
   ============================================================================ */
(() => {
    'use strict';

    const arena = document.getElementById('poolArena');
    const canvas = document.getElementById('billiardsCanvas');
    if (!arena || !canvas) return;

    const ctx = canvas.getContext('2d');
    const LANG = (arena.dataset.lang || 'ar').slice(0, 2);

    // =========================================================================
    // Translations (AR / FR / EN)
    // =========================================================================
    const I18N = {
        ar: {
            openTable: 'طاولة مفتوحة',
            solids: 'كرات كاملة (1–7)',
            stripes: 'كرات مخططة (9–15)',
            eightBall: 'الكرة 8 🎱',
            breakTurn: '{name} — ضربة البداية! صوّب واسحب للخلف',
            yourTurn: 'دور {name} — صوّب وسدّد',
            aiThinking: '{name} يحسب الزاوية...',
            ballInHand: 'الكرة في اليد! اختر مكان الكرة البيضاء',
            foulScratch: 'خطأ! سقوط الكرة البيضاء — الكرة بيد الخصم',
            foulNoHit: 'خطأ! لم تلمس أي كرة — الكرة بيد الخصم',
            foulWrongBall: 'خطأ! ضربت كرة الخصم أولاً — الكرة بيد الخصم',
            niceShot: 'ضربة رائعة! 🎯',
            comboShot: 'سلسلة خرافية x{n}! 🔥',
            powerBreak: 'انطلاقة نارية! 💥',
            assignedSolids: '{name} يلعب بالكرات الكاملة (1–7)',
            assignedStripes: '{name} يلعب بالكرات المخططة (9–15)',
            winTitle: 'فاز {name}! 🏆',
            winClean: 'أنهى الكرة 8 ببراعة واحترافية عالية!',
            winOppEarly8: 'سقطت الكرة 8 مبكراً من الخصم!',
            winOppScratch8: 'خطأ قاتل من الخصم على الكرة 8!',
            aiEasy: 'بوت مبتدئ',
            aiPro: 'البوت المحترف',
            aiMaster: 'البوت الأسطوري',
            player2: 'اللاعب 2',
            spinCenter: 'متوسط',
            spinFollow: 'متابعة أمامية',
            spinDraw: 'سحب خلفي',
            spinLeft: 'دوران يسار',
            spinRight: 'دوران يمين',
            shotsLabel: 'التسديدات',
            pottedLabel: 'الكرات المدخلة',
        },
        fr: {
            openTable: 'Table ouverte',
            solids: 'Pleines (1–7)',
            stripes: 'Rayées (9–15)',
            eightBall: 'Bille 8 🎱',
            breakTurn: '{name} — Casse ! Visez et tirez',
            yourTurn: 'Tour de {name} — Visez et tirez',
            aiThinking: '{name} calcule son tir...',
            ballInHand: 'Bille en main ! Placez la bille blanche',
            foulScratch: 'Faute ! Bille blanche empochée — Bille en main',
            foulNoHit: 'Faute ! Aucune bille touchée — Bille en main',
            foulWrongBall: 'Faute ! Mauvaise bille touchée — Bille en main',
            niceShot: 'Superbe tir ! 🎯',
            comboShot: 'Série x{n} ! 🔥',
            powerBreak: 'Casse explosive ! 💥',
            assignedSolids: '{name} joue les Pleines (1–7)',
            assignedStripes: '{name} joue les Rayées (9–15)',
            winTitle: '{name} gagne ! 🏆',
            winClean: 'Bille 8 empochée avec maîtrise !',
            winOppEarly8: 'L’adversaire a empoché la 8 trop tôt !',
            winOppScratch8: 'Faute fatale de l’adversaire sur la 8 !',
            aiEasy: 'IA Facile',
            aiPro: 'IA Pro',
            aiMaster: 'IA Maître',
            player2: 'Joueur 2',
            spinCenter: 'Centre',
            spinFollow: 'Coulé (Avant)',
            spinDraw: 'Rétro (Arrière)',
            spinLeft: 'Effet Gauche',
            spinRight: 'Effet Droite',
            shotsLabel: 'Tirs',
            pottedLabel: 'Empochées',
        },
        en: {
            openTable: 'Open Table',
            solids: 'Solids (1–7)',
            stripes: 'Stripes (9–15)',
            eightBall: '8-Ball 🎱',
            breakTurn: '{name} — Break Shot! Aim & pull back',
            yourTurn: "{name}'s Turn — Aim & Shoot",
            aiThinking: '{name} is lining up a shot...',
            ballInHand: 'Ball in Hand! Click to place the cue ball',
            foulScratch: 'Foul! Cue ball scratched — Ball in Hand',
            foulNoHit: 'Foul! No ball struck — Ball in Hand',
            foulWrongBall: 'Foul! Wrong ball hit first — Ball in Hand',
            niceShot: 'Nice Shot! 🎯',
            comboShot: 'Streak x{n}! 🔥',
            powerBreak: 'Power Break! 💥',
            assignedSolids: '{name} takes Solids (1–7)',
            assignedStripes: '{name} takes Stripes (9–15)',
            winTitle: '{name} Wins! 🏆',
            winClean: 'Sank the 8-ball cleanly with pro precision!',
            winOppEarly8: 'Opponent pocketed the 8-ball early!',
            winOppScratch8: 'Opponent scratched on the 8-ball!',
            aiEasy: 'Easy AI',
            aiPro: 'Pro AI',
            aiMaster: 'Master AI',
            player2: 'Player 2',
            spinCenter: 'Center',
            spinFollow: 'Follow (Top)',
            spinDraw: 'Draw (Back)',
            spinLeft: 'Left English',
            spinRight: 'Right English',
            shotsLabel: 'Shots',
            pottedLabel: 'Potted',
        },
    };

    function tr(key, vars = {}) {
        const dict = I18N[LANG] || I18N.en;
        let str = dict[key] || I18N.en[key] || key;
        Object.entries(vars).forEach(([k, v]) => {
            str = str.replace(`{${k}}`, v);
        });
        return str;
    }

    // =========================================================================
    // Table & Ball Constants (Logical 1200 x 680, exact 2:1 Tournament Felt)
    // =========================================================================
    const W = 1200;
    const H = 680;
    const RAIL = 82;
    const LEFT = RAIL;
    const RIGHT = W - RAIL;
    const TOP = RAIL;
    const BOTTOM = H - RAIL;
    const PLAY_W = RIGHT - LEFT;   // 1036
    const PLAY_H = BOTTOM - TOP;   // 516
    const HEAD_LINE_X = LEFT + PLAY_W * 0.255;
    const FOOT_SPOT_X = LEFT + PLAY_W * 0.745;
    const CENTER_Y = (TOP + BOTTOM) / 2;

    const BALL_R = 14.5;
    const CORNER_POCKET_R = 26;
    const SIDE_POCKET_R = 24;
    const MAX_SHOT_SPEED = 29.5;
    const SUBSTEPS = 8;

    const POCKETS = [
        { x: LEFT + 5, y: TOP + 5, r: CORNER_POCKET_R, corner: true },
        { x: (LEFT + RIGHT) / 2, y: TOP - 5, r: SIDE_POCKET_R, corner: false },
        { x: RIGHT - 5, y: TOP + 5, r: CORNER_POCKET_R, corner: true },
        { x: LEFT + 5, y: BOTTOM - 5, r: CORNER_POCKET_R, corner: true },
        { x: (LEFT + RIGHT) / 2, y: BOTTOM + 5, r: SIDE_POCKET_R, corner: false },
        { x: RIGHT - 5, y: BOTTOM - 5, r: CORNER_POCKET_R, corner: true },
    ];

    const BALL_COLORS = {
        0: '#f8fafc',  // Cue
        1: '#facc15',  // Yellow
        2: '#2563eb',  // Blue
        3: '#dc2626',  // Red
        4: '#7c3aed',  // Purple
        5: '#f97316',  // Orange
        6: '#16a34a',  // Green
        7: '#991b1b',  // Maroon
        8: '#0f172a',  // 8-Ball
        9: '#facc15',
        10: '#2563eb',
        11: '#dc2626',
        12: '#7c3aed',
        13: '#f97316',
        14: '#16a34a',
        15: '#991b1b',
    };

    const FELT_THEMES = {
        emerald: {
            center: '#137a52',
            mid: '#0c5c3d',
            edge: '#073c28',
            cushion: '#0d6b47',
            cushionHi: '#1ea36f',
            line: 'rgba(255,255,255,0.16)',
        },
        sapphire: {
            center: '#1d5fa8',
            mid: '#14447d',
            edge: '#0b294f',
            cushion: '#17508f',
            cushionHi: '#3b82f6',
            line: 'rgba(255,255,255,0.18)',
        },
        burgundy: {
            center: '#8c1d34',
            mid: '#681325',
            edge: '#420a16',
            cushion: '#7a172c',
            cushionHi: '#be123c',
            line: 'rgba(255,235,200,0.18)',
        },
    };

    // =========================================================================
    // Studio Procedural Web Audio Engine (100% Offline, Realistic Pool Sounds)
    // =========================================================================
    class PoolAudio {
        constructor() {
            this.enabled = true;
            this.ctx = null;
            this.master = null;
            this.noiseBuf = null;
            this.lastBallSound = 0;
        }
        init() {
            if (!this.enabled) return null;
            if (!this.ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                this.ctx = new AC();
                this.master = this.ctx.createGain();
                this.master.gain.value = 0.72;

                // Subtle warm club-room reverb
                const conv = this.ctx.createConvolver();
                const len = Math.floor(this.ctx.sampleRate * 0.45);
                const ir = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
                for (let ch = 0; ch < 2; ch++) {
                    const d = ir.getChannelData(ch);
                    for (let i = 0; i < len; i++) {
                        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * 0.22;
                    }
                }
                conv.buffer = ir;
                const wet = this.ctx.createGain();
                wet.gain.value = 0.2;
                this.master.connect(this.ctx.destination);
                this.master.connect(conv);
                conv.connect(wet);
                wet.connect(this.ctx.destination);

                // Shared white noise buffer
                const nLen = Math.floor(this.ctx.sampleRate * 0.4);
                this.noiseBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
                const nd = this.noiseBuf.getChannelData(0);
                for (let i = 0; i < nLen; i++) nd[i] = Math.random() * 2 - 1;
            }
            if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
            return this.ctx;
        }
        cueStrike(power) {
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            const p = Math.max(0.15, Math.min(1, power));

            // Leather tip crisp knock
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(240 + p * 160, now);
            osc.frequency.exponentialRampToValueAtTime(75, now + 0.055);
            g.gain.setValueAtTime(0.001, now);
            g.gain.exponentialRampToValueAtTime(0.45 * p, now + 0.004);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
            osc.connect(g);
            g.connect(this.master);
            osc.start(now);
            osc.stop(now + 0.08);

            // Chalky wooden click transient
            if (this.noiseBuf) {
                const src = ctx.createBufferSource();
                src.buffer = this.noiseBuf;
                const f = ctx.createBiquadFilter();
                f.type = 'bandpass';
                f.frequency.value = 1800 + p * 900;
                f.Q.value = 2.2;
                const ng = ctx.createGain();
                ng.gain.setValueAtTime(0.28 * p, now);
                ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
                src.connect(f);
                f.connect(ng);
                ng.connect(this.master);
                src.start(now);
                src.stop(now + 0.04);
            }
        }
        ballHit(impactSpeed) {
            const ctx = this.init();
            if (!ctx) return;
            const tMs = performance.now();
            if (tMs - this.lastBallSound < 16) return;
            this.lastBallSound = tMs;

            const now = ctx.currentTime;
            const vol = Math.min(0.68, Math.max(0.05, impactSpeed / 22));

            // Authentic phenolic resin ball CLACK (dual resonant high harmonics)
            [2350, 4250].forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 180, now);
                osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.022);
                g.gain.setValueAtTime(0.0001, now);
                g.gain.exponentialRampToValueAtTime(vol * (i === 0 ? 0.52 : 0.28), now + 0.0015);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
                osc.connect(g);
                g.connect(this.master);
                osc.start(now);
                osc.stop(now + 0.035);
            });

            if (this.noiseBuf) {
                const src = ctx.createBufferSource();
                src.buffer = this.noiseBuf;
                const f = ctx.createBiquadFilter();
                f.type = 'bandpass';
                f.frequency.value = 3400;
                f.Q.value = 3.2;
                const ng = ctx.createGain();
                ng.gain.setValueAtTime(vol * 0.45, now);
                ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);
                src.connect(f);
                f.connect(ng);
                ng.connect(this.master);
                src.start(now);
                src.stop(now + 0.02);
            }
        }
        railHit(speed) {
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            const vol = Math.min(0.45, Math.max(0.04, speed / 24));
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(145, now);
            osc.frequency.exponentialRampToValueAtTime(52, now + 0.08);
            g.gain.setValueAtTime(0.001, now);
            g.gain.exponentialRampToValueAtTime(vol, now + 0.006);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
            osc.connect(g);
            g.connect(this.master);
            osc.start(now);
            osc.stop(now + 0.1);
        }
        pocketDrop() {
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            // Leather pocket drop + soft rattle inside ball return
            [0, 0.085, 0.165].forEach((del, i) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(190 - i * 32, now + del);
                osc.frequency.exponentialRampToValueAtTime(64, now + del + 0.09);
                g.gain.setValueAtTime(0.001, now + del);
                g.gain.exponentialRampToValueAtTime(0.32 - i * 0.08, now + del + 0.01);
                g.gain.exponentialRampToValueAtTime(0.0001, now + del + 0.1);
                osc.connect(g);
                g.connect(this.master);
                osc.start(now + del);
                osc.stop(now + del + 0.12);
            });
            // Subtle celebratory chime on pocket
            const chime = ctx.createOscillator();
            const cg = ctx.createGain();
            chime.type = 'sine';
            chime.frequency.setValueAtTime(880, now + 0.04);
            cg.gain.setValueAtTime(0.0001, now + 0.04);
            cg.gain.exponentialRampToValueAtTime(0.09, now + 0.055);
            cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
            chime.connect(cg);
            cg.connect(this.master);
            chime.start(now + 0.04);
            chime.stop(now + 0.25);
        }
        foul() {
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            [220, 175].forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = 'sawtooth';
                const f = ctx.createBiquadFilter();
                f.type = 'lowpass';
                f.frequency.value = 620;
                osc.frequency.setValueAtTime(freq, now + i * 0.14);
                g.gain.setValueAtTime(0.001, now + i * 0.14);
                g.gain.exponentialRampToValueAtTime(0.18, now + i * 0.14 + 0.02);
                g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.15);
                osc.connect(f);
                f.connect(g);
                g.connect(this.master);
                osc.start(now + i * 0.14);
                osc.stop(now + i * 0.14 + 0.18);
            });
        }
        victory() {
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
            notes.forEach((f, i) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(f, now + i * 0.075);
                g.gain.setValueAtTime(0.001, now + i * 0.075);
                g.gain.exponentialRampToValueAtTime(0.22, now + i * 0.075 + 0.02);
                g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.075 + 0.55);
                osc.connect(g);
                g.connect(this.master);
                osc.start(now + i * 0.075);
                osc.stop(now + i * 0.075 + 0.6);
            });
        }
    }
    const audio = new PoolAudio();

    // =========================================================================
    // Pre-Rendered Luxury Table Offscreen Canvas (Locked 60fps Performance)
    // =========================================================================
    const tableCache = document.createElement('canvas');
    tableCache.width = W;
    tableCache.height = H;
    const tctx = tableCache.getContext('2d');

    function renderTableCache(themeKey) {
        const theme = FELT_THEMES[themeKey] || FELT_THEMES.emerald;
        tctx.clearRect(0, 0, W, H);

        // 1. Mahogany Rosewood Outer Frame
        const woodGrad = tctx.createLinearGradient(0, 0, W, H);
        woodGrad.addColorStop(0, '#5c3018');
        woodGrad.addColorStop(0.25, '#3d1d0c');
        woodGrad.addColorStop(0.5, '#592e16');
        woodGrad.addColorStop(0.75, '#331709');
        woodGrad.addColorStop(1, '#4c2511');
        tctx.fillStyle = woodGrad;
        roundRect(tctx, 0, 0, W, H, 28);
        tctx.fill();

        // Subtle wood grain lines
        tctx.save();
        roundRect(tctx, 0, 0, W, H, 28);
        tctx.clip();
        tctx.strokeStyle = 'rgba(255, 210, 160, 0.045)';
        tctx.lineWidth = 2;
        for (let i = 0; i < 42; i++) {
            tctx.beginPath();
            tctx.moveTo(0, i * 17);
            tctx.bezierCurveTo(W * 0.33, i * 17 + 8, W * 0.66, i * 17 - 8, W, i * 17 + 3);
            tctx.stroke();
        }
        tctx.restore();

        // Outer gold trim bevel
        tctx.strokeStyle = 'rgba(245, 196, 81, 0.42)';
        tctx.lineWidth = 3;
        roundRect(tctx, 6, 6, W - 12, H - 12, 24);
        tctx.stroke();

        // 2. Brushed Brass Corner Plates & Side Pocket Castings
        const brassGrad = tctx.createLinearGradient(0, 0, 120, 120);
        brassGrad.addColorStop(0, '#fef08a');
        brassGrad.addColorStop(0.45, '#d49a2a');
        brassGrad.addColorStop(1, '#8c5a0d');
        tctx.fillStyle = brassGrad;

        // 4 Corner brass plates
        [
            [0, 0, 0],
            [W, 0, Math.PI / 2],
            [W, H, Math.PI],
            [0, H, -Math.PI / 2],
        ].forEach(([cx, cy, ang]) => {
            tctx.save();
            tctx.translate(cx, cy);
            tctx.rotate(ang);
            tctx.beginPath();
            tctx.moveTo(0, 26);
            tctx.quadraticCurveTo(0, 0, 26, 0);
            tctx.lineTo(108, 0);
            tctx.lineTo(96, 36);
            tctx.lineTo(36, 96);
            tctx.lineTo(0, 108);
            tctx.closePath();
            tctx.fill();
            tctx.restore();
        });

        // 2 Side brass plates
        [0, H - 24].forEach((py) => {
            tctx.fillStyle = brassGrad;
            roundRect(tctx, W / 2 - 44, py, 88, 24, 6);
            tctx.fill();
        });

        // 3. Recessed Rail Cushion Bevel
        tctx.fillStyle = '#1b0d06';
        roundRect(tctx, LEFT - 22, TOP - 22, PLAY_W + 44, PLAY_H + 44, 16);
        tctx.fill();

        // Cushion rubber strips
        tctx.fillStyle = theme.cushion;
        roundRect(tctx, LEFT - 14, TOP - 14, PLAY_W + 28, PLAY_H + 28, 12);
        tctx.fill();

        // Inner highlight on cushions
        tctx.strokeStyle = theme.cushionHi;
        tctx.lineWidth = 2;
        roundRect(tctx, LEFT - 2, TOP - 2, PLAY_W + 4, PLAY_H + 4, 4);
        tctx.stroke();

        // 4. Tournament Baize Felt Surface with Overhead Pool-Lamp Spotlight
        const feltGrad = tctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.56);
        feltGrad.addColorStop(0, theme.center);
        feltGrad.addColorStop(0.62, theme.mid);
        feltGrad.addColorStop(1, theme.edge);
        tctx.fillStyle = feltGrad;
        tctx.fillRect(LEFT, TOP, PLAY_W, PLAY_H);

        // Subtle woven felt micro-noise
        tctx.save();
        tctx.fillStyle = 'rgba(255,255,255,0.018)';
        for (let i = 0; i < 650; i++) {
            const rx = LEFT + Math.random() * PLAY_W;
            const ry = TOP + Math.random() * PLAY_H;
            tctx.fillRect(rx, ry, 1.5, 1.5);
        }
        tctx.restore();

        // Inner cushion cast shadow onto felt
        const shadowSize = 18;
        const topSh = tctx.createLinearGradient(0, TOP, 0, TOP + shadowSize);
        topSh.addColorStop(0, 'rgba(0,0,0,0.45)');
        topSh.addColorStop(1, 'rgba(0,0,0,0)');
        tctx.fillStyle = topSh;
        tctx.fillRect(LEFT, TOP, PLAY_W, shadowSize);

        const botSh = tctx.createLinearGradient(0, BOTTOM, 0, BOTTOM - shadowSize);
        botSh.addColorStop(0, 'rgba(0,0,0,0.36)');
        botSh.addColorStop(1, 'rgba(0,0,0,0)');
        tctx.fillStyle = botSh;
        tctx.fillRect(LEFT, BOTTOM - shadowSize, PLAY_W, shadowSize);

        const leftSh = tctx.createLinearGradient(LEFT, 0, LEFT + shadowSize, 0);
        leftSh.addColorStop(0, 'rgba(0,0,0,0.42)');
        leftSh.addColorStop(1, 'rgba(0,0,0,0)');
        tctx.fillStyle = leftSh;
        tctx.fillRect(LEFT, TOP, shadowSize, PLAY_H);

        const rightSh = tctx.createLinearGradient(RIGHT, 0, RIGHT - shadowSize, 0);
        rightSh.addColorStop(0, 'rgba(0,0,0,0.36)');
        rightSh.addColorStop(1, 'rgba(0,0,0,0)');
        tctx.fillStyle = rightSh;
        tctx.fillRect(RIGHT - shadowSize, TOP, shadowSize, PLAY_H);

        // 5. Head String (Baulk Line), Kitchen Arc & Foot Spot
        tctx.strokeStyle = theme.line;
        tctx.lineWidth = 2;
        tctx.beginPath();
        tctx.moveTo(HEAD_LINE_X, TOP + 2);
        tctx.lineTo(HEAD_LINE_X, BOTTOM - 2);
        tctx.stroke();

        // Center subtle watermark emblem
        tctx.save();
        tctx.strokeStyle = 'rgba(255,255,255,0.045)';
        tctx.lineWidth = 2;
        tctx.beginPath();
        tctx.arc(W / 2, H / 2, 54, 0, Math.PI * 2);
        tctx.stroke();
        tctx.restore();

        // Head spot & Foot spot
        [HEAD_LINE_X, FOOT_SPOT_X].forEach((sx) => {
            tctx.fillStyle = 'rgba(255,255,255,0.28)';
            tctx.beginPath();
            tctx.arc(sx, CENTER_Y, 4.5, 0, Math.PI * 2);
            tctx.fill();
        });

        // 6. Mother-of-Pearl Diamond Sights along the Rails
        tctx.fillStyle = '#fef3c7';
        const drawDiamond = (dx, dy) => {
            tctx.save();
            tctx.translate(dx, dy);
            tctx.rotate(Math.PI / 4);
            tctx.fillRect(-3.8, -3.8, 7.6, 7.6);
            tctx.restore();
        };
        for (let i = 1; i <= 7; i++) {
            if (i === 4) continue; // side pocket
            const x = LEFT + (PLAY_W / 8) * i;
            drawDiamond(x, RAIL / 2 - 4);
            drawDiamond(x, H - RAIL / 2 + 4);
        }
        for (let j = 1; j <= 3; j++) {
            const y = TOP + (PLAY_H / 4) * j;
            drawDiamond(RAIL / 2 - 4, y);
            drawDiamond(W - RAIL / 2 + 4, y);
        }

        // 7. Six Deep Leather Pockets
        POCKETS.forEach((p) => {
            // Outer leather rim
            const rimGrad = tctx.createRadialGradient(p.x, p.y, p.r * 0.65, p.x, p.y, p.r + 7);
            rimGrad.addColorStop(0, '#020408');
            rimGrad.addColorStop(0.72, '#110a06');
            rimGrad.addColorStop(1, '#3b2010');
            tctx.fillStyle = rimGrad;
            tctx.beginPath();
            tctx.arc(p.x, p.y, p.r + 5, 0, Math.PI * 2);
            tctx.fill();

            // Deep dark pocket hole
            tctx.fillStyle = '#03050a';
            tctx.beginPath();
            tctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            tctx.fill();

            // Subtle inner pocket shadow ring
            tctx.strokeStyle = 'rgba(255,255,255,0.08)';
            tctx.lineWidth = 1.5;
            tctx.beginPath();
            tctx.arc(p.x, p.y, p.r - 1.5, 0, Math.PI * 2);
            tctx.stroke();
        });
    }

    function roundRect(c, x, y, w, h, r) {
        c.beginPath();
        c.moveTo(x + r, y);
        c.arcTo(x + w, y, x + w, y + h, r);
        c.arcTo(x + w, y + h, x, y + h, r);
        c.arcTo(x, y + h, x, y, r);
        c.arcTo(x, y, x + w, y, r);
        c.closePath();
    }

    // =========================================================================
    // Game State
    // =========================================================================
    const state = {
        mode: 'ai',          // 'ai' | 'local'
        aiDiff: 'pro',       // 'easy' | 'pro' | 'master'
        felt: 'emerald',
        showGuide: true,
        fineAim: false,
        shiftHeld: false,

        balls: [],
        turn: 0,             // 0 = P1, 1 = P2 / AI
        suits: [null, null], // 'solids' | 'stripes' | null
        wins: [0, 0],
        streak: [0, 0],
        shotsCount: 0,
        pottedCount: 0,

        phase: 'aim',        // 'aim' | 'rolling' | 'ballInHand' | 'aiAim' | 'over'
        isBreakShot: true,
        ballInHandKitchenOnly: false,

        // Aim & Pull State
        aimAngle: 0,
        pullPower: 0,        // 0..1
        isDraggingCanvas: false,
        dragStart: null,
        isDraggingSlider: false,
        spaceCharging: false,
        spaceChargeDir: 1,

        // Cue Spin (-1..1)
        spinX: 0,
        spinY: 0,

        // Shot Tracking
        firstHitBall: null,
        pottedThisTurn: [],
        cueSpinApplied: false,

        // Visual FX
        particles: [],
        rings: [],
        floatingTexts: [],
        screenShake: 0,

        // AI Animation State
        aiPlan: null,
        aiAnimStart: 0,
    };

    const p1Name = document.getElementById('p1Name')?.textContent?.trim() || 'Player 1';

    function playerName(idx) {
        if (idx === 0) return p1Name;
        if (state.mode === 'local') return tr('player2');
        return state.aiDiff === 'easy' ? tr('aiEasy') : state.aiDiff === 'master' ? tr('aiMaster') : tr('aiPro');
    }

    // =========================================================================
    // Ball Creation & Official 8-Ball Rack Setup
    // =========================================================================
    function createBall(num, x, y) {
        return {
            num,
            x,
            y,
            vx: 0,
            vy: 0,
            r: BALL_R,
            color: BALL_COLORS[num],
            stripe: num >= 9,
            potted: false,
            pocketing: false,
            pocketTarget: null,
            pocketScale: 1,
            rollX: Math.random() * Math.PI * 2,
            rollY: Math.random() * Math.PI * 2,
        };
    }

    function setupRack() {
        state.balls = [];
        // Cue ball at head spot
        state.balls.push(createBall(0, HEAD_LINE_X - 24, CENTER_Y));

        // Official 8-ball triangle rack:
        // Apex = 1, Center (row 2 col 1) = 8, Back corners = 1 solid & 1 stripe
        const solids = [2, 3, 4, 5, 6, 7];
        const stripes = [9, 10, 11, 12, 13, 14, 15];
        shuffle(solids);
        shuffle(stripes);

        const cornerSolid = solids.pop();
        const cornerStripe = stripes.pop();
        const pool = shuffle([...solids, ...stripes]);

        // 15 slots in 5 rows
        const order = [];
        let pIdx = 0;
        for (let row = 0; row < 5; row++) {
            for (let col = 0; col <= row; col++) {
                let num;
                if (row === 0 && col === 0) num = 1;
                else if (row === 2 && col === 1) num = 8;
                else if (row === 4 && col === 0) num = cornerSolid;
                else if (row === 4 && col === 4) num = cornerStripe;
                else num = pool[pIdx++];
                order.push({ row, col, num });
            }
        }

        const spacingX = BALL_R * 2 * Math.cos(Math.PI / 6) + 0.5;
        const spacingY = BALL_R * 2 + 0.5;

        order.forEach(({ row, col, num }) => {
            const x = FOOT_SPOT_X + row * spacingX;
            const y = CENTER_Y + (col - row / 2) * spacingY;
            state.balls.push(createBall(num, x, y));
        });

        state.turn = 0;
        state.suits = [null, null];
        state.streak = [0, 0];
        state.shotsCount = 0;
        state.pottedCount = 0;
        state.isBreakShot = true;
        state.ballInHandKitchenOnly = false;
        state.phase = 'aim';
        state.aimAngle = 0;
        state.pullPower = 0;
        state.firstHitBall = null;
        state.pottedThisTurn = [];
        state.particles = [];
        state.rings = [];
        state.floatingTexts = [];
        state.aiPlan = null;
        resetSpin();

        document.getElementById('victoryModal')?.classList.remove('show');
        updateHUD();
        updatePowerUI(0);
    }

    function shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    function getCueBall() {
        return state.balls[0];
    }

    function ballSuit(num) {
        if (num >= 1 && num <= 7) return 'solids';
        if (num >= 9 && num <= 15) return 'stripes';
        if (num === 8) return 'eight';
        return 'cue';
    }

    function remainingBallsForSuit(suit) {
        return state.balls.filter((b) => !b.potted && !b.pocketing && ballSuit(b.num) === suit);
    }

    function isLegalTargetBall(playerIdx, num) {
        if (num === 0) return false;
        const mySuit = state.suits[playerIdx];
        if (!mySuit) return num !== 8;
        const rem = remainingBallsForSuit(mySuit);
        if (rem.length === 0) return num === 8;
        return ballSuit(num) === mySuit;
    }

    // =========================================================================
    // Visual FX Helpers (Sparks, Impact Rings, Floating Callouts)
    // =========================================================================
    function addRing(x, y, color, maxR = 38, width = 3) {
        state.rings.push({ x, y, r: 6, maxR, color, width, life: 1 });
    }

    function addSparks(x, y, color, count = 10, speed = 150) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = (0.3 + Math.random() * 0.7) * speed;
            state.particles.push({
                x,
                y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                r: 1.8 + Math.random() * 2.4,
                color,
                life: 1,
                decay: 2.2 + Math.random() * 1.4,
            });
        }
    }

    function addFloatText(x, y, text, color = '#fef08a') {
        state.floatingTexts.push({ x, y, text, color, life: 1, vy: -36 });
    }

    let toastTimer = null;
    function showToast(text, kind = '') {
        const el = document.getElementById('poolToast');
        if (!el) return;
        el.textContent = text;
        el.className = `pool-toast show ${kind}`;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
    }

    // =========================================================================
    // Shooting Execution
    // =========================================================================
    function executeShot(angle, power) {
        const cue = getCueBall();
        if (!cue || cue.potted) return;
        const clamped = Math.max(0.06, Math.min(1, power));
        const speed = clamped * MAX_SHOT_SPEED;

        cue.vx = Math.cos(angle) * speed;
        cue.vy = Math.sin(angle) * speed;

        state.firstHitBall = null;
        state.pottedThisTurn = [];
        state.cueSpinApplied = false;
        state.shotsCount += 1;
        state.phase = 'rolling';
        state.pullPower = 0;
        updatePowerUI(0);

        audio.cueStrike(clamped);
        // Chalk dust puff behind cue ball
        addSparks(
            cue.x - Math.cos(angle) * BALL_R,
            cue.y - Math.sin(angle) * BALL_R,
            '#bae6fd',
            Math.round(5 + clamped * 10),
            90
        );
        if (state.isBreakShot && clamped > 0.72) {
            state.screenShake = 8;
            addFloatText(cue.x, cue.y - 26, tr('powerBreak'), '#fde047');
        }
    }

    // =========================================================================
    // Sub-Stepped 2D Billiards Physics Engine
    // =========================================================================
    function stepPhysics(dt) {
        const subDt = dt / SUBSTEPS;
        const scale = subDt * 60; // normalized to 60fps units

        for (let s = 0; s < SUBSTEPS; s++) {
            // 1. Integrate positions & apply rolling friction
            for (let i = 0; i < state.balls.length; i++) {
                const b = state.balls[i];
                if (b.potted) continue;
                if (b.pocketing) {
                    const pt = b.pocketTarget;
                    b.x += (pt.x - b.x) * 0.22 * scale;
                    b.y += (pt.y - b.y) * 0.22 * scale;
                    b.pocketScale -= 0.08 * scale;
                    if (b.pocketScale <= 0.12) {
                        b.potted = true;
                        b.pocketing = false;
                        b.vx = 0;
                        b.vy = 0;
                    }
                    continue;
                }

                b.x += b.vx * scale;
                b.y += b.vy * scale;

                // Visual ball roll rotation
                b.rollX += (b.vx * scale) / b.r;
                b.rollY += (b.vy * scale) / b.r;

                // Realistic two-stage felt friction (smooth glide + crisp stop)
                const speed = Math.hypot(b.vx, b.vy);
                if (speed > 0.001) {
                    const drag = speed > 2.2 ? 0.9905 : 0.982;
                    const factor = Math.pow(drag, scale);
                    b.vx *= factor;
                    b.vy *= factor;
                    if (speed < 0.055) {
                        b.vx = 0;
                        b.vy = 0;
                    }
                }

                // Check pocket capture
                for (let p = 0; p < POCKETS.length; p++) {
                    const pk = POCKETS[p];
                    const dist = Math.hypot(b.x - pk.x, b.y - pk.y);
                    if (dist < pk.r - 1.5) {
                        pocketBall(b, pk);
                        break;
                    }
                }
                if (b.pocketing || b.potted) continue;

                // Cushion collisions (with pocket mouth openings!)
                const nearSidePocketX = Math.abs(b.x - (LEFT + RIGHT) / 2) < SIDE_POCKET_R + 4;
                const nearCornerY = b.y < TOP + CORNER_POCKET_R + 3 || b.y > BOTTOM - CORNER_POCKET_R - 3;
                const nearCornerX = b.x < LEFT + CORNER_POCKET_R + 3 || b.x > RIGHT - CORNER_POCKET_R - 3;

                if (b.x - b.r < LEFT && !nearCornerY) {
                    b.x = LEFT + b.r;
                    const sp = Math.abs(b.vx);
                    b.vx = Math.abs(b.vx) * 0.84;
                    if (b.num === 0 && Math.abs(state.spinX) > 0.05) {
                        b.vy += state.spinX * sp * 0.24;
                        state.spinX *= 0.4;
                    }
                    if (sp > 0.8) audio.railHit(sp);
                } else if (b.x + b.r > RIGHT && !nearCornerY) {
                    b.x = RIGHT - b.r;
                    const sp = Math.abs(b.vx);
                    b.vx = -Math.abs(b.vx) * 0.84;
                    if (b.num === 0 && Math.abs(state.spinX) > 0.05) {
                        b.vy -= state.spinX * sp * 0.24;
                        state.spinX *= 0.4;
                    }
                    if (sp > 0.8) audio.railHit(sp);
                }

                if (b.y - b.r < TOP && !nearCornerX && !nearSidePocketX) {
                    b.y = TOP + b.r;
                    const sp = Math.abs(b.vy);
                    b.vy = Math.abs(b.vy) * 0.84;
                    if (b.num === 0 && Math.abs(state.spinX) > 0.05) {
                        b.vx -= state.spinX * sp * 0.24;
                        state.spinX *= 0.4;
                    }
                    if (sp > 0.8) audio.railHit(sp);
                } else if (b.y + b.r > BOTTOM && !nearCornerX && !nearSidePocketX) {
                    b.y = BOTTOM - b.r;
                    const sp = Math.abs(b.vy);
                    b.vy = -Math.abs(b.vy) * 0.84;
                    if (b.num === 0 && Math.abs(state.spinX) > 0.05) {
                        b.vx += state.spinX * sp * 0.24;
                        state.spinX *= 0.4;
                    }
                    if (sp > 0.8) audio.railHit(sp);
                }

                // Hard outer safety clamp so a ball never leaves the table near a jaw
                b.x = Math.max(LEFT - 8, Math.min(RIGHT + 8, b.x));
                b.y = Math.max(TOP - 8, Math.min(BOTTOM + 8, b.y));
            }

            // 2. Ball-to-Ball Elastic Collisions
            for (let i = 0; i < state.balls.length; i++) {
                const a = state.balls[i];
                if (a.potted || a.pocketing) continue;
                for (let j = i + 1; j < state.balls.length; j++) {
                    const b = state.balls[j];
                    if (b.potted || b.pocketing) continue;

                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const distSq = dx * dx + dy * dy;
                    const minDist = a.r + b.r;

                    if (distSq < minDist * minDist && distSq > 0.00001) {
                        const dist = Math.sqrt(distSq);
                        const nx = dx / dist;
                        const ny = dy / dist;

                        // Positional overlap resolution
                        const overlap = (minDist - dist) * 0.505;
                        a.x -= nx * overlap;
                        a.y -= ny * overlap;
                        b.x += nx * overlap;
                        b.y += ny * overlap;

                        // Relative velocity along collision normal
                        const rvx = a.vx - b.vx;
                        const rvy = a.vy - b.vy;
                        const velAlongNormal = rvx * nx + rvy * ny;

                        if (velAlongNormal > 0) {
                            const restitution = 0.945;
                            const impulse = velAlongNormal * (1 + restitution) * 0.5;
                            a.vx -= impulse * nx;
                            a.vy -= impulse * ny;
                            b.vx += impulse * nx;
                            b.vy += impulse * ny;

                            // Record first ball hit by cue ball
                            if (state.firstHitBall === null) {
                                if (a.num === 0) state.firstHitBall = b.num;
                                else if (b.num === 0) state.firstHitBall = a.num;
                            }

                            // Apply Cue-Ball Topspin (Follow) / Backspin (Draw) on first impact!
                            if (!state.cueSpinApplied && (a.num === 0 || b.num === 0) && Math.abs(state.spinY) > 0.06) {
                                state.cueSpinApplied = true;
                                const cue = a.num === 0 ? a : b;
                                const dirX = a.num === 0 ? nx : -nx;
                                const dirY = a.num === 0 ? ny : -ny;
                                // spinY < 0 = top of pad = Follow (forward), spinY > 0 = bottom = Draw (backward)
                                const spinForce = -state.spinY * impulse * 0.58;
                                cue.vx += dirX * spinForce;
                                cue.vy += dirY * spinForce;
                            }

                            // Audio + Kinetic Impact FX
                            if (velAlongNormal > 0.45) {
                                audio.ballHit(velAlongNormal);
                                const mx = (a.x + b.x) * 0.5;
                                const my = (a.y + b.y) * 0.5;
                                if (velAlongNormal > 6.5) {
                                    addRing(mx, my, 'rgba(254, 240, 138, 0.85)', 20 + velAlongNormal, 2.2);
                                    addSparks(mx, my, '#fef08a', Math.min(12, Math.floor(velAlongNormal * 0.65)), 120);
                                }
                                if (velAlongNormal > 15) {
                                    state.screenShake = Math.min(7, velAlongNormal * 0.25);
                                }
                            }
                        }
                    }
                }
            }
        }

        // Check if all balls have come to rest
        const anyMoving = state.balls.some(
            (b) => (!b.potted && (b.pocketing || Math.hypot(b.vx, b.vy) > 0.05))
        );
        if (!anyMoving && state.phase === 'rolling') {
            evaluateTurnEnd();
        }
    }

    function pocketBall(ball, pocket) {
        ball.pocketing = true;
        ball.pocketTarget = pocket;
        ball.pocketScale = 1;
        state.pottedThisTurn.push(ball.num);

        audio.pocketDrop();
        addRing(pocket.x, pocket.y, ball.num === 0 ? '#ef4444' : '#f5c451', 42, 3.2);
        addSparks(pocket.x, pocket.y, ball.num === 0 ? '#ef4444' : ball.color, 14, 155);

        if (ball.num !== 0) {
            state.pottedCount += 1;
            addFloatText(pocket.x, pocket.y - 18, `#${ball.num}`, '#fde047');
        }
    }

    // =========================================================================
    // Official 8-Ball Turn Evaluation
    // =========================================================================
    function evaluateTurnEnd() {
        const cur = state.turn;
        const opp = 1 - cur;
        const potted = state.pottedThisTurn;
        const scratched = potted.includes(0);
        const pottedEight = potted.includes(8);
        const objectPotted = potted.filter((n) => n !== 0 && n !== 8);

        // 1. Check 8-Ball Outcomes First
        if (pottedEight) {
            const mySuit = state.suits[cur];
            const clearedOwn = mySuit !== null && remainingBallsForSuit(mySuit).length === 0;
            if (state.isBreakShot || !clearedOwn) {
                endMatch(opp, tr('winOppEarly8'));
                return;
            }
            if (scratched) {
                endMatch(opp, tr('winOppScratch8'));
                return;
            }
            endMatch(cur, tr('winClean'));
            return;
        }

        // 2. Check Fouls
        let foulReason = null;
        if (scratched) {
            foulReason = tr('foulScratch');
        } else if (state.firstHitBall === null) {
            foulReason = tr('foulNoHit');
        } else if (!state.isBreakShot && !isLegalTargetBall(cur, state.firstHitBall)) {
            foulReason = tr('foulWrongBall');
        }

        const wasBreak = state.isBreakShot;
        state.isBreakShot = false;

        if (foulReason) {
            audio.foul();
            state.streak[cur] = 0;
            showToast(foulReason, 'foul');
            respawnCueBall();
            state.turn = opp;
            state.ballInHandKitchenOnly = false;
            updateHUD();
            if (state.mode === 'ai' && state.turn === 1) {
                placeCueBallForAI();
                scheduleAITurn();
            } else {
                state.phase = 'ballInHand';
                updateHUD();
            }
            return;
        }

        // 3. Assign Suits if Table is Open (after break)
        if (!wasBreak && state.suits[0] === null && objectPotted.length > 0) {
            const firstSuit = ballSuit(objectPotted[0]);
            state.suits[cur] = firstSuit;
            state.suits[opp] = firstSuit === 'solids' ? 'stripes' : 'solids';
            showToast(
                firstSuit === 'solids'
                    ? tr('assignedSolids', { name: playerName(cur) })
                    : tr('assignedStripes', { name: playerName(cur) }),
                'good'
            );
        }

        // 4. Determine whether Current Player Keeps Turn
        const mySuit = state.suits[cur];
        const legalPot = objectPotted.some((n) => !mySuit || ballSuit(n) === mySuit);

        if (legalPot) {
            state.streak[cur] += 1;
            if (state.streak[cur] >= 2) {
                showToast(tr('comboShot', { n: state.streak[cur] }), 'good');
            } else {
                showToast(tr('niceShot'), 'good');
            }
        } else {
            state.streak[cur] = 0;
            state.turn = opp;
        }

        resetSpin();
        updateHUD();

        if (state.mode === 'ai' && state.turn === 1) {
            scheduleAITurn();
        } else {
            state.phase = 'aim';
            autoPointCueAtBestTarget();
        }
    }

    function respawnCueBall() {
        const cue = getCueBall();
        cue.potted = false;
        cue.pocketing = false;
        cue.pocketScale = 1;
        cue.vx = 0;
        cue.vy = 0;
        const pos = findFreeCueSpot(HEAD_LINE_X - 24, CENTER_Y);
        cue.x = pos.x;
        cue.y = pos.y;
    }

    function isSpotFree(x, y, kitchenOnly = false) {
        if (x < LEFT + BALL_R + 2 || x > RIGHT - BALL_R - 2) return false;
        if (y < TOP + BALL_R + 2 || y > BOTTOM - BALL_R - 2) return false;
        if (kitchenOnly && x > HEAD_LINE_X) return false;
        for (let i = 1; i < state.balls.length; i++) {
            const b = state.balls[i];
            if (b.potted) continue;
            if (Math.hypot(x - b.x, y - b.y) < BALL_R * 2 + 2.5) return false;
        }
        return true;
    }

    function findFreeCueSpot(prefX, prefY) {
        if (isSpotFree(prefX, prefY, false)) return { x: prefX, y: prefY };
        for (let rad = 20; rad < 260; rad += 18) {
            for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
                const x = prefX + Math.cos(a) * rad;
                const y = prefY + Math.sin(a) * rad;
                if (isSpotFree(x, y, false)) return { x, y };
            }
        }
        return { x: HEAD_LINE_X - 24, y: CENTER_Y };
    }

    function endMatch(winnerIdx, reason) {
        state.phase = 'over';
        state.wins[winnerIdx] += 1;
        updateHUD();
        audio.victory();

        // Celebratory table fireworks
        for (let i = 0; i < 4; i++) {
            setTimeout(() => {
                const fx = LEFT + PLAY_W * (0.2 + Math.random() * 0.6);
                const fy = TOP + PLAY_H * (0.2 + Math.random() * 0.6);
                addRing(fx, fy, '#f5c451', 80, 4);
                addSparks(fx, fy, '#fde047', 24, 240);
                addSparks(fx, fy, '#34d399', 16, 200);
            }, i * 180);
        }

        const modal = document.getElementById('victoryModal');
        const title = document.getElementById('victoryTitle');
        const sub = document.getElementById('victorySub');
        const stats = document.getElementById('victoryStats');
        if (title) title.textContent = tr('winTitle', { name: playerName(winnerIdx) });
        if (sub) sub.textContent = reason;
        if (stats) {
            stats.innerHTML = `
                <span>🎯 ${tr('shotsLabel')}: <strong>${state.shotsCount}</strong></span>
                <span>🎱 ${tr('pottedLabel')}: <strong>${state.pottedCount}</strong></span>
            `;
        }
        if (modal) modal.classList.add('show');
    }

    // =========================================================================
    // Raycasting & Precision Aim Guide Calculator
    // =========================================================================
    function computeAimRay(originX, originY, angle) {
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);

        // 1. Distance to cushions (shrunk by BALL_R)
        let minT = Infinity;
        let hitType = 'rail';
        let hitBall = null;

        if (dx < -1e-6) minT = Math.min(minT, (LEFT + BALL_R - originX) / dx);
        if (dx > 1e-6) minT = Math.min(minT, (RIGHT - BALL_R - originX) / dx);
        if (dy < -1e-6) minT = Math.min(minT, (TOP + BALL_R - originY) / dy);
        if (dy > 1e-6) minT = Math.min(minT, (BOTTOM - BALL_R - originY) / dy);

        // 2. Circle-sweep intersection against every active object ball
        const sumR = BALL_R * 2;
        const sumR2 = sumR * sumR;

        for (let i = 1; i < state.balls.length; i++) {
            const b = state.balls[i];
            if (b.potted || b.pocketing) continue;
            const fx = originX - b.x;
            const fy = originY - b.y;
            const proj = fx * dx + fy * dy;
            if (proj > 0) continue; // behind ray
            const c = fx * fx + fy * fy - sumR2;
            const disc = proj * proj - c;
            if (disc < 0) continue;
            const t = -proj - Math.sqrt(disc);
            if (t >= 0 && t < minT) {
                minT = t;
                hitType = 'ball';
                hitBall = b;
            }
        }

        const gx = originX + dx * minT;
        const gy = originY + dy * minT;
        return { gx, gy, dist: minT, hitType, hitBall };
    }

    function autoPointCueAtBestTarget() {
        const cue = getCueBall();
        if (!cue || cue.potted) return;
        const legal = state.balls.filter((b) => !b.potted && isLegalTargetBall(state.turn, b.num));
        if (!legal.length) return;
        let best = legal[0];
        let bestD = Infinity;
        legal.forEach((b) => {
            const d = Math.hypot(b.x - cue.x, b.y - cue.y);
            if (d < bestD) {
                bestD = d;
                best = b;
            }
        });
        state.aimAngle = Math.atan2(best.y - cue.y, best.x - cue.x);
    }

    // =========================================================================
    // Smart 3-Level Billiards AI (Angle + Obstruction + Ghost-Ball Solver)
    // =========================================================================
    function isLineClear(x1, y1, x2, y2, ignoreNums) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        if (len < 1) return true;
        const ux = dx / len;
        const uy = dy / len;

        for (let i = 0; i < state.balls.length; i++) {
            const b = state.balls[i];
            if (b.potted || ignoreNums.includes(b.num)) continue;
            const px = b.x - x1;
            const py = b.y - y1;
            const t = px * ux + py * uy;
            if (t <= 0 || t >= len) continue;
            const perp = Math.abs(px * uy - py * ux);
            if (perp < BALL_R * 2.02) return false;
        }
        return true;
    }

    function placeCueBallForAI() {
        const cue = getCueBall();
        const legal = state.balls.filter((b) => !b.potted && isLegalTargetBall(1, b.num));
        let bestPos = findFreeCueSpot(HEAD_LINE_X - 24, CENTER_Y);
        let bestScore = -Infinity;

        for (const target of legal) {
            for (const pk of POCKETS) {
                const toPkX = pk.x - target.x;
                const toPkY = pk.y - target.y;
                const distPk = Math.hypot(toPkX, toPkY);
                if (distPk < 10) continue;
                const ux = toPkX / distPk;
                const uy = toPkY / distPk;
                const cx = target.x - ux * 145;
                const cy = target.y - uy * 145;
                if (!isSpotFree(cx, cy, false)) continue;
                if (!isLineClear(target.x, target.y, pk.x, pk.y, [0, target.num])) continue;
                if (!isLineClear(cx, cy, target.x, target.y, [0, target.num])) continue;
                const score = 1000 - distPk;
                if (score > bestScore) {
                    bestScore = score;
                    bestPos = { x: cx, y: cy };
                }
            }
        }
        cue.x = bestPos.x;
        cue.y = bestPos.y;
    }

    function computeAIShot() {
        const cue = getCueBall();
        const legal = state.balls.filter((b) => !b.potted && isLegalTargetBall(1, b.num));

        // Break shot if AI breaks
        if (state.isBreakShot) {
            return { angle: (Math.random() - 0.5) * 0.04, power: 0.94 };
        }

        let bestShot = null;
        let bestScore = -Infinity;

        for (const target of legal) {
            for (const pk of POCKETS) {
                const toPkX = pk.x - target.x;
                const toPkY = pk.y - target.y;
                const distPk = Math.hypot(toPkX, toPkY);
                if (distPk < 5) continue;
                const ux = toPkX / distPk;
                const uy = toPkY / distPk;

                // Ghost ball center
                const gx = target.x - ux * (BALL_R * 2);
                const gy = target.y - uy * (BALL_R * 2);
                if (gx < LEFT + BALL_R || gx > RIGHT - BALL_R || gy < TOP + BALL_R || gy > BOTTOM - BALL_R) continue;

                const toGhostX = gx - cue.x;
                const toGhostY = gy - cue.y;
                const distCue = Math.hypot(toGhostX, toGhostY);
                if (distCue < 5) continue;
                const cux = toGhostX / distCue;
                const cuy = toGhostY / distCue;

                // Cut angle alignment (1.0 = dead straight, 0 = 90 deg)
                const align = cux * ux + cuy * uy;
                if (align < 0.24) continue;

                const path1Clear = isLineClear(cue.x, cue.y, gx, gy, [0, target.num]);
                const path2Clear = isLineClear(target.x, target.y, pk.x, pk.y, [0, target.num]);
                if (!path1Clear || !path2Clear) continue;

                const score = align * 420 - distCue * 0.22 - distPk * 0.28 + (pk.corner ? 25 : 0);
                if (score > bestScore) {
                    bestScore = score;
                    const neededPower = Math.min(0.88, Math.max(0.32, (distCue + distPk) / 960 + (1 - align) * 0.28));
                    bestShot = { angle: Math.atan2(toGhostY, toGhostX), power: neededPower };
                }
            }
        }

        // Fallback: hit closest legal ball cleanly
        if (!bestShot && legal.length > 0) {
            const t = legal[0];
            bestShot = {
                angle: Math.atan2(t.y - cue.y, t.x - cue.x),
                power: 0.48,
            };
        }

        if (!bestShot) return { angle: 0, power: 0.5 };

        // Apply skill-based human realism jitter
        const jitter = state.aiDiff === 'easy' ? 0.085 : state.aiDiff === 'pro' ? 0.024 : 0.006;
        bestShot.angle += (Math.random() - 0.5) * jitter;
        return bestShot;
    }

    function scheduleAITurn() {
        state.phase = 'aiAim';
        updateHUD();
        const plan = computeAIShot();
        state.aiPlan = {
            startAngle: state.aimAngle,
            targetAngle: plan.angle,
            targetPower: plan.power,
            aimDur: 780,
            pullDur: 420,
        };
        state.aiAnimStart = performance.now();
    }

    function updateAIAnimation(now) {
        if (state.phase !== 'aiAim' || !state.aiPlan) return;
        const elapsed = now - state.aiAnimStart;
        const p = state.aiPlan;

        if (elapsed < p.aimDur) {
            const k = easeOutCubic(elapsed / p.aimDur);
            state.aimAngle = lerpAngle(p.startAngle, p.targetAngle, k);
            state.pullPower = 0;
        } else if (elapsed < p.aimDur + p.pullDur) {
            state.aimAngle = p.targetAngle;
            const k = (elapsed - p.aimDur) / p.pullDur;
            state.pullPower = p.targetPower * easeOutCubic(k);
            updatePowerUI(state.pullPower);
        } else {
            const { targetAngle, targetPower } = p;
            state.aiPlan = null;
            executeShot(targetAngle, targetPower);
        }
    }

    function easeOutCubic(t) {
        return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
    }

    function lerpAngle(a, b, t) {
        let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        return a + diff * t;
    }

    // =========================================================================
    // Luxury 2D Canvas Renderer (60fps Retina-Crisp)
    // =========================================================================
    let isPortraitTable = false;
    function syncCanvasOrientation() {
        const shouldPortrait = window.innerWidth <= 640 && window.innerHeight > window.innerWidth;
        if (shouldPortrait !== isPortraitTable) {
            isPortraitTable = shouldPortrait;
            canvas.width = isPortraitTable ? H : W;
            canvas.height = isPortraitTable ? W : H;
            document.getElementById('canvasShell')?.classList.toggle('portrait-table', isPortraitTable);
        }
    }
    window.addEventListener('resize', syncCanvasOrientation);
    syncCanvasOrientation();

    function render() {
        ctx.save();
        if (isPortraitTable) {
            ctx.translate(H, 0);
            ctx.rotate(Math.PI / 2);
        }

        // Micro screen shake on hard break / impacts
        if (state.screenShake > 0.2) {
            const sx = (Math.random() - 0.5) * state.screenShake;
            const sy = (Math.random() - 0.5) * state.screenShake;
            ctx.translate(sx, sy);
            state.screenShake *= 0.85;
        } else {
            state.screenShake = 0;
        }

        // 1. Pre-rendered luxury table
        ctx.drawImage(tableCache, 0, 0);

        // 2. Ball-in-Hand kitchen highlight if restricted
        if (state.phase === 'ballInHand') {
            ctx.save();
            ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
            ctx.lineWidth = 2;
            ctx.setLineDash([8, 6]);
            if (state.ballInHandKitchenOnly) {
                ctx.fillRect(LEFT + 4, TOP + 4, HEAD_LINE_X - LEFT - 4, PLAY_H - 8);
                ctx.strokeRect(LEFT + 4, TOP + 4, HEAD_LINE_X - LEFT - 4, PLAY_H - 8);
            } else {
                ctx.strokeRect(LEFT + 4, TOP + 4, PLAY_W - 8, PLAY_H - 8);
            }
            ctx.restore();
        }

        // 3. Soft dynamic table shadows under every active ball
        for (let i = 0; i < state.balls.length; i++) {
            const b = state.balls[i];
            if (b.potted) continue;
            const r = b.r * b.pocketScale;
            const shOffX = (b.x - W / 2) * 0.012;
            const shOffY = (b.y - H / 2) * 0.014 + 4.5;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
            ctx.beginPath();
            ctx.arc(b.x + shOffX, b.y + shOffY, r * 1.03, 0, Math.PI * 2);
            ctx.fill();
        }

        // 4. Precision Aiming Guide (drawn under balls/cue for crisp readability)
        if ((state.phase === 'aim' || state.phase === 'aiAim') && state.showGuide) {
            drawAimGuide();
        }

        // 5. Glossy 3D-Shaded Billiard Balls
        for (let i = 0; i < state.balls.length; i++) {
            const b = state.balls[i];
            if (b.potted) continue;
            drawBall(b);
        }

        // 6. Ball-in-hand pulsing halo around cue ball
        if (state.phase === 'ballInHand') {
            const cue = getCueBall();
            const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.14;
            ctx.save();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cue.x, cue.y, (BALL_R + 7) * pulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // 7. Ornate Wooden Pool Cue Stick
        if (state.phase === 'aim' || state.phase === 'aiAim') {
            drawCueStick();
        }

        // 8. Impact Rings, Sparks & Floating Callouts
        drawFX();

        ctx.restore();
    }

    function drawBall(b) {
        const r = b.r * b.pocketScale;
        if (r < 1) return;

        ctx.save();
        ctx.translate(b.x, b.y);

        // Clip to ball circle
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.clip();

        if (b.num === 0) {
            // Cue ball ivory radial shading
            const g = ctx.createRadialGradient(-r * 0.32, -r * 0.35, r * 0.1, 0, 0, r);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.7, '#f1f5f9');
            g.addColorStop(1, '#94a3b8');
            ctx.fillStyle = g;
            ctx.fillRect(-r, -r, r * 2, r * 2);

            // Red pro-cup spin dot rotating as the cue ball rolls
            const dotX = Math.sin(b.rollX * 0.7) * r * 0.55;
            const dotY = Math.sin(b.rollY * 0.7) * r * 0.55;
            ctx.fillStyle = 'rgba(220, 38, 38, 0.72)';
            ctx.beginPath();
            ctx.arc(dotX, dotY, r * 0.16, 0, Math.PI * 2);
            ctx.fill();
        } else if (b.stripe) {
            // Ivory base + bold colored equatorial band
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(-r, -r, r * 2, r * 2);

            ctx.save();
            ctx.rotate(b.rollX * 0.25);
            ctx.fillStyle = b.color;
            ctx.fillRect(-r * 1.2, -r * 0.56, r * 2.4, r * 1.12);
            ctx.restore();
        } else {
            // Solid colored ball
            ctx.fillStyle = b.color;
            ctx.fillRect(-r, -r, r * 2, r * 2);
        }

        // Numbered white emblem for object balls
        if (b.num > 0) {
            const numOffX = Math.sin(b.rollX * 0.35) * r * 0.22;
            const numOffY = Math.sin(b.rollY * 0.35) * r * 0.22;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(numOffX, numOffY, r * 0.47, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#0f172a';
            ctx.font = `900 ${Math.max(8, Math.round(r * 0.64))}px Outfit, system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(b.num), numOffX, numOffY + 0.6);
        }

        // 3D Spherical Lighting & Glossy Specular Highlight
        const shade = ctx.createRadialGradient(-r * 0.32, -r * 0.34, r * 0.08, 0, 0, r * 1.04);
        shade.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
        shade.addColorStop(0.28, 'rgba(255, 255, 255, 0.06)');
        shade.addColorStop(0.72, 'rgba(0, 0, 0, 0.05)');
        shade.addColorStop(1, 'rgba(0, 0, 0, 0.48)');
        ctx.fillStyle = shade;
        ctx.fillRect(-r, -r, r * 2, r * 2);

        // Crisp overhead lamp specular reflection spot
        ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.34, -r * 0.36, r * 0.24, r * 0.14, -Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    function drawAimGuide() {
        const cue = getCueBall();
        if (!cue || cue.potted) return;

        const ray = computeAimRay(cue.x, cue.y, state.aimAngle);
        const isLegal = ray.hitType !== 'ball' || state.isBreakShot || isLegalTargetBall(state.turn, ray.hitBall.num);
        const mainColor = isLegal ? 'rgba(255, 255, 255, 0.85)' : 'rgba(239, 68, 68, 0.85)';

        ctx.save();
        // Main laser aim line
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.moveTo(cue.x, cue.y);
        ctx.lineTo(ray.gx, ray.gy);
        ctx.stroke();
        ctx.setLineDash([]);

        // Ghost ball contact indicator
        ctx.strokeStyle = isLegal ? 'rgba(254, 240, 138, 0.9)' : 'rgba(239, 68, 68, 0.92)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ray.gx, ray.gy, BALL_R, 0, Math.PI * 2);
        ctx.stroke();

        if (ray.hitType === 'ball' && ray.hitBall) {
            const tb = ray.hitBall;
            const nx = (tb.x - ray.gx) / (BALL_R * 2);
            const ny = (tb.y - ray.gy) / (BALL_R * 2);

            if (isLegal) {
                // Object ball trajectory arrow
                const guideLen = state.fineAim || state.shiftHeld ? 260 : 175;
                ctx.strokeStyle = 'rgba(52, 211, 153, 0.92)';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(tb.x, tb.y);
                ctx.lineTo(tb.x + nx * guideLen, tb.y + ny * guideLen);
                ctx.stroke();

                // Cue ball tangent deflection line
                const dx = Math.cos(state.aimAngle);
                const dy = Math.sin(state.aimAngle);
                const dot = dx * nx + dy * ny;
                const tx = dx - dot * nx;
                const ty = dy - dot * ny;
                const tLen = Math.hypot(tx, ty);
                if (tLen > 0.04) {
                    const ux = tx / tLen;
                    const uy = ty / tLen;
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
                    ctx.lineWidth = 1.6;
                    ctx.setLineDash([4, 5]);
                    ctx.beginPath();
                    ctx.moveTo(ray.gx, ray.gy);
                    ctx.lineTo(ray.gx + ux * 85, ray.gy + uy * 85);
                    ctx.stroke();
                    ctx.setLineDash([]);
                }
            } else {
                // Red X over illegal ball
                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(ray.gx - 7, ray.gy - 7);
                ctx.lineTo(ray.gx + 7, ray.gy + 7);
                ctx.moveTo(ray.gx + 7, ray.gy - 7);
                ctx.lineTo(ray.gx - 7, ray.gy + 7);
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    function drawCueStick() {
        const cue = getCueBall();
        if (!cue || cue.potted) return;

        const pullback = 16 + state.pullPower * 125;
        const stickLen = 350;

        ctx.save();
        ctx.translate(cue.x, cue.y);
        ctx.rotate(state.aimAngle + Math.PI); // extends behind cue ball

        // Cue stick drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.moveTo(pullback, 5);
        ctx.lineTo(pullback + stickLen, 8);
        ctx.lineTo(pullback + stickLen, 16);
        ctx.lineTo(pullback, 11);
        ctx.closePath();
        ctx.fill();

        // Blue chalked leather tip
        ctx.fillStyle = '#38bdf8';
        roundRect(ctx, pullback, -3.2, 6, 6.4, 2);
        ctx.fill();

        // White ivory ferrule
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(pullback + 6, -3.4, 11, 6.8);

        // Tapered maple wood shaft -> ebony butt
        const shaftGrad = ctx.createLinearGradient(pullback + 17, 0, pullback + stickLen, 0);
        shaftGrad.addColorStop(0, '#fde68a');
        shaftGrad.addColorStop(0.45, '#d97706');
        shaftGrad.addColorStop(0.55, '#451a03');
        shaftGrad.addColorStop(0.88, '#1c0f08');
        shaftGrad.addColorStop(1, '#f5c451');

        ctx.fillStyle = shaftGrad;
        ctx.beginPath();
        ctx.moveTo(pullback + 17, -3.5);
        ctx.lineTo(pullback + stickLen, -6.5);
        ctx.lineTo(pullback + stickLen, 6.5);
        ctx.lineTo(pullback + 17, 3.5);
        ctx.closePath();
        ctx.fill();

        // Gold decorative joint ring
        ctx.fillStyle = '#f5c451';
        ctx.fillRect(pullback + 185, -5.2, 6, 10.4);

        // Specular highlight along top of stick
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pullback + 17, -2.1);
        ctx.lineTo(pullback + stickLen - 8, -4.5);
        ctx.stroke();

        ctx.restore();

        // Power Ring around Cue Ball while pulling back
        if (state.pullPower > 0.02) {
            ctx.save();
            const hue = Math.round(135 - state.pullPower * 135);
            ctx.strokeStyle = `hsl(${hue}, 90%, 56%)`;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(cue.x, cue.y, BALL_R + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.pullPower);
            ctx.stroke();
            ctx.restore();
        }
    }

    function drawFX() {
        // Shockwave rings
        for (let i = state.rings.length - 1; i >= 0; i--) {
            const rg = state.rings[i];
            rg.r += (rg.maxR - rg.r) * 0.16;
            rg.life -= 0.045;
            if (rg.life <= 0) {
                state.rings.splice(i, 1);
                continue;
            }
            ctx.save();
            ctx.globalAlpha = rg.life;
            ctx.strokeStyle = rg.color;
            ctx.lineWidth = rg.width * rg.life;
            ctx.beginPath();
            ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Particles
        for (let i = state.particles.length - 1; i >= 0; i--) {
            const p = state.particles[i];
            p.x += p.vx * 0.016;
            p.y += p.vy * 0.016;
            p.vx *= 0.93;
            p.vy *= 0.93;
            p.life -= p.decay * 0.016;
            if (p.life <= 0) {
                state.particles.splice(i, 1);
                continue;
            }
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, Math.max(0.6, p.r * p.life), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Floating Callout Texts
        for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
            const ft = state.floatingTexts[i];
            ft.y += ft.vy * 0.016;
            ft.life -= 0.018;
            if (ft.life <= 0) {
                state.floatingTexts.splice(i, 1);
                continue;
            }
            ctx.save();
            ctx.globalAlpha = Math.min(1, ft.life * 1.4);
            ctx.font = '900 18px Outfit, Cairo, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        }
    }

    // =========================================================================
    // HUD Updates
    // =========================================================================
    function updateHUD() {
        const p1Card = document.getElementById('p1Card');
        const p2Card = document.getElementById('p2Card');
        const p2NameEl = document.getElementById('p2Name');
        const p2Avatar = document.getElementById('p2Avatar');
        const p1Wins = document.getElementById('p1Wins');
        const p2Wins = document.getElementById('p2Wins');
        const p1Suit = document.getElementById('p1Suit');
        const p2Suit = document.getElementById('p2Suit');
        const statusText = document.getElementById('statusText');

        if (p1Card) p1Card.classList.toggle('active', state.turn === 0 && state.phase !== 'over');
        if (p2Card) p2Card.classList.toggle('active', state.turn === 1 && state.phase !== 'over');
        if (p2NameEl) p2NameEl.textContent = playerName(1);
        if (p2Avatar) p2Avatar.innerHTML = state.mode === 'ai' ? '<i class="fas fa-robot"></i>' : 'P2';
        if (p1Wins) p1Wins.textContent = String(state.wins[0]);
        if (p2Wins) p2Wins.textContent = String(state.wins[1]);

        [0, 1].forEach((idx) => {
            const suitEl = idx === 0 ? p1Suit : p2Suit;
            const rackEl = document.getElementById(idx === 0 ? 'p1Balls' : 'p2Balls');
            const suit = state.suits[idx];
            if (suitEl) {
                if (!suit) suitEl.textContent = tr('openTable');
                else if (remainingBallsForSuit(suit).length === 0) suitEl.textContent = tr('eightBall');
                else suitEl.textContent = tr(suit);
            }
            if (rackEl) {
                if (!suit) {
                    rackEl.innerHTML = '';
                } else {
                    const nums = suit === 'solids' ? [1, 2, 3, 4, 5, 6, 7] : [9, 10, 11, 12, 13, 14, 15];
                    rackEl.innerHTML = nums
                        .map((n) => {
                            const b = state.balls.find((x) => x.num === n);
                            const pottedCls = b && (b.potted || b.pocketing) ? ' potted' : '';
                            const typeCls = n >= 9 ? 'stripe' : 'solid';
                            return `<span class="hud-ball ${typeCls}${pottedCls}" data-num="${n}" style="--b-col:${BALL_COLORS[n]}"></span>`;
                        })
                        .join('');
                }
            }
        });

        if (statusText) {
            if (state.phase === 'ballInHand') {
                statusText.textContent = tr('ballInHand');
            } else if (state.phase === 'aiAim') {
                statusText.textContent = tr('aiThinking', { name: playerName(1) });
            } else if (state.isBreakShot) {
                statusText.textContent = tr('breakTurn', { name: playerName(state.turn) });
            } else {
                statusText.textContent = tr('yourTurn', { name: playerName(state.turn) });
            }
        }
    }

    function updatePowerUI(power) {
        const pct = Math.round(power * 100);
        const pctEl = document.getElementById('powerPct');
        const fillEl = document.getElementById('powerFill');
        const thumbEl = document.getElementById('powerThumb');
        if (pctEl) pctEl.textContent = `${pct}%`;
        if (fillEl) fillEl.style.width = `${pct}%`;
        if (thumbEl) thumbEl.style.left = `calc(${pct}% * 0.84 + 6px)`;
    }

    // =========================================================================
    // Pointer, Touch, Slider & Spin Controls
    // =========================================================================
    function canvasCoords(e) {
        const rect = canvas.getBoundingClientRect();
        if (isPortraitTable) {
            const px = ((e.clientX - rect.left) / rect.width) * H;
            const py = ((e.clientY - rect.top) / rect.height) * W;
            return { x: py, y: H - px };
        }
        return {
            x: ((e.clientX - rect.left) / rect.width) * W,
            y: ((e.clientY - rect.top) / rect.height) * H,
        };
    }

    let lastPointerAngle = null;

    canvas.addEventListener('pointerdown', (e) => {
        audio.init();
        const pt = canvasCoords(e);

        if (state.phase === 'ballInHand') {
            const cue = getCueBall();
            const clampedX = Math.max(LEFT + BALL_R + 3, Math.min(state.ballInHandKitchenOnly ? HEAD_LINE_X : RIGHT - BALL_R - 3, pt.x));
            const clampedY = Math.max(TOP + BALL_R + 3, Math.min(BOTTOM - BALL_R - 3, pt.y));
            if (isSpotFree(clampedX, clampedY, state.ballInHandKitchenOnly)) {
                cue.x = clampedX;
                cue.y = clampedY;
                state.phase = 'aim';
                audio.railHit(6);
                addRing(cue.x, cue.y, '#38bdf8', 32, 2.5);
                autoPointCueAtBestTarget();
                updateHUD();
            }
            return;
        }

        if (state.phase !== 'aim') return;
        const cue = getCueBall();
        if (!cue) return;
        canvas.setPointerCapture(e.pointerId);

        if (e.pointerType === 'touch') {
            // Touch-first aiming: touching or dragging anywhere on the table aims the cue stick cleanly!
            // Then pull the Power Slider below to shoot without losing aim.
            state.isTouchAiming = true;
            state.isDraggingCanvas = false;
            const targetAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x);
            state.aimAngle = targetAngle;
            lastPointerAngle = targetAngle;
            return;
        }

        state.isTouchAiming = false;
        state.isDraggingCanvas = true;
        state.dragStart = pt;
        lastPointerAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x);
    });

    canvas.addEventListener('pointermove', (e) => {
        const pt = canvasCoords(e);
        const cue = getCueBall();
        if (!cue) return;

        if (state.phase === 'ballInHand') {
            const clampedX = Math.max(LEFT + BALL_R + 3, Math.min(state.ballInHandKitchenOnly ? HEAD_LINE_X : RIGHT - BALL_R - 3, pt.x));
            const clampedY = Math.max(TOP + BALL_R + 3, Math.min(BOTTOM - BALL_R - 3, pt.y));
            if (isSpotFree(clampedX, clampedY, state.ballInHandKitchenOnly)) {
                cue.x = clampedX;
                cue.y = clampedY;
            }
            return;
        }

        if (state.phase !== 'aim') return;

        if (e.pointerType === 'touch' && state.isTouchAiming) {
            const targetAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x);
            if (state.fineAim && lastPointerAngle !== null) {
                let delta = ((targetAngle - lastPointerAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
                state.aimAngle += delta * 0.28;
            } else {
                state.aimAngle = targetAngle;
            }
            lastPointerAngle = targetAngle;
            return;
        }

        if (state.isDraggingCanvas && state.dragStart) {
            // Pull back along opposite of aimAngle to charge shot power!
            const vx = pt.x - state.dragStart.x;
            const vy = pt.y - state.dragStart.y;
            const pull = -(vx * Math.cos(state.aimAngle) + vy * Math.sin(state.aimAngle));
            state.pullPower = Math.max(0, Math.min(1, pull / 185));
            updatePowerUI(state.pullPower);
        } else {
            // Smooth aiming toward cursor (with Fine Aim / Shift precision damping)
            const targetAngle = Math.atan2(pt.y - cue.y, pt.x - cue.x);
            if ((state.fineAim || state.shiftHeld) && lastPointerAngle !== null) {
                let delta = ((targetAngle - lastPointerAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
                state.aimAngle += delta * 0.22;
            } else {
                state.aimAngle = targetAngle;
            }
            lastPointerAngle = targetAngle;
        }
    });

    const releaseCanvasDrag = () => {
        state.isTouchAiming = false;
        if (!state.isDraggingCanvas) return;
        state.isDraggingCanvas = false;
        state.dragStart = null;
        if (state.phase === 'aim' && state.pullPower > 0.05) {
            executeShot(state.aimAngle, state.pullPower);
        } else {
            state.pullPower = 0;
            updatePowerUI(0);
        }
    };
    canvas.addEventListener('pointerup', releaseCanvasDrag);
    canvas.addEventListener('pointercancel', releaseCanvasDrag);

    // Tactile Power Slider (great for mobile & precision desktop shots)
    const powerTrack = document.getElementById('powerTrack');
    if (powerTrack) {
        const updateSlider = (e) => {
            const rect = powerTrack.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            state.pullPower = ratio;
            updatePowerUI(ratio);
        };
        powerTrack.addEventListener('pointerdown', (e) => {
            if (state.phase !== 'aim') return;
            audio.init();
            state.isDraggingSlider = true;
            powerTrack.setPointerCapture(e.pointerId);
            updateSlider(e);
        });
        powerTrack.addEventListener('pointermove', (e) => {
            if (!state.isDraggingSlider) return;
            updateSlider(e);
        });
        const finishSlider = () => {
            if (!state.isDraggingSlider) return;
            state.isDraggingSlider = false;
            if (state.phase === 'aim' && state.pullPower > 0.05) {
                executeShot(state.aimAngle, state.pullPower);
            } else {
                state.pullPower = 0;
                updatePowerUI(0);
            }
        };
        powerTrack.addEventListener('pointerup', finishSlider);
        powerTrack.addEventListener('pointercancel', finishSlider);
    }

    // Cue-Ball Spin Pad
    const spinPad = document.getElementById('spinPad');
    const spinDot = document.getElementById('spinDot');
    const spinReadout = document.getElementById('spinReadout');

    function setSpin(nx, ny) {
        const mag = Math.hypot(nx, ny);
        if (mag > 0.85) {
            nx = (nx / mag) * 0.85;
            ny = (ny / mag) * 0.85;
        }
        state.spinX = nx;
        state.spinY = ny;
        if (spinDot) {
            spinDot.style.left = `${50 + nx * 42}%`;
            spinDot.style.top = `${50 + ny * 42}%`;
        }
        if (spinReadout) {
            if (Math.hypot(nx, ny) < 0.16) spinReadout.textContent = tr('spinCenter');
            else if (Math.abs(ny) >= Math.abs(nx)) spinReadout.textContent = ny < 0 ? tr('spinFollow') : tr('spinDraw');
            else spinReadout.textContent = nx < 0 ? tr('spinLeft') : tr('spinRight');
        }
    }

    function resetSpin() {
        setSpin(0, 0);
    }

    if (spinPad) {
        let draggingSpin = false;
        const applySpinPointer = (e) => {
            const r = spinPad.getBoundingClientRect();
            const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
            const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
            setSpin(nx, ny);
        };
        spinPad.addEventListener('pointerdown', (e) => {
            draggingSpin = true;
            spinPad.setPointerCapture(e.pointerId);
            applySpinPointer(e);
        });
        spinPad.addEventListener('pointermove', (e) => {
            if (draggingSpin) applySpinPointer(e);
        });
        spinPad.addEventListener('pointerup', () => { draggingSpin = false; });
        spinPad.addEventListener('pointercancel', () => { draggingSpin = false; });
    }
    document.getElementById('spinResetBtn')?.addEventListener('click', resetSpin);

    // Keyboard Shortcuts (Shift = Fine Aim, Space = Charge & Shoot)
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Shift') state.shiftHeld = true;
        if (e.code === 'Space' && state.phase === 'aim' && !e.repeat) {
            e.preventDefault();
            audio.init();
            state.spaceCharging = true;
            state.spaceChargeDir = 1;
        }
    });
    window.addEventListener('keyup', (e) => {
        if (e.key === 'Shift') state.shiftHeld = false;
        if (e.code === 'Space' && state.spaceCharging) {
            e.preventDefault();
            state.spaceCharging = false;
            if (state.phase === 'aim' && state.pullPower > 0.05) {
                executeShot(state.aimAngle, state.pullPower);
            }
        }
    });

    // Toolbar Controls
    document.querySelectorAll('[data-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
            state.mode = btn.dataset.mode;
            document.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('active', b === btn));
            const aiGrp = document.getElementById('aiLevelGroup');
            if (aiGrp) aiGrp.style.display = state.mode === 'ai' ? 'inline-flex' : 'none';
            state.wins = [0, 0];
            setupRack();
        });
    });

    document.querySelectorAll('[data-diff]').forEach((btn) => {
        btn.addEventListener('click', () => {
            state.aiDiff = btn.dataset.diff;
            document.querySelectorAll('[data-diff]').forEach((b) => b.classList.toggle('active', b === btn));
            updateHUD();
        });
    });

    document.querySelectorAll('[data-felt]').forEach((btn) => {
        btn.addEventListener('click', () => {
            state.felt = btn.dataset.felt;
            document.querySelectorAll('[data-felt]').forEach((b) => b.classList.toggle('active', b === btn));
            renderTableCache(state.felt);
        });
    });

    const guideBtn = document.getElementById('guideToggleBtn');
    guideBtn?.addEventListener('click', () => {
        state.showGuide = !state.showGuide;
        guideBtn.setAttribute('aria-pressed', String(state.showGuide));
    });

    const soundBtn = document.getElementById('soundToggleBtn');
    soundBtn?.addEventListener('click', () => {
        audio.enabled = !audio.enabled;
        soundBtn.setAttribute('aria-pressed', String(audio.enabled));
        const icon = soundBtn.querySelector('i');
        if (icon) icon.className = audio.enabled ? 'fas fa-volume-up' : 'fas fa-volume-mute';
    });

    const fineBtn = document.getElementById('fineAimBtn');
    fineBtn?.addEventListener('click', () => {
        state.fineAim = !state.fineAim;
        fineBtn.setAttribute('aria-pressed', String(state.fineAim));
    });

    document.getElementById('newRackBtn')?.addEventListener('click', setupRack);
    document.getElementById('playAgainBtn')?.addEventListener('click', setupRack);

    // =========================================================================
    // Main 60fps Game Loop (Zero-Idle-Waste Dirty Rendering)
    // =========================================================================
    let lastTs = performance.now();
    let lastRenderSig = '';

    function loop(now) {
        const dt = Math.min(0.04, (now - lastTs) / 1000);
        lastTs = now;

        if (document.hidden) {
            requestAnimationFrame(loop);
            return;
        }

        if (state.spaceCharging && state.phase === 'aim') {
            state.pullPower += state.spaceChargeDir * dt * 1.15;
            if (state.pullPower >= 1) {
                state.pullPower = 1;
                state.spaceChargeDir = -1;
            } else if (state.pullPower <= 0.08) {
                state.pullPower = 0.08;
                state.spaceChargeDir = 1;
            }
            updatePowerUI(state.pullPower);
        }

        if (state.phase === 'rolling') {
            stepPhysics(dt);
        } else if (state.phase === 'aiAim') {
            updateAIAnimation(now);
        }

        const hasLiveFX =
            state.phase === 'rolling' ||
            state.phase === 'aiAim' ||
            state.phase === 'ballInHand' ||
            state.screenShake > 0.2 ||
            state.particles.length > 0 ||
            state.rings.length > 0 ||
            state.floatingTexts.length > 0;

        const sig = `${state.phase}|${state.felt}|${state.showGuide}|${state.fineAim || state.shiftHeld}|${state.aimAngle.toFixed(4)}|${state.pullPower.toFixed(3)}|${state.shotsCount}`;
        if (hasLiveFX || sig !== lastRenderSig) {
            lastRenderSig = sig;
            render();
        }

        requestAnimationFrame(loop);
    }

    // Boot
    renderTableCache(state.felt);
    setupRack();
    requestAnimationFrame(loop);
})();
