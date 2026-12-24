/**
 * CoffeDZ Standalone Brain Club
 * 1. Laser Prism Lab (60fps Interactive Optics & Reflection Puzzle Canvas)
 * 2. Crossword Island (60fps Interactive Swipe Wheel + Crossword Grid Canvas)
 * 3. Word Weaver (Illustrated Clue + Tactile 5-Letter Word Deduction)
 */
(function () {
    'use strict';

    const app = document.getElementById('bcApp');
    if (!app) return;

    let uiLang = (app.dataset.lang || 'ar').slice(0, 2);
    if (!['ar', 'fr', 'en'].includes(uiLang)) uiLang = 'en';

    const langSelect = document.getElementById('bcLangSelect');
    let curLang = langSelect ? langSelect.value : uiLang;

    let xp = Number(localStorage.getItem('cdz_bc_xp') || '0');
    let streak = Number(localStorage.getItem('cdz_bc_streak') || '0');
    let muted = false;
    let audioCtx = null;

    function sfx(type) {
        if (muted) return;
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const now = audioCtx.currentTime;
            const o = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            o.connect(g); g.connect(audioCtx.destination);
            if (type === 'tap') {
                o.type = 'sine'; o.frequency.setValueAtTime(560, now);
                g.gain.setValueAtTime(0.05, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
                o.start(now); o.stop(now + 0.06);
            } else if (type === 'mirror') {
                o.type = 'triangle'; o.frequency.setValueAtTime(720, now); o.frequency.exponentialRampToValueAtTime(980, now + 0.08);
                g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
                o.start(now); o.stop(now + 0.09);
            } else if (type === 'good') {
                o.type = 'triangle'; o.frequency.setValueAtTime(587, now); o.frequency.setValueAtTime(880, now + 0.08);
                g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
                o.start(now); o.stop(now + 0.22);
            } else if (type === 'bad') {
                o.type = 'sawtooth'; o.frequency.setValueAtTime(190, now); o.frequency.linearRampToValueAtTime(120, now + 0.16);
                g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                o.start(now); o.stop(now + 0.18);
            } else if (type === 'win') {
                [523, 659, 784, 1046].forEach((f, i) => {
                    const oo = audioCtx.createOscillator(); const gg = audioCtx.createGain();
                    oo.type = 'triangle'; oo.frequency.setValueAtTime(f, now + i * 0.08);
                    gg.gain.setValueAtTime(0.1, now + i * 0.08); gg.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.26);
                    oo.connect(gg); gg.connect(audioCtx.destination);
                    oo.start(now + i * 0.08); oo.stop(now + i * 0.08 + 0.27);
                });
            }
        } catch (_) {}
    }

    function getRank(val) {
        const ranks = {
            ar: ['مكتشف', 'مفكر', 'مبتكر', 'عبقري', 'حكيم المقهى'],
            fr: ['Explorateur', 'Penseur', 'Stratège', 'Génie', 'Sage du Café'],
            en: ['Explorer', 'Thinker', 'Tactician', 'Genius', 'Café Sage'],
        }[curLang] || ['Explorer', 'Thinker', 'Tactician', 'Genius', 'Café Sage'];
        if (val >= 500) return ranks[4];
        if (val >= 280) return ranks[3];
        if (val >= 140) return ranks[2];
        if (val >= 50) return ranks[1];
        return ranks[0];
    }

    function addXP(pts, bump = false) {
        xp += pts;
        if (bump) streak += 1;
        localStorage.setItem('cdz_bc_xp', String(xp));
        localStorage.setItem('cdz_bc_streak', String(streak));
        syncStats();
    }
    function syncStats() {
        const xEl = document.getElementById('bcXPVal');
        const sEl = document.getElementById('bcStreakVal');
        const rEl = document.getElementById('bcRankLabel');
        if (xEl) xEl.textContent = xp.toLocaleString('en-US');
        if (sEl) sEl.textContent = streak;
        if (rEl) rEl.textContent = getRank(xp);
    }

    let toastTimer = null;
    function toast(msg) {
        const el = document.getElementById('bcToast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
    }

    const TXT = {
        ar: {
            nextLevel: 'المرحلة التالية', hint: 'تلميح', newWord: 'كلمة جديدة',
            lsTitle: 'مختبر الليزر والمرايا البصرية',
            lsHow: '👆 اضغط على أي مرآة بلورية لتدويرها وتوجيه الشعاع عبر كل الجواهر نحو البلورة الذهبية!',
            lsWin: '⚡ عبقري! أضأت جميع الجواهر والبلورة! +45 XP',
            cwTitle: 'جزيرة الكلمات المتقاطعة',
            cwHow: '👆 اسحب بين حروف البوصلة الذهبية لتكوين الكلمات وملء اللوحة الخشبية',
            cwWin: '🏆 رائع! أتممت الجزيرة كاملة! +60 XP',
            cwFound: '✨ كلمة صحيحة! +20 XP', cwDup: 'مكتشفة مسبقاً', cwBad: 'جرّب ترتيباً آخر',
            wwTitle: 'مكتبة الكلمة السرية المصوّرة',
            wwHow: '👀 استعن بالرسم واللغز لتخمين الكلمة ذات 5 حروف',
            wwWin: '🎉 أحسنت! الكلمة هي: ', wwLose: 'انتهت المحاولات! الكلمة: ', need5: 'أكمل 5 حروف!', enter: 'إدخال',
            hintMsg: 'تلميح: الحرف ',
        },
        fr: {
            nextLevel: 'Niveau suivant', hint: 'Indice', newWord: 'Nouveau mot',
            lsTitle: 'Labo Laser & Miroirs Optiques',
            lsHow: '👆 Touchez un miroir pour le pivoter et guider le laser à travers toutes les gemmes jusqu’au cristal !',
            lsWin: '⚡ Génial ! Cristal activé ! +45 XP',
            cwTitle: 'Île des Mots Croisés',
            cwHow: '👆 Reliez les lettres de la boussole dorée pour remplir la grille',
            cwWin: '🏆 Île complétée ! +60 XP',
            cwFound: '✨ Mot trouvé ! +20 XP', cwDup: 'Déjà trouvé', cwBad: 'Essayez un autre ordre',
            wwTitle: 'Mot Mystère Illustré',
            wwHow: '👀 Utilisez l’illustration et l’indice pour deviner le mot de 5 lettres',
            wwWin: '🎉 Bravo ! Le mot était : ', wwLose: 'Perdu ! C’était : ', need5: 'Entrez 5 lettres !', enter: 'OK',
            hintMsg: 'Lettre révélée : ',
        },
        en: {
            nextLevel: 'Next Level', hint: 'Hint', newWord: 'New Word',
            lsTitle: 'Laser Prism Optics Lab',
            lsHow: '👆 Tap any crystal mirror to rotate it and bounce the beam through ALL gems into the golden receiver!',
            lsWin: '⚡ Brilliant! Receiver charged! +45 XP',
            cwTitle: 'Crossword Island',
            cwHow: '👆 Drag across the golden compass letters to fill the wooden crossword board',
            cwWin: '🏆 Island Cleared! +60 XP',
            cwFound: '✨ Word Found! +20 XP', cwDup: 'Already found', cwBad: 'Try another order',
            wwTitle: 'Illustrated Word Weaver',
            wwHow: '👀 Use the illustration & clue to guess the 5-letter word',
            wwWin: '🎉 Amazing! Word: ', wwLose: 'Out of tries! Word: ', need5: 'Enter 5 letters!', enter: 'ENTER',
            hintMsg: 'Hint letter: ',
        },
    };
    const T = () => TXT[curLang] || TXT.en;

    function applyI18n() {
        document.querySelectorAll('[data-i18n]').forEach((el) => {
            const k = el.dataset.i18n;
            if (T()[k]) el.textContent = T()[k];
        });
        document.getElementById('lsTitle').textContent = T().lsTitle;
        document.getElementById('lsHowTo').textContent = T().lsHow;
        document.getElementById('cwTitle').textContent = T().cwTitle;
        document.getElementById('cwHowTo').textContent = T().cwHow;
        document.getElementById('wwTitle').textContent = T().wwTitle;
        document.getElementById('wwHowTo').textContent = T().wwHow;
    }

    // =========================================================================
    // 1. LASER PRISM LAB (60fps Canvas Optics Game)
    // =========================================================================
    const LS_COLS = 6;
    const LS_ROWS = 5;
    const LASER_LEVELS = [
        {
            emitter: { r: 0, c: 0, dir: 0 },
            receiver: { r: 4, c: 1 },
            gems: [[0, 2], [2, 4]],
            walls: [[2, 1], [2, 2]],
            mirrors: [{ r: 0, c: 4, type: '/' }, { r: 4, c: 4, type: '\\' }],
        },
        {
            emitter: { r: 2, c: 0, dir: 0 },
            receiver: { r: 4, c: 5 },
            gems: [[1, 2], [0, 4]],
            walls: [[2, 4], [3, 3]],
            mirrors: [{ r: 2, c: 2, type: '\\' }, { r: 0, c: 2, type: '\\' }, { r: 0, c: 5, type: '/' }],
        },
        {
            emitter: { r: 0, c: 0, dir: 1 },
            receiver: { r: 1, c: 5 },
            gems: [[3, 2], [2, 3]],
            walls: [[1, 1], [2, 1], [2, 4]],
            mirrors: [{ r: 3, c: 0, type: '/' }, { r: 3, c: 3, type: '\\' }, { r: 1, c: 3, type: '\\' }],
        },
        {
            emitter: { r: 4, c: 0, dir: 0 },
            receiver: { r: 2, c: 4 },
            gems: [[4, 2], [0, 3], [2, 3]],
            walls: [[3, 2], [1, 4]],
            mirrors: [
                { r: 4, c: 5, type: '\\' },
                { r: 0, c: 5, type: '/' },
                { r: 0, c: 1, type: '\\' },
                { r: 2, c: 1, type: '/' },
            ],
        },
    ];

    const lsCanvas = document.getElementById('laserCanvas');
    const lsCtx = lsCanvas ? lsCanvas.getContext('2d') : null;
    let lsIdx = 0;
    let lsState = null;
    let lsWon = false;
    let lsSparks = [];

    function initLaser(idx = 0) {
        lsIdx = idx % LASER_LEVELS.length;
        const src = LASER_LEVELS[lsIdx];
        lsState = {
            emitter: { ...src.emitter },
            receiver: { ...src.receiver },
            gems: src.gems.map(([r, c]) => ({ r, c, hit: false })),
            walls: src.walls.map(([r, c]) => ({ r, c })),
            mirrors: src.mirrors.map((m) => ({ ...m, animAng: m.type === '/' ? -Math.PI / 4 : Math.PI / 4 })),
        };
        lsWon = false;
        lsSparks = [];
        document.getElementById('lsLevelPill').textContent = `${lsIdx + 1} / ${LASER_LEVELS.length}`;
        traceLaserBeam();
    }

    function traceLaserBeam() {
        if (!lsState) return [];
        lsState.gems.forEach((g) => { g.hit = false; });
        const DR = [0, 1, 0, -1];
        const DC = [1, 0, -1, 0];
        let r = lsState.emitter.r;
        let c = lsState.emitter.c;
        let dir = lsState.emitter.dir;
        const path = [{ r, c }];
        const visited = new Set();
        let hitReceiver = false;

        for (let step = 0; step < 60; step++) {
            const vk = `${r},${c},${dir}`;
            if (visited.has(vk)) break;
            visited.add(vk);

            r += DR[dir];
            c += DC[dir];
            if (r < 0 || r >= LS_ROWS || c < 0 || c >= LS_COLS) {
                path.push({ r: r - DR[dir] * 0.5, c: c - DC[dir] * 0.5 });
                break;
            }
            if (lsState.walls.some((w) => w.r === r && w.c === c)) {
                path.push({ r: r - DR[dir] * 0.45, c: c - DC[dir] * 0.45 });
                break;
            }

            path.push({ r, c });

            const gem = lsState.gems.find((g) => g.r === r && g.c === c);
            if (gem) gem.hit = true;

            if (lsState.receiver.r === r && lsState.receiver.c === c) {
                hitReceiver = true;
                break;
            }

            const mir = lsState.mirrors.find((m) => m.r === r && m.c === c);
            if (mir) {
                if (mir.type === '/') dir = [3, 2, 1, 0][dir];
                else dir = [1, 0, 3, 2][dir];
            }
        }

        const allGemsHit = lsState.gems.every((g) => g.hit);
        if (hitReceiver && allGemsHit && !lsWon) {
            lsWon = true;
            addXP(45, true);
            sfx('win');
            toast(T().lsWin);
            for (let i = 0; i < 30; i++) {
                lsSparks.push({
                    r: lsState.receiver.r, c: lsState.receiver.c,
                    vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6,
                    life: 1.0, color: i % 2 ? '#fde047' : '#38bdf8',
                });
            }
        }
        return path;
    }

    function getLaserGeometry() {
        const rect = lsCanvas.parentElement.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(300, Math.floor(rect.width || 720));
        const h = Math.max(300, Math.floor(rect.height || 500));
        if (lsCanvas.width !== w * dpr || lsCanvas.height !== h * dpr) {
            lsCanvas.width = w * dpr;
            lsCanvas.height = h * dpr;
        }
        lsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const cell = Math.floor(Math.min((w - 36) / LS_COLS, (h - 36) / LS_ROWS));
        const ox = (w - cell * LS_COLS) / 2;
        const oy = (h - cell * LS_ROWS) / 2;
        return { w, h, cell, ox, oy };
    }

    lsCanvas?.addEventListener('click', (e) => {
        if (!lsState) return;
        const { cell, ox, oy } = getLaserGeometry();
        const rect = lsCanvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const c = Math.floor((px - ox) / cell);
        const r = Math.floor((py - oy) / cell);
        const mir = lsState.mirrors.find((m) => m.r === r && m.c === c);
        if (mir) {
            mir.type = mir.type === '/' ? '\\' : '/';
            sfx('mirror');
            traceLaserBeam();
        }
    });

    document.getElementById('lsResetBtn')?.addEventListener('click', () => initLaser(lsIdx));
    document.getElementById('lsNextBtn')?.addEventListener('click', () => initLaser(lsIdx + 1));

    function drawLaserFrame(now) {
        if (lsCanvas && lsCtx && lsState && document.getElementById('bc-panel-laser').classList.contains('active')) {
            const { w, h, cell, ox, oy } = getLaserGeometry();
            const t = now * 0.001;

            lsCtx.clearRect(0, 0, w, h);
            lsCtx.fillStyle = 'rgba(6, 12, 24, 0.56)';
            lsCtx.fillRect(0, 0, w, h);

            // Grid tiles
            for (let r = 0; r < LS_ROWS; r++) {
                for (let c = 0; c < LS_COLS; c++) {
                    const x = ox + c * cell;
                    const y = oy + r * cell;
                    lsCtx.fillStyle = 'rgba(15, 23, 42, 0.72)';
                    lsCtx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
                    lsCtx.lineWidth = 1.5;
                    lsCtx.beginPath();
                    lsCtx.roundRect(x + 3, y + 3, cell - 6, cell - 6, 10);
                    lsCtx.fill();
                    lsCtx.stroke();
                }
            }

            // Walls
            lsState.walls.forEach((wl) => {
                const x = ox + wl.c * cell + 6;
                const y = oy + wl.r * cell + 6;
                lsCtx.fillStyle = '#334155';
                lsCtx.strokeStyle = '#64748b';
                lsCtx.lineWidth = 2;
                lsCtx.beginPath();
                lsCtx.roundRect(x, y, cell - 12, cell - 12, 10);
                lsCtx.fill();
                lsCtx.stroke();
            });

            // Laser Beam
            const path = traceLaserBeam();
            if (path.length > 1) {
                lsCtx.save();
                lsCtx.strokeStyle = lsWon ? '#fde047' : '#22d3ee';
                lsCtx.shadowColor = lsWon ? '#fbbf24' : '#06b6d4';
                lsCtx.shadowBlur = 18;
                lsCtx.lineWidth = 6 + Math.sin(t * 10) * 1.2;
                lsCtx.lineCap = 'round';
                lsCtx.lineJoin = 'round';
                lsCtx.beginPath();
                path.forEach((pt, idx) => {
                    const px = ox + (pt.c + 0.5) * cell;
                    const py = oy + (pt.r + 0.5) * cell;
                    if (idx === 0) lsCtx.moveTo(px, py);
                    else lsCtx.lineTo(px, py);
                });
                lsCtx.stroke();

                lsCtx.strokeStyle = '#ffffff';
                lsCtx.lineWidth = 2.2;
                lsCtx.stroke();
                lsCtx.restore();
            }

            // Gems
            lsState.gems.forEach((g) => {
                const cx = ox + (g.c + 0.5) * cell;
                const cy = oy + (g.r + 0.5) * cell;
                const r = cell * 0.24;
                lsCtx.save();
                lsCtx.translate(cx, cy + Math.sin(t * 3 + g.c) * 2);
                lsCtx.fillStyle = g.hit ? '#22c55e' : '#10b981';
                lsCtx.shadowColor = g.hit ? '#4ade80' : 'transparent';
                lsCtx.shadowBlur = g.hit ? 20 : 0;
                lsCtx.beginPath();
                lsCtx.moveTo(0, -r); lsCtx.lineTo(r * 0.8, 0); lsCtx.lineTo(0, r); lsCtx.lineTo(-r * 0.8, 0);
                lsCtx.closePath();
                lsCtx.fill();
                lsCtx.strokeStyle = g.hit ? '#fef08a' : '#a7f3d0';
                lsCtx.lineWidth = 2;
                lsCtx.stroke();
                lsCtx.restore();
            });

            // Emitter
            {
                const cx = ox + (lsState.emitter.c + 0.5) * cell;
                const cy = oy + (lsState.emitter.r + 0.5) * cell;
                lsCtx.save();
                lsCtx.fillStyle = '#0284c7';
                lsCtx.strokeStyle = '#7dd3fc';
                lsCtx.lineWidth = 3;
                lsCtx.beginPath();
                lsCtx.arc(cx, cy, cell * 0.3, 0, Math.PI * 2);
                lsCtx.fill();
                lsCtx.stroke();
                lsCtx.fillStyle = '#fff';
                lsCtx.font = `900 ${Math.round(cell * 0.3)}px Outfit, sans-serif`;
                lsCtx.textAlign = 'center'; lsCtx.textBaseline = 'middle';
                lsCtx.fillText('⚡', cx, cy + 1);
                lsCtx.restore();
            }

            // Receiver
            {
                const cx = ox + (lsState.receiver.c + 0.5) * cell;
                const cy = oy + (lsState.receiver.r + 0.5) * cell;
                lsCtx.save();
                lsCtx.fillStyle = lsWon ? '#eab308' : '#78350f';
                lsCtx.strokeStyle = lsWon ? '#fef08a' : '#fbbf24';
                lsCtx.shadowColor = lsWon ? '#fde047' : 'transparent';
                lsCtx.shadowBlur = lsWon ? 24 : 0;
                lsCtx.lineWidth = 3;
                lsCtx.beginPath();
                lsCtx.arc(cx, cy, cell * 0.32, 0, Math.PI * 2);
                lsCtx.fill();
                lsCtx.stroke();
                lsCtx.fillStyle = '#fff';
                lsCtx.font = `${Math.round(cell * 0.32)}px sans-serif`;
                lsCtx.textAlign = 'center'; lsCtx.textBaseline = 'middle';
                lsCtx.fillText('🔮', cx, cy + 1);
                lsCtx.restore();
            }

            // Mirrors (smooth animated rotation)
            lsState.mirrors.forEach((m) => {
                const targetAng = m.type === '/' ? -Math.PI / 4 : Math.PI / 4;
                m.animAng += (targetAng - m.animAng) * 0.25;
                const cx = ox + (m.c + 0.5) * cell;
                const cy = oy + (m.r + 0.5) * cell;
                lsCtx.save();
                lsCtx.translate(cx, cy);
                lsCtx.fillStyle = 'rgba(251, 191, 36, 0.14)';
                lsCtx.beginPath(); lsCtx.arc(0, 0, cell * 0.35, 0, Math.PI * 2); lsCtx.fill();
                lsCtx.rotate(m.animAng);
                lsCtx.fillStyle = '#e0f2fe';
                lsCtx.strokeStyle = '#fbbf24';
                lsCtx.lineWidth = 2.5;
                lsCtx.beginPath();
                lsCtx.roundRect(-cell * 0.36, -5, cell * 0.72, 10, 5);
                lsCtx.fill();
                lsCtx.stroke();
                lsCtx.restore();
            });

            // Sparks
            for (let i = lsSparks.length - 1; i >= 0; i--) {
                const sp = lsSparks[i];
                const sx = ox + (sp.c + 0.5) * cell + sp.vx * (1 - sp.life) * 18;
                const sy = oy + (sp.r + 0.5) * cell + sp.vy * (1 - sp.life) * 18;
                sp.life -= 0.025;
                lsCtx.globalAlpha = Math.max(0, sp.life);
                lsCtx.fillStyle = sp.color;
                lsCtx.beginPath(); lsCtx.arc(sx, sy, 4, 0, Math.PI * 2); lsCtx.fill();
                lsCtx.globalAlpha = 1;
                if (sp.life <= 0) lsSparks.splice(i, 1);
            }
        }
        requestAnimationFrame(drawLaserFrame);
    }

    // =========================================================================
    // 2. CROSSWORD ISLAND (60fps Interactive Canvas)
    // =========================================================================
    const CW_LEVELS = {
        ar: [
            {
                letters: ['ب', 'ح', 'ر', 'ي', 'ة'],
                rows: 4, cols: 3,
                words: [
                    { word: 'بحر', cells: [[0, 0], [0, 1], [0, 2]] },
                    { word: 'حرية', cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
                    { word: 'حية', cells: [[2, 0], [2, 1], [2, 2]] },
                    { word: 'بر', cells: [[0, 0], [1, 0]] },
                ],
            },
            {
                letters: ['ك', 'ت', 'ا', 'ب', 'ن'],
                rows: 4, cols: 4,
                words: [
                    { word: 'كتاب', cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
                    { word: 'تاب', cells: [[0, 1], [1, 1], [2, 1]] },
                    { word: 'بات', cells: [[1, 0], [1, 1], [1, 2]] },
                    { word: 'بنات', cells: [[0, 3], [1, 3], [2, 3], [3, 3]] },
                    { word: 'نبات', cells: [[3, 0], [3, 1], [3, 2], [3, 3]] },
                ],
            },
        ],
        fr: [
            {
                letters: ['P', 'A', 'R', 'I', 'S'],
                rows: 5, cols: 5,
                words: [
                    { word: 'PARIS', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]] },
                    { word: 'AIRS', cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
                    { word: 'PRIS', cells: [[2, 0], [2, 1], [2, 2], [2, 3]] },
                    { word: 'PAS', cells: [[2, 0], [3, 0], [4, 0]] },
                ],
            },
        ],
        en: [
            {
                letters: ['S', 'T', 'A', 'R', 'E'],
                rows: 4, cols: 5,
                words: [
                    { word: 'STARE', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]] },
                    { word: 'STAR', cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },
                    { word: 'ART', cells: [[0, 2], [1, 2], [2, 2]] },
                    { word: 'RATE', cells: [[3, 0], [3, 1], [3, 2], [3, 3]] },
                ],
            },
        ],
    };

    const cwCanvas = document.getElementById('crosswordCanvas');
    const cwCtx = cwCanvas ? cwCanvas.getContext('2d') : null;
    let cwIdx = 0;
    let cwLetters = [];
    let cwSolved = new Set();
    let cwSel = [];
    let cwDrag = false;
    let cwPointer = null;
    let cwNodes = [];

    function initCrossword(idx = 0) {
        const list = CW_LEVELS[curLang] || CW_LEVELS.en;
        cwIdx = idx % list.length;
        cwLetters = [...list[cwIdx].letters];
        cwSolved = new Set();
        cwSel = [];
        document.getElementById('cwLevelPill').textContent = `${cwIdx + 1} / ${list.length}`;
    }

    function getCWLayout() {
        const rect = cwCanvas.parentElement.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(300, Math.floor(rect.width || 720));
        const h = Math.max(320, Math.floor(rect.height || 500));
        if (cwCanvas.width !== w * dpr || cwCanvas.height !== h * dpr) {
            cwCanvas.width = w * dpr;
            cwCanvas.height = h * dpr;
        }
        cwCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const stacked = w < 640;
        const wheelR = stacked ? Math.min(82, h * 0.19) : Math.min(104, h * 0.31);
        const wheelCx = stacked ? w * 0.5 : w * 0.74;
        const wheelCy = stacked ? h - wheelR - 22 : h * 0.54;
        const gridAreaW = stacked ? w - 28 : w * 0.46;
        const gridAreaH = stacked ? h - wheelR * 2 - 70 : h - 44;
        const gridCx = stacked ? w * 0.5 : w * 0.27;
        const gridCy = stacked ? gridAreaH * 0.5 + 14 : h * 0.5;
        return { w, h, stacked, wheelR, wheelCx, wheelCy, gridAreaW, gridAreaH, gridCx, gridCy };
    }

    function submitCW() {
        const lv = (CW_LEVELS[curLang] || CW_LEVELS.en)[cwIdx];
        const word = cwSel.map((i) => cwLetters[i]).join('');
        cwSel = [];
        if (word.length < 2) return;
        const match = lv.words.find((w) => w.word === word);
        if (match) {
            if (cwSolved.has(word)) {
                sfx('tap'); toast(T().cwDup);
            } else {
                cwSolved.add(word);
                addXP(20);
                sfx('good');
                toast(T().cwFound);
                if (cwSolved.size === lv.words.length) {
                    addXP(60, true);
                    sfx('win');
                    toast(T().cwWin);
                }
            }
        } else {
            sfx('bad');
            toast(T().cwBad);
        }
    }

    cwCanvas?.addEventListener('pointerdown', (e) => {
        const rect = cwCanvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        cwPointer = { x: px, y: py };
        const hit = cwNodes.find((n) => Math.hypot(px - n.x, py - n.y) <= n.r);
        if (hit) {
            cwDrag = true;
            cwSel = [hit.i];
            sfx('tap');
        }
    });
    cwCanvas?.addEventListener('pointermove', (e) => {
        if (!cwDrag) return;
        const rect = cwCanvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        cwPointer = { x: px, y: py };
        const hit = cwNodes.find((n) => Math.hypot(px - n.x, py - n.y) <= n.r);
        if (hit && !cwSel.includes(hit.i)) {
            cwSel.push(hit.i);
            sfx('tap');
        }
    });
    window.addEventListener('pointerup', () => {
        if (cwDrag) {
            cwDrag = false;
            cwPointer = null;
            submitCW();
        }
    });

    document.getElementById('cwShuffleBtn')?.addEventListener('click', () => { cwLetters.sort(() => Math.random() - 0.5); sfx('tap'); });
    document.getElementById('cwNextBtn')?.addEventListener('click', () => initCrossword(cwIdx + 1));
    document.getElementById('cwHintBtn')?.addEventListener('click', () => {
        const lv = (CW_LEVELS[curLang] || CW_LEVELS.en)[cwIdx];
        const rem = lv.words.find((w) => !cwSolved.has(w.word));
        if (rem) {
            cwSolved.add(rem.word);
            sfx('good');
            toast(`${T().cwFound}: ${rem.word}`);
        }
    });

    function drawCrosswordFrame() {
        if (cwCanvas && cwCtx && document.getElementById('bc-panel-crossword').classList.contains('active')) {
            const lv = (CW_LEVELS[curLang] || CW_LEVELS.en)[cwIdx];
            const { w, h, wheelR, wheelCx, wheelCy, gridAreaW, gridAreaH, gridCx, gridCy } = getCWLayout();

            cwCtx.clearRect(0, 0, w, h);
            cwCtx.fillStyle = 'rgba(6, 12, 24, 0.42)';
            cwCtx.fillRect(0, 0, w, h);

            // Crossword Cells
            const cell = Math.floor(Math.min(gridAreaW / lv.cols, gridAreaH / lv.rows, 58));
            const gx0 = gridCx - (lv.cols * cell) / 2;
            const gy0 = gridCy - (lv.rows * cell) / 2;
            const map = new Map();
            lv.words.forEach((wObj) => {
                const open = cwSolved.has(wObj.word);
                wObj.cells.forEach(([r, c], i) => {
                    const k = `${r},${c}`;
                    const prev = map.get(k);
                    map.set(k, { ch: wObj.word[i], open: (prev && prev.open) || open });
                });
            });

            for (let r = 0; r < lv.rows; r++) {
                for (let c = 0; c < lv.cols; c++) {
                    const d = map.get(`${r},${c}`);
                    if (!d) continue;
                    const drawC = curLang === 'ar' ? (lv.cols - 1 - c) : c;
                    const x = gx0 + drawC * cell + 3;
                    const y = gy0 + r * cell + 3;
                    const s = cell - 6;
                    cwCtx.fillStyle = d.open ? '#fde047' : 'rgba(15, 23, 42, 0.84)';
                    cwCtx.strokeStyle = d.open ? '#b45309' : 'rgba(255, 255, 255, 0.35)';
                    cwCtx.lineWidth = 2.2;
                    cwCtx.beginPath(); cwCtx.roundRect(x, y, s, s, 9); cwCtx.fill(); cwCtx.stroke();
                    if (d.open) {
                        cwCtx.fillStyle = '#451a03';
                        cwCtx.font = `900 ${Math.round(s * 0.56)}px Cairo, sans-serif`;
                        cwCtx.textAlign = 'center'; cwCtx.textBaseline = 'middle';
                        cwCtx.fillText(d.ch, x + s / 2, y + s / 2 + 1);
                    }
                }
            }

            // Compass Wheel Backdrop
            cwCtx.save();
            cwCtx.fillStyle = 'rgba(15, 23, 42, 0.82)';
            cwCtx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
            cwCtx.lineWidth = 4;
            cwCtx.beginPath(); cwCtx.arc(wheelCx, wheelCy, wheelR + 18, 0, Math.PI * 2); cwCtx.fill(); cwCtx.stroke();
            cwCtx.restore();

            // Wheel Nodes
            cwNodes = [];
            const nodeR = Math.max(20, wheelR * 0.25);
            cwLetters.forEach((ch, i) => {
                const ang = (Math.PI * 2 * i) / cwLetters.length - Math.PI / 2;
                const nx = wheelCx + wheelR * 0.76 * Math.cos(ang);
                const ny = wheelCy + wheelR * 0.76 * Math.sin(ang);
                cwNodes.push({ i, x: nx, y: ny, r: nodeR + 6, ch });
            });

            // Connection Beam
            if (cwSel.length > 0) {
                cwCtx.save();
                cwCtx.strokeStyle = '#38bdf8';
                cwCtx.shadowColor = '#38bdf8';
                cwCtx.shadowBlur = 12;
                cwCtx.lineWidth = 7;
                cwCtx.lineCap = 'round';
                cwCtx.lineJoin = 'round';
                cwCtx.beginPath();
                cwSel.forEach((idx, k) => {
                    const n = cwNodes[idx];
                    if (k === 0) cwCtx.moveTo(n.x, n.y);
                    else cwCtx.lineTo(n.x, n.y);
                });
                if (cwDrag && cwPointer) cwCtx.lineTo(cwPointer.x, cwPointer.y);
                cwCtx.stroke();
                cwCtx.restore();
            }

            cwNodes.forEach((n) => {
                const active = cwSel.includes(n.i);
                cwCtx.fillStyle = active ? '#38bdf8' : '#fef3c7';
                cwCtx.strokeStyle = active ? '#fff' : '#d97706';
                cwCtx.lineWidth = 2.5;
                cwCtx.beginPath(); cwCtx.arc(n.x, n.y, nodeR, 0, Math.PI * 2); cwCtx.fill(); cwCtx.stroke();
                cwCtx.fillStyle = active ? '#fff' : '#451a03';
                cwCtx.font = `900 ${Math.round(nodeR * 1.05)}px Cairo, sans-serif`;
                cwCtx.textAlign = 'center'; cwCtx.textBaseline = 'middle';
                cwCtx.fillText(n.ch, n.x, n.y + 1);
            });

            // Preview Word Pill
            if (cwSel.length > 0) {
                const word = cwSel.map((i) => cwLetters[i]).join('');
                cwCtx.fillStyle = 'rgba(15, 23, 42, 0.92)';
                cwCtx.strokeStyle = '#fde047';
                cwCtx.lineWidth = 2;
                cwCtx.beginPath(); cwCtx.roundRect(wheelCx - 64, wheelCy - wheelR - 54, 128, 30, 15); cwCtx.fill(); cwCtx.stroke();
                cwCtx.fillStyle = '#fde047';
                cwCtx.font = '900 16px Cairo, sans-serif';
                cwCtx.textAlign = 'center'; cwCtx.textBaseline = 'middle';
                cwCtx.fillText(word, wheelCx, wheelCy - wheelR - 39);
            }
        }
        requestAnimationFrame(drawCrosswordFrame);
    }

    // =========================================================================
    // 3. ILLUSTRATED WORD WEAVER
    // =========================================================================
    const ART = {
        book: `<svg viewBox="0 0 120 120"><rect x="16" y="18" width="88" height="84" rx="10" fill="#78350f" stroke="#fbbf24" stroke-width="3"/><rect x="24" y="26" width="72" height="28" rx="4" fill="#0f172a"/><rect x="24" y="62" width="72" height="28" rx="4" fill="#0f172a"/><rect x="28" y="30" width="12" height="22" rx="2" fill="#ef4444"/><rect x="42" y="28" width="10" height="24" rx="2" fill="#38bdf8"/><rect x="54" y="31" width="12" height="21" rx="2" fill="#22c55e"/></svg>`,
        ship: `<svg viewBox="0 0 120 120"><circle cx="90" cy="28" r="14" fill="#fde047"/><path d="M10 86 Q30 78 50 86 T90 86 T115 86 L115 108 L10 108 Z" fill="#0284c7"/><path d="M26 70 L94 70 L82 88 L38 88 Z" fill="#92400e" stroke="#fde68a" stroke-width="2.5"/><rect x="58" y="24" width="5" height="46" fill="#fef3c7"/><path d="M63 26 L94 58 L63 62 Z" fill="#f8fafc"/></svg>`,
        olive: `<svg viewBox="0 0 120 120"><path d="M24 88 Q56 64 94 30" fill="none" stroke="#854d0e" stroke-width="5" stroke-linecap="round"/><ellipse cx="48" cy="54" rx="14" ry="7" transform="rotate(-35 48 54)" fill="#22c55e"/><ellipse cx="76" cy="52" rx="14" ry="7" transform="rotate(25 76 52)" fill="#16a34a"/><ellipse cx="56" cy="74" rx="11" ry="15" fill="#4d7c0f" stroke="#bef264" stroke-width="2"/></svg>`,
        lantern: `<svg viewBox="0 0 120 120"><circle cx="60" cy="64" r="38" fill="rgba(251,191,36,0.22)"/><rect x="40" y="42" width="40" height="48" rx="6" fill="#fef08a" stroke="#d97706" stroke-width="3"/><path d="M60 52 Q68 66 60 76 Q52 66 60 52 Z" fill="#f97316"/></svg>`,
        key: `<svg viewBox="0 0 120 120"><circle cx="38" cy="60" r="20" fill="none" stroke="#fbbf24" stroke-width="8"/><rect x="56" y="55" width="48" height="10" rx="4" fill="#fbbf24"/><rect x="86" y="65" width="8" height="16" rx="2" fill="#f59e0b"/></svg>`,
    };
    const WW_WORDS = {
        ar: [
            { word: 'مكتبة', cat: 'مكان ومعرفة', art: 'book', clue: 'مكان مليء بالرفوف والكتب للمطالعة' },
            { word: 'سفينة', cat: 'سفر بحري', art: 'ship', clue: 'مركب ضخم يبحر فوق أمواج المحيط' },
            { word: 'زيتون', cat: 'شجرة مباركة', art: 'olive', clue: 'شجرة خضراء نستخرج من ثمارها الزيت' },
            { word: 'فانوس', cat: 'إضاءة', art: 'lantern', clue: 'مصباح تقليدي يضيء الليل بضوء دافئ' },
            { word: 'مفتاح', cat: 'أداة', art: 'key', clue: 'أداة معدنية تفتح الأبواب المغلقة' },
        ],
        fr: [
            { word: 'LIVRE', cat: 'Culture', art: 'book', clue: 'On tourne ses pages pour lire' },
            { word: 'LAMPE', cat: 'Lumière', art: 'lantern', clue: 'Elle éclaire la pièce la nuit' },
            { word: 'PORTE', cat: 'Maison', art: 'key', clue: 'On l’ouvre avec une clé' },
        ],
        en: [
            { word: 'BRAIN', cat: 'Science', art: 'book', clue: 'The organ that solves smart puzzles' },
            { word: 'OCEAN', cat: 'Nature', art: 'ship', clue: 'Vast blue sea crossed by ships' },
            { word: 'LIGHT', cat: 'Energy', art: 'lantern', clue: 'Shines brightly in the dark' },
        ],
    };
    const KB = {
        ar: [['ض','ص','ث','ق','ف','غ','ع','ه','خ','ح','ج','د'],['ش','س','ي','ب','ل','ا','ت','ن','م','ك','ط'],['ENTER','ئ','ء','ؤ','ر','ى','ة','و','ز','ظ','BACK']],
        fr: [['A','Z','E','R','T','Y','U','I','O','P'],['Q','S','D','F','G','H','J','K','L','M'],['ENTER','W','X','C','V','B','N','BACK']],
        en: [['Q','W','E','R','T','Y','U','I','O','P'],['A','S','D','F','G','H','J','K','L'],['ENTER','Z','X','C','V','B','N','M','BACK']],
    };
    const normAr = (c) => (c === 'أ' || c === 'إ' || c === 'آ' ? 'ا' : c);
    let wwItem = null, wwGuesses = [], wwCur = '', wwOver = false, wwKS = {};

    function initWordWeaver() {
        const list = WW_WORDS[curLang] || WW_WORDS.en;
        wwItem = list[Math.floor(Math.random() * list.length)];
        wwGuesses = []; wwCur = ''; wwOver = false; wwKS = {};
        document.getElementById('wwArt').innerHTML = ART[wwItem.art] || ART.book;
        document.getElementById('wwCat').textContent = wwItem.cat;
        document.getElementById('wwClue').textContent = wwItem.clue;
        renderWW();
    }

    function renderWW() {
        const board = document.getElementById('wwBoard');
        board.innerHTML = '';
        board.dir = curLang === 'ar' ? 'rtl' : 'ltr';
        for (let r = 0; r < 6; r++) {
            const row = document.createElement('div'); row.className = 'ww-row';
            const g = wwGuesses[r];
            for (let c = 0; c < 5; c++) {
                const cell = document.createElement('div'); cell.className = 'ww-cell';
                if (g) { cell.textContent = g.word[c]; cell.classList.add(g.st[c]); }
                else if (r === wwGuesses.length && c < wwCur.length) { cell.textContent = wwCur[c]; cell.classList.add('filled'); }
                row.appendChild(cell);
            }
            board.appendChild(row);
        }
        const kb = document.getElementById('wwKb');
        kb.innerHTML = '';
        (KB[curLang] || KB.en).forEach((keys) => {
            const rEl = document.createElement('div'); rEl.className = 'ww-krow';
            keys.forEach((k) => {
                const b = document.createElement('button'); b.type = 'button'; b.className = 'ww-key';
                if (k === 'ENTER' || k === 'BACK') { b.classList.add('wide'); b.textContent = k === 'ENTER' ? T().enter : '⌫'; }
                else { b.textContent = k; if (wwKS[k]) b.classList.add(wwKS[k]); }
                b.addEventListener('click', () => handleWWKey(k));
                rEl.appendChild(b);
            });
            kb.appendChild(rEl);
        });
    }

    function handleWWKey(k) {
        if (wwOver) return;
        if (k === 'BACK') { if (wwCur.length) { wwCur = wwCur.slice(0, -1); sfx('tap'); renderWW(); } return; }
        if (k === 'ENTER') {
            if (wwCur.length < 5) { sfx('bad'); toast(T().need5); return; }
            const gA = [...wwCur].map(normAr), tA = [...wwItem.word].map(normAr);
            const st = Array(5).fill('absent'), cnt = {};
            for (let i = 0; i < 5; i++) { if (gA[i] === tA[i]) st[i] = 'correct'; else cnt[tA[i]] = (cnt[tA[i]] || 0) + 1; }
            for (let i = 0; i < 5; i++) { if (st[i] !== 'correct' && cnt[gA[i]] > 0) { st[i] = 'present'; cnt[gA[i]]--; } }
            wwGuesses.push({ word: wwCur, st });
            const prio = { absent: 1, present: 2, correct: 3 };
            for (let i = 0; i < 5; i++) { const ch = gA[i]; if (!wwKS[ch] || prio[st[i]] > prio[wwKS[ch]]) wwKS[ch] = st[i]; }
            if (st.every((x) => x === 'correct')) { wwOver = true; addXP(40, true); sfx('win'); toast(T().wwWin + wwItem.word); }
            else if (wwGuesses.length >= 6) { wwOver = true; sfx('bad'); toast(T().wwLose + wwItem.word); }
            else sfx('tap');
            wwCur = ''; renderWW(); return;
        }
        if (wwCur.length < 5 && k.length === 1) { wwCur += normAr(k); sfx('tap'); renderWW(); }
    }

    document.getElementById('wwNewBtn')?.addEventListener('click', initWordWeaver);
    document.getElementById('wwHintBtn')?.addEventListener('click', () => {
        if (wwOver) return;
        for (let i = 0; i < 5; i++) {
            const ch = normAr(wwItem.word[i]);
            if (wwKS[ch] !== 'correct') { wwKS[ch] = 'present'; sfx('good'); toast(`${T().hintMsg}"${ch}" (${i + 1})`); renderWW(); return; }
        }
    });

    // =========================================================================
    // NAVIGATION & INIT
    // =========================================================================
    document.querySelectorAll('.bc-card').forEach((card) => {
        card.addEventListener('click', () => {
            const gm = card.dataset.game;
            document.querySelectorAll('.bc-card').forEach((c) => c.classList.toggle('active', c === card));
            document.querySelectorAll('.bc-panel').forEach((p) => p.classList.toggle('active', p.id === `bc-panel-${gm}`));
            sfx('tap');
        });
    });

    langSelect?.addEventListener('change', () => {
        curLang = langSelect.value;
        applyI18n();
        syncStats();
        initCrossword(0);
        initWordWeaver();
    });

    document.getElementById('bcSoundBtn')?.addEventListener('click', (e) => {
        muted = !muted;
        e.currentTarget.classList.toggle('active', !muted);
        e.currentTarget.innerHTML = muted ? '<i class="fas fa-volume-xmark"></i>' : '<i class="fas fa-volume-high"></i>';
    });

    syncStats();
    applyI18n();
    initLaser(0);
    initCrossword(0);
    initWordWeaver();
    requestAnimationFrame(drawLaserFrame);
    requestAnimationFrame(drawCrosswordFrame);
})();
