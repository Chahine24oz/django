/**
 * CoffeDZ Dominoes Café Pro 2D — Illustrated Cartoon Dominoes & Luxury Café Arena
 * - Stones: Crisp cream ivory with dark outline, 3D tan/ebony lip, rounded divider, gold center pin & bold black pips
 * - Opponent Racks: Charcoal-diamond backs with ivory frames neatly arranged on Top, Left & Right
 * - Arena: Warm planked wood backdrop, lush corner leaves, rounded mahogany frame, vibrant emerald felt,
 *   expressive animated cartoon player badges, steaming coffee, & juicy 60fps slam/confetti FX!
 */
import { DominoEngine, getTilePersonality } from './domino_engine.js';
import { DominoSFX } from './domino_sfx.js';

(function () {
    const host = document.getElementById('domino3dHost');
    if (!host) return;

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    host.innerHTML = '';
    host.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    const engine = new DominoEngine();
    const sfx = new DominoSFX();
    let lastTurnCueKey = '';
    let roundRevealTimer = 0;
    let roundRevealBanner = '';

    const TILE_L = 94;
    const TILE_W = 47;

    const PIP_COORDS = {
        0: [],
        1: [[0.5, 0.5]],
        2: [[0.23, 0.23], [0.77, 0.77]],
        3: [[0.23, 0.23], [0.5, 0.5], [0.77, 0.77]],
        4: [[0.23, 0.23], [0.77, 0.23], [0.23, 0.77], [0.77, 0.77]],
        5: [[0.23, 0.23], [0.77, 0.23], [0.5, 0.5], [0.23, 0.77], [0.77, 0.77]],
        6: [[0.21, 0.24], [0.5, 0.24], [0.79, 0.24], [0.21, 0.76], [0.5, 0.76], [0.79, 0.76]],
    };

    const SKINS = {
        ivory: {
            name: 'عاجي أصلي',
            topA: '#fffef6',
            topB: '#f4e8cc',
            lip: '#bfa176',
            outline: '#1d140e',
            divider: '#1d140e',
            pip: '#141416',
        },
        obsidian: {
            name: 'أسود فاخر',
            topA: '#262930',
            topB: '#121418',
            lip: '#050608',
            outline: '#090a0c',
            divider: '#fbbf24',
            pip: '#f8fafc',
        },
    };
    const SKIN_ORDER = ['ivory', 'obsidian'];
    let currentSkin = 'ivory';
    let isNightMood = false;
    let selectedTileId = null;
    let botTimer = null;

    let camX = 0;
    let camY = 0;
    let camScale = 1;
    let screenShake = 0;
    let flashAlpha = 0;

    const tileAnims = new Map();
    const sparks = [];
    const shockwaves = [];
    const confetti = [];
    const banners = [];
    const bubbles = [];
    const steam = Array.from({ length: 10 }, (_, i) => ({
        x: (Math.random() - 0.5) * 10,
        y: -i * 6,
        phase: Math.random() * Math.PI * 2,
        speed: 18 + Math.random() * 12,
    }));

    const charStates = {
        0: { boingT: 0, cheerT: 0, slumpT: 0, x: 0, y: 0 },
        1: { boingT: 0, cheerT: 0, slumpT: 0, x: 0, y: 0 },
        2: { boingT: 0, cheerT: 0, slumpT: 0, x: 0, y: 0 },
        3: { boingT: 0, cheerT: 0, slumpT: 0, x: 0, y: 0 },
    };

    let hitGhosts = [];
    let hitBoneyard = null;
    let hitCoffee = null;
    let hitChars = [];

    let width = 800;
    let height = 600;
    let dpr = 1;

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = Math.max(320, host.clientWidth);
        height = Math.max(320, host.clientHeight);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
    }
    window.addEventListener('resize', resize);
    resize();

    function roundRectPath(c, x, y, w, h, r) {
        c.beginPath();
        c.roundRect(x, y, w, h, r);
    }

    // =========================================================================
    // 1. Illustrated Warm Planked Wood Backdrop + Corner Leaves + Emerald Table
    // =========================================================================
    function drawArena(now, dt) {
        // Warm planked wood background
        const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
        bgGrad.addColorStop(0, isNightMood ? '#4b2812' : '#7c441e');
        bgGrad.addColorStop(1, isNightMood ? '#2d1609' : '#562c10');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        // Horizontal wood planks
        ctx.strokeStyle = 'rgba(28, 12, 4, 0.35)';
        ctx.lineWidth = 2;
        for (let y = 52; y < height; y += 64) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }

        // Lush illustrated green café leaves in top corners
        const drawLeafCluster = (ox, oy, flipX) => {
            ctx.save();
            ctx.translate(ox, oy);
            ctx.scale(flipX, 1);
            const leaves = [
                [18, 22, -0.3, 38, 16, '#15803d'],
                [52, 8, 0.25, 34, 14, '#16a34a'],
                [6, 56, -0.8, 32, 14, '#22c55e'],
            ];
            for (const [lx, ly, rot, rx, ry, col] of leaves) {
                ctx.save();
                ctx.translate(lx, ly);
                ctx.rotate(rot + Math.sin(now * 0.0018 + lx) * 0.03);
                ctx.fillStyle = col;
                ctx.strokeStyle = '#052e16';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }
            ctx.restore();
        };
        drawLeafCluster(0, 0, 1);
        drawLeafCluster(width, 0, -1);

        // Table geometry matching reference proportions (mobile-safe)
        const isCompact = width < 600;
        const padX = isCompact ? Math.max(50, width * 0.145) : Math.max(94, width * 0.125);
        const padTop = isCompact ? 68 : 76;
        const padBot = isCompact ? 112 : 132;
        const tw = Math.max(180, width - padX * 2);
        const th = Math.max(170, height - padTop - padBot);
        const tx = (width - tw) / 2;
        const ty = padTop;

        // Table drop shadow
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 28;
        ctx.shadowOffsetY = 12;
        ctx.fillStyle = '#5a2d10';
        roundRectPath(ctx, tx - 16, ty - 16, tw + 32, th + 32, 34);
        ctx.fill();
        ctx.restore();

        // Rounded wooden table frame with crisp cartoon outline
        const rimGrad = ctx.createLinearGradient(tx, ty, tx, ty + th);
        rimGrad.addColorStop(0, '#9a5424');
        rimGrad.addColorStop(1, '#683513');
        ctx.fillStyle = rimGrad;
        ctx.strokeStyle = '#241005';
        ctx.lineWidth = 3.5;
        roundRectPath(ctx, tx - 16, ty - 16, tw + 32, th + 32, 34);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 220, 170, 0.25)';
        ctx.lineWidth = 2;
        roundRectPath(ctx, tx - 11, ty - 11, tw + 22, th + 22, 30);
        ctx.stroke();

        // Vibrant Emerald Green Felt Surface
        const feltGrad = ctx.createRadialGradient(width * 0.5, ty + th * 0.45, 20, width * 0.5, ty + th * 0.5, tw * 0.7);
        if (isNightMood) {
            feltGrad.addColorStop(0, '#1e6b38');
            feltGrad.addColorStop(0.7, '#145229');
            feltGrad.addColorStop(1, '#0b381b');
        } else {
            feltGrad.addColorStop(0, '#2a8c36');
            feltGrad.addColorStop(0.7, '#1e7228');
            feltGrad.addColorStop(1, '#12541b');
        }
        ctx.fillStyle = feltGrad;
        ctx.strokeStyle = '#241005';
        ctx.lineWidth = 3;
        roundRectPath(ctx, tx, ty, tw, th, 22);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.lineWidth = 5;
        roundRectPath(ctx, tx + 3, ty + 3, tw - 6, th - 6, 20);
        ctx.stroke();

        hitCoffee = null;
        return { tx, ty, tw, th };
    }

    // =========================================================================
    // 2. Domino Stones (Exact Match to Reference Image 1!)
    // =========================================================================
    function drawDominoStone(c, x, y, angle, leftVal, rightVal, faceUp = true, scale = 1, lift = 0) {
        const skin = SKINS[currentSkin] || SKINS.ivory;
        c.save();
        c.translate(x, y - lift);
        c.rotate(angle);
        c.scale(scale, scale);

        const hw = TILE_L / 2;
        const hh = TILE_W / 2;
        const r = 8;

        // Soft drop shadow
        c.fillStyle = `rgba(0, 0, 0, ${Math.max(0.18, 0.38 - lift * 0.007)})`;
        roundRectPath(c, -hw + 2, -hh + 6 + lift * 0.45, TILE_L, TILE_W, r);
        c.fill();

        // 3D physical thickness lip (tan/brown bottom edge with dark outline)
        c.fillStyle = skin.lip;
        c.strokeStyle = skin.outline;
        c.lineWidth = 2.4;
        roundRectPath(c, -hw, -hh + 5, TILE_L, TILE_W, r);
        c.fill();
        c.stroke();

        // Main cream ivory face
        const faceGrad = c.createLinearGradient(-hw, -hh, hw, hh);
        if (faceUp) {
            faceGrad.addColorStop(0, skin.topA);
            faceGrad.addColorStop(1, skin.topB);
        } else {
            faceGrad.addColorStop(0, '#f5ebd6');
            faceGrad.addColorStop(1, '#e8dac0');
        }
        c.fillStyle = faceGrad;
        c.strokeStyle = skin.outline;
        c.lineWidth = 2.4;
        roundRectPath(c, -hw, -hh, TILE_L, TILE_W, r);
        c.fill();
        c.stroke();

        if (faceUp) {
            // Subtle glossy top-left highlight
            c.strokeStyle = 'rgba(255, 255, 255, 0.7)';
            c.lineWidth = 1.5;
            roundRectPath(c, -hw + 2.5, -hh + 2.5, TILE_L - 5, TILE_W - 5, r - 2);
            c.stroke();

            // Crisp rounded divider bar
            c.strokeStyle = skin.divider;
            c.lineWidth = 2.6;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(0, -hh + 6);
            c.lineTo(0, hh - 6);
            c.stroke();

            // Shiny Golden Brass Center Pin (just like reference image!)
            c.fillStyle = '#fbbf24';
            c.strokeStyle = '#1d140e';
            c.lineWidth = 1.6;
            c.beginPath();
            c.arc(0, 0, 4.0, 0, Math.PI * 2);
            c.fill();
            c.stroke();

            c.fillStyle = '#fef9c3';
            c.beginPath();
            c.arc(-1.1, -1.1, 1.3, 0, Math.PI * 2);
            c.fill();

            // Bold pure black circular pips
            const drawHalf = (val, ox) => {
                const coords = PIP_COORDS[val] || [];
                c.fillStyle = skin.pip;
                for (const [nx, ny] of coords) {
                    const px = ox + 7 + nx * 33;
                    const py = -hh + 7 + ny * 33;
                    c.beginPath();
                    c.arc(px, py, 4.9, 0, Math.PI * 2);
                    c.fill();
                }
            };
            drawHalf(leftVal, -hw);
            drawHalf(rightVal, 0);
        } else {
            // Charcoal patterned back inside ivory frame (matching Reference Image 2!)
            c.fillStyle = '#2d3138';
            c.strokeStyle = '#1d140e';
            c.lineWidth = 1.6;
            roundRectPath(c, -hw + 4.5, -hh + 4.5, TILE_L - 9, TILE_W - 9, 4.5);
            c.fill();
            c.stroke();

            c.strokeStyle = 'rgba(255, 255, 255, 0.08)';
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(-hw + 12, -hh + 7); c.lineTo(hw - 12, hh - 7);
            c.moveTo(hw - 12, -hh + 7); c.lineTo(-hw + 12, hh - 7);
            c.stroke();
        }
        c.restore();
    }

    // =========================================================================
    // 3. Expressive Cartoon Player Badges & Opponent Tile Racks (Reference Image 2)
    // =========================================================================
    const SEAT_STYLES = {
        0: { badge: '#f59e0b', ring: '#fbbf24', hair: '#3b1d0a', shirt: '#7e22ce', hat: 'bow' },
        1: { badge: '#ef4444', ring: '#f87171', hair: '#1e1b18', shirt: '#dc2626', hat: 'wink' },
        2: { badge: '#2563eb', ring: '#60a5fa', hair: '#111827', shirt: '#1d4ed8', hat: 'chechia' },
        3: { badge: '#9333ea', ring: '#c084fc', hair: '#1e1b18', shirt: '#16a34a', hat: 'cap' },
    };

    function drawCartoonAvatar(cx, cy, r, seat, now, isTurn) {
        const st = SEAT_STYLES[seat] || SEAT_STYLES[2];
        ctx.save();
        ctx.translate(cx, cy);

        // Turn glow ring
        if (isTurn) {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(0, 0, r + 4 + Math.sin(now * 0.008) * 2, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Circle portrait background
        ctx.fillStyle = st.badge;
        ctx.strokeStyle = '#1d140e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
        ctx.clip();

        // Shoulders / shirt
        ctx.fillStyle = st.shirt;
        ctx.beginPath();
        ctx.arc(0, r + 4, r * 0.85, Math.PI, 0);
        ctx.fill();

        // Face
        ctx.fillStyle = '#f6c89f';
        ctx.strokeStyle = '#1d140e';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, -1, r * 0.56, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Hair
        ctx.fillStyle = st.hair;
        ctx.beginPath();
        ctx.arc(0, -r * 0.25, r * 0.54, Math.PI, 0);
        ctx.fill();

        // Big expressive cartoon eyes
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-5.5, -2, 4.2, 0, Math.PI * 2);
        ctx.arc(5.5, -2, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(-5, -2, 2.2, 0, Math.PI * 2);
        ctx.arc(6, -2, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Cheerful smile
        ctx.strokeStyle = '#1d140e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 2, 5.5, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();

        // Hat / Chechia / Cap
        if (st.hat === 'chechia') {
            ctx.fillStyle = '#b91c1c';
            roundRectPath(ctx, -10, -r * 0.82, 20, 9, 4);
            ctx.fill();
        } else if (st.hat === 'cap') {
            ctx.fillStyle = '#16a34a';
            ctx.beginPath();
            ctx.arc(0, -r * 0.35, r * 0.52, Math.PI, 0);
            ctx.fill();
            ctx.fillRect(-2, -r * 0.45, 16, 4);
        }
        ctx.restore();
        ctx.restore();
    }

    function drawOpponentRacksAndBadges(table, now, dt) {
        const { tx, ty, tw, th } = table;
        const cur = engine.getCurrentPlayer();
        hitChars = [];

        for (const p of engine.players) {
            const st = charStates[p.seat];
            const isTurn = cur && cur.index === p.index && engine.roundWinner === null;

            let dy = 0;
            if (st.boingT > 0) {
                st.boingT = Math.max(0, st.boingT - dt * 2.2);
                dy = -Math.sin(st.boingT * Math.PI) * 18;
            } else if (st.cheerT > 0) {
                st.cheerT = Math.max(0, st.cheerT - dt * 1.8);
                dy = -Math.abs(Math.sin(st.cheerT * Math.PI * 2)) * 10;
            }

            if (p.seat === 0) {
                // Bottom-Left Player Badge ("أنت") — compact/skip on narrow mobile so hand dock stays unobstructed
                if (width < 560) continue;
                const bx = Math.max(20, tx - 48);
                const by = height - 88 + dy;
                st.x = bx + 85;
                st.y = by + 28;
                ctx.save();
                if (isTurn) {
                    ctx.shadowColor = 'rgba(250, 204, 21, 0.85)';
                    ctx.shadowBlur = 18 + Math.sin(now * 0.008) * 6;
                }
                ctx.fillStyle = '#d97706';
                ctx.strokeStyle = isTurn ? '#fde047' : '#1d140e';
                ctx.lineWidth = isTurn ? 3.4 : 2.6;
                roundRectPath(ctx, bx + 26, by + 6, 118, 46, 14);
                ctx.fill();
                ctx.stroke();
                ctx.shadowColor = 'transparent';
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 14px Cairo, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(p.name, bx + 92, by + 24);
                ctx.fillStyle = '#fef08a';
                ctx.font = 'bold 13px Cairo, sans-serif';
                ctx.fillText(`⭐ ${p.score}`, bx + 92, by + 43);
                ctx.restore();
                drawCartoonAvatar(bx + 28, by + 28, 28, 0, now, isTurn);
                continue;
            }

            const isCompact = width < 600;
            if (p.seat === 2) {
                // Top Opponent + Horizontal Face-down Rack inside wooden tray
                const rackCount = p.hand.length;
                const hStep = isCompact ? 18 : 27;
                const hScale = isCompact ? 0.34 : 0.50;
                const rxStart = isCompact ? (tx + tw / 2 + 12) : (tx + tw / 2 - 14);
                const ry = isCompact ? (ty - 26) : (ty - 42);
                if (rackCount > 0) {
                    const trayW = rackCount * hStep + (isCompact ? 10 : 16);
                    const trayH = isCompact ? 38 : 54;
                    ctx.fillStyle = '#683513';
                    ctx.strokeStyle = '#241005';
                    ctx.lineWidth = 2.4;
                    roundRectPath(ctx, rxStart - (isCompact ? 10 : 16), ry - trayH / 2, trayW, trayH, 8);
                    ctx.fill();
                    ctx.stroke();
                }
                for (let i = 0; i < rackCount; i++) {
                    drawDominoStone(ctx, rxStart + i * hStep, ry, Math.PI / 2, 0, 0, false, hScale);
                }

                const bx = isCompact ? Math.max(8, rxStart - 110) : (rxStart - 146);
                const by = (isCompact ? (ty - 48) : (ty - 66)) + dy;
                st.x = bx + 55;
                st.y = by + 22;
                hitChars.push({ seat: 2, x: bx + 20, y: by + 22, r: 24 });

                ctx.save();
                ctx.fillStyle = '#1d4ed8';
                ctx.strokeStyle = '#1d140e';
                ctx.lineWidth = 2.4;
                roundRectPath(ctx, bx + 18, by + 4, isCompact ? 80 : 102, isCompact ? 36 : 42, 12);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = isCompact ? 'bold 11px Cairo, sans-serif' : 'bold 13px Cairo, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(p.name.slice(0, isCompact ? 8 : 12), bx + (isCompact ? 62 : 82), by + (isCompact ? 18 : 21));
                ctx.fillStyle = '#fde047';
                ctx.fillText(`⭐ ${p.score}`, bx + (isCompact ? 62 : 82), by + (isCompact ? 33 : 38));
                ctx.restore();
                drawCartoonAvatar(bx + 20, by + (isCompact ? 21 : 25), isCompact ? 18 : 25, 2, now, isTurn);
            } else if (p.seat === 1) {
                // Left Opponent + Vertical Wooden Tray on Rim
                const rackCount = p.hand.length;
                const vStep = isCompact ? 17 : 26;
                const vScale = isCompact ? 0.32 : 0.48;
                const rx = tx - (isCompact ? 4 : 8);
                const ryStart = ty + th / 2 - ((rackCount - 1) * vStep) / 2;
                if (rackCount > 0) {
                    const trayH = rackCount * vStep + (isCompact ? 12 : 18);
                    const trayW = isCompact ? 36 : 54;
                    ctx.fillStyle = '#683513';
                    ctx.strokeStyle = '#241005';
                    ctx.lineWidth = 2.4;
                    roundRectPath(ctx, rx - trayW / 2, ryStart - (isCompact ? 12 : 18), trayW, trayH, 8);
                    ctx.fill();
                    ctx.stroke();
                }
                for (let i = 0; i < rackCount; i++) {
                    drawDominoStone(ctx, rx, ryStart + i * vStep, 0, 0, 0, false, vScale);
                }

                const bw = isCompact ? 44 : 54;
                const bx = isCompact ? 4 : Math.max(10, tx - 92);
                const by = (isCompact ? ty + 4 : ty + th / 2 - 22) + dy;
                st.x = bx + bw / 2;
                st.y = by;
                hitChars.push({ seat: 1, x: bx + bw / 2, y: by, r: 24 });

                ctx.save();
                ctx.fillStyle = '#dc2626';
                ctx.strokeStyle = '#1d140e';
                ctx.lineWidth = 2.4;
                roundRectPath(ctx, bx, by + (isCompact ? 16 : 22), bw, isCompact ? 34 : 42, 10);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = isCompact ? 'bold 10px Cairo, sans-serif' : 'bold 11px Cairo, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(p.name.slice(0, isCompact ? 6 : 9), bx + bw / 2, by + (isCompact ? 30 : 37));
                ctx.fillStyle = '#fde047';
                ctx.fillText(`⭐ ${p.score}`, bx + bw / 2, by + (isCompact ? 44 : 54));
                ctx.restore();
                drawCartoonAvatar(bx + bw / 2, by, isCompact ? 17 : 25, 1, now, isTurn);
            } else if (p.seat === 3) {
                // Right Opponent + Vertical Wooden Tray on Rim
                const rackCount = p.hand.length;
                const vStep = isCompact ? 17 : 26;
                const vScale = isCompact ? 0.32 : 0.48;
                const rx = tx + tw + (isCompact ? 4 : 8);
                const ryStart = ty + th / 2 - ((rackCount - 1) * vStep) / 2;
                if (rackCount > 0) {
                    const trayH = rackCount * vStep + (isCompact ? 12 : 18);
                    const trayW = isCompact ? 36 : 54;
                    ctx.fillStyle = '#683513';
                    ctx.strokeStyle = '#241005';
                    ctx.lineWidth = 2.4;
                    roundRectPath(ctx, rx - trayW / 2, ryStart - (isCompact ? 12 : 18), trayW, trayH, 8);
                    ctx.fill();
                    ctx.stroke();
                }
                for (let i = 0; i < rackCount; i++) {
                    drawDominoStone(ctx, rx, ryStart + i * vStep, 0, 0, 0, false, vScale);
                }

                const bw = isCompact ? 44 : 54;
                const bx = isCompact ? (width - bw - 4) : Math.min(width - 66, tx + tw + 38);
                const by = (isCompact ? ty + 4 : ty + th / 2 - 22) + dy;
                st.x = bx + bw / 2;
                st.y = by;
                hitChars.push({ seat: 3, x: bx + bw / 2, y: by, r: 24 });

                ctx.save();
                ctx.fillStyle = '#7e22ce';
                ctx.strokeStyle = '#1d140e';
                ctx.lineWidth = 2.4;
                roundRectPath(ctx, bx, by + (isCompact ? 16 : 22), bw, isCompact ? 34 : 42, 10);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = isCompact ? 'bold 10px Cairo, sans-serif' : 'bold 11px Cairo, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(p.name.slice(0, isCompact ? 6 : 9), bx + bw / 2, by + (isCompact ? 30 : 37));
                ctx.fillStyle = '#fde047';
                ctx.fillText(`⭐ ${p.score}`, bx + bw / 2, by + (isCompact ? 44 : 54));
                ctx.restore();
                drawCartoonAvatar(bx + bw / 2, by, isCompact ? 17 : 25, 3, now, isTurn);
            }
        }
    }

    function drawBoneyard() {
        // Boneyard count is shown inside the bottom-right "البنك" pill in domino3d.html
        hitBoneyard = null;
    }

    // =========================================================================
    // 4. Camera Fit, FX & Game Flow
    // =========================================================================
    const lerp = (a, b, t) => a + (b - a) * t;

    function updateCameraFit(table) {
        const playW = Math.max(130, table.tw - 32);
        const playH = Math.max(110, table.th - 46);

        if (engine.chain.length === 0) {
            camX = lerp(camX, 0, 0.15);
            camY = lerp(camY, 0, 0.15);
            camScale = lerp(camScale, Math.min(1.05, playW / 660), 0.15);
            return;
        }

        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const pt of [...engine.chain, ...engine.getEndMarkers()]) {
            if (pt.x < minX) minX = pt.x;
            if (pt.x > maxX) maxX = pt.x;
            if (pt.y < minY) minY = pt.y;
            if (pt.y > maxY) maxY = pt.y;
        }
        const spanX = Math.max(220, maxX - minX + 180);
        const spanY = Math.max(130, maxY - minY + 140);
        const targetScale = Math.max(0.18, Math.min(1.08, Math.min(playW / spanX, playH / spanY)));

        camX = lerp(camX, (minX + maxX) / 2, 0.15);
        camY = lerp(camY, (minY + maxY) / 2, 0.15);
        camScale = lerp(camScale, targetScale, 0.15);
    }

    function spawnSlamFX(wx, wy, isDouble) {
        const color = isDouble ? '#fbbf24' : '#fef08a';
        shockwaves.push({ x: wx, y: wy, t: 0, dur: 0.45, color });
        if (isDouble) flashAlpha = 0.16;
        const n = isDouble ? 16 : 8;
        for (let i = 0; i < n; i++) {
            const ang = (i / n) * Math.PI * 2 + Math.random() * 0.4;
            const spd = 65 + Math.random() * 115;
            sparks.push({ x: wx, y: wy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, t: 0, dur: 0.46, color });
        }
    }

    function spawnConfettiBurst() {
        const cols = ['#fbbf24', '#10b981', '#f43f5e', '#38bdf8', '#a855f7'];
        for (let i = 0; i < 65; i++) {
            confetti.push({
                x: width * 0.5 + (Math.random() - 0.5) * 160,
                y: height * 0.45,
                vx: (Math.random() - 0.5) * 520,
                vy: -180 - Math.random() * 340,
                rot: Math.random() * Math.PI * 2,
                vr: (Math.random() - 0.5) * 10,
                color: cols[i % cols.length],
                w: 7 + Math.random() * 5,
                h: 4 + Math.random() * 4,
                t: 0,
                dur: 2.2,
            });
        }
    }

    function spawnBanner(text, color = '#fbbf24') { banners.push({ text, color, t: 0, dur: 1.4 }); }
    function spawnSpeechBubble(seat, text, bgColor = '#1e293b') { bubbles.push({ seat, text, bgColor, t: 0, dur: 2.3 }); }

    const BANTER = {
        slam: ['طرااااخ! 💥', 'ضربة معلم! 🎯', 'سخّنت الطاولة! 🔥'],
        pass: ['دقّ دقّ... ما كاش! 😂', 'راحت عليك! ✊', 'السوق ناشف! 😅'],
        draw: ['زيد اسحب! ✋', 'يحوس على الحجر! 🔍'],
    };
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    const handTrayEl = document.getElementById('domHandTray');
    const turnBadgeEl = document.getElementById('domTurnBadge');
    const toastEl = document.getElementById('domToast');
    const drawBtn = document.getElementById('domDrawBtn');
    const passBtn = document.getElementById('domPassBtn');
    const boneyardBadge = document.getElementById('domBoneyardCount');

    let toastTimeout = null;
    function showToast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => toastEl.classList.remove('show'), 2300);
    }

    function createTileSvgHtml(a, b) {
        const skin = SKINS[currentSkin] || SKINS.ivory;
        const pip = (val) => (PIP_COORDS[val] || [])
            .map(([x, y]) => `<circle cx="${12 + x * 46}" cy="${8 + y * 44}" r="5.2" fill="${skin.pip}"/>`)
            .join('');
        return `
            <svg viewBox="0 0 70 136" class="dom-tile-svg" aria-hidden="true">
                <defs>
                    <linearGradient id="g-${currentSkin}" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stop-color="${skin.topA}"/>
                        <stop offset="100%" stop-color="${skin.topB}"/>
                    </linearGradient>
                </defs>
                <rect x="2" y="5" width="66" height="129" rx="10" fill="${skin.lip}" stroke="${skin.outline}" stroke-width="2.5"/>
                <rect x="2" y="2" width="66" height="128" rx="10" fill="url(#g-${currentSkin})" stroke="${skin.outline}" stroke-width="2.5"/>
                <g transform="translate(0, 2)">${pip(a)}</g>
                <rect x="9" y="64" width="52" height="3.2" rx="1.6" fill="${skin.divider}"/>
                <circle cx="35" cy="65.5" r="4.2" fill="#fbbf24" stroke="#1d140e" stroke-width="1.6"/>
                <g transform="translate(0, 68)">${pip(b)}</g>
            </svg>
        `;
    }

    function renderHandTray() {
        if (!handTrayEl) return;
        const cur = engine.getCurrentPlayer();
        const isHumanTurn = cur && !cur.isBot && engine.roundWinner === null;
        const viewPlayer = engine.mode === 'local2' ? cur : engine.players[0];
        if (!viewPlayer) return;

        const validMoves = isHumanTurn ? engine.getValidMoves(viewPlayer.index) : [];
        const playableIds = new Set(validMoves.map((m) => m.tile.id));

        handTrayEl.innerHTML = viewPlayer.hand
            .map((t) => {
                const pers = getTilePersonality(t.a, t.b);
                const playable = isHumanTurn && playableIds.has(t.id);
                const selected = selectedTileId === t.id;
                return `
                    <button type="button"
                        class="dom-hand-tile ${playable ? 'playable' : ''} ${selected ? 'selected' : ''}"
                        data-tile-id="${t.id}"
                        title="${pers.name} (${t.a}|${t.b})"
                        ${isHumanTurn && !playable ? 'disabled' : ''}>
                        ${createTileSvgHtml(t.a, t.b)}
                    </button>
                `;
            })
            .join('');

        handTrayEl.querySelectorAll('.dom-hand-tile.playable').forEach((btn) => {
            btn.addEventListener('click', () => onHumanTileClick(Number(btn.dataset.tileId)));
        });

        if (boneyardBadge) boneyardBadge.textContent = String(engine.boneyard.length);
        const stuck = isHumanTurn && validMoves.length === 0;
        if (drawBtn) {
            if (stuck && engine.boneyard.length === 0) {
                drawBtn.style.display = 'none';
            } else {
                drawBtn.style.display = 'inline-flex';
                drawBtn.disabled = !(stuck && engine.boneyard.length > 0);
                drawBtn.classList.toggle('pulse-hint', !drawBtn.disabled);
            }
        }
        if (passBtn) {
            passBtn.style.display = (stuck && engine.boneyard.length === 0) ? 'inline-flex' : 'none';
            passBtn.disabled = !(stuck && engine.boneyard.length === 0);
            passBtn.classList.toggle('pulse-hint', !passBtn.disabled);
        }
    }

    function updateAllUI(newTileId = null) {
        if (newTileId !== null) {
            const placed = engine.chain.find((t) => t.id === newTileId);
            if (placed) {
                tileAnims.set(newTileId, { x: placed.x, y: placed.y + 125, angle: placed.angle, scale: 1.38, lift: 32, slamming: true });
            }
        }
        renderHandTray();

        const cur = engine.getCurrentPlayer();
        if (cur && engine.roundWinner === null) {
            const cueKey = `${engine.roundNumber}_${cur.index}_${engine.chain.length}`;
            if (cueKey !== lastTurnCueKey) {
                lastTurnCueKey = cueKey;
                sfx.playTurnCue(!cur.isBot);
            }
        }
        if (turnBadgeEl && cur) {
            if (engine.roundWinner !== null) {
                turnBadgeEl.textContent = `انتهت الجولة ${engine.roundNumber}`;
            } else {
                const targetTxt = engine.targetScore > 0 ? `هدف اللعبة: ${engine.targetScore} ن` : 'جولة سريعة';
                turnBadgeEl.textContent = `${targetTxt} · دور: ${cur.name}`;
            }
        }
    }

    function onHumanTileClick(tileId) {
        const cur = engine.getCurrentPlayer();
        if (!cur || cur.isBot || engine.roundWinner !== null) return;
        const tile = cur.hand.find((t) => t.id === tileId);
        if (!tile) return;

        const validSides = engine.getValidSides(tile);
        if (validSides.length === 0) return;

        if (validSides.length === 1) {
            selectedTileId = null;
            executePlay(cur.index, tileId, validSides[0]);
        } else {
            selectedTileId = selectedTileId === tileId ? null : tileId;
            renderHandTray();
            if (selectedTileId !== null) {
                showToast('✨ اضغط على المربع الأخضر المضيء (يسار أو يمين)!');
            }
        }
    }

    function executePlay(playerIndex, tileId, side) {
        if (DOMINO_ONLINE_CFG) {
            const p = engine.players[playerIndex];
            const tileIdx = p ? p.hand.findIndex((t) => t.id === tileId) : -1;
            if (tileIdx >= 0) sendOnlineDominoAction('play', { tile_index: tileIdx, side });
            return;
        }
        const player = engine.players[playerIndex];
        const res = engine.playTile(playerIndex, tileId, side);
        if (!res) return;
        selectedTileId = null;
        updateAllUI(tileId);
        const isDbl = res.placed && res.placed.isDouble;
        sfx.playSlam(isDbl, res.placed && res.placed.pips >= 10);

        if (player && charStates[player.seat]) charStates[player.seat].cheerT = 1.0;
        if (isDbl) {
            const pers = getTilePersonality(res.placed.a, res.placed.b);
            spawnBanner(`${pers.icon} ${pers.name}!`, '#fbbf24');
            spawnSpeechBubble(player.seat, `${pers.icon} ${pers.name}!`, '#92400e');
        } else if (res.placed && res.placed.pips >= 10) {
            spawnSpeechBubble(player.seat, pick(BANTER.slam), '#1e293b');
        }

        if (res.roundEnded) handleRoundEnd(res);
        else scheduleBotIfNeeded();
    }

    function handleRoundEnd(res) {
        clearTimeout(botTimer);
        const winner = engine.players[res.roundWinner];
        roundRevealTimer = 1.35;
        roundRevealBanner = res.blocked
            ? (DOM_LANG === 'fr' ? '🔒 Jeu bloqué ! Calcul des points...' : (DOM_LANG === 'en' ? '🔒 Game Blocked! Counting pips...' : '🔒 قُفل اللعب! جاري كشف الأحجار وحساب النقاط...'))
            : (DOM_LANG === 'fr' ? '✨ Manche terminée ! Révélation...' : (DOM_LANG === 'en' ? '✨ Round Over! Revealing hands...' : '✨ انتهت الجولة! جاري كشف الأحجار...'));

        sfx.playSuspense();
        spawnBanner(res.blocked ? DOM_T.blocked : `${DOM_T.win} ${winner.name}!`, '#fbbf24');

        const overlay = document.getElementById('domRoundOverlay');
        const titleEl = document.getElementById('domRoundTitle');
        const descEl = document.getElementById('domRoundDesc');
        const breakdownEl = document.getElementById('domRoundBreakdown');
        const nextBtn = document.getElementById('domNextRoundBtn');

        if (titleEl) {
            titleEl.textContent = res.matchWinner !== null
                ? `${DOM_T.matchChamp} ${winner.name}!`
                : `${DOM_T.roundWin} ${winner.name}!`;
        }
        if (descEl) {
            const reason = res.blocked
                ? (DOM_LANG === 'fr' ? '🔒 Jeu bloqué (moins de points en main)' : (DOM_LANG === 'en' ? '🔒 Blocked game (lowest hand pips)' : '🔒 قُفل اللعب (أقل مجموع نقاط في اليد)'))
                : (DOM_LANG === 'fr' ? '✨ A posé tous ses dominos' : (DOM_LANG === 'en' ? '✨ Played all tiles first' : '✨ أنهى جميع أحجاره أولاً'));
            descEl.textContent = `${reason} — +${res.gainedPoints} (${winner.score})`;
        }

        if (breakdownEl) {
            breakdownEl.innerHTML = '';
            const sortedPlayers = [...engine.players].sort((a, b) => (a.index === res.roundWinner ? -1 : (b.index === res.roundWinner ? 1 : 0)));
            for (const p of sortedPlayers) {
                const handPips = p.hand.reduce((sum, t) => sum + (t.a + t.b), 0);
                const row = document.createElement('div');
                row.className = `dom-res-row${p.index === res.roundWinner ? ' winner' : ''}`;
                const left = document.createElement('div');
                left.innerHTML = `<div class="dom-res-name">${p.index === res.roundWinner ? '🏆 ' : ''}${p.name}</div><div class="dom-res-pts">${handPips} ${DOM_LANG === 'fr' ? 'pts en main' : (DOM_LANG === 'en' ? 'hand pips' : 'نقطة باليد')} · ⭐ ${p.score}</div>`;
                const tilesDiv = document.createElement('div');
                tilesDiv.className = 'dom-res-tiles';
                if (p.hand.length === 0) {
                    tilesDiv.innerHTML = `<span class="dom-res-pts">✨ 0</span>`;
                } else {
                    for (const t of p.hand) {
                        const chip = document.createElement('span');
                        chip.className = 'dom-mini-res-tile';
                        chip.textContent = `${t.a} | ${t.b}`;
                        tilesDiv.appendChild(chip);
                    }
                }
                row.appendChild(left);
                row.appendChild(tilesDiv);
                breakdownEl.appendChild(row);
            }
        }

        if (nextBtn) nextBtn.style.display = res.matchWinner !== null ? 'none' : 'inline-flex';
        setTimeout(() => {
            sfx.playVictory();
            spawnConfettiBurst();
            overlay?.classList.add('show');
        }, 1350);
    }

    function scheduleBotIfNeeded() {
        clearTimeout(botTimer);
        if (engine.roundWinner !== null || engine.matchWinner !== null) return;
        const cur = engine.getCurrentPlayer();
        if (!cur || !cur.isBot) return;

        botTimer = setTimeout(() => {
            if (engine.roundWinner !== null) return;
            const move = engine.chooseBotMove(cur.index);
            if (move) {
                executePlay(cur.index, move.tileId, move.side);
            } else if (engine.boneyard.length > 0) {
                engine.drawFromBoneyard(cur.index);
                sfx.playDraw();
                spawnSpeechBubble(cur.seat, pick(BANTER.draw), '#1e293b');
                updateAllUI();
                scheduleBotIfNeeded();
            } else {
                const passRes = engine.passTurn(cur.index);
                sfx.playKnock();
                spawnSpeechBubble(cur.seat, pick(BANTER.pass), '#7f1d1d');
                updateAllUI();
                if (passRes && passRes.roundEnded) handleRoundEnd(passRes);
                else scheduleBotIfNeeded();
            }
        }, 440);
    }

    canvas.addEventListener('pointerdown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;

        for (const gh of hitGhosts) {
            if (Math.hypot(px - gh.sx, py - gh.sy) <= gh.r) {
                const cur = engine.getCurrentPlayer();
                if (cur && !cur.isBot && selectedTileId !== null) {
                    executePlay(cur.index, selectedTileId, gh.side);
                    return;
                }
            }
        }
        if (hitBoneyard && Math.hypot(px - hitBoneyard.x, py - hitBoneyard.y) <= hitBoneyard.r) {
            triggerHumanDraw();
            return;
        }
        for (const ch of hitChars) {
            if (Math.hypot(px - ch.x, py - ch.y) <= ch.r) {
                charStates[ch.seat].boingT = 1.0;
                sfx.playBoing();
                spawnSpeechBubble(ch.seat, 'آي! ركّز في اللعب! 😂', '#7c2d12');
                return;
            }
        }
        if (hitCoffee && Math.hypot(px - hitCoffee.x, py - hitCoffee.y) <= hitCoffee.r) {
            sfx.playCupClink();
            showToast('☕ بصحتك القهوة في مقهى CoffeDZ!');
        }
    });

    const DOM_LANG = (document.querySelector('.dom-shell')?.dataset.lang || 'ar').slice(0, 2);
    const DOM_T = {
        ar: { win: '🏆 فاز', blocked: '🔒 قُفل اللعب!', matchChamp: '🏆 بطل المقهى:', roundWin: '🎉 فاز بالجولة' },
        fr: { win: '🏆 Victoire', blocked: '🔒 Jeu bloqué !', matchChamp: '🏆 Champion :', roundWin: '🎉 Manche gagnée par' },
        en: { win: '🏆 Winner', blocked: '🔒 Blocked!', matchChamp: '🏆 Champion:', roundWin: '🎉 Round won by' },
    }[DOM_LANG] || {};
    const DOMINO_ONLINE_CFG = window.DOMINO_ROOM_CONFIG || null;

    function applyOnlineDominoState(srv) {
        if (!srv || !Array.isArray(srv.players)) return;
        const myIdx = Math.max(0, srv.your_index || 0);
        const n = srv.players.length;
        const seatMap = n === 2 ? [0, 2] : (n === 3 ? [0, 1, 3] : [0, 1, 2, 3]);

        engine.targetScore = srv.target_score ?? 100;
        engine.roundNumber = srv.round || 1;
        engine.board = (srv.board || []).map((pair, idx) => ({
            id: `srv_${idx}_${pair[0]}_${pair[1]}`,
            a: pair[0],
            b: pair[1],
            pips: pair[0] + pair[1],
            isDouble: pair[0] === pair[1],
        }));
        engine.leftEnd = srv.left_end;
        engine.rightEnd = srv.right_end;
        engine.boneyard = new Array(srv.boneyard_count || 0).fill(null).map((_, i) => ({ id: `by_${i}`, a: 0, b: 0 }));

        engine.players = [];
        for (let offset = 0; offset < n; offset++) {
            const srvIdx = (myIdx + offset) % n;
            const sp = srv.players[srvIdx];
            const hand = Array.isArray(sp.hand)
                ? sp.hand.map((pair, ti) => ({ id: `h_${srvIdx}_${ti}_${pair[0]}_${pair[1]}`, a: pair[0], b: pair[1], pips: pair[0] + pair[1], isDouble: pair[0] === pair[1] }))
                : new Array(sp.hand_count || 0).fill(null).map((_, ti) => ({ id: `b_${srvIdx}_${ti}`, a: 0, b: 0, pips: 0, isDouble: false }));
            engine.players.push({
                index: offset,
                srvIndex: srvIdx,
                seat: seatMap[offset % seatMap.length],
                name: sp.name,
                isBot: offset !== 0,
                hand,
                score: sp.score || 0,
            });
        }

        const toLocal = (srvIdx) => (srvIdx - myIdx + n) % n;
        engine.currentTurnIndex = toLocal(srv.current_turn || 0);
        engine.roundWinner = srv.winner_index !== null && srv.winner_index !== undefined ? toLocal(srv.winner_index) : null;
        engine.matchWinner = srv.phase === 'match_over' ? engine.roundWinner : null;

        selectedTileId = null;
        updateAllUI();

        if (srv.phase === 'round_over' || srv.phase === 'match_over') {
            const w = engine.players[engine.roundWinner];
            if (w) {
                handleRoundEnd({
                    roundEnded: true,
                    roundWinner: engine.roundWinner,
                    matchWinner: engine.matchWinner,
                    blocked: false,
                    pointsEarned: 0,
                });
            }
        } else {
            document.getElementById('domRoundOverlay')?.classList.remove('show');
        }
    }

    async function sendOnlineDominoAction(action, payload = {}) {
        if (!DOMINO_ONLINE_CFG) return;
        try {
            const res = await fetch(DOMINO_ONLINE_CFG.actionUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': DOMINO_ONLINE_CFG.csrfToken,
                },
                body: JSON.stringify({ action, ...payload }),
            });
            const data = await res.json();
            if (data.status === 'ok' && data.state) {
                sfx.playSlam(false, false);
                applyOnlineDominoState(data.state);
            }
        } catch (_) {}
    }

    function triggerHumanDraw() {
        if (DOMINO_ONLINE_CFG) {
            sendOnlineDominoAction('draw');
            return;
        }
        const cur = engine.getCurrentPlayer();
        if (!cur || cur.isBot || engine.roundWinner !== null) return;
        if (engine.getValidMoves(cur.index).length > 0 || engine.boneyard.length === 0) return;
        engine.drawFromBoneyard(cur.index);
        sfx.playDraw();
        updateAllUI();
    }

    function triggerHumanPass() {
        if (DOMINO_ONLINE_CFG) {
            sendOnlineDominoAction('pass');
            return;
        }
        const cur = engine.getCurrentPlayer();
        if (!cur || cur.isBot || engine.roundWinner !== null) return;
        const res = engine.passTurn(cur.index);
        if (!res) return;
        sfx.playKnock();
        spawnSpeechBubble(0, 'دقّ دقّ... ما كاش! ✊😂', '#7f1d1d');
        updateAllUI();
        if (res.roundEnded) handleRoundEnd(res);
        else scheduleBotIfNeeded();
    }

    drawBtn?.addEventListener('click', triggerHumanDraw);
    passBtn?.addEventListener('click', triggerHumanPass);

    window.sendDominoTaunt = function (text) {
        sfx.playBoing();
        spawnSpeechBubble(0, text, '#0f766e');
    };

    window.startDomino3DMatch = function ({ mode = 'vs1bot', aiLevel = 'medium', targetScore = 100 } = {}) {
        clearTimeout(botTimer);
        selectedTileId = null;
        tileAnims.clear();
        document.getElementById('domSetupOverlay')?.classList.remove('show');
        document.getElementById('domRoundOverlay')?.classList.remove('show');
        engine.startNewMatch({ mode, aiLevel, targetScore });
        updateAllUI();
        const cur = engine.getCurrentPlayer();
        showToast(`🎲 بدأت الجولة! البداية عند ${cur.name}`);
        scheduleBotIfNeeded();
    };

    window.nextDomino3DRound = function () {
        if (DOMINO_ONLINE_CFG) {
            sendOnlineDominoAction('new_round');
            return;
        }
        document.getElementById('domRoundOverlay')?.classList.remove('show');
        engine.roundNumber += 1;
        const nextStarter = engine.roundWinner !== null ? engine.roundWinner : 0;
        engine.startRound(nextStarter);
        selectedTileId = null;
        tileAnims.clear();
        updateAllUI();
        showToast(`🔥 الجولة ${engine.roundNumber} — بالتوفيق!`);
        scheduleBotIfNeeded();
    };

    window.toggleDomino3DMute = () => sfx.setMuted(!sfx.muted);
    window.toggleDomino3DTheme = () => {
        const idx = (SKIN_ORDER.indexOf(currentSkin) + 1) % SKIN_ORDER.length;
        currentSkin = SKIN_ORDER[idx];
        renderHandTray();
        showToast(`🎨 تصميم الأحجار: ${SKINS[currentSkin].name}`);
        return currentSkin;
    };
    window.toggleDomino3DMood = () => { isNightMood = !isNightMood; return !isNightMood; };

    if (DOMINO_ONLINE_CFG && DOMINO_ONLINE_CFG.initialState) {
        applyOnlineDominoState(DOMINO_ONLINE_CFG.initialState);
        const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
        try {
            const ws = new WebSocket(`${proto}//${location.host}${DOMINO_ONLINE_CFG.wsPath}`);
            ws.onmessage = (ev) => {
                try {
                    const msg = JSON.parse(ev.data);
                    if (msg.type === 'table_update' && msg.state) applyOnlineDominoState(msg.state);
                } catch (_) {}
            };
        } catch (_) {}
        setInterval(async () => {
            try {
                const r = await fetch(DOMINO_ONLINE_CFG.stateUrl);
                const d = await r.json();
                if (d.status === 'ok' && d.state) applyOnlineDominoState(d.state);
            } catch (_) {}
        }, 3500);
    } else {
        engine.startNewMatch({ mode: 'vs1bot', aiLevel: 'medium', targetScore: 100 });
        updateAllUI();
    }

    let lastTime = performance.now();
    function frame(now) {
        requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        ctx.save();
        ctx.scale(dpr, dpr);

        if (roundRevealTimer > 0) roundRevealTimer = Math.max(0, roundRevealTimer - dt);

        if (screenShake > 0.2) {
            ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
            screenShake *= 0.84;
        }

        const table = drawArena(now, dt);
        drawOpponentRacksAndBadges(table, now, dt);
        drawBoneyard(table);
        updateCameraFit(table);

        // Prominent visual Turn Indicator Pill at top-center of felt
        const activeP = engine.getCurrentPlayer();
        if (activeP && engine.roundWinner === null) {
            const isHumanTurn = !activeP.isBot;
            const turnLabel = isHumanTurn
                ? (DOM_LANG === 'fr' ? `🎯 À votre tour (${activeP.name}) !` : (DOM_LANG === 'en' ? `🎯 Your Turn (${activeP.name})!` : `🎯 دورك الآن (${activeP.name})!`))
                : (DOM_LANG === 'fr' ? `⏳ Tour de ${activeP.name}...` : (DOM_LANG === 'en' ? `⏳ ${activeP.name}'s turn...` : `⏳ دور ${activeP.name} الآن...`));
            ctx.save();
            ctx.font = '800 13px Cairo, sans-serif';
            const pw = Math.max(150, ctx.measureText(turnLabel).width + 28);
            const px = table.tx + table.tw / 2 - pw / 2;
            const py = table.ty + 10;
            roundRectPath(ctx, px, py, pw, 28, 14);
            ctx.fillStyle = isHumanTurn ? 'rgba(21, 128, 61, 0.92)' : 'rgba(15, 23, 42, 0.85)';
            ctx.fill();
            ctx.strokeStyle = isHumanTurn ? '#fde047' : 'rgba(255,255,255,0.22)';
            ctx.lineWidth = isHumanTurn ? 2 : 1.2;
            ctx.stroke();
            ctx.fillStyle = isHumanTurn ? '#fef08a' : '#e2e8f0';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(turnLabel, table.tx + table.tw / 2, py + 14);
            ctx.restore();
        }

        // Dramatic pre-reveal spotlight when round ends (blocked or normal)
        if (roundRevealTimer > 0) {
            ctx.save();
            ctx.fillStyle = 'rgba(6, 10, 18, 0.56)';
            ctx.fillRect(0, 0, width, height);
            const spot = ctx.createRadialGradient(width / 2, height / 2, 12, width / 2, height / 2, 230);
            spot.addColorStop(0, 'rgba(251, 191, 36, 0.35)');
            spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = spot;
            ctx.beginPath();
            ctx.arc(width / 2, height / 2, 230, 0, Math.PI * 2);
            ctx.fill();

            ctx.font = '900 16px Cairo, sans-serif';
            const bw = Math.max(260, ctx.measureText(roundRevealBanner).width + 36);
            roundRectPath(ctx, width / 2 - bw / 2, height / 2 - 24, bw, 48, 24);
            ctx.fillStyle = 'rgba(180, 83, 9, 0.95)';
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.2;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(roundRevealBanner, width / 2, height / 2);
            ctx.restore();
        }

        const originX = table.tx + table.tw / 2;
        const originY = table.ty + table.th / 2 + 10;

        ctx.save();
        roundRectPath(ctx, table.tx + 4, table.ty + 4, table.tw - 8, table.th - 8, 16);
        ctx.clip();
        ctx.translate(originX, originY);
        ctx.scale(camScale, camScale);
        ctx.translate(-camX, -camY);

        for (const t of engine.chain) {
            let anim = tileAnims.get(t.id);
            if (!anim) {
                anim = { x: t.x, y: t.y, angle: t.angle, scale: 1, lift: 0, slamming: false };
                tileAnims.set(t.id, anim);
            } else {
                anim.x = lerp(anim.x, t.x, 0.26);
                anim.y = lerp(anim.y, t.y, 0.26);
                anim.angle = t.angle;
                anim.scale = lerp(anim.scale, 1, 0.24);
                anim.lift = lerp(anim.lift, 0, 0.24);
                if (anim.slamming && anim.lift < 1.5) {
                    anim.slamming = false;
                    spawnSlamFX(t.x, t.y, t.isDouble);
                    screenShake = t.isDouble ? 10 : 4.5;
                }
            }
            drawDominoStone(ctx, anim.x, anim.y, anim.angle, t.leftVal, t.rightVal, true, anim.scale, anim.lift);
        }

        hitGhosts = [];
        const cur = engine.getCurrentPlayer();
        if (cur && !cur.isBot && engine.roundWinner === null && selectedTileId !== null) {
            const tile = cur.hand.find((t) => t.id === selectedTileId);
            if (tile) {
                const validSides = engine.getValidSides(tile);
                const pulse = 0.5 + 0.35 * Math.sin(now * 0.009);
                for (const m of engine.getEndMarkers()) {
                    if (!validSides.includes(m.side)) continue;
                    ctx.save();
                    ctx.translate(m.x, m.y);
                    ctx.rotate(m.angle || 0);
                    ctx.fillStyle = `rgba(16, 185, 129, ${(0.28 + pulse * 0.28).toFixed(2)})`;
                    ctx.strokeStyle = '#34d399';
                    ctx.lineWidth = 3;
                    roundRectPath(ctx, -TILE_L / 2, -TILE_W / 2, TILE_L, TILE_W, 8);
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();

                    const sx = originX + (m.x - camX) * camScale;
                    const sy = originY + (m.y - camY) * camScale;
                    hitGhosts.push({ side: m.side, sx, sy, r: 48 * camScale });
                }
            }
        }

        for (let i = shockwaves.length - 1; i >= 0; i--) {
            const sw = shockwaves[i];
            sw.t += dt / sw.dur;
            if (sw.t >= 1) shockwaves.splice(i, 1);
            else {
                ctx.strokeStyle = sw.color;
                ctx.globalAlpha = 1 - sw.t;
                ctx.lineWidth = 3.2;
                ctx.beginPath();
                ctx.arc(sw.x, sw.y, 18 + sw.t * 64, 0, Math.PI * 2);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
            const sp = sparks[i];
            sp.t += dt / sp.dur;
            if (sp.t >= 1) sparks.splice(i, 1);
            else {
                sp.x += sp.vx * dt;
                sp.y += sp.vy * dt;
                ctx.fillStyle = sp.color;
                ctx.globalAlpha = 1 - sp.t;
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, 3.8, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
            }
        }
        ctx.restore();

        if (flashAlpha > 0.005) {
            ctx.fillStyle = `rgba(254, 240, 138, ${flashAlpha.toFixed(3)})`;
            ctx.fillRect(0, 0, width, height);
            flashAlpha *= 0.85;
        }

        for (let i = confetti.length - 1; i >= 0; i--) {
            const cf = confetti[i];
            cf.t += dt / cf.dur;
            if (cf.t >= 1) { confetti.splice(i, 1); continue; }
            cf.vy += 420 * dt;
            cf.x += cf.vx * dt;
            cf.y += cf.vy * dt;
            cf.rot += cf.vr * dt;
            ctx.save();
            ctx.translate(cf.x, cf.y);
            ctx.rotate(cf.rot);
            ctx.globalAlpha = 1 - cf.t;
            ctx.fillStyle = cf.color;
            ctx.fillRect(-cf.w / 2, -cf.h / 2, cf.w, cf.h);
            ctx.restore();
        }

        for (let i = banners.length - 1; i >= 0; i--) {
            const bn = banners[i];
            bn.t += dt / bn.dur;
            if (bn.t >= 1) { banners.splice(i, 1); continue; }
            const sc = bn.t < 0.2 ? 0.6 + (bn.t / 0.2) * 0.5 : 1.1;
            ctx.save();
            ctx.translate(width * 0.5, height * 0.26 - bn.t * 28);
            ctx.scale(sc, sc);
            ctx.globalAlpha = bn.t > 0.7 ? (1 - bn.t) / 0.3 : 1;
            ctx.font = 'bold 28px Cairo, sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#090d16';
            ctx.lineWidth = 6;
            ctx.strokeText(bn.text, 0, 0);
            ctx.fillStyle = bn.color;
            ctx.fillText(bn.text, 0, 0);
            ctx.restore();
        }

        for (let i = bubbles.length - 1; i >= 0; i--) {
            const b = bubbles[i];
            b.t += dt / b.dur;
            if (b.t >= 1) { bubbles.splice(i, 1); continue; }
            const target = charStates[b.seat];
            const bx = Math.max(95, Math.min(width - 95, target ? target.x : originX));
            const by = Math.max(85, (target ? target.y : height - 150) - 36 - b.t * 22);

            ctx.save();
            ctx.globalAlpha = b.t > 0.72 ? (1 - b.t) / 0.28 : 1;
            ctx.font = 'bold 13px Cairo, sans-serif';
            const twText = Math.min(240, ctx.measureText(b.text).width + 28);
            ctx.fillStyle = b.bgColor;
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            roundRectPath(ctx, bx - twText / 2, by - 16, twText, 32, 16);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(b.text, bx, by);
            ctx.restore();
        }

        ctx.restore();
    }
    requestAnimationFrame(frame);
})();
