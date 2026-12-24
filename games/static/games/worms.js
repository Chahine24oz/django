/* ============================================================================
   CoffeDZ Worms — Pro Cartoon 2D Artillery Renderer, Rugged Terrain & Studio FX
   ============================================================================ */
(() => {
    'use strict';

    const root = document.getElementById('wormsRoot');
    if (!root) return;

    const ROOM_ID = Number(root.dataset.roomId);
    const ROOM_STATUS_INIT = root.dataset.roomStatus;
    const YOUR_TEAM = Number(root.dataset.yourTeam || 0);
    const MAX_PLAYERS = Number(root.dataset.maxPlayers || 4);
    const STATE_URL = root.dataset.stateUrl;
    const ACTION_URL = root.dataset.actionUrl;
    const JOIN_URL = root.dataset.joinUrl;
    const CSRF = root.dataset.csrf || '';
    const C = JSON.parse(document.getElementById('wormsConstants').textContent);

    const W = C.W;
    const H = C.H;
    const WATER_Y = C.WATER_Y;
    const WORM_R = C.WORM_R;
    const GRAVITY = C.GRAVITY;
    const MAPS = C.MAPS;

    let toastTimer = null;
    function showToast(msg) {
        const el = document.getElementById('wmToast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
    }

    document.getElementById('wmCopyBtn')?.addEventListener('click', () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(JOIN_URL).catch(() => {});
        }
        showToast('Invite link copied! Share it with friends.');
    });

    // =========================================================================
    // Studio-Quality Procedural Offline Web Audio Engine (Stereo Reverb + EQ)
    // =========================================================================
    class WormsAudio {
        constructor() {
            this.enabled = true;
            this.ctx = null;
            this.master = null;
            this.noiseBuf = null;
            this.lastStep = 0;
        }
        init() {
            if (!this.enabled) return null;
            if (!this.ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                this.ctx = new AC();

                const comp = this.ctx.createDynamicsCompressor();
                comp.threshold.value = -16;
                comp.ratio.value = 6;
                this.master = this.ctx.createGain();
                this.master.gain.value = 0.78;
                this.master.connect(comp);
                comp.connect(this.ctx.destination);

                // Warm open-air canyon reverb
                const conv = this.ctx.createConvolver();
                const rLen = Math.floor(this.ctx.sampleRate * 0.55);
                const ir = this.ctx.createBuffer(2, rLen, this.ctx.sampleRate);
                for (let ch = 0; ch < 2; ch++) {
                    const d = ir.getChannelData(ch);
                    for (let i = 0; i < rLen; i++) {
                        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rLen, 2.8) * 0.24;
                    }
                }
                conv.buffer = ir;
                const wet = this.ctx.createGain();
                wet.gain.value = 0.24;
                this.master.connect(conv);
                conv.connect(wet);
                wet.connect(comp);

                const nLen = Math.floor(this.ctx.sampleRate * 0.7);
                this.noiseBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
                const nd = this.noiseBuf.getChannelData(0);
                for (let i = 0; i < nLen; i++) nd[i] = Math.random() * 2 - 1;
            }
            if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
            return this.ctx;
        }
        noise(dur, freq, q, vol, delay = 0, type = 'bandpass') {
            const ctx = this.init();
            if (!ctx || !this.noiseBuf) return;
            const now = ctx.currentTime + delay;
            const src = ctx.createBufferSource();
            src.buffer = this.noiseBuf;
            const f = ctx.createBiquadFilter();
            f.type = type;
            f.frequency.setValueAtTime(freq, now);
            f.Q.setValueAtTime(q, now);
            const g = ctx.createGain();
            g.gain.setValueAtTime(vol, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            src.connect(f);
            f.connect(g);
            g.connect(this.master);
            src.start(now);
            src.stop(now + dur + 0.02);
        }
        footstep() {
            const nowMs = performance.now();
            if (nowMs - this.lastStep < 120) return;
            this.lastStep = nowMs;
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(160 + Math.random() * 40, now);
            o.frequency.exponentialRampToValueAtTime(95, now + 0.045);
            g.gain.setValueAtTime(0.09, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
            o.connect(g);
            g.connect(this.master);
            o.start(now);
            o.stop(now + 0.055);
        }
        jump(backflip = false) {
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(backflip ? 280 : 210, now);
            o.frequency.exponentialRampToValueAtTime(backflip ? 740 : 540, now + 0.14);
            g.gain.setValueAtTime(0.2, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
            o.connect(g);
            g.connect(this.master);
            o.start(now);
            o.stop(now + 0.17);
        }
        chargeTick(power) {
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(240 + power * 620, now);
            g.gain.setValueAtTime(0.055, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
            o.connect(g);
            g.connect(this.master);
            o.start(now);
            o.stop(now + 0.045);
        }
        fire(weapon) {
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            if (weapon === 'shotgun') {
                this.noise(0.22, 1100, 0.8, 0.45, 0, 'lowpass');
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(160, now);
                o.frequency.exponentialRampToValueAtTime(42, now + 0.16);
                g.gain.setValueAtTime(0.32, now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
                o.connect(g);
                g.connect(this.master);
                o.start(now);
                o.stop(now + 0.2);
                // Pump-action rack click
                this.noise(0.05, 2800, 2.5, 0.18, 0.18);
            } else if (weapon === 'bat') {
                // Iconic cartoon home-run CRACK!
                this.noise(0.09, 1900, 1.4, 0.44, 0);
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(520, now);
                o.frequency.exponentialRampToValueAtTime(140, now + 0.12);
                g.gain.setValueAtTime(0.36, now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
                o.connect(g);
                g.connect(this.master);
                o.start(now);
                o.stop(now + 0.15);
            } else if (weapon === 'airstrike') {
                // Jet flyby + descending whistles
                this.noise(0.62, 520, 1.2, 0.24, 0);
                [0.08, 0.18, 0.28, 0.38].forEach((d) => {
                    const o = ctx.createOscillator();
                    const g = ctx.createGain();
                    o.type = 'sine';
                    o.frequency.setValueAtTime(1150, now + d);
                    o.frequency.exponentialRampToValueAtTime(340, now + d + 0.28);
                    g.gain.setValueAtTime(0.09, now + d);
                    g.gain.exponentialRampToValueAtTime(0.0001, now + d + 0.3);
                    o.connect(g);
                    g.connect(this.master);
                    o.start(now + d);
                    o.stop(now + d + 0.32);
                });
            } else {
                // Bazooka tube THOOMP + rocket tail
                this.noise(0.24, 780, 1.1, 0.26, 0);
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(240, now);
                o.frequency.exponentialRampToValueAtTime(64, now + 0.18);
                g.gain.setValueAtTime(0.34, now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
                o.connect(g);
                g.connect(this.master);
                o.start(now);
                o.stop(now + 0.22);
            }
        }
        explode(radius = 48) {
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            const big = radius >= 65;
            const dur = big ? 0.62 : 0.42;

            // Cinematic sub-bass boom
            const sub = ctx.createOscillator();
            const sg = ctx.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(big ? 115 : 135, now);
            sub.frequency.exponentialRampToValueAtTime(26, now + dur);
            sg.gain.setValueAtTime(big ? 0.55 : 0.42, now);
            sg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            sub.connect(sg);
            sg.connect(this.master);
            sub.start(now);
            sub.stop(now + dur + 0.03);

            // Layered explosion roar + crackling debris
            this.noise(dur, big ? 1300 : 1600, 0.7, big ? 0.46 : 0.34, 0, 'lowpass');
            this.noise(0.18, 2400, 1.4, 0.24, 0.05);
        }
        hurt() {
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(680, now);
            o.frequency.exponentialRampToValueAtTime(290, now + 0.16);
            g.gain.setValueAtTime(0.18, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
            o.connect(g);
            g.connect(this.master);
            o.start(now);
            o.stop(now + 0.2);
        }
        splash() {
            this.noise(0.32, 920, 1.1, 0.32, 0);
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(420, now);
            o.frequency.exponentialRampToValueAtTime(110, now + 0.22);
            g.gain.setValueAtTime(0.24, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
            o.connect(g);
            g.connect(this.master);
            o.start(now);
            o.stop(now + 0.25);
        }
        victory() {
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(f, now + i * 0.085);
                g.gain.setValueAtTime(0.2, now + i * 0.085);
                g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.085 + 0.48);
                o.connect(g);
                g.connect(this.master);
                o.start(now + i * 0.085);
                o.stop(now + i * 0.085 + 0.5);
            });
        }
        soldierDown() {
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            // Expressive descending farewell motif
            [440, 392, 329.6, 261.6].forEach((f, i) => {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(f, now + i * 0.11);
                g.gain.setValueAtTime(0.16, now + i * 0.11);
                g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.34);
                o.connect(g);
                g.connect(this.master);
                o.start(now + i * 0.11);
                o.stop(now + i * 0.11 + 0.36);
            });
        }
        teamEliminated() {
            const ctx = this.init();
            if (!ctx) return;
            const now = ctx.currentTime;
            // Dramatic low brass elimination horn + cymbal wash
            this.noise(0.55, 2200, 0.7, 0.22, 0.12, 'highpass');
            [220, 196, 146.8].forEach((f, i) => {
                const o = ctx.createOscillator();
                const g = ctx.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(f, now + i * 0.16);
                g.gain.setValueAtTime(0.18, now + i * 0.16);
                g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.16 + 0.52);
                o.connect(g);
                g.connect(this.master);
                o.start(now + i * 0.16);
                o.stop(now + i * 0.16 + 0.54);
            });
        }
    }
    const audio = new WormsAudio();

    const soundBtn = document.getElementById('wmSoundBtn');
    soundBtn?.addEventListener('click', () => {
        audio.enabled = !audio.enabled;
        soundBtn.setAttribute('aria-pressed', String(audio.enabled));
        const ic = soundBtn.querySelector('i');
        if (ic) ic.className = audio.enabled ? 'fas fa-volume-up' : 'fas fa-volume-mute';
    });

    // =========================================================================
    // Waiting Room Live Sync
    // =========================================================================
    const canvas = document.getElementById('wormsCanvas');
    if (ROOM_STATUS_INIT === 'waiting' || !canvas) {
        const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
        try {
            const ws = new WebSocket(`${proto}://${window.location.host}/ws/worms/${ROOM_ID}/`);
            document.querySelectorAll('.wm-cheer-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (wsConnected && ws && ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify({ type: 'cheer', emoji: btn.dataset.cheer || '🔥' }));
                }
            });
        });

        ws.onopen = () => {
                const b = document.getElementById('wmWsBadge');
                if (b) { b.textContent = 'WS Live'; b.className = 'wm-ws-badge live'; }
            };
            ws.onmessage = (e) => {
                const msg = JSON.parse(e.data);
                if (msg.room_status && msg.room_status !== 'waiting') {
                    window.location.reload();
                    return;
                }
                if (Array.isArray(msg.waiting_players)) {
                    const grid = document.getElementById('wmWaitingSeats');
                    if (grid) {
                        let html = msg.waiting_players.map((p) => `
                            <div class="wm-seat">
                                <span class="wm-seat-dot t${p.player_index}"></span>
                                <strong>${p.username}</strong>
                                <span>${p.is_host ? '👑 Host' : '✅ Ready'}</span>
                            </div>
                        `).join('');
                        for (let i = msg.waiting_players.length; i < MAX_PLAYERS; i++) {
                            html += `<div class="wm-seat" style="opacity:0.45;border-style:dashed;"><strong>Open Seat #${i + 1}</strong></div>`;
                        }
                        grid.innerHTML = html;
                    }
                }
            };
        } catch (_) {}
        setInterval(async () => {
            if (document.hidden) return;
            try {
                const r = await fetch(STATE_URL);
                if (r.ok) {
                    const d = await r.json();
                    if (d.room_status && d.room_status !== 'waiting') window.location.reload();
                }
            } catch (_) {}
        }, 2200);
        return;
    }

    // =========================================================================
    // Crisp HiDPI Rugged Procedural Destructible Terrain Canvas (1:1 with server!)
    // =========================================================================
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const terrainCanvas = document.createElement('canvas');
    terrainCanvas.width = Math.round(W * DPR);
    terrainCanvas.height = Math.round(H * DPR);
    const tctx = terrainCanvas.getContext('2d');
    tctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = 'high';

    function surfaceHeightAt(x, mapId, seed) {
        const nx = x / W;
        let edge = 1;
        if (nx < 0.065) edge = Math.max(0, nx / 0.065);
        else if (nx > 0.935) edge = Math.max(0, (1 - nx) / 0.065);
        edge = edge * edge * (3 - 2 * edge);

        const p1 = (seed * 0.73) % 6.28318;
        const p2 = (seed * 1.37) % 6.28318;
        const p3 = (seed * 2.11) % 6.28318;

        let h;
        if (mapId === 'desert') {
            const raw = 250 + 135 * Math.sin(nx * 6.8 + p1) + 65 * Math.cos(nx * 14 + p2);
            const terraced = Math.round(raw / 44) * 44;
            const canyon = -135 * Math.exp(-((nx - 0.5) ** 2) / 0.0055);
            const crags = 24 * Math.sin(nx * 36 + p3);
            h = Math.max(90, terraced * 0.78 + raw * 0.22 + canyon + crags);
        } else if (mapId === 'arctic') {
            const tri1 = Math.abs((((nx * 3.8 + p1 * 0.15) % 2) + 2) % 2 - 1);
            const tri2 = Math.abs((((nx * 9.2 + p2 * 0.2) % 2) + 2) % 2 - 1);
            const crev1 = -125 * Math.exp(-((nx - 0.34) ** 2) / 0.0032);
            const crev2 = -115 * Math.exp(-((nx - 0.68) ** 2) / 0.0035);
            h = Math.max(85, 145 + tri1 * 215 + tri2 * 78 + crev1 + crev2);
        } else if (mapId === 'volcano') {
            const peakL = Math.exp(-((nx - 0.26) ** 2) / 0.013) * 265;
            const peakR = Math.exp(-((nx - 0.74) ** 2) / 0.013) * 255;
            const caldera = -110 * Math.exp(-((nx - 0.5) ** 2) / 0.009);
            const jagged = 46 * Math.sin(nx * 19 + p1) + 24 * Math.cos(nx * 39 + p3);
            h = Math.max(80, 170 + peakL + peakR + caldera + jagged);
        } else {
            const hills = 245 + 130 * Math.sin(nx * 7.2 + p1) + 74 * Math.cos(nx * 15.5 + p2);
            const ravine = -120 * Math.exp(-((nx - 0.48) ** 2) / 0.0045);
            const ridges = 32 * Math.sin(nx * 31 + p3) + 14 * Math.cos(nx * 54 + p1);
            h = Math.max(90, hills + ravine + ridges);
        }
        return WATER_Y + 26 - Math.min(435, h) * edge;
    }

    let builtTerrainKey = '';
    let carvedCraterCount = 0;

    function drawPineTree(c, x, y, scale = 1, snowy = false) {
        c.save();
        c.translate(x, y);
        c.scale(scale, scale);
        c.fillStyle = '#5c3317';
        c.fillRect(-3.5, -14, 7, 16);
        const tiers = [
            { y0: -48, w: 14, h: 18 },
            { y0: -36, w: 19, h: 20 },
            { y0: -23, w: 24, h: 20 },
        ];
        tiers.forEach((t, idx) => {
            c.fillStyle = snowy ? (idx === 0 ? '#e0f2fe' : '#0f766e') : (idx === 0 ? '#22c55e' : idx === 1 ? '#16a34a' : '#15803d');
            c.strokeStyle = '#052e16';
            c.lineWidth = 1.6;
            c.beginPath();
            c.moveTo(0, t.y0);
            c.lineTo(-t.w, t.y0 + t.h);
            c.lineTo(t.w, t.y0 + t.h);
            c.closePath();
            c.fill();
            c.stroke();
            if (snowy) {
                c.fillStyle = '#f8fafc';
                c.beginPath();
                c.moveTo(0, t.y0);
                c.lineTo(-t.w * 0.52, t.y0 + t.h * 0.48);
                c.lineTo(t.w * 0.52, t.y0 + t.h * 0.48);
                c.closePath();
                c.fill();
            }
        });
        c.restore();
    }

    function drawPalmTree(c, x, y, lean = 1) {
        c.save();
        c.translate(x, y);
        c.strokeStyle = '#78350f';
        c.lineWidth = 6.5;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(0, 2);
        c.quadraticCurveTo(lean * 8, -22, lean * 14, -44);
        c.stroke();
        c.strokeStyle = '#b45309';
        c.lineWidth = 3;
        c.stroke();

        const tx = lean * 14;
        const ty = -44;
        [-2.4, -1.7, -0.9, -0.2, 0.5].forEach((a) => {
            c.strokeStyle = '#15803d';
            c.lineWidth = 4.5;
            c.beginPath();
            c.moveTo(tx, ty);
            c.quadraticCurveTo(tx + Math.cos(a) * 16, ty + Math.sin(a) * 10 - 6, tx + Math.cos(a) * 26, ty + Math.sin(a) * 18 + 6);
            c.stroke();
            c.strokeStyle = '#4ade80';
            c.lineWidth = 1.8;
            c.stroke();
        });
        c.fillStyle = '#451a03';
        c.beginPath();
        c.arc(tx - 2, ty + 3, 2.8, 0, Math.PI * 2);
        c.arc(tx + 3, ty + 4, 2.8, 0, Math.PI * 2);
        c.fill();
        c.restore();
    }

    function buildBaseTerrain(mapId, seed, structures) {
        const pal = MAPS[mapId] || MAPS.meadow;
        tctx.globalCompositeOperation = 'source-over';
        tctx.clearRect(0, 0, W, H);

        // 1. Main Island Silhouette
        tctx.beginPath();
        tctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 2) {
            tctx.lineTo(x, surfaceHeightAt(x, mapId, seed));
        }
        tctx.lineTo(W, H);
        tctx.closePath();

        const soilGrad = tctx.createLinearGradient(0, 170, 0, H);
        if (mapId === 'meadow') {
            soilGrad.addColorStop(0, '#92400e');
            soilGrad.addColorStop(0.35, '#6b3211');
            soilGrad.addColorStop(0.75, '#431e0a');
            soilGrad.addColorStop(1, '#1e0e06');
        } else if (mapId === 'desert') {
            soilGrad.addColorStop(0, '#d97706');
            soilGrad.addColorStop(0.4, '#b45309');
            soilGrad.addColorStop(0.78, '#7c2d12');
            soilGrad.addColorStop(1, '#3b1206');
        } else if (mapId === 'arctic') {
            soilGrad.addColorStop(0, '#7dd3fc');
            soilGrad.addColorStop(0.38, '#2563eb');
            soilGrad.addColorStop(0.76, '#1e3a8a');
            soilGrad.addColorStop(1, '#0c1938');
        } else {
            soilGrad.addColorStop(0, '#44403c');
            soilGrad.addColorStop(0.45, '#292524');
            soilGrad.addColorStop(0.8, '#1c1917');
            soilGrad.addColorStop(1, '#09090b');
        }
        tctx.fillStyle = soilGrad;
        tctx.fill();

        // Clipped interior illustrated textures (geological strata, facets, magma veins, sandstone bricks)
        tctx.save();
        tctx.clip();

        // Layered geological bands
        for (let band = 0; band < 12; band++) {
            const by = 200 + band * 42;
            tctx.fillStyle = band % 2 === 0 ? 'rgba(255, 255, 255, 0.055)' : 'rgba(0, 0, 0, 0.11)';
            tctx.beginPath();
            tctx.moveTo(0, by);
            for (let x = 0; x <= W; x += 48) {
                tctx.lineTo(x, by + Math.sin(x * 0.011 + band * 0.9 + seed) * 18);
            }
            tctx.lineTo(W, by + 20);
            tctx.lineTo(0, by + 20);
            tctx.closePath();
            tctx.fill();
        }

        if (mapId === 'arctic') {
            // Faceted crystalline glacier polygons
            for (let i = 0; i < 65; i++) {
                const fx = (seed * 83 + i * 137) % W;
                const fy = 220 + ((seed * 41 + i * 97) % (H - 220));
                const r = 18 + (i % 24);
                tctx.fillStyle = i % 2 === 0 ? 'rgba(224, 242, 254, 0.16)' : 'rgba(14, 165, 233, 0.22)';
                tctx.beginPath();
                tctx.moveTo(fx, fy - r);
                tctx.lineTo(fx + r * 0.85, fy);
                tctx.lineTo(fx, fy + r * 0.7);
                tctx.lineTo(fx - r * 0.85, fy - r * 0.1);
                tctx.closePath();
                tctx.fill();
            }
        } else if (mapId === 'volcano') {
            // Glowing branching molten magma fissures inside basalt rock!
            for (let v = 0; v < 14; v++) {
                let vx = 120 + ((v * 91 + seed * 17) % (W - 240));
                let vy = WATER_Y;
                tctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
                tctx.lineWidth = 6;
                tctx.beginPath();
                tctx.moveTo(vx, vy);
                for (let seg = 0; seg < 6; seg++) {
                    vx += Math.sin(v * 3 + seg * 2.1 + seed) * 26;
                    vy -= 42;
                    tctx.lineTo(vx, vy);
                }
                tctx.stroke();
                tctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
                tctx.lineWidth = 2;
                tctx.stroke();
            }
        } else if (mapId === 'desert') {
            // Ancient carved sandstone temple block courses
            tctx.strokeStyle = 'rgba(69, 26, 3, 0.24)';
            tctx.lineWidth = 2;
            for (let row = 0; row < 12; row++) {
                const ry = 250 + row * 34;
                tctx.beginPath();
                tctx.moveTo(0, ry);
                tctx.lineTo(W, ry);
                tctx.stroke();
                for (let cx = (row % 2) * 32; cx < W; cx += 64) {
                    tctx.beginPath();
                    tctx.moveTo(cx, ry);
                    tctx.lineTo(cx, ry + 34);
                    tctx.stroke();
                }
            }
        } else {
            // Embedded cartoon pebbles & mossy rocks
            for (let i = 0; i < 130; i++) {
                const rx = (seed * 97 + i * 193) % W;
                const ry = 250 + ((seed * 53 + i * 127) % (H - 250));
                tctx.fillStyle = i % 3 === 0 ? 'rgba(0,0,0,0.22)' : i % 3 === 1 ? 'rgba(180,120,70,0.18)' : 'rgba(255,255,255,0.06)';
                tctx.beginPath();
                tctx.ellipse(rx, ry, 10 + (i % 15), 5 + (i % 8), (i % 5) * 0.4, 0, Math.PI * 2);
                tctx.fill();
            }
        }

        // Multi-layered cartoon topsoil turf (shadow edge -> main turf -> bright rim)
        tctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
        tctx.lineWidth = 28;
        tctx.beginPath();
        for (let x = 0; x <= W; x += 3) {
            const y = surfaceHeightAt(x, mapId, seed) + 9;
            if (x === 0) tctx.moveTo(x, y);
            else tctx.lineTo(x, y);
        }
        tctx.stroke();

        tctx.strokeStyle = pal.top_color;
        tctx.lineWidth = 19;
        tctx.beginPath();
        for (let x = 0; x <= W; x += 3) {
            const y = surfaceHeightAt(x, mapId, seed) + 4;
            if (x === 0) tctx.moveTo(x, y);
            else tctx.lineTo(x, y);
        }
        tctx.stroke();

        // Scalloped cartoon turf overhang & bright sunlit ridge highlight
        tctx.strokeStyle = mapId === 'meadow' ? '#86efac' : mapId === 'desert' ? '#fde68a' : mapId === 'arctic' ? '#ffffff' : '#a8a29e';
        tctx.lineWidth = 4;
        tctx.beginPath();
        for (let x = 0; x <= W; x += 4) {
            const y = surfaceHeightAt(x, mapId, seed) + 1;
            if (x === 0) tctx.moveTo(x, y);
            else tctx.lineTo(x, y);
        }
        tctx.stroke();
        tctx.restore();

        // 2. Destructible Architectural Arched Bridges (100% synced with TerrainMask!)
        const structs = structures || { bridges: [], islands: [] };
        (structs.bridges || []).forEach(([x1, x2, by, thick]) => {
            const span = Math.max(1, x2 - x1);
            tctx.save();
            tctx.beginPath();
            for (let x = x1; x <= x2; x += 4) {
                const arch = Math.sin(((x - x1) / span) * Math.PI) * 16;
                if (x === x1) tctx.moveTo(x, by - arch);
                else tctx.lineTo(x, by - arch);
            }
            for (let x = x2; x >= x1; x -= 4) {
                const arch = Math.sin(((x - x1) / span) * Math.PI) * 16;
                tctx.lineTo(x, by - arch + thick);
            }
            tctx.closePath();

            const bGrad = tctx.createLinearGradient(0, by - 16, 0, by + thick);
            if (mapId === 'arctic') {
                bGrad.addColorStop(0, '#f0f9ff');
                bGrad.addColorStop(0.5, '#7dd3fc');
                bGrad.addColorStop(1, '#0284c7');
            } else if (mapId === 'volcano') {
                bGrad.addColorStop(0, '#78716c');
                bGrad.addColorStop(0.6, '#44403c');
                bGrad.addColorStop(1, '#1c1917');
            } else {
                bGrad.addColorStop(0, '#f59e0b');
                bGrad.addColorStop(0.5, '#b45309');
                bGrad.addColorStop(1, '#451a03');
            }
            tctx.fillStyle = bGrad;
            tctx.fill();
            tctx.strokeStyle = 'rgba(0,0,0,0.72)';
            tctx.lineWidth = 2.5;
            tctx.stroke();

            // Bridge plank joints + handrails/icicles
            tctx.strokeStyle = 'rgba(0,0,0,0.32)';
            tctx.lineWidth = 2;
            for (let x = x1 + 16; x < x2 - 8; x += 20) {
                const arch = Math.sin(((x - x1) / span) * Math.PI) * 16;
                tctx.beginPath();
                tctx.moveTo(x, by - arch + 2);
                tctx.lineTo(x, by - arch + thick - 2);
                tctx.stroke();
                if (mapId === 'arctic' && x % 40 < 20) {
                    tctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
                    tctx.beginPath();
                    tctx.moveTo(x - 4, by - arch + thick);
                    tctx.lineTo(x, by - arch + thick + 13);
                    tctx.lineTo(x + 4, by - arch + thick);
                    tctx.closePath();
                    tctx.fill();
                }
            }
            tctx.restore();
        });

        // 3. Destructible Floating Sky Islands (100% synced with TerrainMask!)
        (structs.islands || []).forEach(([cx, cy, rx, ry]) => {
            tctx.save();
            tctx.beginPath();
            tctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            tctx.closePath();
            const iGrad = tctx.createLinearGradient(0, cy - ry, 0, cy + ry);
            iGrad.addColorStop(0, pal.soil_color);
            iGrad.addColorStop(1, pal.deep_color);
            tctx.fillStyle = iGrad;
            tctx.fill();

            tctx.save();
            tctx.clip();
            tctx.fillStyle = pal.top_color;
            tctx.fillRect(cx - rx - 4, cy - ry - 2, rx * 2 + 8, ry * 0.74);
            tctx.fillStyle = 'rgba(255,255,255,0.38)';
            tctx.fillRect(cx - rx, cy - ry, rx * 2, 4);
            tctx.restore();

            tctx.strokeStyle = 'rgba(0,0,0,0.65)';
            tctx.lineWidth = 2.5;
            tctx.beginPath();
            tctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            tctx.stroke();

            // Dangling vines (meadow) or hanging icicles (arctic) under floating islands!
            for (let dx = -rx * 0.65; dx <= rx * 0.65; dx += 24) {
                const uy = cy + ry * 0.88;
                if (mapId === 'arctic') {
                    tctx.fillStyle = 'rgba(224, 242, 254, 0.88)';
                    tctx.beginPath();
                    tctx.moveTo(cx + dx - 4, uy);
                    tctx.lineTo(cx + dx, uy + 15);
                    tctx.lineTo(cx + dx + 4, uy);
                    tctx.closePath();
                    tctx.fill();
                } else if (mapId === 'meadow') {
                    tctx.strokeStyle = '#15803d';
                    tctx.lineWidth = 2.2;
                    tctx.beginPath();
                    tctx.moveTo(cx + dx, uy);
                    tctx.quadraticCurveTo(cx + dx + 4, uy + 10, cx + dx - 2, uy + 18);
                    tctx.stroke();
                }
            }
            tctx.restore();
        });

        // 4. Illustrated Surface Props (Pine Trees, Palm Trees, Wildflowers, Cacti, Ice Crystals)
        for (let x = 115; x < W - 115; x += 52) {
            const sy = surfaceHeightAt(x, mapId, seed);
            if (sy > WATER_Y - 30) continue;
            if (mapId === 'meadow') {
                if ((x + seed) % 3 === 0) {
                    drawPineTree(tctx, x, sy + 2, 0.82, false);
                } else {
                    // Lush grass blades + colorful cartoon wildflowers
                    tctx.strokeStyle = '#4ade80';
                    tctx.lineWidth = 2.4;
                    tctx.beginPath();
                    tctx.moveTo(x, sy + 2); tctx.lineTo(x - 5, sy - 9);
                    tctx.moveTo(x + 3, sy + 2); tctx.lineTo(x + 2, sy - 12);
                    tctx.moveTo(x + 6, sy + 2); tctx.lineTo(x + 11, sy - 8);
                    tctx.stroke();
                    tctx.fillStyle = x % 2 === 0 ? '#facc15' : '#f43f5e';
                    tctx.beginPath();
                    tctx.arc(x + 2, sy - 12, 2.8, 0, Math.PI * 2);
                    tctx.fill();
                }
            } else if (mapId === 'desert') {
                if ((x + seed) % 4 === 0) {
                    drawPalmTree(tctx, x, sy + 2, x < W / 2 ? 1 : -1);
                } else if ((x + seed) % 2 === 0) {
                    tctx.fillStyle = '#15803d';
                    tctx.strokeStyle = '#052e16';
                    tctx.lineWidth = 1.6;
                    tctx.beginPath();
                    tctx.roundRect(x - 4, sy - 22, 8, 24, 4);
                    tctx.roundRect(x - 11, sy - 16, 7, 5, 2);
                    tctx.roundRect(x + 4, sy - 13, 7, 5, 2);
                    tctx.fill();
                    tctx.stroke();
                }
            } else if (mapId === 'arctic') {
                if ((x + seed) % 3 === 0) {
                    drawPineTree(tctx, x, sy + 2, 0.78, true);
                } else {
                    tctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
                    tctx.strokeStyle = '#0284c7';
                    tctx.lineWidth = 1.2;
                    tctx.beginPath();
                    tctx.moveTo(x - 6, sy + 2);
                    tctx.lineTo(x, sy - 14);
                    tctx.lineTo(x + 6, sy + 2);
                    tctx.closePath();
                    tctx.fill();
                    tctx.stroke();
                }
            } else if (mapId === 'volcano' && ((x + seed) % 2 === 0)) {
                tctx.fillStyle = '#292524';
                tctx.strokeStyle = '#f97316';
                tctx.lineWidth = 1.3;
                tctx.beginPath();
                tctx.moveTo(x - 7, sy + 3);
                tctx.lineTo(x - 1, sy - 15);
                tctx.lineTo(x + 7, sy + 3);
                tctx.closePath();
                tctx.fill();
                tctx.stroke();
            }
        }

        carvedCraterCount = 0;
    }

    function isTerrainPixelSolid(x, y) {
        if (x < 0 || x >= W || y < 0 || y >= H) return false;
        return tctx.getImageData(Math.floor(x * DPR), Math.floor(y * DPR), 1, 1).data[3] > 80;
    }

    function carveCraterVisual(cx, cy, r, hot = false) {
        if (r <= 0) return;
        // Double-layered scorched rim: outer charred soot + inner hot ember glow
        tctx.save();
        tctx.globalCompositeOperation = 'source-atop';
        tctx.strokeStyle = 'rgba(15, 10, 8, 0.82)';
        tctx.lineWidth = 14;
        tctx.beginPath();
        tctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
        tctx.stroke();
        if (hot) {
            tctx.strokeStyle = 'rgba(234, 88, 12, 0.85)';
            tctx.lineWidth = 5;
            tctx.beginPath();
            tctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
            tctx.stroke();
        }
        tctx.restore();

        // Real pixel cutout (destination-out) — creates actual holes, cliffs & tunnels!
        tctx.save();
        tctx.globalCompositeOperation = 'destination-out';
        tctx.beginPath();
        tctx.arc(cx, cy, r, 0, Math.PI * 2);
        tctx.fill();
        tctx.restore();
    }

    function syncTerrainFromState(st) {
        if (!st) return;
        const key = `${st.map_id}:${st.seed}`;
        if (key !== builtTerrainKey) {
            builtTerrainKey = key;
            buildBaseTerrain(st.map_id, st.seed, st.structures);
        }
        const craters = st.craters || [];
        while (carvedCraterCount < craters.length) {
            const [cx, cy, r] = craters[carvedCraterCount++];
            carveCraterVisual(cx, cy, r, carvedCraterCount > 3);
        }
    }

    // =========================================================================
    // Live Battle State, Smooth Worm Interpolation, Particles & FX
    // =========================================================================
    let gameState = null;
    let pendingState = null;
    let animating = false;
    let activeAnim = null;
    let firePending = false;
    let botTimer = null;

    let selectedWeapon = 'bazooka';
    let aimAngle = -0.5;
    let oppAimAngle = -0.5;
    let hoverCanvasX = W * 0.5;
    let charging = false;
    let chargePower = 0;
    let lastChargeSound = 0;
    let screenShake = 0;
    let flashAlpha = 0;
    let winnerFanfarePlayed = false;

    // Smooth visual positions & jump/knockback arc queues per worm
    const wormVis = new Map();     // id -> { x, y, path:[], pathIdx:0 }
    const prevAliveMap = new Map(); // id -> boolean (detect soldier deaths!)
    const prevTeamAlive = new Map(); // teamIdx -> count (detect full team elimination!)
    const particles = [];
    const smokePuffs = [];
    const shockwaves = [];
    const explosions = [];
    const floatTexts = [];
    const ghosts = [];             // Rising angelic souls when a soldier falls
    const battleBanners = [];      // Cinematic soldier-down & team-eliminated banners
    const waterBubbles = [];       // Bubbles rising where a soldier drowned
    const clouds = [
        { x: 110, y: 74, s: 1.05 },
        { x: 430, y: 48, s: 1.3 },
        { x: 790, y: 84, s: 0.92 },
        { x: 1090, y: 58, s: 1.15 },
    ];
    const windStreaks = Array.from({ length: 18 }, (_, i) => ({
        x: (i * 83) % W,
        y: 35 + ((i * 57) % (WATER_Y - 80)),
        len: 16 + (i % 4) * 9,
    }));

    function isMyTurn() {
        return gameState && gameState.status === 'playing' && gameState.turn_team === YOUR_TEAM && !animating;
    }

    function getActiveWorm() {
        if (!gameState) return null;
        return gameState.worms.find((w) => w.id === gameState.active_worm_id) || null;
    }

    function spawnExplosionFX(x, y, r) {
        const rad = Math.max(26, r);
        explosions.push({ x, y, r: rad, life: 1 });
        shockwaves.push({ x, y, r: 8, maxR: rad * 2.35, life: 1 });
        screenShake = Math.min(18, screenShake + rad * 0.24);
        flashAlpha = Math.min(0.55, flashAlpha + (rad >= 60 ? 0.42 : 0.24));
        audio.explode(rad);

        // Fire sparks, glowing embers & spinning soil/rock chunks
        for (let i = 0; i < 46; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 75 + Math.random() * 340;
            const isRock = i % 4 === 3;
            particles.push({
                x, y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp - 110,
                size: isRock ? 4.5 + Math.random() * 5 : 2.5 + Math.random() * 4.5,
                color: i % 5 === 0 ? '#ffffff' : i % 5 === 1 ? '#fef08a' : i % 5 === 2 ? '#f97316' : i % 5 === 3 ? '#ef4444' : '#44403c',
                life: 1,
                decay: isRock ? 0.9 + Math.random() * 0.5 : 1.15 + Math.random() * 0.85,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 14,
            });
        }
        // Dark & glowing mushroom smoke plumes
        for (let i = 0; i < 14; i++) {
            smokePuffs.push({
                x: x + (Math.random() - 0.5) * rad * 0.9,
                y: y + (Math.random() - 0.5) * rad * 0.5,
                vx: (Math.random() - 0.5) * 42,
                vy: -38 - Math.random() * 55,
                r: 11 + Math.random() * 16,
                life: 1,
                dark: i % 2 === 0,
            });
        }
    }

    function triggerSoldierFallFX(w, team) {
        const teamCol = (team && team.color) || '#ef4444';
        const teamName = (team && team.name) || `P${w.team + 1}`;
        const drowned = w.y >= WATER_Y - 10;
        if (drowned) {
            spawnWaterSplash(w.x);
            for (let i = 0; i < 12; i++) {
                waterBubbles.push({
                    x: w.x + (Math.random() - 0.5) * 26,
                    y: WATER_Y + 8 + Math.random() * 24,
                    r: 2.5 + Math.random() * 3.5,
                    vy: -24 - Math.random() * 26,
                    life: 1,
                });
            }
        }
        // Rising angelic worm soul with golden halo!
        ghosts.push({
            x: w.x,
            y: Math.min(w.y, WATER_Y - 12),
            color: teamCol,
            name: w.name,
            life: 1,
            phase: Math.random() * Math.PI * 2,
        });
        audio.soldierDown();
        const isAr = (document.documentElement.lang || '').startsWith('ar');
        battleBanners.push({
            title: isAr ? `☠️ سقط الجندي ${w.name}` : `☠️ ${w.name} FELL IN BATTLE!`,
            sub: isAr ? `فريق ${teamName}${drowned ? ' (غرق في البحر!)' : ''}` : `Team ${teamName}${drowned ? ' (Drowned!)' : ''}`,
            color: teamCol,
            big: false,
            life: 1,
        });
    }

    function triggerTeamEliminatedFX(teamIdx, team) {
        const teamCol = (team && team.color) || '#ef4444';
        const teamName = (team && team.name) || `P${teamIdx + 1}`;
        audio.teamEliminated();
        screenShake = Math.min(18, screenShake + 10);
        // Dramatic team-colored elimination burst
        for (let i = 0; i < 36; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 80 + Math.random() * 260;
            particles.push({
                x: W * 0.5 + (Math.random() - 0.5) * 260,
                y: 120,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp - 60,
                size: 4 + Math.random() * 4.5,
                color: i % 2 === 0 ? teamCol : '#fef08a',
                life: 1,
                decay: 0.75 + Math.random() * 0.4,
            });
        }
        const isAr = (document.documentElement.lang || '').startsWith('ar');
        battleBanners.push({
            title: isAr ? `💀 تم القضاء على فريق ${teamName} بالكامل!` : `💀 TEAM ${teamName} ELIMINATED!`,
            sub: isAr ? 'سقط جميع جنود الفريق في المعركة' : 'All soldiers in this squad have fallen',
            color: teamCol,
            big: true,
            life: 1.35,
        });
    }

    function spawnWaterSplash(x) {
        audio.splash();
        for (let i = 0; i < 24; i++) {
            const a = -Math.PI * (0.15 + Math.random() * 0.7);
            const sp = 120 + Math.random() * 240;
            particles.push({
                x, y: WATER_Y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                size: 3.5 + Math.random() * 4,
                color: i % 2 === 0 ? '#e0f2fe' : '#38bdf8',
                life: 1,
                decay: 1.5,
            });
        }
    }

    function applyStateImmediate(st, moveFx = null) {
        if (!st || !Array.isArray(st.worms)) return;
        gameState = st;
        firePending = false;
        syncTerrainFromState(st);

        // Detect newly fallen soldiers and newly eliminated teams!
        const newTeamCounts = new Map();
        st.worms.forEach((w) => {
            newTeamCounts.set(w.team, (newTeamCounts.get(w.team) || 0) + (w.alive ? 1 : 0));
            const wasAlive = prevAliveMap.get(w.id);
            if (wasAlive === true && !w.alive) {
                triggerSoldierFallFX(w, (st.teams || [])[w.team]);
            }
            prevAliveMap.set(w.id, Boolean(w.alive));

            const cur = wormVis.get(w.id);
            if (!cur) {
                wormVis.set(w.id, { x: w.x, y: w.y, path: [], pathIdx: 0 });
            } else if (moveFx && moveFx.worm_id === w.id && Array.isArray(moveFx.path) && moveFx.path.length > 1) {
                cur.path = moveFx.path;
                cur.pathIdx = 0;
                if (moveFx.drowned) spawnWaterSplash(w.x);
                if (moveFx.fall_dmg > 0) {
                    audio.hurt();
                    floatTexts.push({ x: w.x, y: w.y - 26, text: `-${moveFx.fall_dmg}`, color: '#fca5a5', life: 1 });
                }
            }
        });
        newTeamCounts.forEach((aliveCnt, tIdx) => {
            const prevCnt = prevTeamAlive.get(tIdx);
            if (prevCnt !== undefined && prevCnt > 0 && aliveCnt === 0) {
                triggerTeamEliminatedFX(tIdx, (st.teams || [])[tIdx]);
            }
            prevTeamAlive.set(tIdx, aliveCnt);
        });

        if (st.status === 'finished' && !winnerFanfarePlayed) {
            winnerFanfarePlayed = true;
            audio.victory();
        } else if (st.status === 'playing') {
            winnerFanfarePlayed = false;
        }

        updateHUD();
        maybeScheduleBot();
    }

    function playFireAnimation(anim, nextState) {
        if (!anim || !anim.projectiles || !anim.projectiles.length) {
            applyStateImmediate(nextState);
            return;
        }
        pendingState = nextState;
        animating = true;
        firePending = true;
        audio.fire(anim.weapon);
        activeAnim = {
            weapon: anim.weapon,
            projectiles: anim.projectiles,
            craters: anim.craters || [],
            impacts: anim.impacts || [],
            knockbacks: anim.knockbacks || [],
            step: 0,
            maxSteps: Math.max(...anim.projectiles.map((p) => (p.path || []).length), 1),
            exploded: false,
        };
    }

    function maybeScheduleBot() {
        clearTimeout(botTimer);
        if (!gameState || gameState.status !== 'playing' || animating) return;
        const curTeam = gameState.teams[gameState.turn_team];
        if (curTeam && curTeam.is_bot) {
            botTimer = setTimeout(() => sendAction({ type: 'bot_step' }), 920);
        }
    }

    // =========================================================================
    // Django Channels WebSockets + HTTP Fallback
    // =========================================================================
    let ws = null;
    let wsConnected = false;
    let reconnectDelay = 1000;
    let lastAimSent = 0;

    function setWsBadge(text, cls) {
        const b = document.getElementById('wmWsBadge');
        if (b) { b.textContent = text; b.className = `wm-ws-badge ${cls}`; }
    }

    function connectWS() {
        const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
        try {
            ws = new WebSocket(`${proto}://${window.location.host}/ws/worms/${ROOM_ID}/`);
        } catch (_) {
            setWsBadge('HTTP Sync', 'warn');
            startHttpFallback();
            return;
        }

        document.querySelectorAll('.wm-cheer-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (wsConnected && ws && ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify({ type: 'cheer', emoji: btn.dataset.cheer || '🔥' }));
                }
            });
        });

        ws.onopen = () => {
            wsConnected = true;
            reconnectDelay = 1000;
            setWsBadge('WS Live', 'live');
        };
        ws.onmessage = (e) => {
            try {
                const msg = JSON.parse(e.data);
                if (msg.type === 'state_sync') {
                    if (msg.spectators) {
                        const b = document.getElementById('wmSpectatorBadge');
                        const c = document.getElementById('wmSpectatorCount');
                        const cnt = Number(msg.spectators.count || 0);
                        if (b && c) {
                            b.style.display = cnt > 0 ? 'inline-flex' : 'none';
                            c.textContent = (document.documentElement.lang || '').startsWith('ar') ? `${cnt} يشاهدون` : `${cnt}`;
                            b.title = (msg.spectators.names || []).join(', ');
                        }
                    }
                    if (msg.state && Array.isArray(msg.state.worms)) {
                        applyStateImmediate(msg.state, msg.move_fx || null);
                    }
                } else if (msg.type === 'fire_result') {
                    playFireAnimation(msg.anim, msg.state);
                } else if (msg.type === 'aim_preview') {
                    oppAimAngle = msg.angle;
                } else if (msg.type === 'spectator_update' && msg.spectators) {
                    const b = document.getElementById('wmSpectatorBadge');
                    const c = document.getElementById('wmSpectatorCount');
                    const cnt = Number(msg.spectators.count || 0);
                    if (b && c) {
                        b.style.display = cnt > 0 ? 'inline-flex' : 'none';
                        c.textContent = (document.documentElement.lang || '').startsWith('ar') ? `${cnt} يشاهدون` : `${cnt}`;
                        b.title = (msg.spectators.names || []).join(', ');
                    }
                    if (msg.joined_username && root.dataset.isSpectator !== '1') {
                        showToast((document.documentElement.lang || '').startsWith('ar')
                            ? `👁 ${msg.joined_username} يشاهد معركتك الآن!`
                            : `👁 ${msg.joined_username} is watching your battle!`);
                    }
                } else if (msg.type === 'spectator_cheer') {
                    showToast(`${msg.emoji || '🔥'} ${msg.username}`);
                } else if (msg.type === 'error') {
                    firePending = false;
                    showToast(msg.message || 'Action rejected');
                }
            } catch (_) {}
        };
        ws.onclose = () => {
            wsConnected = false;
            setWsBadge('Reconnecting…', 'warn');
            setTimeout(connectWS, reconnectDelay);
            reconnectDelay = Math.min(5000, reconnectDelay * 1.5);
        };
    }

    function startHttpFallback() {
        const poll = async () => {
            if (wsConnected || document.hidden || animating) return;
            try {
                const r = await fetch(STATE_URL);
                if (r.ok) {
                    const d = await r.json();
                    if (d.status === 'ok' && d.state && Array.isArray(d.state.worms)) {
                        if (!gameState || d.state.action_seq !== gameState.action_seq || d.state.updated_at !== gameState.updated_at) {
                            applyStateImmediate(d.state);
                        }
                    }
                }
            } catch (_) {}
        };
        poll();
        setInterval(poll, 2200);
    }

    async function sendAction(payload) {
        if (wsConnected && ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(payload));
            return;
        }
        try {
            const resp = await fetch(ACTION_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-CSRFToken': CSRF },
                body: JSON.stringify(payload),
            });
            const d = await resp.json();
            if (d.status === 'ok') {
                if (d.anim) playFireAnimation(d.anim, d.state);
                else if (d.state) applyStateImmediate(d.state, d.move_fx || null);
            } else {
                firePending = false;
                showToast(d.message || 'Action rejected');
            }
        } catch (_) {
            firePending = false;
        }
    }

    // =========================================================================
    // HUD Updates
    // =========================================================================
    function updateHUD() {
        if (!gameState) return;
        const wv = Number(gameState.wind || 0);
        const wEl = document.getElementById('wmWindVal');
        if (wEl) wEl.textContent = wv < 0 ? `← ${Math.abs(wv).toFixed(1)}` : wv > 0 ? `${wv.toFixed(1)} →` : '0.0';

        const hud = document.getElementById('wmTeamsHud');
        if (hud) {
            const maxTeamHp = (C.WORMS_PER_TEAM || 2) * 100;
            const wPerTeam = C.WORMS_PER_TEAM || 2;
            const teamIcons = ['🎖️', '✈️', '👑', '🥷'];
            hud.innerHTML = gameState.teams.map((t) => {
                const teamWorms = gameState.worms.filter((w) => w.team === t.index);
                const totalHp = teamWorms.reduce((s, w) => s + (w.alive ? w.hp : 0), 0);
                const aliveCount = teamWorms.filter((w) => w.alive).length;
                const pct = Math.round((totalHp / maxTeamHp) * 100);
                const active = gameState.turn_team === t.index && gameState.status === 'playing';
                return `
                    <div class="wm-t-card${active ? ' active' : ''}${aliveCount === 0 ? ' dead' : ''}">
                        <div class="wm-t-top">
                            <span style="color:${t.color}">${teamIcons[t.index % 4]} P${t.index + 1} · ${t.name}${t.index === YOUR_TEAM ? ' (You)' : ''}</span>
                            <span>🐛${aliveCount}/${wPerTeam} · ${totalHp} HP</span>
                        </div>
                        <div class="wm-t-bar"><div class="wm-t-fill" style="width:${pct}%;background:${t.color}"></div></div>
                    </div>
                `;
            }).join('');
        }

        const myTeam = gameState.teams[YOUR_TEAM];
        if (myTeam && myTeam.ammo) {
            document.querySelectorAll('.wm-wpn').forEach((btn) => {
                const wk = btn.dataset.weapon;
                const left = myTeam.ammo[wk];
                const em = btn.querySelector('em');
                if (em) em.textContent = left < 0 ? '∞' : String(left);
                btn.disabled = left === 0;
                if (left === 0 && selectedWeapon === wk) selectedWeapon = 'bazooka';
                btn.classList.toggle('active', selectedWeapon === wk);
            });
        }

        const hint = document.getElementById('wmTurnHint');
        if (hint) {
            if (gameState.status === 'finished') hint.textContent = 'Battle finished!';
            else if (isMyTurn()) {
                hint.textContent = selectedWeapon === 'airstrike'
                    ? 'Tap anywhere on the battlefield to drop the Air Strike! ✈️'
                    : 'Hold A/D to walk · W Jump · Mouse Aim · Hold Space or FIRE to charge!';
            } else {
                const ct = gameState.teams[gameState.turn_team];
                hint.textContent = `Waiting for ${ct ? ct.name : 'opponent'}…`;
            }
        }

        const modal = document.getElementById('wmOverModal');
        if (gameState.status === 'finished' && modal) {
            const wt = gameState.winner_team;
            const winTeam = wt >= 0 ? gameState.teams[wt] : null;
            document.getElementById('wmOverTitle').textContent = winTeam ? `${winTeam.name} Wins the Battle!` : 'Mutual Destruction (Draw)!';
            document.getElementById('wmOverBoard').innerHTML = gameState.teams.map((t) => `
                <div class="wm-stat-row">
                    <span><strong style="color:${t.color}">●</strong> ${t.name}</span>
                    <span>💥 Dmg: <strong>${t.damage_dealt}</strong> · ☠️ Kills: <strong>${t.kills}</strong></span>
                </div>
            `).join('');
            modal.classList.add('show');
        } else {
            modal?.classList.remove('show');
        }
    }

    // =========================================================================
    // Pro Cartoon 2D Renderer (Parallax Backdrop, Weapons, Dotted Arc, FX)
    // =========================================================================
    function drawParallaxBackdrop(pal, mapId, nowMs) {
        // 1. Rich Atmospheric Sky
        const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
        sky.addColorStop(0, pal.sky_top);
        sky.addColorStop(1, pal.sky_bot);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // 2. Bespoke Map Sky Landmarks (Aurora Borealis / Pyramids / Volcanic Embers / Sun)
        if (mapId === 'arctic') {
            // Animated Aurora Borealis ribbons + twinkling stars
            ctx.fillStyle = 'rgba(255,255,255,0.65)';
            for (let s = 0; s < 26; s++) {
                const stx = (s * 97 + 31) % W;
                const sty = 18 + ((s * 43) % 140);
                const tw = 1 + Math.sin(nowMs * 0.004 + s) * 0.7;
                ctx.beginPath();
                ctx.arc(stx, sty, tw, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.save();
            const aur = ctx.createLinearGradient(0, 30, W, 170);
            aur.addColorStop(0, 'rgba(34, 211, 238, 0.08)');
            aur.addColorStop(0.45, 'rgba(52, 211, 153, 0.28)');
            aur.addColorStop(0.8, 'rgba(168, 85, 247, 0.22)');
            aur.addColorStop(1, 'rgba(34, 211, 238, 0.05)');
            ctx.fillStyle = aur;
            ctx.beginPath();
            ctx.moveTo(0, 120);
            for (let x = 0; x <= W; x += 40) {
                ctx.lineTo(x, 78 + Math.sin(x * 0.006 + nowMs * 0.0014) * 34);
            }
            ctx.lineTo(W, 185);
            ctx.lineTo(0, 185);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        } else {
            const sx = mapId === 'desert' ? W * 0.78 : mapId === 'volcano' ? W * 0.5 : W * 0.18;
            const sy = mapId === 'volcano' ? 145 : 96;
            const sunGrad = ctx.createRadialGradient(sx, sy, 10, sx, sy, 140);
            sunGrad.addColorStop(0, mapId === 'volcano' ? 'rgba(251,146,60,0.85)' : 'rgba(254,240,138,0.95)');
            sunGrad.addColorStop(0.35, mapId === 'volcano' ? 'rgba(239,68,68,0.34)' : 'rgba(254,240,138,0.24)');
            sunGrad.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = sunGrad;
            ctx.beginPath();
            ctx.arc(sx, sy, 140, 0, Math.PI * 2);
            ctx.fill();
        }

        // 3. Distant Illustrated Landmarks & Multi-Tone Parallax Mountains
        if (mapId === 'desert') {
            // Iconic two-tone sunlit & shadowed Egyptian Pyramids!
            [[220, 155], [405, 112], [975, 140]].forEach(([px, ph]) => {
                ctx.fillStyle = 'rgba(217, 119, 6, 0.42)';
                ctx.beginPath();
                ctx.moveTo(px - ph, WATER_Y);
                ctx.lineTo(px, WATER_Y - ph * 1.48);
                ctx.lineTo(px + ph * 0.12, WATER_Y);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = 'rgba(124, 45, 18, 0.48)';
                ctx.beginPath();
                ctx.moveTo(px + ph * 0.12, WATER_Y);
                ctx.lineTo(px, WATER_Y - ph * 1.48);
                ctx.lineTo(px + ph, WATER_Y);
                ctx.closePath();
                ctx.fill();
            });
        } else if (mapId === 'volcano') {
            // Distant erupting stratovolcano with glowing caldera rim
            ctx.fillStyle = 'rgba(28, 12, 14, 0.72)';
            ctx.beginPath();
            ctx.moveTo(W * 0.22, WATER_Y);
            ctx.lineTo(W * 0.46, 175);
            ctx.lineTo(W * 0.54, 175);
            ctx.lineTo(W * 0.78, WATER_Y);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(W * 0.46, 176);
            ctx.lineTo(W * 0.54, 176);
            ctx.stroke();
        } else {
            // Layered parallax alpine peaks + horizon atmospheric mist
            if (mapId === 'meadow') {
                ctx.save();
                ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
                for (let b = 0; b < 4; b++) {
                    ctx.beginPath();
                    ctx.moveTo(W * 0.18, 96);
                    ctx.lineTo(W * (0.28 + b * 0.18), WATER_Y);
                    ctx.lineTo(W * (0.37 + b * 0.18), WATER_Y);
                    ctx.closePath();
                    ctx.fill();
                }
                ctx.restore();
            }
            // Far misty mountain ridge
            ctx.fillStyle = mapId === 'arctic' ? 'rgba(30, 58, 108, 0.36)' : 'rgba(59, 130, 246, 0.22)';
            ctx.beginPath();
            ctx.moveTo(0, WATER_Y);
            for (let x = 0; x <= W; x += 24) {
                const my = WATER_Y - 155 - Math.sin(x * 0.0038 + 0.4) * 95 - Math.abs(Math.cos(x * 0.0085)) * 48;
                ctx.lineTo(x, my);
            }
            ctx.lineTo(W, WATER_Y);
            ctx.closePath();
            ctx.fill();

            // Closer mid-ground mountain ridge
            const midGrad = ctx.createLinearGradient(0, WATER_Y - 220, 0, WATER_Y);
            if (mapId === 'arctic') {
                midGrad.addColorStop(0, 'rgba(186, 230, 253, 0.48)');
                midGrad.addColorStop(0.35, 'rgba(30, 64, 125, 0.56)');
                midGrad.addColorStop(1, 'rgba(15, 23, 42, 0.65)');
            } else {
                midGrad.addColorStop(0, 'rgba(30, 64, 138, 0.36)');
                midGrad.addColorStop(1, 'rgba(22, 101, 52, 0.32)');
            }
            ctx.fillStyle = midGrad;
            ctx.beginPath();
            ctx.moveTo(0, WATER_Y);
            for (let x = 0; x <= W; x += 24) {
                const my = WATER_Y - 105 - Math.sin(x * 0.0052 + 1.8) * 68 - Math.abs(Math.cos(x * 0.012)) * 42;
                ctx.lineTo(x, my);
            }
            ctx.lineTo(W, WATER_Y);
            ctx.closePath();
            ctx.fill();
        }

        // Soft atmospheric horizon mist for depth
        const mistGrad = ctx.createLinearGradient(0, WATER_Y - 110, 0, WATER_Y);
        mistGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        mistGrad.addColorStop(1, mapId === 'volcano' ? 'rgba(234, 88, 12, 0.16)' : 'rgba(255, 255, 255, 0.18)');
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, WATER_Y - 110, W, 110);

        // Ambient environmental particles (falling snow in Arctic / rising embers in Volcano)
        if (mapId === 'arctic' || mapId === 'volcano') {
            ctx.fillStyle = mapId === 'arctic' ? 'rgba(240, 249, 255, 0.72)' : 'rgba(251, 146, 60, 0.78)';
            windStreaks.forEach((ws, idx) => {
                const px = ((ws.x + nowMs * 0.014 * Math.sign(gameState.wind || 1)) % W + W) % W;
                const py = mapId === 'arctic'
                    ? (ws.y + nowMs * 0.032) % WATER_Y
                    : WATER_Y - ((ws.y + nowMs * 0.038) % WATER_Y);
                ctx.beginPath();
                ctx.arc(px, py, 2 + (idx % 2), 0, Math.PI * 2);
                ctx.fill();
            });
        }

        // 4. Gently Drifting Volumetric Shaded Clouds (fixed wrap-around velocity!)
        const cloudVel = (gameState.wind || 0) * 0.045 + 0.08;
        const span = W + 220;
        clouds.forEach((cl) => {
            cl.x = (((cl.x + 110 + cloudVel) % span) + span) % span - 110;
            const s = cl.s;
            ctx.save();
            // Soft underside shadow
            ctx.fillStyle = mapId === 'volcano' ? 'rgba(28, 16, 18, 0.5)' : 'rgba(148, 163, 184, 0.28)';
            ctx.beginPath();
            ctx.arc(cl.x, cl.y + 4 * s, 23 * s, 0, Math.PI * 2);
            ctx.arc(cl.x + 25 * s, cl.y - 3 * s, 29 * s, 0, Math.PI * 2);
            ctx.arc(cl.x + 53 * s, cl.y + 4 * s, 21 * s, 0, Math.PI * 2);
            ctx.fill();
            // Sunlit cloud puffs
            const clGrad = ctx.createLinearGradient(cl.x, cl.y - 32 * s, cl.x, cl.y + 22 * s);
            if (mapId === 'volcano') {
                clGrad.addColorStop(0, 'rgba(120, 62, 54, 0.62)');
                clGrad.addColorStop(1, 'rgba(42, 24, 26, 0.55)');
            } else {
                clGrad.addColorStop(0, 'rgba(255, 255, 255, 0.86)');
                clGrad.addColorStop(1, 'rgba(226, 232, 240, 0.58)');
            }
            ctx.fillStyle = clGrad;
            ctx.beginPath();
            ctx.arc(cl.x, cl.y, 23 * s, 0, Math.PI * 2);
            ctx.arc(cl.x + 24 * s, cl.y - 9 * s, 30 * s, 0, Math.PI * 2);
            ctx.arc(cl.x + 52 * s, cl.y, 21 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        // Subtle wind particles drifting gently across sky
        if (Math.abs(gameState.wind || 0) > 0.6) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
            ctx.lineWidth = 1.4;
            windStreaks.forEach((ws) => {
                ws.x = (((ws.x + (gameState.wind || 0) * 0.18) % W) + W) % W;
                ctx.beginPath();
                ctx.moveTo(ws.x, ws.y);
                ctx.lineTo(ws.x + ws.len * Math.sign(gameState.wind), ws.y);
                ctx.stroke();
            });
        }
    }

    function drawHeldWeapon(weapon, angle, facing, nowMs = 0) {
        ctx.save();
        ctx.rotate(angle);
        ctx.scale(1.42, 1.42);
        if (weapon === 'bazooka') {
            // Detailed military Bazooka with flared rear exhaust, metallic sights & red warhead
            ctx.fillStyle = '#3f6212';
            ctx.strokeStyle = '#1a2e05';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(-14, -4.5, 32, 9, 2);
            ctx.fill();
            ctx.stroke();
            // Flared exhaust cone
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.moveTo(-14, -4.5); ctx.lineTo(-19, -7); ctx.lineTo(-19, 7); ctx.lineTo(-14, 4.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Warhead nose protruding
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.moveTo(18, -4.5); ctx.lineTo(25, 0); ctx.lineTo(18, 4.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Scope sight
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(2, -8, 9, 3.5);
        } else if (weapon === 'shotgun') {
            // Mahogany stock + twin steel barrels
            ctx.fillStyle = '#78350f';
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-10, 0); ctx.lineTo(-2, -3); ctx.lineTo(7, -3); ctx.lineTo(5, 3.5); ctx.lineTo(-10, 5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#475569';
            ctx.strokeStyle = '#0f172a';
            ctx.fillRect(5, -3.5, 20, 4.5);
            ctx.strokeRect(5, -3.5, 20, 4.5);
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(9, 1, 8, 2.5);
        } else if (weapon === 'grenade') {
            // Segmented pineapple grenade + lever + gold pull pin
            ctx.fillStyle = '#15803d';
            ctx.strokeStyle = '#052e16';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(13, 0, 5.5, 6.8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.28)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(9, 0); ctx.lineTo(17, 0);
            ctx.moveTo(13, -6); ctx.lineTo(13, 6);
            ctx.stroke();
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(17.5, -5.5, 2.6, 0, Math.PI * 2);
            ctx.stroke();
        } else if (weapon === 'dynamite') {
            // 3-stick red TNT bundle with black straps & live crackling spark!
            ctx.fillStyle = '#dc2626';
            ctx.strokeStyle = '#450a0a';
            ctx.lineWidth = 1.3;
            ctx.fillRect(7, -6, 4, 13); ctx.strokeRect(7, -6, 4, 13);
            ctx.fillRect(11, -6, 4, 13); ctx.strokeRect(11, -6, 4, 13);
            ctx.fillRect(15, -6, 4, 13); ctx.strokeRect(15, -6, 4, 13);
            ctx.fillStyle = '#18181b';
            ctx.fillRect(6.5, -2.5, 13, 2.4);
            ctx.fillRect(6.5, 2.5, 13, 2.4);
            // Sizzling spark
            const spR = 2.6 + Math.sin(nowMs * 0.04) * 1.4;
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(13, -9.5, spR, 0, Math.PI * 2);
            ctx.fill();
        } else if (weapon === 'airstrike') {
            // Tactical walkie-talkie with blinking red radio beacon LED!
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(7, -5, 8, 12, 2);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(13, -5); ctx.lineTo(15, -14);
            ctx.stroke();
            ctx.fillStyle = (Math.floor(nowMs / 240) % 2 === 0) ? '#ef4444' : '#fca5a5';
            ctx.beginPath();
            ctx.arc(15, -14.5, 2.6, 0, Math.PI * 2);
            ctx.fill();
        } else if (weapon === 'bat') {
            // Contoured maple baseball bat with wrapped grip
            ctx.fillStyle = '#d97706';
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(3, -1.8);
            ctx.lineTo(26, -5.2);
            ctx.quadraticCurveTo(29, 0, 26, 5.2);
            ctx.lineTo(3, 1.8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(3, -2, 6, 4);
        }
        // Gloved cartoon hand gripping the weapon
        ctx.fillStyle = '#fda4af';
        ctx.strokeStyle = '#4c0519';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(4, 2, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    function drawBallisticPreview(w, ang, nowMs = 0) {
        ctx.save();
        const pwr = charging ? chargePower : 0.62;

        if (selectedWeapon === 'dynamite') {
            // Pulsing red mega-blast radius indicator around the worm's feet!
            const pulse = 0.55 + Math.sin(nowMs * 0.01) * 0.25;
            ctx.fillStyle = `rgba(239, 68, 68, ${pulse * 0.22})`;
            ctx.strokeStyle = `rgba(248, 113, 113, ${pulse})`;
            ctx.lineWidth = 2.5;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.arc(w.x + w.facing * 14, w.y, 74, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#fecaca';
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🧨 BLAST ZONE (75 DMG)', w.x + w.facing * 14, w.y - 80);
            ctx.restore();
            return;
        }

        if (selectedWeapon === 'bat') {
            // Cyan close-range knockback sweep cone right in front of the worm!
            ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(w.x, w.y - 4);
            ctx.arc(w.x, w.y - 4, 54, ang - 0.55, ang + 0.55);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#bae6fd';
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🏏 KNOCKBACK ZONE', w.x + Math.cos(ang) * 44, w.y - 54);
            ctx.restore();
            return;
        }

        if (selectedWeapon === 'airstrike') {
            // Glowing sky-to-ground 5-missile Air Strike targeting column!
            const tx = Math.max(90, Math.min(W - 90, hoverCanvasX));
            ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
            ctx.fillRect(tx - 78, 0, 156, WATER_Y);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.moveTo(tx, 0);
            ctx.lineTo(tx, WATER_Y);
            ctx.stroke();
            ctx.setLineDash([]);
            // 5 drop arrows from sky
            [-60, -30, 0, 30, 60].forEach((dx, i) => {
                const ay = 34 + ((nowMs * 0.08 + i * 18) % 60);
                ctx.fillStyle = '#f97316';
                ctx.beginPath();
                ctx.moveTo(tx + dx, ay + 14);
                ctx.lineTo(tx + dx - 6, ay);
                ctx.lineTo(tx + dx + 6, ay);
                ctx.closePath();
                ctx.fill();
            });
            ctx.fillStyle = '#e0f2fe';
            ctx.font = '900 12px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('✈️ CLICK TO CALL 5-MISSILE AIR STRIKE', tx, 26);
            ctx.restore();
            return;
        }

        if (selectedWeapon === 'shotgun') {
            // Crisp laser-red sniper sightline!
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
            ctx.lineWidth = 2.4;
            ctx.setLineDash([10, 5]);
            ctx.beginPath();
            ctx.moveTo(w.x, w.y - 4);
            ctx.lineTo(w.x + Math.cos(ang) * 290, w.y - 4 + Math.sin(ang) * 290);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#fef08a';
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🔫 SNIPER ×2', w.x + Math.cos(ang) * 145, w.y - 16 + Math.sin(ang) * 145);
            ctx.restore();
            return;
        }

        // Bazooka (orange wind-affected arc) vs Grenade (emerald wind-free bouncy arc)
        const isGren = selectedWeapon === 'grenade';
        const spd = isGren ? pwr * 680 : pwr * 760;
        let vx = Math.cos(ang) * spd;
        let vy = Math.sin(ang) * spd;
        const windAcc = isGren ? 0 : (gameState.wind || 0) * 16;
        let px = w.x + Math.cos(ang) * (WORM_R + 5);
        let py = w.y - 4 + Math.sin(ang) * (WORM_R + 5);
        const dt = 1 / 120;
        for (let step = 0; step < 96; step++) {
            vx += windAcc * dt;
            vy += GRAVITY * dt;
            px += vx * dt;
            py += vy * dt;
            if (px < 0 || px >= W || py >= WATER_Y) break;
            if (step % 6 === 0) {
                const idx = step / 6;
                const alpha = Math.max(0.18, (1 - idx / 17) * 0.95);
                ctx.fillStyle = isGren
                    ? `rgba(74, 222, 128, ${alpha})`
                    : (charging ? `rgba(251, 146, 60, ${alpha})` : `rgba(254, 240, 138, ${alpha})`);
                ctx.beginPath();
                ctx.arc(px, py, 3.8 - idx * 0.12, 0, Math.PI * 2);
                ctx.fill();
            }
            if (step > 8 && step % 3 === 0 && isTerrainPixelSolid(px, py)) {
                ctx.strokeStyle = isGren ? '#4ade80' : '#ef4444';
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.arc(px, py, 8, 0, Math.PI * 2);
                ctx.stroke();
                break;
            }
        }
        ctx.restore();
    }

    function drawDistinctTeamGear(teamIdx, teamCol, facing, nowMs) {
        ctx.save();
        if (teamIdx === 0) {
            // Team 0 (Red): Commando Beret + Gold Star
            ctx.fillStyle = teamCol;
            ctx.strokeStyle = '#450a0a';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(-facing * 2, -10.5, 12, 5.5, -facing * 0.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(facing * 4, -10.5, 2.2, 0, Math.PI * 2);
            ctx.fill();
        } else if (teamIdx === 1) {
            // Team 1 (Cyan): Aviator Helmet + Glossy Goggles
            ctx.fillStyle = teamCol;
            ctx.strokeStyle = '#083344';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(0, -5.5, 10.6, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#e0f2fe';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(facing * 1 - 6, -11.5, 12, 5, 2.5);
            ctx.fill();
            ctx.stroke();
        } else if (teamIdx === 2) {
            // Team 2 (Gold): Royal / Viking Crown
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-9, -8);
            ctx.lineTo(-10, -17);
            ctx.lineTo(-4, -12);
            ctx.lineTo(0, -19);
            ctx.lineTo(4, -12);
            ctx.lineTo(10, -17);
            ctx.lineTo(9, -8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else {
            // Team 3 (Violet): Ninja Headband with Flowing Twin Ribbons!
            const wave = Math.sin(nowMs * 0.012) * 3;
            ctx.strokeStyle = teamCol;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(-facing * 8, -8);
            ctx.quadraticCurveTo(-facing * 16, -9 + wave, -facing * 22, -5 + wave);
            ctx.moveTo(-facing * 8, -7);
            ctx.quadraticCurveTo(-facing * 15, -4 - wave, -facing * 20, -1 - wave);
            ctx.stroke();
            ctx.fillStyle = teamCol;
            ctx.strokeStyle = '#3b0764';
            ctx.lineWidth = 1.5;
            ctx.fillRect(-10, -10.5, 20, 4.5);
            ctx.strokeRect(-10, -10.5, 20, 4.5);
        }
        ctx.restore();
    }

    function render(nowMs) {
        if (!gameState) return;
        const pal = MAPS[gameState.map_id] || MAPS.meadow;

        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.save();
        if (screenShake > 0.25) {
            ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
            screenShake *= 0.84;
        } else {
            screenShake = 0;
        }

        // 1. Multi-layer Parallax Sky & Mountains
        drawParallaxBackdrop(pal, gameState.map_id, nowMs);

        // 2. Real Deformed Rugged Terrain with subtle 2.5D depth drop-shadow (HiDPI crisp!)
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 6;
        ctx.drawImage(terrainCanvas, 0, 0, W, H);
        ctx.restore();

        // 3. Expressive Smoothly-Interpolated Cartoon Worms
        const activeId = gameState.active_worm_id;
        gameState.worms.forEach((w) => {
            const vis = wormVis.get(w.id) || { x: w.x, y: w.y, path: [], pathIdx: 0 };
            if (vis.path && vis.path.length > 0) {
                const pt = vis.path[Math.min(vis.path.length - 1, Math.floor(vis.pathIdx))];
                vis.x += (pt[0] - vis.x) * 0.55;
                vis.y += (pt[1] - vis.y) * 0.55;
                vis.pathIdx += 1.4;
                if (vis.pathIdx >= vis.path.length) {
                    vis.path = [];
                    vis.pathIdx = 0;
                }
            } else {
                vis.x += (w.x - vis.x) * 0.38;
                vis.y += (w.y - vis.y) * 0.38;
            }
            wormVis.set(w.id, vis);

            if (!w.alive) {
                // Draw permanent ornate stone Tombstone (RIP) where the soldier fell on land!
                if (w.y < WATER_Y - 8) {
                    const teamColDead = (gameState.teams[w.team] || {}).color || '#94a3b8';
                    ctx.save();
                    ctx.translate(w.x, w.y + 4);
                    // Shadow
                    ctx.fillStyle = 'rgba(0,0,0,0.34)';
                    ctx.beginPath();
                    ctx.ellipse(0, 9, 12, 3.8, 0, 0, Math.PI * 2);
                    ctx.fill();
                    // Stone slab
                    const stoneGrad = ctx.createLinearGradient(-9, -14, 9, 9);
                    stoneGrad.addColorStop(0, '#cbd5e1');
                    stoneGrad.addColorStop(1, '#475569');
                    ctx.fillStyle = stoneGrad;
                    ctx.strokeStyle = '#1e293b';
                    ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.moveTo(-9, 9);
                    ctx.lineTo(-9, -6);
                    ctx.arc(0, -6, 9, Math.PI, 0);
                    ctx.lineTo(9, 9);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    // Team colored ribbon band
                    ctx.fillStyle = teamColDead;
                    ctx.fillRect(-8.5, 4, 17, 3.2);
                    // RIP text
                    ctx.fillStyle = '#0f172a';
                    ctx.font = '900 7px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('RIP', 0, -2);
                    ctx.restore();
                }
                return;
            }
            const teamCol = (gameState.teams[w.team] || {}).color || '#ef4444';
            const isAct = w.id === activeId && gameState.status === 'playing';
            const bob = isAct ? Math.sin(nowMs * 0.008) * 1.8 : 0;

            if (isAct && isMyTurn() && !animating) {
                drawBallisticPreview(vis, aimAngle, nowMs);
            }

            ctx.save();
            ctx.translate(vis.x, vis.y + bob);

            // Team-colored ground identity ring (makes players instantly distinguishable!)
            ctx.strokeStyle = teamCol;
            ctx.lineWidth = isAct ? 3 : 2;
            ctx.globalAlpha = isAct ? 0.95 : 0.62;
            ctx.beginPath();
            ctx.ellipse(0, 12, isAct ? 16 : 13, 5, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;

            // Ground shadow
            ctx.fillStyle = 'rgba(0,0,0,0.34)';
            ctx.beginPath();
            ctx.ellipse(0, 12, 11, 3.8, 0, 0, Math.PI * 2);
            ctx.fill();

            // Cartoon segmented tail + plump shaded body
            const bodyGrad = ctx.createRadialGradient(-3, -4, 2, 0, 0, 14);
            bodyGrad.addColorStop(0, '#ffe4e6');
            bodyGrad.addColorStop(0.55, '#fda4af');
            bodyGrad.addColorStop(1, '#e11d48');
            ctx.fillStyle = bodyGrad;
            ctx.strokeStyle = '#4c0519';
            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.ellipse(-w.facing * 6, 7.5, 9, 5.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.ellipse(0, 0, 10, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Distinct Signature Team Hat / Gear (Beret, Aviator Goggles, Crown, Ninja Headband)
            drawDistinctTeamGear(w.team, teamCol, w.facing, nowMs);

            // Expressive eyes (track aim angle, panic & sweat when low HP, bandage when injured!)
            const blinking = ((nowMs + w.id * 911) % 4200) < 120;
            const lowHp = w.hp <= 35;
            const injured = w.hp <= 60;
            const ex = w.facing * 3.8;
            const lookAngle = isAct ? (isMyTurn() ? aimAngle : oppAimAngle) : (w.facing > 0 ? 0 : Math.PI);
            const pxOff = Math.cos(lookAngle) * 1.3;
            const pyOff = Math.sin(lookAngle) * 1.1;

            if (!blinking) {
                const eyeR = lowHp ? 4.0 : 3.4;
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(ex - 2.4, -2, eyeR, 0, Math.PI * 2);
                ctx.arc(ex + 2.8, -2, eyeR, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.beginPath();
                ctx.arc(ex - 2.2 + pxOff, -2 + pyOff, lowHp ? 1.2 : 1.65, 0, Math.PI * 2);
                ctx.arc(ex + 3.0 + pxOff, -2 + pyOff, lowHp ? 1.2 : 1.65, 0, Math.PI * 2);
                ctx.fill();
                // Determined or worried eyebrows
                ctx.strokeStyle = '#4c0519';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                if (lowHp) {
                    ctx.moveTo(ex - 6, -6); ctx.lineTo(ex - 1, -7.8);
                    ctx.moveTo(ex + 1, -7.8); ctx.lineTo(ex + 6, -6);
                } else if (isAct) {
                    ctx.moveTo(ex - 5.5, -7.2); ctx.lineTo(ex - 0.5, -5.8);
                    ctx.moveTo(ex + 0.5, -5.8); ctx.lineTo(ex + 5.5, -7.2);
                }
                ctx.stroke();
            } else {
                ctx.strokeStyle = '#4c0519';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(ex - 5, -2); ctx.lineTo(ex, -2);
                ctx.moveTo(ex + 1, -2); ctx.lineTo(ex + 5.5, -2);
                ctx.stroke();
            }

            // Cheek bandage plaster when injured (<=60 HP)
            if (injured) {
                ctx.save();
                ctx.translate(-w.facing * 3.5, 2.5);
                ctx.rotate(-0.3 * w.facing);
                ctx.fillStyle = '#fde68a';
                ctx.strokeStyle = '#b45309';
                ctx.lineWidth = 0.9;
                ctx.fillRect(-3.5, -1.6, 7, 3.2);
                ctx.strokeRect(-3.5, -1.6, 7, 3.2);
                ctx.restore();
            }

            // Animated blue sweat drop when critically low HP (<=35)
            if (lowHp) {
                const dropY = -10 + ((nowMs * 0.02 + w.id * 7) % 10);
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath();
                ctx.arc(-w.facing * 7.5, dropY, 2.2, 0, Math.PI * 2);
                ctx.fill();
            }

            // Draw weapon held by active worm
            if (isAct && !animating) {
                const ang = isMyTurn() ? aimAngle : oppAimAngle;
                drawHeldWeapon(selectedWeapon, ang, w.facing, nowMs);

                // Crosshair reticle
                const cx = Math.cos(ang) * 48;
                const cy = Math.sin(ang) * 48 - 3;
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(cx, cy, 8, 0, Math.PI * 2);
                ctx.moveTo(cx - 11, cy); ctx.lineTo(cx + 11, cy);
                ctx.moveTo(cx, cy - 11); ctx.lineTo(cx, cy + 11);
                ctx.stroke();

                // Live Power Charge Arc right around the active worm!
                if (charging && chargePower > 0.05) {
                    const hue = Math.round(130 - chargePower * 130);
                    ctx.strokeStyle = `hsl(${hue}, 95%, 56%)`;
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * chargePower);
                    ctx.stroke();
                }

                // Golden bouncing pointer arrow
                const ay = -46 + Math.sin(nowMs * 0.01) * 4;
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                ctx.moveTo(0, ay + 9); ctx.lineTo(-6.5, ay); ctx.lineTo(6.5, ay);
                ctx.closePath();
                ctx.fill();
            }

            // High-Contrast Team-Colored Name Pill ([P1] Name) + Glossy HP Bar
            const label = `P${w.team + 1} · ${w.name}`;
            ctx.font = '800 10px Outfit, sans-serif';
            const tw = Math.max(46, ctx.measureText(label).width + 12);
            ctx.fillStyle = 'rgba(9, 13, 24, 0.86)';
            ctx.strokeStyle = teamCol;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(-tw / 2, -41, tw, 14, 7);
            ctx.fill();
            ctx.stroke();

            ctx.textAlign = 'center';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(label, 0, -30.5);

            const bw = 38;
            const hpPct = Math.max(0, w.hp / 100);
            ctx.fillStyle = 'rgba(0,0,0,0.8)';
            ctx.fillRect(-bw / 2, -24, bw, 6);
            ctx.fillStyle = hpPct > 0.5 ? '#22c55e' : hpPct > 0.25 ? '#facc15' : '#ef4444';
            ctx.fillRect(-bw / 2 + 1, -23, (bw - 2) * hpPct, 4);

            ctx.restore();
        });

        // 4. Detailed Directional Projectiles & Stealth Bomber Playback
        if (activeAnim) {
            const stp = Math.floor(activeAnim.step);
            if (activeAnim.weapon === 'airstrike') {
                const planeX = (activeAnim.step / Math.max(1, activeAnim.maxSteps)) * (W + 260) - 130;
                ctx.save();
                ctx.translate(planeX, 46);
                // Afterburner jet flame
                ctx.fillStyle = (Math.floor(nowMs / 50) % 2 === 0) ? '#f97316' : '#fef08a';
                ctx.beginPath();
                ctx.moveTo(-36, -3); ctx.lineTo(-56 - Math.random() * 12, 0); ctx.lineTo(-36, 3);
                ctx.closePath();
                ctx.fill();
                // Swept wing
                ctx.fillStyle = '#1e293b';
                ctx.beginPath();
                ctx.moveTo(-12, 2); ctx.lineTo(-28, 16); ctx.lineTo(8, 5);
                ctx.closePath();
                ctx.fill();
                // Fuselage
                ctx.fillStyle = '#475569';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(0, 0, 38, 10, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                // Tail fin & glossy cockpit
                ctx.fillStyle = '#ef4444';
                ctx.beginPath();
                ctx.moveTo(-30, -3); ctx.lineTo(-38, -17); ctx.lineTo(-22, -17); ctx.lineTo(-18, -4);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath();
                ctx.ellipse(16, -3, 9, 4.5, 0.15, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            activeAnim.projectiles.forEach((proj) => {
                const path = proj.path || [];
                if (!path.length) return;
                const idx = Math.min(path.length - 1, stp);
                const [px, py] = path[idx];
                const prevPt = path[Math.max(0, idx - 1)];
                const dirAng = (idx > 0) ? Math.atan2(py - prevPt[1], px - prevPt[0]) : 0;

                if (proj.kind === 'shotgun' && path.length >= 2) {
                    // Muzzle flash cone + crisp pellet tracer
                    ctx.save();
                    ctx.strokeStyle = '#fef08a';
                    ctx.lineWidth = 4;
                    ctx.shadowColor = '#f97316';
                    ctx.shadowBlur = 10;
                    ctx.beginPath();
                    ctx.moveTo(path[0][0], path[0][1]);
                    ctx.lineTo(path[1][0], path[1][1]);
                    ctx.stroke();
                    ctx.restore();
                } else if (proj.kind === 'bazooka' || proj.kind === 'airstrike') {
                    // Smoke & ember jet trail + directional finned missile!
                    if (Math.random() < 0.85) {
                        smokePuffs.push({ x: px, y: py, vx: -Math.cos(dirAng) * 18, vy: -14, r: 6.5, life: 0.82, dark: false });
                    }
                    ctx.save();
                    ctx.translate(px, py);
                    ctx.rotate(dirAng);
                    // Flame tail
                    ctx.fillStyle = '#fef08a';
                    ctx.beginPath();
                    ctx.moveTo(-9, -3); ctx.lineTo(-19 - Math.random() * 6, 0); ctx.lineTo(-9, 3);
                    ctx.closePath();
                    ctx.fill();
                    // Missile body + red nose + tail fins
                    ctx.fillStyle = '#e2e8f0';
                    ctx.strokeStyle = '#0f172a';
                    ctx.lineWidth = 1.5;
                    ctx.fillRect(-9, -3.5, 14, 7);
                    ctx.strokeRect(-9, -3.5, 14, 7);
                    ctx.fillStyle = '#ef4444';
                    ctx.beginPath();
                    ctx.moveTo(5, -3.8); ctx.lineTo(13, 0); ctx.lineTo(5, 3.8);
                    ctx.closePath();
                    ctx.fill();
                    ctx.fillStyle = '#334155';
                    ctx.fillRect(-10, -6, 4, 12);
                    ctx.restore();
                } else if (proj.kind === 'grenade') {
                    // Spinning segmented pineapple grenade + blinking red fuse
                    ctx.save();
                    ctx.translate(px, py);
                    ctx.rotate(nowMs * 0.015);
                    ctx.fillStyle = '#15803d';
                    ctx.strokeStyle = '#052e16';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, 6.2, 7.2, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = (Math.floor(nowMs / 100) % 2 === 0) ? '#ef4444' : '#fef08a';
                    ctx.beginPath();
                    ctx.arc(0, -8, 2.8, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                } else if (proj.kind === 'dynamite') {
                    // Pulsing 3-stick TNT bundle with crackling fuse sparks!
                    const pulse = 1 + Math.sin(nowMs * 0.03) * 0.12;
                    ctx.save();
                    ctx.translate(px, py);
                    ctx.scale(pulse, pulse);
                    ctx.fillStyle = '#dc2626';
                    ctx.strokeStyle = '#450a0a';
                    ctx.lineWidth = 1.4;
                    ctx.fillRect(-6, -7, 12, 14);
                    ctx.strokeRect(-6, -7, 12, 14);
                    ctx.fillStyle = '#18181b';
                    ctx.fillRect(-6.5, -2.5, 13, 2.5);
                    ctx.fillRect(-6.5, 2.5, 13, 2.5);
                    ctx.fillStyle = '#fef08a';
                    ctx.beginPath();
                    ctx.arc(0, -10, 3.5 + Math.random() * 2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                } else {
                    ctx.fillStyle = '#f97316';
                    ctx.beginPath();
                    ctx.arc(px, py, 6.5, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 1.6;
                    ctx.stroke();
                }
            });

            activeAnim.step += 1.4;
            if (activeAnim.step >= activeAnim.maxSteps && !activeAnim.exploded) {
                activeAnim.exploded = true;
                activeAnim.craters.forEach(([cx, cy, r]) => carveCraterVisual(cx, cy, r, true));
                activeAnim.impacts.forEach((im) => spawnExplosionFX(im.x, im.y, im.r));
                let anyHurt = false;
                activeAnim.knockbacks.forEach((kb) => {
                    const cur = wormVis.get(kb.worm_id);
                    if (cur && Array.isArray(kb.path) && kb.path.length > 1) {
                        cur.path = kb.path;
                        cur.pathIdx = 0;
                    }
                    if (kb.dmg > 0) {
                        anyHurt = true;
                        const w = pendingState?.worms?.find((x) => x.id === kb.worm_id);
                        if (w) floatTexts.push({ x: w.x, y: w.y - 28, text: `-${kb.dmg}`, color: '#fef08a', life: 1 });
                    }
                    if (kb.killed) {
                        const w = pendingState?.worms?.find((x) => x.id === kb.worm_id);
                        if (w && w.y >= WATER_Y - 10) spawnWaterSplash(w.x);
                    }
                });
                if (anyHurt) audio.hurt();

                const nextSt = pendingState;
                pendingState = null;
                activeAnim = null;
                animating = false;
                if (nextSt) applyStateImmediate(nextSt);
            }
        }

        // 5. Smoke Puffs, Shockwave Rings, Explosion Fireballs & Debris Particles
        for (let i = smokePuffs.length - 1; i >= 0; i--) {
            const sm = smokePuffs[i];
            sm.x += sm.vx * 0.016;
            sm.y += sm.vy * 0.016;
            sm.r += 0.25;
            sm.life -= 0.022;
            if (sm.life <= 0) { smokePuffs.splice(i, 1); continue; }
            ctx.save();
            ctx.globalAlpha = sm.life * (sm.dark ? 0.52 : 0.45);
            ctx.fillStyle = sm.dark ? '#334155' : '#e2e8f0';
            ctx.beginPath();
            ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        for (let i = shockwaves.length - 1; i >= 0; i--) {
            const sw = shockwaves[i];
            sw.r += (sw.maxR - sw.r) * 0.22;
            sw.life -= 0.06;
            if (sw.life <= 0) { shockwaves.splice(i, 1); continue; }
            ctx.save();
            ctx.globalAlpha = sw.life;
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 4 * sw.life;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        for (let i = explosions.length - 1; i >= 0; i--) {
            const ex = explosions[i];
            ex.life -= 0.05;
            if (ex.life <= 0) { explosions.splice(i, 1); continue; }
            ctx.save();
            ctx.globalAlpha = ex.life;
            const g = ctx.createRadialGradient(ex.x, ex.y, 4, ex.x, ex.y, ex.r * (1.35 - ex.life * 0.3));
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.38, '#fde047');
            g.addColorStop(0.72, '#f97316');
            g.addColorStop(1, 'rgba(220, 38, 38, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(ex.x, ex.y, ex.r * 1.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.vy += 420 * 0.016;
            p.x += p.vx * 0.016;
            p.y += p.vy * 0.016;
            p.life -= p.decay * 0.016;
            if (p.rot !== undefined) p.rot += (p.vrot || 0) * 0.016;
            if (p.life <= 0) { particles.splice(i, 1); continue; }
            ctx.save();
            ctx.globalAlpha = p.life;
            ctx.translate(p.x, p.y);
            if (p.rot) ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
            ctx.restore();
        }

        // Rising Angelic Souls (when soldiers fall!)
        for (let i = ghosts.length - 1; i >= 0; i--) {
            const gh = ghosts[i];
            gh.y -= 1.05;
            gh.x += Math.sin(nowMs * 0.008 + gh.phase) * 0.7;
            gh.life -= 0.009;
            if (gh.life <= 0) { ghosts.splice(i, 1); continue; }
            ctx.save();
            ctx.globalAlpha = Math.min(0.88, gh.life * 1.1);
            ctx.translate(gh.x, gh.y);
            // Golden Halo
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(0, -18, 9, 3, 0, 0, Math.PI * 2);
            ctx.stroke();
            // Fluttering little wings
            const wingFlap = Math.sin(nowMs * 0.025 + gh.phase) * 4;
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.beginPath();
            ctx.ellipse(-11, -3 + wingFlap * 0.4, 7, 3.5, -0.35, 0, Math.PI * 2);
            ctx.ellipse(11, -3 + wingFlap * 0.4, 7, 3.5, 0.35, 0, Math.PI * 2);
            ctx.fill();
            // Translucent ghost worm body
            ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
            ctx.beginPath();
            ctx.ellipse(0, -2, 8.5, 11, 0, 0, Math.PI * 2);
            ctx.fill();
            // Peaceful closed eyes
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(-3, -4, 1.8, 0, Math.PI);
            ctx.arc(3, -4, 1.8, 0, Math.PI);
            ctx.stroke();
            ctx.restore();
        }

        // Drowning Water Bubbles
        for (let i = waterBubbles.length - 1; i >= 0; i--) {
            const b = waterBubbles[i];
            b.y += b.vy * 0.016;
            b.life -= 0.018;
            if (b.life <= 0 || b.y < WATER_Y - 6) { waterBubbles.splice(i, 1); continue; }
            ctx.save();
            ctx.globalAlpha = b.life * 0.75;
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        for (let i = floatTexts.length - 1; i >= 0; i--) {
            const ft = floatTexts[i];
            ft.y -= 1.05;
            ft.life -= 0.016;
            if (ft.life <= 0) { floatTexts.splice(i, 1); continue; }
            ctx.save();
            ctx.globalAlpha = ft.life;
            ctx.font = '900 19px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#000';
            ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
            ctx.fillStyle = ft.color || '#fef08a';
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        }

        // 6. Dual-Layer Gradient Water / Lava Sea with Shimmer & Foam Crest
        const seaGrad = ctx.createLinearGradient(0, WATER_Y - 4, 0, H);
        if (gameState.map_id === 'volcano') {
            seaGrad.addColorStop(0, 'rgba(251, 146, 60, 0.94)');
            seaGrad.addColorStop(0.5, 'rgba(220, 38, 38, 0.96)');
            seaGrad.addColorStop(1, 'rgba(127, 29, 29, 0.98)');
        } else {
            seaGrad.addColorStop(0, pal.water_color);
            seaGrad.addColorStop(0.55, 'rgba(3, 105, 161, 0.92)');
            seaGrad.addColorStop(1, 'rgba(12, 34, 68, 0.96)');
        }
        ctx.fillStyle = seaGrad;
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 14) {
            ctx.lineTo(x, WATER_Y + Math.sin(x * 0.022 + nowMs * 0.0028) * 3.8 + Math.cos(x * 0.048 - nowMs * 0.002) * 1.6);
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = gameState.map_id === 'volcano' ? 'rgba(254, 240, 138, 0.78)' : 'rgba(224, 242, 254, 0.65)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 14) {
            const wy = WATER_Y + Math.sin(x * 0.022 + nowMs * 0.0028) * 3.8 + Math.cos(x * 0.048 - nowMs * 0.002) * 1.6;
            if (x === 0) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;

        // 7. Cinematic Explosion Flash Overlay
        if (flashAlpha > 0.01) {
            ctx.fillStyle = `rgba(255, 248, 220, ${flashAlpha})`;
            ctx.fillRect(0, 0, W, H);
            flashAlpha *= 0.82;
        } else {
            flashAlpha = 0;
        }

        // 8. Dramatic Soldier-Fallen & Full-Team-Eliminated Battle Banners!
        if (battleBanners.length) {
            const bn = battleBanners[0];
            bn.life -= 0.009;
            if (bn.life <= 0) {
                battleBanners.shift();
            } else {
                const alpha = Math.min(1, bn.life * 2.5);
                const bw = bn.big ? 520 : 380;
                const bh = bn.big ? 74 : 58;
                const bx = (W - bw) / 2;
                const by = 68;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.fillStyle = 'rgba(10, 15, 28, 0.92)';
                ctx.strokeStyle = bn.color;
                ctx.lineWidth = bn.big ? 3 : 2;
                ctx.beginPath();
                ctx.roundRect(bx, by, bw, bh, 16);
                ctx.fill();
                ctx.stroke();

                ctx.textAlign = 'center';
                ctx.fillStyle = bn.big ? '#fef08a' : '#ffffff';
                ctx.font = bn.big ? '900 20px Cairo, Outfit, sans-serif' : '800 16px Cairo, Outfit, sans-serif';
                ctx.fillText(bn.title, W / 2, by + (bn.big ? 34 : 26));
                ctx.fillStyle = '#cbd5e1';
                ctx.font = '600 13px Cairo, Outfit, sans-serif';
                ctx.fillText(bn.sub, W / 2, by + (bn.big ? 58 : 46));
                ctx.restore();
            }
        }

        ctx.restore();
    }

    // =========================================================================
    // Smooth Hold-to-Walk, Jump, Aim, Charge & Fire Controls
    // =========================================================================
    function updatePowerUI(p) {
        const pct = Math.round(p * 100);
        const pe = document.getElementById('wmPowerPct');
        const pf = document.getElementById('wmPowerFill');
        if (pe) pe.textContent = `${pct}%`;
        if (pf) pf.style.width = `${pct}%`;
    }

    function fireWeapon(power, targetX = null) {
        if (!isMyTurn() || firePending || !gameState) return;
        firePending = true;
        sendAction({
            type: 'fire',
            action_seq: gameState.action_seq,
            weapon: selectedWeapon,
            angle: aimAngle,
            power: Math.max(0.14, Math.min(1, power)),
            target_x: targetX,
        });
        chargePower = 0;
        updatePowerUI(0);
    }

    let heldWalkDir = '';
    let lastWalkSent = 0;
    function triggerWalk(dir) {
        if (!isMyTurn()) return;
        const now = performance.now();
        if (now - lastWalkSent < 105) return;
        lastWalkSent = now;
        audio.footstep();
        sendAction({ type: 'move', dir });
    }

    document.querySelectorAll('.wm-wpn').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (btn.disabled) return;
            selectedWeapon = btn.dataset.weapon;
            updateHUD();
        });
    });

    const bindHoldBtn = (id, dir) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('pointerdown', (e) => { e.preventDefault(); audio.init(); heldWalkDir = dir; triggerWalk(dir); });
        const stop = () => { if (heldWalkDir === dir) heldWalkDir = ''; };
        el.addEventListener('pointerup', stop);
        el.addEventListener('pointercancel', stop);
        el.addEventListener('pointerleave', stop);
    };
    bindHoldBtn('wmLeftBtn', 'left');
    bindHoldBtn('wmRightBtn', 'right');

    document.getElementById('wmJumpBtn')?.addEventListener('click', () => { if (isMyTurn()) { audio.jump(false); sendAction({ type: 'jump', kind: 'forward' }); } });
    document.getElementById('wmFlipBtn')?.addEventListener('click', () => { if (isMyTurn()) { audio.jump(true); sendAction({ type: 'jump', kind: 'backflip' }); } });

    const fireBtn = document.getElementById('wmFireBtn');
    if (fireBtn) {
        const startCharge = (e) => {
            e.preventDefault();
            audio.init();
            if (!isMyTurn() || firePending) return;
            if (selectedWeapon === 'shotgun' || selectedWeapon === 'bat' || selectedWeapon === 'dynamite') {
                fireWeapon(0.85);
                return;
            }
            if (selectedWeapon === 'airstrike') {
                showToast('Tap anywhere on the battlefield to drop the Air Strike!');
                return;
            }
            charging = true;
            chargePower = 0.14;
        };
        const endCharge = (e) => {
            e.preventDefault();
            if (!charging) return;
            charging = false;
            fireWeapon(chargePower);
        };
        fireBtn.addEventListener('pointerdown', startCharge);
        fireBtn.addEventListener('pointerup', endCharge);
        fireBtn.addEventListener('pointercancel', endCharge);
    }

    canvas.addEventListener('pointermove', (e) => {
        if (!isMyTurn()) return;
        const w = getActiveWorm();
        if (!w) return;
        const r = canvas.getBoundingClientRect();
        const cx = ((e.clientX - r.left) / r.width) * W;
        const cy = ((e.clientY - r.top) / r.height) * H;
        hoverCanvasX = cx;
        aimAngle = Math.atan2(cy - (w.y - 4), cx - w.x);

        const now = performance.now();
        if (wsConnected && ws && ws.readyState === WebSocket.OPEN && now - lastAimSent > 90) {
            lastAimSent = now;
            ws.send(JSON.stringify({ type: 'aim_preview', angle: aimAngle, weapon: selectedWeapon }));
        }
    });

    canvas.addEventListener('pointerdown', (e) => {
        audio.init();
        if (!isMyTurn() || firePending) return;
        const r = canvas.getBoundingClientRect();
        const cx = ((e.clientX - r.left) / r.width) * W;
        const cy = ((e.clientY - r.top) / r.height) * H;
        if (selectedWeapon === 'airstrike') {
            fireWeapon(0.85, cx);
            return;
        }
        const w = getActiveWorm();
        if (w) aimAngle = Math.atan2(cy - (w.y - 4), cx - w.x);
    });

    window.addEventListener('keydown', (e) => {
        if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
        audio.init();
        if (!isMyTurn()) return;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); heldWalkDir = 'left'; triggerWalk('left'); }
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); heldWalkDir = 'right'; triggerWalk('right'); }
        else if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); if (!e.repeat) { audio.jump(false); sendAction({ type: 'jump', kind: 'forward' }); } }
        else if (e.code === 'Backspace') { e.preventDefault(); if (!e.repeat) { audio.jump(true); sendAction({ type: 'jump', kind: 'backflip' }); } }
        else if (e.code === 'Space' && !e.repeat) {
            e.preventDefault();
            if (selectedWeapon === 'shotgun' || selectedWeapon === 'bat' || selectedWeapon === 'dynamite') {
                fireWeapon(0.85);
            } else if (selectedWeapon !== 'airstrike') {
                charging = true;
                chargePower = 0.14;
            }
        }
    });

    window.addEventListener('keyup', (e) => {
        if ((e.code === 'ArrowLeft' || e.code === 'KeyA') && heldWalkDir === 'left') heldWalkDir = '';
        if ((e.code === 'ArrowRight' || e.code === 'KeyD') && heldWalkDir === 'right') heldWalkDir = '';
        if (e.code === 'Space' && charging) {
            e.preventDefault();
            charging = false;
            fireWeapon(chargePower);
        }
    });

    document.getElementById('wmRematchBtn')?.addEventListener('click', () => sendAction({ type: 'rematch' }));

    // Turn Timer Ticker
    setInterval(() => {
        if (!gameState || gameState.status !== 'playing') return;
        const rem = Math.max(0, Math.ceil(gameState.turn_expires_at - Date.now() / 1000));
        const tVal = document.getElementById('wmTimerVal');
        const tBox = document.getElementById('wmTimerBox');
        if (tVal) tVal.textContent = `${rem}s`;
        tBox?.classList.toggle('urgent', rem <= 6);
        if (rem === 0 && isMyTurn()) sendAction({ type: 'timeout_check' });
    }, 500);

    // Main 60fps Loop
    let lastTs = performance.now();
    function loop(nowMs) {
        const dt = Math.min(0.04, (nowMs - lastTs) / 1000);
        lastTs = nowMs;

        if (heldWalkDir && isMyTurn()) {
            triggerWalk(heldWalkDir);
        }
        if (charging) {
            chargePower = Math.min(1, chargePower + dt * 0.92);
            updatePowerUI(chargePower);
            if (nowMs - lastChargeSound > 75) {
                lastChargeSound = nowMs;
                audio.chargeTick(chargePower);
            }
            if (chargePower >= 1) {
                charging = false;
                fireWeapon(1);
            }
        }
        if (!document.hidden) render(nowMs);
        requestAnimationFrame(loop);
    }

    connectWS();
    startHttpFallback();
    requestAnimationFrame(loop);
})();
