/**
 * CoffeDZ Five-Card Draw Poker 2D — 32-Card French Deck (7, 8, 9, 10, V, D, R, A)
 * - Crisp SVG-backed vector playing cards (no ugly system-font suit fallback!)
 * - Auto-measured pills & banners so text never overflows edges
 * - Clean 5-player layout (You + 4 AI: ماجد, كريم, سارة, خالد)
 */
(function () {
    const host = document.getElementById('poker2dHost');

    // =========================================================================
    // 1. 32-Card French Deck & Hand Evaluator (7, 8, 9, 10, V, D, R, A)
    // =========================================================================
    const SUITS = [
        { sym: '♠', color: '#1e293b', name: 'spade' },
        { sym: '♥', color: '#dc2626', name: 'heart' },
        { sym: '♦', color: '#dc2626', name: 'diamond' },
        { sym: '♣', color: '#1e293b', name: 'club' },
    ];
    const RANKS = ['7', '8', '9', '10', 'V', 'D', 'R', 'A'];
    const RANK_VAL = { '7': 7, '8': 8, '9': 9, '10': 10, 'V': 11, 'D': 12, 'R': 13, 'A': 14 };

    function evaluateFiveCardHand(cards) {
        const vals = cards.map((c) => RANK_VAL[c.rank]).sort((a, b) => b - a);
        const suitNames = cards.map((c) => c.suit.name || c.suit);
        const isFlush = suitNames.every((s) => s === suitNames[0]);

        const counts = new Map();
        for (const v of vals) counts.set(v, (counts.get(v) || 0) + 1);
        const groups = Array.from(counts.entries()).sort((a, b) => (b[1] - a[1]) || (b[0] - a[0]));

        let isStraight = false;
        let straightHigh = 0;
        const unique = Array.from(new Set(vals)).sort((a, b) => b - a);
        if (unique.length === 5) {
            if (unique[0] - unique[4] === 4) {
                isStraight = true;
                straightHigh = unique[0];
            } else if (unique[0] === 14 && unique[1] === 10 && unique[2] === 9 && unique[3] === 8 && unique[4] === 7) {
                isStraight = true;
                straightHigh = 10;
            }
        }

        if (isFlush && isStraight && straightHigh === 14) {
            return { category: 9, nameEn: 'Royal Flush', nameAr: 'رويال فلاش', kickers: [14] };
        }
        if (isFlush && isStraight) {
            return { category: 8, nameEn: 'Straight Flush', nameAr: 'ستريت فلاش', kickers: [straightHigh] };
        }
        if (groups[0][1] === 4) {
            return { category: 7, nameEn: 'Four of a Kind', nameAr: 'أربعة متشابهة', kickers: [groups[0][0], groups[1][0]] };
        }
        if (groups[0][1] === 3 && groups[1][1] === 2) {
            return { category: 6, nameEn: 'Full House', nameAr: 'فول هاوس', kickers: [groups[0][0], groups[1][0]] };
        }
        if (isFlush) {
            return { category: 5, nameEn: 'Flush', nameAr: 'فلاش (لون واحد)', kickers: vals };
        }
        if (isStraight) {
            return { category: 4, nameEn: 'Straight', nameAr: 'ستريت (تسلسل)', kickers: [straightHigh] };
        }
        if (groups[0][1] === 3) {
            return { category: 3, nameEn: 'Three of a Kind', nameAr: 'ثلاثة متشابهة', kickers: [groups[0][0], groups[1][0], groups[2][0]] };
        }
        if (groups[0][1] === 2 && groups[1][1] === 2) {
            const highPair = Math.max(groups[0][0], groups[1][0]);
            const lowPair = Math.min(groups[0][0], groups[1][0]);
            return { category: 2, nameEn: 'Two Pair', nameAr: 'زوجان', kickers: [highPair, lowPair, groups[2][0]] };
        }
        if (groups[0][1] === 2) {
            return {
                category: 1,
                nameEn: 'One Pair',
                nameAr: 'زوج واحد',
                kickers: [groups[0][0], groups[1][0], groups[2][0], groups[3][0]],
            };
        }
        return { category: 0, nameEn: 'High Card', nameAr: 'أعلى ورقة', kickers: vals };
    }

    function compareHands(a, b) {
        if (a.category !== b.category) return a.category - b.category;
        const len = Math.max(a.kickers.length, b.kickers.length);
        for (let i = 0; i < len; i++) {
            const diff = (a.kickers[i] || 0) - (b.kickers[i] || 0);
            if (diff !== 0) return diff;
        }
        return 0;
    }

    if (typeof window !== 'undefined') {
        window.pokerEngine = { evaluateFiveCardHand, compareHands, RANKS };
    }
    if (!host) return;

    // =========================================================================
    // 2. Crisp SVG Vector Playing Card Sprite Cache (Zero Font-Fallback Ugliness)
    // =========================================================================
    const SUIT_SVG_PATH = {
        spade: 'M0,-10 C4.5,-4.5 10,0.5 10,4.8 C10,8.2 7.2,10.2 4.2,10.2 C2.2,10.2 1.1,8.8 0.7,7.6 L2.6,12.2 L-2.6,12.2 L-0.7,7.6 C-1.1,8.8 -2.2,10.2 -4.2,10.2 C-7.2,10.2 -10,8.2 -10,4.8 C-10,0.5 -4.5,-4.5 0,-10 Z',
        heart: 'M0,10.5 C-1.2,9.2 -10.5,2.2 -10.5,-4.2 C-10.5,-8.2 -7,-10.5 -3.6,-10.5 C-1.5,-10.5 0,-8.6 0,-6.4 C0,-8.6 1.5,-10.5 3.6,-10.5 C7,-10.5 10.5,-8.2 10.5,-4.2 C10.5,2.2 1.2,9.2 0,10.5 Z',
        diamond: 'M0,-11.5 L9.2,0 L0,11.5 L-9.2,0 Z',
        club: 'M0,-10.5 C3.2,-10.5 5.2,-8.2 5.2,-5.4 C5.2,-3.8 4.3,-2.5 3.3,-1.8 C4.1,-2.3 5,-2.6 6.1,-2.6 C8.7,-2.6 10.7,-0.5 10.7,2 C10.7,4.6 8.7,6.6 6.1,6.6 C4,6.6 2.2,5.3 1.4,3.6 L2.8,11.5 L-2.8,11.5 L-1.4,3.6 C-2.2,5.3 -4,6.6 -6.1,6.6 C-8.7,6.6 -10.7,4.6 -10.7,2 C-10.7,-0.5 -8.7,-2.6 -6.1,-2.6 C-5,-2.6 -4.1,-2.3 -3.3,-1.8 C-4.3,-2.5 -5.2,-3.8 -5.2,-5.4 C-5.2,-8.2 -3.2,-10.5 0,-10.5 Z',
    };

    const PIP_COORDS = {
        '7': [[58, 60], [102, 60], [80, 84], [58, 108], [102, 108], [58, 156], [102, 156]],
        '8': [[58, 60], [102, 60], [80, 84], [58, 108], [102, 108], [80, 132], [58, 156], [102, 156]],
        '9': [[58, 56], [102, 56], [58, 90], [102, 90], [80, 108], [58, 126], [102, 126], [58, 160], [102, 160]],
        '10': [[58, 56], [102, 56], [80, 73], [58, 90], [102, 90], [58, 126], [102, 126], [80, 143], [58, 160], [102, 160]],
    };

    const cardSpriteCache = new Map();
    function getCardSprite(rank, suitName) {
        const key = `${rank}_${suitName}`;
        if (cardSpriteCache.has(key)) return cardSpriteCache.get(key);

        const isRed = suitName === 'heart' || suitName === 'diamond';
        const color = isRed ? '#dc2626' : '#0f172a';
        const gradId = `g_${suitName}`;
        const suitPath = SUIT_SVG_PATH[suitName];

        let centerSvg = '';
        if (PIP_COORDS[rank]) {
            centerSvg = PIP_COORDS[rank].map(([px, py]) =>
                `<g transform="translate(${px},${py}) scale(${py > 115 ? '1.18,-1.18' : '1.18,1.18'})"><path d="${suitPath}" fill="url(#${gradId})"/></g>`
            ).join('');
        } else if (rank === 'A') {
            centerSvg = `
                <g transform="translate(80,114) scale(4.1)">
                    <path d="${suitPath}" fill="url(#${gradId})"/>
                </g>
            `;
        } else {
            // Jumbo-Index French Court Card (V, D, R) with huge clear letter & royal crown
            const panelBg = isRed ? '#fff1f2' : '#eff6ff';
            const panelBorder = isRed ? '#fecdd3' : '#bfdbfe';
            const crownColor = rank === 'V' ? '#2563eb' : '#d97706';
            centerSvg = `
                <rect x="44" y="48" width="72" height="120" rx="10" fill="${panelBg}" stroke="${panelBorder}" stroke-width="2"/>
                <path d="M60,78 L65,60 L73,70 L80,56 L87,70 L95,60 L100,78 Z" fill="${crownColor}"/>
                <text x="80" y="130" text-anchor="middle" font-family="Arial Black,Impact,sans-serif" font-weight="900" font-size="52" fill="${color}">${rank}</text>
                <g transform="translate(80,152) scale(1.2)"><path d="${suitPath}" fill="url(#${gradId})"/></g>
            `;
        }

        const idxSize = rank === '10' ? 32 : 38;
        const svg = `
            <svg xmlns="http://www.w3.org/2000/svg" width="320" height="432" viewBox="0 0 160 216">
                <defs>
                    <linearGradient id="g_heart" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#ef4444"/>
                        <stop offset="100%" stop-color="#b91c1c"/>
                    </linearGradient>
                    <linearGradient id="g_diamond" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#ef4444"/>
                        <stop offset="100%" stop-color="#b91c1c"/>
                    </linearGradient>
                    <linearGradient id="g_spade" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#1e293b"/>
                        <stop offset="100%" stop-color="#020617"/>
                    </linearGradient>
                    <linearGradient id="g_club" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#1e293b"/>
                        <stop offset="100%" stop-color="#020617"/>
                    </linearGradient>
                </defs>
                <rect x="2" y="2" width="156" height="212" rx="12" fill="#ffffff" stroke="#1e293b" stroke-width="2.6"/>
                <text x="24" y="40" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="${idxSize}" fill="${color}">${rank}</text>
                <g transform="translate(24,57) scale(1.05)"><path d="${suitPath}" fill="url(#${gradId})"/></g>
                <g transform="translate(136,176) rotate(180)">
                    <text x="0" y="0" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="${idxSize}" fill="${color}">${rank}</text>
                    <g transform="translate(0,17) scale(1.05)"><path d="${suitPath}" fill="url(#${gradId})"/></g>
                </g>
                ${centerSvg}
            </svg>
        `.trim();

        const img = new Image();
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        cardSpriteCache.set(key, img);
        return img;
    }

    // Pre-warm all 32 cards
    for (const s of SUITS) {
        for (const r of RANKS) getCardSprite(r, s.name);
    }

    // =========================================================================
    // 3. Canvas & Audio Setup
    // =========================================================================
    const canvas = document.createElement('canvas');
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.cursor = 'pointer';
    host.innerHTML = '';
    host.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    let width = 1200;
    let height = 720;
    let dpr = 1;

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = Math.max(300, host.clientWidth);
        height = Math.max(280, host.clientHeight);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
    }
    window.addEventListener('resize', resize);
    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(resize).observe(host);
    }
    resize();

    let muted = false;
    let audioCtx = null;
    function ensureAudio() {
        if (muted) return null;
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        return audioCtx;
    }
    function playChipSound() {
        try {
            const ac = ensureAudio();
            if (!ac) return;
            const now = ac.currentTime;
            [2300, 3400].forEach((freq, i) => {
                const osc = ac.createOscillator();
                const g = ac.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + i * 0.024);
                g.gain.setValueAtTime(0.05, now + i * 0.024);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.14 + i * 0.03);
                osc.connect(g);
                g.connect(ac.destination);
                osc.start(now + i * 0.024);
                osc.stop(now + 0.18);
            });
        } catch (_) {}
    }
    function playCardFlick() {
        try {
            const ac = ensureAudio();
            if (!ac) return;
            const now = ac.currentTime;
            const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.05), ac.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < data.length; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.01));
            }
            const src = ac.createBufferSource();
            src.buffer = buf;
            const f = ac.createBiquadFilter();
            f.type = 'bandpass';
            f.frequency.value = 1800;
            const g = ac.createGain();
            g.gain.setValueAtTime(0.14, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
            src.connect(f);
            f.connect(g);
            g.connect(ac.destination);
            src.start(now);
        } catch (_) {}
    }
    function playWinChime() {
        try {
            const ac = ensureAudio();
            if (!ac) return;
            const now = ac.currentTime;
            [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
                const osc = ac.createOscillator();
                const g = ac.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + i * 0.07);
                g.gain.setValueAtTime(0.07, now + i * 0.07);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.36 + i * 0.07);
                osc.connect(g);
                g.connect(ac.destination);
                osc.start(now + i * 0.07);
                osc.stop(now + 0.44 + i * 0.07);
            });
        } catch (_) {}
    }

    // =========================================================================
    // 4. Game State (5 Players Total: You + 4 AI)
    // =========================================================================
    const ANTE = 500;
    const MIN_BET = 1000;
    const PK_LANG = (document.querySelector('.pk-shell')?.dataset.lang || 'ar').slice(0, 2);
    const PK_T = {
        ar: {
            potLabel: 'الوعاء (32 ورقة: 7 ← A)',
            showdownDefault: 'انتهت اليد — اضغط (يد جديدة)',
            showdownDrama: '✨ لحظة الحسم — جاري كشف الأوراق! ✨',
            showdownTitle: '🏆 كشف الأوراق وتحديد الفائز',
            winnerBadge: '🏆 الفائز',
            waitPrefix: 'انتظر... دور ',
            drawHint: (n) => `دورك: اضغط على الأوراق لتبديلها (${n}/3) ثم تأكيد`,
            bet1Hint: 'دورك (المراهنة الأولى): اختر فحص / متابعة / رفع / انسحاب',
            bet2Hint: 'دورك (المراهنة الأخيرة): اختر فحص / متابعة / رفع / انسحاب',
            yourHand: 'تشكيلتك: ',
            change: 'تغيير',
            keep: 'احتفاظ',
            winnerPrefix: 'الفائز: ',
            handNames: {
                'Royal Flush': 'رويال فلاش',
                'Straight Flush': 'ستريت فلاش',
                'Four of a Kind': 'أربعة متشابهة',
                'Full House': 'فول هاوس',
                'Flush': 'فلاش (لون واحد)',
                'Straight': 'ستريت (تسلسل)',
                'Three of a Kind': 'ثلاثة متشابهة',
                'Two Pair': 'زوجان',
                'One Pair': 'زوج واحد',
                'High Card': 'أعلى ورقة',
            },
        },
        fr: {
            potLabel: 'Pot (32 cartes : 7 → A)',
            showdownDefault: 'Main terminée — Cliquez Nouvelle main',
            showdownDrama: '✨ Moment de vérité — Révélation ! ✨',
            showdownTitle: '🏆 Abattage des mains',
            winnerBadge: '🏆 Gagnant',
            waitPrefix: 'Attente... tour de ',
            drawHint: (n) => `À vous : cliquez sur 0 à 3 cartes (${n}/3) puis confirmez`,
            bet1Hint: 'À vous (1er tour) : Parole / Suivre / Relancer / Passer',
            bet2Hint: 'À vous (Dernier tour) : Parole / Suivre / Relancer / Passer',
            yourHand: 'Votre main : ',
            change: 'Échanger',
            keep: 'Garder',
            winnerPrefix: 'Gagnant : ',
            handNames: {
                'Royal Flush': 'Quinte Flush Royale',
                'Straight Flush': 'Quinte Flush',
                'Four of a Kind': 'Carré',
                'Full House': 'Full',
                'Flush': 'Couleur',
                'Straight': 'Suite',
                'Three of a Kind': 'Brelan',
                'Two Pair': 'Double Paire',
                'One Pair': 'Paire',
                'High Card': 'Carte Haute',
            },
        },
        en: {
            potLabel: 'Pot (32-card deck: 7 → A)',
            showdownDefault: 'Hand over — Click New Hand',
            showdownDrama: '✨ Showdown — Revealing All Hands! ✨',
            showdownTitle: '🏆 Showdown — All Active Hands',
            winnerBadge: '🏆 Winner',
            waitPrefix: 'Waiting... turn: ',
            drawHint: (n) => `Your turn: click 0-3 cards to swap (${n}/3) & confirm`,
            bet1Hint: 'Your turn (1st Bet): Check / Call / Raise / Fold',
            bet2Hint: 'Your turn (Final Bet): Check / Call / Raise / Fold',
            yourHand: 'Your hand: ',
            change: 'Swap',
            keep: 'Keep',
            winnerPrefix: 'Winner: ',
            handNames: {},
        },
    }[PK_LANG] || {};
    const trHand = (en) => (PK_T.handNames && PK_T.handNames[en]) ? PK_T.handNames[en] : en;
    const PLAYERS = [
        { id: 'you', name: 'أنت', isYou: true, chips: 20000, bet: 0, hand: [], folded: false, acted: false, drew: false, statusText: '', eval: null },
        { id: 'majed', name: 'ماجد', isYou: false, chips: 18000, bet: 0, hand: [], folded: false, acted: false, drew: false, statusText: '', eval: null, skin: '#ecc098', hair: '#451a03', shirt: '#15803d', ring: '#eab308', acc: 'headphones', blinkAt: 3.9 },
        { id: 'kareem', name: 'كريم', isYou: false, chips: 18000, bet: 0, hand: [], folded: false, acted: false, drew: false, statusText: '', eval: null, skin: '#f4c29f', hair: '#111827', shirt: '#dc2626', ring: '#3b82f6', acc: 'none', blinkAt: 1.4 },
        { id: 'sara', name: 'سارة', isYou: false, chips: 21000, bet: 0, hand: [], folded: false, acted: false, drew: false, statusText: '', eval: null, skin: '#f9cbb0', hair: '#6b3410', shirt: '#1e293b', ring: '#f59e0b', acc: 'female', blinkAt: 3.1 },
        { id: 'khalid', name: 'خالد', isYou: false, chips: 19000, bet: 0, hand: [], folded: false, acted: false, drew: false, statusText: '', eval: null, skin: '#f2be96', hair: '#27272a', shirt: '#16a34a', ring: '#f59e0b', acc: 'cap', blinkAt: 2.0 },
    ];

    let deck = [];
    let discardPile = [];
    let dealerIdx = 3;
    let turnIdx = 0;
    let phase = 'BETTING_1';
    let potAmount = 0;
    let currentBet = 0;
    let raiseStep = 2000;
    let winnerIndices = [];
    let winnerBannerText = '';
    let dealAnim = 1;
    let potPulse = 0;
    let showdownAnim = 0;
    let aiTimer = null;
    const cardHitboxes = [];

    function buildShuffledDeck() {
        const d = [];
        for (let s = 0; s < 4; s++) {
            for (const r of RANKS) d.push({ rank: r, suit: SUITS[s], change: false });
        }
        for (let i = d.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [d[i], d[j]] = [d[j], d[i]];
        }
        return d;
    }

    function drawFromDeck(count) {
        const out = [];
        for (let i = 0; i < count; i++) {
            if (deck.length === 0 && discardPile.length > 0) {
                deck = discardPile.map((c) => ({ ...c, change: false }));
                discardPile = [];
                for (let j = deck.length - 1; j > 0; j--) {
                    const k = Math.floor(Math.random() * (j + 1));
                    [deck[j], deck[k]] = [deck[k], deck[j]];
                }
            }
            if (deck.length > 0) out.push(deck.pop());
        }
        return out;
    }

    function activePlayers() { return PLAYERS.filter((p) => !p.folded); }
    function nextActiveIdx(fromIdx) {
        for (let step = 1; step <= PLAYERS.length; step++) {
            const idx = (fromIdx + step) % PLAYERS.length;
            if (!PLAYERS[idx].folded) return idx;
        }
        return fromIdx;
    }
    function pushLog(msg, cls = 'gold') { window.pokerPushHandLog?.(msg, cls); }

    function syncUI() {
        const you = PLAYERS[0];
        you.eval = you.hand.length === 5 ? evaluateFiveCardHand(you.hand) : null;
        window.pokerSyncHud?.({
            phase,
            pot: potAmount,
            currentBet,
            yourChips: you.chips,
            yourBet: you.bet,
            turnName: PLAYERS[turnIdx]?.name || '',
            isYourTurn: turnIdx === 0 && phase !== 'SHOWDOWN' && !you.folded,
            selectedCount: you.hand.filter((c) => c.change).length,
            yourHandName: you.eval ? `${you.eval.nameAr} (${you.eval.nameEn})` : '',
            winnerBannerText,
            raiseStep,
        });
    }

    // =========================================================================
    // 5. Hand Lifecycle
    // =========================================================================
    function startNewHand() {
        if (aiTimer) clearTimeout(aiTimer);
        deck = buildShuffledDeck();
        discardPile = [];
        dealerIdx = (dealerIdx + 1) % PLAYERS.length;
        potAmount = 0;
        currentBet = 0;
        winnerIndices = [];
        winnerBannerText = '';
        dealAnim = 0;

        for (const p of PLAYERS) {
            if (p.chips < ANTE) p.chips = p.isYou ? 15000 : 16000;
            const antePaid = Math.min(ANTE, p.chips);
            p.chips -= antePaid;
            potAmount += antePaid;
            p.bet = 0;
            p.folded = false;
            p.acted = false;
            p.drew = false;
            p.statusText = '';
            p.hand = drawFromDeck(5);
            p.eval = evaluateFiveCardHand(p.hand);
        }

        phase = 'BETTING_1';
        turnIdx = nextActiveIdx(dealerIdx);
        potPulse = 1;
        playCardFlick();
        pushLog(`بدأت يد جديدة (الرهان الابتدائي ${ANTE.toLocaleString('en-US')})`, 'gold');
        syncUI();
        scheduleTurnIfAI();
    }

    function isBettingRoundComplete() {
        const alive = activePlayers();
        if (alive.length <= 1) return true;
        return alive.every((p) => p.acted && (p.bet === currentBet || p.chips === 0));
    }

    function advanceAfterAction() {
        const alive = activePlayers();
        if (alive.length === 1) {
            const soleWinner = alive[0];
            soleWinner.chips += potAmount;
            winnerIndices = [PLAYERS.indexOf(soleWinner)];
            winnerBannerText = `فاز ${soleWinner.name} بالوعاء (${potAmount.toLocaleString('en-US')})!`;
            phase = 'SHOWDOWN';
            playWinChime();
            pushLog(winnerBannerText, 'green');
            syncUI();
            return;
        }

        if (phase === 'BETTING_1' || phase === 'BETTING_2') {
            if (isBettingRoundComplete()) {
                for (const p of PLAYERS) {
                    p.bet = 0;
                    p.acted = false;
                }
                currentBet = 0;
                if (phase === 'BETTING_1') {
                    phase = 'DRAW';
                    turnIdx = nextActiveIdx(dealerIdx);
                    pushLog('مرحلة التبديل (0 إلى 3 أوراق)', 'blue');
                    syncUI();
                    scheduleTurnIfAI();
                } else {
                    resolveShowdown();
                }
                return;
            }
            turnIdx = nextActiveIdx(turnIdx);
            syncUI();
            scheduleTurnIfAI();
            return;
        }

        if (phase === 'DRAW') {
            if (alive.every((p) => p.drew)) {
                phase = 'BETTING_2';
                turnIdx = nextActiveIdx(dealerIdx);
                pushLog('بدأت جولة المراهنة الأخيرة', 'gold');
                syncUI();
                scheduleTurnIfAI();
                return;
            }
            turnIdx = nextActiveIdx(turnIdx);
            syncUI();
            scheduleTurnIfAI();
        }
    }

    function applyBetAction(idx, type, raiseAmt = MIN_BET) {
        const p = PLAYERS[idx];
        if (p.folded || (phase !== 'BETTING_1' && phase !== 'BETTING_2')) return;

        if (type === 'fold') {
            p.folded = true;
            p.acted = true;
            p.statusText = 'انسحب';
            pushLog(`${p.name}: انسحب`, 'red');
        } else if (type === 'call') {
            const toCall = Math.min(p.chips, Math.max(0, currentBet - p.bet));
            p.chips -= toCall;
            p.bet += toCall;
            potAmount += toCall;
            p.acted = true;
            p.statusText = toCall === 0 ? 'فحص' : `متابعة ${toCall.toLocaleString('en-US')}`;
            if (toCall > 0) { potPulse = 1; playChipSound(); }
            pushLog(`${p.name}: ${p.statusText}`, toCall === 0 ? 'blue' : 'green');
        } else if (type === 'raise') {
            const targetBet = Math.max(currentBet + MIN_BET, currentBet + raiseAmt);
            const needed = Math.min(p.chips, Math.max(0, targetBet - p.bet));
            p.chips -= needed;
            p.bet += needed;
            potAmount += needed;
            if (p.bet > currentBet) {
                currentBet = p.bet;
                for (const other of PLAYERS) {
                    if (other !== p && !other.folded) other.acted = false;
                }
            }
            p.acted = true;
            p.statusText = `رفع ${p.bet.toLocaleString('en-US')}`;
            potPulse = 1;
            playChipSound();
            pushLog(`${p.name}: ${p.statusText}`, 'gold');
        }
        advanceAfterAction();
    }

    function chooseAiDiscardIndices(hand) {
        const evalRes = evaluateFiveCardHand(hand);
        if (evalRes.category >= 4) return [];
        const counts = new Map();
        hand.forEach((c) => counts.set(c.rank, (counts.get(c.rank) || 0) + 1));

        if (evalRes.category >= 1) {
            const discards = [];
            hand.forEach((c, i) => {
                if (counts.get(c.rank) === 1 && discards.length < 3) discards.push(i);
            });
            return discards;
        }
        const sortedIdx = hand.map((c, i) => ({ i, v: RANK_VAL[c.rank] })).sort((a, b) => a.v - b.v);
        return sortedIdx.slice(0, 3).map((x) => x.i);
    }

    function applyDrawAction(idx, discardIndices) {
        const p = PLAYERS[idx];
        if (p.folded || p.drew || phase !== 'DRAW') return;
        const clean = discardIndices.slice(0, 3);
        for (const ci of clean) discardPile.push(p.hand[ci]);
        const replacements = drawFromDeck(clean.length);
        clean.forEach((ci, k) => { if (replacements[k]) p.hand[ci] = replacements[k]; });
        p.hand.forEach((c) => { c.change = false; });
        p.eval = evaluateFiveCardHand(p.hand);
        p.drew = true;
        if (p.isYou) dealAnim = 0;
        p.statusText = clean.length === 0 ? 'احتفظ بالكل' : `بدّل ${clean.length}`;
        playCardFlick();
        pushLog(`${p.name}: ${p.statusText}`, 'blue');
        advanceAfterAction();
    }

    function playSuspenseDrum() {
        try {
            const ac = ensureAudio();
            if (!ac) return;
            const now = ac.currentTime;
            [110, 125, 145, 180].forEach((freq, i) => {
                const osc = ac.createOscillator();
                const g = ac.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + i * 0.16);
                g.gain.setValueAtTime(0.08, now + i * 0.16);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.18 + i * 0.16);
                osc.connect(g);
                g.connect(ac.destination);
                osc.start(now + i * 0.16);
                osc.stop(now + 0.22 + i * 0.16);
            });
        } catch (_) {}
    }

    function resolveShowdown() {
        phase = 'SHOWDOWN';
        showdownAnim = 0;
        const alive = activePlayers();
        alive.forEach((p) => { p.eval = evaluateFiveCardHand(p.hand); });

        let bestEval = alive[0].eval;
        let winners = [alive[0]];
        for (let i = 1; i < alive.length; i++) {
            const cmp = compareHands(alive[i].eval, bestEval);
            if (cmp > 0) {
                bestEval = alive[i].eval;
                winners = [alive[i]];
            } else if (cmp === 0) {
                winners.push(alive[i]);
            }
        }

        const share = Math.floor(potAmount / winners.length);
        winners.forEach((w, idx) => { w.chips += share + (idx === 0 ? potAmount % winners.length : 0); });
        winnerIndices = winners.map((w) => PLAYERS.indexOf(w));
        const names = winners.map((w) => w.name).join(' و ');
        winnerBannerText = `${PK_T.winnerPrefix}${names} — ${trHand(bestEval.nameEn)}!`;
        playSuspenseDrum();
        setTimeout(() => playWinChime(), 750);
        pushLog(winnerBannerText, 'green');
        syncUI();
    }

    function scheduleTurnIfAI() {
        if (aiTimer) clearTimeout(aiTimer);
        if (phase === 'SHOWDOWN') return;
        const p = PLAYERS[turnIdx];
        if (!p || p.isYou || p.folded) return;

        aiTimer = setTimeout(() => {
            if (phase === 'DRAW') {
                applyDrawAction(turnIdx, chooseAiDiscardIndices(p.hand));
                return;
            }
            const toCall = Math.max(0, currentBet - p.bet);
            const strength = (p.eval ? p.eval.category : 0) + (Math.random() < 0.16 ? 1 : 0);
            if (toCall === 0) {
                if (strength >= 2 && p.chips >= MIN_BET && Math.random() < 0.45) {
                    applyBetAction(turnIdx, 'raise', MIN_BET);
                } else {
                    applyBetAction(turnIdx, 'call');
                }
            } else {
                if (strength === 0 && toCall > 2500 && Math.random() < 0.6) {
                    applyBetAction(turnIdx, 'fold');
                } else if (strength >= 3 && currentBet < 6000 && p.chips > toCall + MIN_BET && Math.random() < 0.3) {
                    applyBetAction(turnIdx, 'raise', MIN_BET);
                } else {
                    applyBetAction(turnIdx, 'call');
                }
            }
        }, 480);
    }

    // =========================================================================
    // 6. Canvas Helpers (SVG Card Blit + Auto-Measured Pills)
    // =========================================================================
    function roundRectPath(x, y, w, h, r) {
        const rr = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.lineTo(x + w - rr, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
        ctx.lineTo(x + w, y + h - rr);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
        ctx.lineTo(x + rr, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
        ctx.lineTo(x, y + rr);
        ctx.quadraticCurveTo(x, y, x + rr, y);
        ctx.closePath();
    }

    function drawAutoPill(cx, cy, text, bg, border, textColor, font = '800 12px "Cairo", sans-serif', minW = 70, ph = 22) {
        ctx.save();
        ctx.font = font;
        const tw = ctx.measureText(text).width;
        const pw = Math.max(minW, tw + 22);
        roundRectPath(cx - pw / 2, cy - ph / 2, pw, ph, ph / 2);
        ctx.fillStyle = bg;
        ctx.fill();
        if (border) {
            ctx.strokeStyle = border;
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }
        ctx.fillStyle = textColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, cx, cy + 0.5);
        ctx.restore();
        return pw;
    }

    function drawCardSprite(x, y, w, h, card, selected) {
        const img = getCardSprite(card.rank, card.suit.name);
        ctx.save();
        ctx.translate(x, y - (selected ? 12 : 0));
        ctx.shadowColor = selected ? 'rgba(239, 68, 68, 0.55)' : 'rgba(0, 0, 0, 0.36)';
        ctx.shadowBlur = selected ? 18 : 10;
        ctx.shadowOffsetY = 5;

        if (img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, -w / 2, -h / 2, w, h);
        } else {
            roundRectPath(-w / 2, -h / 2, w, h, 8);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
        }
        ctx.shadowColor = 'transparent';

        if (selected) {
            roundRectPath(-w / 2, -h / 2, w, h, Math.max(6, w * 0.088));
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3;
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawCardBack(x, y, w, h, angle = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
        ctx.shadowBlur = 7;
        ctx.shadowOffsetY = 3;
        roundRectPath(-w / 2, -h / 2, w, h, Math.max(5, w * 0.11));
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.shadowColor = 'transparent';
        const pad = Math.max(2.5, w * 0.08);
        roundRectPath(-w / 2 + pad, -h / 2 + pad, w - pad * 2, h - pad * 2, Math.max(3, w * 0.07));
        ctx.fillStyle = '#1e3a8a';
        ctx.fill();
        ctx.restore();
    }

    function drawChip(x, y, r, color, stripe) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = stripe;
        ctx.lineWidth = Math.max(2, r * 0.24);
        ctx.setLineDash([r * 0.42, r * 0.34]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }

    function drawSeat(p, idx, x, y, r, time, layout = 'top') {
        const isTurn = turnIdx === idx && phase !== 'SHOWDOWN' && !p.folded;
        const isWinner = winnerIndices.includes(idx);

        ctx.save();
        ctx.translate(x, y);
        if (p.folded) ctx.globalAlpha = 0.42;

        if (layout === 'mobile') {
            const boxW = 74;
            const boxH = 38;
            const boxX = -boxW / 2;
            const boxY = r - 4;

            roundRectPath(boxX, boxY, boxW, boxH, 9);
            ctx.fillStyle = 'rgba(12, 16, 28, 0.92)';
            ctx.fill();
            ctx.strokeStyle = isWinner ? '#22c55e' : (isTurn ? '#fbbf24' : 'rgba(255, 255, 255, 0.18)');
            ctx.lineWidth = isWinner || isTurn ? 2.2 : 1.2;
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.font = '800 11px "Cairo", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(p.name.slice(0, 8), 0, boxY + 12);

            ctx.fillStyle = '#fde047';
            ctx.font = '800 10px "Outfit", sans-serif';
            ctx.fillText(p.chips.toLocaleString('en-US'), 0, boxY + 27);

            if (!p.folded && phase !== 'SHOWDOWN') {
                drawCardBack(r + 6, -6, 12, 17, -0.15);
                drawCardBack(r + 11, -5, 12, 17, 0.15);
            }

            if (p.statusText) {
                drawAutoPill(0, -r - 12, p.statusText, p.folded ? '#7f1d1d' : '#0f172a', isWinner ? '#22c55e' : 'rgba(255,255,255,0.28)', '#fde047', '700 9.5px "Cairo", sans-serif', 56, 16);
            }

            ctx.save();
            ctx.translate(0, -6);
            if (isTurn || isWinner) {
                ctx.shadowColor = isWinner ? 'rgba(34, 197, 94, 0.9)' : 'rgba(251, 191, 36, 0.9)';
                ctx.shadowBlur = 14;
            }
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.save();
            ctx.beginPath();
            ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
            ctx.clip();
            ctx.fillStyle = p.bg;
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.fillStyle = p.shirt;
            ctx.beginPath();
            ctx.arc(0, r * 0.95, r * 0.72, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = p.skin;
            ctx.beginPath();
            ctx.arc(0, -r * 0.04, r * 0.42, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = p.hair;
            ctx.beginPath();
            ctx.arc(0, -r * 0.24, r * 0.44, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(-r * 0.16, -r * 0.06, r * 0.075, 0, Math.PI * 2);
            ctx.arc(r * 0.16, -r * 0.06, r * 0.075, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            ctx.strokeStyle = isWinner ? '#22c55e' : (isTurn ? '#fbbf24' : p.ring);
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            ctx.restore();
            return;
        }

        const boxW = 114;
        const boxH = 46;
        const boxX = layout === 'side' ? -boxW / 2 : -10;
        const boxY = layout === 'side' ? r - 6 : -boxH / 2 + 4;

        roundRectPath(boxX, boxY, boxW, boxH, 10);
        ctx.fillStyle = 'rgba(12, 16, 28, 0.92)';
        ctx.fill();
        ctx.strokeStyle = isWinner ? '#22c55e' : (isTurn ? '#fbbf24' : 'rgba(255, 255, 255, 0.18)');
        ctx.lineWidth = isWinner || isTurn ? 2.5 : 1.3;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 14px "Cairo", sans-serif';
        ctx.textAlign = layout === 'side' ? 'center' : 'left';
        ctx.textBaseline = 'middle';
        const tx = layout === 'side' ? 0 : boxX + r + 10;
        ctx.fillText(p.name, tx, boxY + 14);

        const chipX = layout === 'side' ? -24 : tx + 8;
        drawChip(chipX, boxY + 33, 6.5, '#7c3aed', '#f5f3ff');
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '800 12px "Outfit", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(p.chips.toLocaleString('en-US'), chipX + 11, boxY + 34);

        if (!p.folded && phase !== 'SHOWDOWN') {
            const cxBack = layout === 'side' ? boxX + boxW - 6 : boxX + boxW - 2;
            drawCardBack(cxBack - 4, boxY + boxH - 10, 18, 25, -0.15);
            drawCardBack(cxBack + 5, boxY + boxH - 8, 18, 25, 0.15);
        }

        if (p.statusText) {
            const pillCx = layout === 'side' ? 0 : boxX + boxW / 2;
            const sy = boxY - 13;
            drawAutoPill(
                pillCx,
                sy,
                p.statusText,
                p.folded ? '#7f1d1d' : '#0f172a',
                isWinner ? '#22c55e' : 'rgba(255,255,255,0.28)',
                '#fde047',
                '700 11px "Cairo", sans-serif',
                72,
                20
            );
        }

        const avX = layout === 'side' ? 0 : boxX - r * 0.15;
        const avY = layout === 'side' ? -8 : 0;
        ctx.save();
        ctx.translate(avX, avY);
        if (isTurn || isWinner) {
            ctx.shadowColor = isWinner ? 'rgba(34, 197, 94, 0.9)' : 'rgba(251, 191, 36, 0.9)';
            ctx.shadowBlur = 18;
        }
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = 'transparent';

        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = '#334155';
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.fillStyle = p.shirt;
        ctx.beginPath();
        ctx.arc(0, r * 0.92, r * 0.78, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = p.skin;
        ctx.beginPath();
        ctx.arc(0, -r * 0.04, r * 0.48, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.hair;
        if (p.acc === 'female') {
            ctx.beginPath();
            ctx.arc(-r * 0.44, r * 0.1, r * 0.28, 0, Math.PI * 2);
            ctx.arc(r * 0.44, r * 0.1, r * 0.28, 0, Math.PI * 2);
            ctx.arc(0, -r * 0.22, r * 0.52, Math.PI, 0);
            ctx.fill();
        } else if (p.acc === 'cap') {
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(0, -r * 0.24, r * 0.5, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(-r * 0.48, -r * 0.26, r * 0.96, r * 0.1);
        } else {
            ctx.beginPath();
            ctx.arc(0, -r * 0.24, r * 0.48, Math.PI, 0);
            ctx.fill();
        }
        if (p.acc === 'headphones') {
            ctx.strokeStyle = '#22c55e';
            ctx.lineWidth = Math.max(3, r * 0.12);
            ctx.beginPath();
            ctx.arc(0, -r * 0.08, r * 0.54, Math.PI * 1.05, -Math.PI * 0.05);
            ctx.stroke();
        }

        const blinking = Math.sin(time * 2.1 + p.blinkAt) > 0.96;
        ctx.fillStyle = '#0f172a';
        if (blinking) {
            ctx.fillRect(-r * 0.22, -r * 0.06, r * 0.12, 2);
            ctx.fillRect(r * 0.1, -r * 0.06, r * 0.12, 2);
        } else {
            ctx.beginPath();
            ctx.arc(-r * 0.16, -r * 0.06, r * 0.075, 0, Math.PI * 2);
            ctx.arc(r * 0.16, -r * 0.06, r * 0.075, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        ctx.strokeStyle = isWinner ? '#22c55e' : (isTurn ? '#fbbf24' : p.ring);
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        ctx.restore();
    }

    function drawShowdownShowcase(cx, cy, time) {
        const alive = PLAYERS
            .map((p, idx) => ({ p, idx, isWinner: winnerIndices.includes(idx) }))
            .filter((item) => !item.p.folded && item.p.hand.length === 5);

        // Sort winners to the top
        alive.sort((a, b) => (b.isWinner ? 1 : 0) - (a.isWinner ? 1 : 0));

        // Dim backdrop behind showcase
        ctx.save();
        ctx.fillStyle = 'rgba(4, 8, 18, 0.62)';
        ctx.fillRect(0, 0, width, height);

        // Phase A (0.0 -> 0.42): Eye-catching pre-reveal spotlight tension!
        if (showdownAnim < 0.42) {
            const pulse = 0.75 + 0.25 * Math.sin(time * 12);
            const spot = ctx.createRadialGradient(cx, cy, 10, cx, cy, 240);
            spot.addColorStop(0, `rgba(251, 191, 36, ${0.38 * pulse})`);
            spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = spot;
            ctx.beginPath();
            ctx.arc(cx, cy, 240, 0, Math.PI * 2);
            ctx.fill();

            drawAutoPill(
                cx,
                cy - 54,
                PK_T.showdownDrama,
                'rgba(180, 83, 9, 0.95)',
                '#fde047',
                '#ffffff',
                '900 16px "Cairo", sans-serif',
                340,
                40
            );

            for (let i = 0; i < 5; i++) {
                const wobble = Math.sin(time * 14 + i * 0.8) * 4;
                drawCardBack(cx + (i - 2) * 58, cy + 18 + wobble, 48, 66, (i - 2) * 0.04);
            }
            ctx.restore();
            return;
        }

        // Phase B (0.42+): Clean organized showcase of ALL active players' 5 cards
        const flipProg = Math.min(1, (showdownAnim - 0.42) / 0.35);
        const scaleX = flipProg < 0.5 ? (1 - flipProg * 2) : ((flipProg - 0.5) * 2);
        const showFront = flipProg >= 0.5;

        const isMobileShow = width < 560;
        const rowH = isMobileShow ? Math.min(62, Math.max(48, (height - 180) / Math.max(1, alive.length))) : Math.min(76, Math.max(58, (height - 190) / Math.max(1, alive.length)));
        const infoW = isMobileShow ? 106 : 195;
        const panelW = Math.min(width - (isMobileShow ? 16 : 28), (isMobileShow ? 380 : 620));
        const cardGap = isMobileShow ? 4 : 6;
        const cardW = isMobileShow
            ? Math.max(28, Math.min(36, Math.floor((panelW - infoW - 36 - 4 * cardGap) / 5)))
            : Math.round(rowH * 0.62);
        const cardH = Math.round(cardW * 1.35);
        const cardsBlockW = 5 * cardW + 4 * cardGap;
        const finalPanelW = Math.min(width - (isMobileShow ? 16 : 28), cardsBlockW + infoW + (isMobileShow ? 36 : 48));
        const panelH = alive.length * rowH + 62;
        const px = cx - finalPanelW / 2;
        const py = Math.max(52, cy - panelH / 2 - 14);

        roundRectPath(px, py, finalPanelW, panelH, 18);
        ctx.fillStyle = 'rgba(10, 15, 28, 0.94)';
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Header
        ctx.fillStyle = '#fde047';
        ctx.font = '900 15px "Cairo", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(winnerBannerText || PK_T.showdownTitle, cx, py + 24);

        alive.forEach((item, rIdx) => {
            const { p, isWinner } = item;
            const ryCenter = py + 48 + rIdx * rowH + rowH / 2;
            const rowPadX = px + 14;
            const rowInnerW = panelW - 28;

            roundRectPath(rowPadX, ryCenter - rowH / 2 + 3, rowInnerW, rowH - 6, 12);
            ctx.fillStyle = isWinner ? 'rgba(21, 128, 61, 0.34)' : 'rgba(255, 255, 255, 0.04)';
            ctx.fill();
            ctx.strokeStyle = isWinner ? '#4ade80' : 'rgba(255, 255, 255, 0.1)';
            ctx.lineWidth = isWinner ? 1.8 : 1;
            ctx.stroke();

            // Left side: Player name + Winner badge + Hand rank
            const textX = rowPadX + 14;
            ctx.textAlign = 'left';
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 14px "Cairo", sans-serif';
            const titleLine = isWinner ? `${PK_T.winnerBadge} • ${p.name}` : p.name;
            ctx.fillText(titleLine, textX, ryCenter - 11);

            ctx.fillStyle = isWinner ? '#86efac' : '#cbd5e1';
            ctx.font = '700 12px "Cairo", sans-serif';
            const rankText = p.eval ? trHand(p.eval.nameEn) : '';
            ctx.fillText(rankText, textX, ryCenter + 12);

            // Right side: All 5 cards side-by-side with ZERO overlap
            const startCardsX = rowPadX + rowInnerW - cardsBlockW + cardW / 2 - 8;
            for (let ci = 0; ci < 5; ci++) {
                const cardX = startCardsX + ci * (cardW + cardGap);
                ctx.save();
                ctx.translate(cardX, ryCenter);
                ctx.scale(Math.max(0.05, scaleX), 1);
                if (showFront) {
                    drawCardSprite(0, 0, cardW, cardH, p.hand[ci], false);
                } else {
                    drawCardBack(0, 0, cardW, cardH, 0);
                }
                ctx.restore();
            }
        });

        ctx.restore();
    }

    // =========================================================================
    // 7. Render Loop
    // =========================================================================
    function render(nowMs) {
        const time = nowMs * 0.001;
        dealAnim = Math.min(1, dealAnim + 0.08);
        potPulse = Math.max(0, potPulse - 0.03);
        if (phase === 'SHOWDOWN') showdownAnim = Math.min(1, showdownAnim + 0.016);
        cardHitboxes.length = 0;

        ctx.save();
        ctx.scale(dpr, dpr);

        const bg = ctx.createRadialGradient(width * 0.5, height * 0.45, 50, width * 0.5, height * 0.5, width * 0.72);
        bg.addColorStop(0, '#1e293b');
        bg.addColorStop(0.65, '#0f172a');
        bg.addColorStop(1, '#060a14');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        const isCompact = width < 600;
        const cx = width * 0.5;
        const cy = isCompact ? Math.max(205, height * 0.45) : height * 0.49;
        const rx = isCompact ? Math.min(width * 0.45, 220) : Math.min(width * 0.4, 440);
        const ry = isCompact ? Math.min(height * 0.23, 126) : Math.min(height * 0.32, 215);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 16, rx + 24, ry + 24, 0, 0, Math.PI * 2);
        ctx.fill();

        const railGrad = ctx.createLinearGradient(cx, cy - ry - 20, cx, cy + ry + 20);
        railGrad.addColorStop(0, '#854d27');
        railGrad.addColorStop(0.5, '#59280d');
        railGrad.addColorStop(1, '#3b1806');
        ctx.fillStyle = railGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + 20, ry + 18, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, Math.PI * 2);
        ctx.stroke();

        const feltGrad = ctx.createRadialGradient(cx, cy - ry * 0.15, 25, cx, cy, rx);
        feltGrad.addColorStop(0, '#15733b');
        feltGrad.addColorStop(0.7, '#0d5027');
        feltGrad.addColorStop(1, '#062914');
        ctx.fillStyle = feltGrad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pot Capsule
        const potY = isCompact ? (cy - ry * 0.52) : (cy - ry * 0.56);
        ctx.save();
        ctx.translate(cx, potY);
        const ps = (isCompact ? 0.82 : 1) * (1 + potPulse * 0.08);
        ctx.scale(ps, ps);
        roundRectPath(-102, -22, 204, 44, 14);
        ctx.fillStyle = 'rgba(10, 14, 24, 0.85)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 11px "Cairo", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(PK_T.potLabel, 0, -7);
        drawChip(-34, 10, 7, '#7c3aed', '#f5f3ff');
        ctx.fillStyle = '#fde047';
        ctx.font = '900 15px "Outfit", sans-serif';
        ctx.fillText(potAmount.toLocaleString('en-US'), 12, 11);
        ctx.restore();

        // Auto-sized Status / Turn Strip
        const you = PLAYERS[0];
        const isYourTurn = turnIdx === 0 && phase !== 'SHOWDOWN' && !you.folded;
        const selectedCount = you.hand.filter((c) => c.change).length;
        const bannerY = cy - ry * 0.14;

        let bannerTitle = '';
        if (phase === 'SHOWDOWN') {
            bannerTitle = winnerBannerText || PK_T.showdownDefault;
        } else if (!isYourTurn) {
            bannerTitle = `${PK_T.waitPrefix}${PLAYERS[turnIdx]?.name || ''}`;
        } else if (phase === 'DRAW') {
            bannerTitle = PK_T.drawHint(selectedCount);
        } else if (phase === 'BETTING_1') {
            bannerTitle = PK_T.bet1Hint;
        } else {
            bannerTitle = PK_T.bet2Hint;
        }

        drawAutoPill(
            cx,
            bannerY,
            bannerTitle,
            phase === 'SHOWDOWN' ? 'rgba(21, 128, 61, 0.94)' : (isYourTurn ? 'rgba(180, 83, 9, 0.94)' : 'rgba(8, 12, 20, 0.82)'),
            isYourTurn ? '#fde047' : 'rgba(255, 255, 255, 0.22)',
            '#ffffff',
            '800 13px "Cairo", sans-serif',
            260,
            32
        );

        if (you.eval && !you.folded) {
            drawAutoPill(
                cx,
                bannerY + 32,
                `${PK_T.yourHand}${trHand(you.eval.nameEn)}`,
                'rgba(8, 12, 20, 0.88)',
                null,
                '#4ade80',
                '800 12px "Cairo", sans-serif',
                150,
                22
            );
        }

        // Your 5 Crisp Jumbo-Index French Cards
        const gap = isCompact ? 6 : Math.max(10, Math.min(16, rx * 0.032));
        const maxCardsW = width - (isCompact ? 20 : 90);
        const cw = Math.max(46, Math.min(104, Math.floor((maxCardsW - 4 * gap) / 5)));
        const ch = cw * 1.35;
        const totalW = 5 * cw + 4 * gap;
        const cardsY = isCompact
            ? Math.max(bannerY + 46 + ch / 2, height - ch / 2 - (phase === 'DRAW' ? 30 : 12))
            : bannerY + 56 + ch / 2;
        const startX = cx - totalW / 2 + cw / 2;

        for (let i = 0; i < you.hand.length; i++) {
            const card = you.hand[i];
            const tx = startX + i * (cw + gap);
            const prog = Math.min(1, Math.max(0, (dealAnim - i * 0.06) / 0.55));
            const curX = (startX - cw) + (tx - (startX - cw)) * prog;
            if (you.folded) {
                drawCardBack(curX, cardsY, cw, ch, 0);
            } else {
                drawCardSprite(curX, cardsY, cw, ch, card, phase === 'DRAW' && card.change);
            }

            if (phase === 'DRAW' && !you.folded && !you.drew) {
                const pillY = cardsY + ch / 2 + 14;
                const pw = drawAutoPill(
                    curX,
                    pillY,
                    card.change ? PK_T.change : PK_T.keep,
                    card.change ? '#b91c1c' : '#1e293b',
                    card.change ? '#fca5a5' : 'rgba(255,255,255,0.28)',
                    '#ffffff',
                    '800 11px "Cairo", sans-serif',
                    Math.round(cw * 0.88),
                    22
                );
                cardHitboxes.push({
                    idx: i,
                    x1: Math.min(curX - cw / 2, curX - pw / 2),
                    y1: cardsY - ch / 2 - 14,
                    x2: Math.max(curX + cw / 2, curX + pw / 2),
                    y2: pillY + 14,
                });
            }
        }

        const avR = isCompact ? 16 : Math.max(24, Math.min(32, width * 0.028));
        const activeCount = PLAYERS.length;
        const seatLayouts = isCompact
            ? [
                { idx: 1, x: width * 0.13,  y: 78, layout: 'mobile' },
                { idx: 2, x: width * 0.375, y: 74, layout: 'mobile' },
                { idx: 3, x: width * 0.625, y: 74, layout: 'mobile' },
                { idx: 4, x: width * 0.87,  y: 78, layout: 'mobile' },
            ]
            : [
                { idx: 2, x: cx - rx * 0.52, y: cy - ry - 14, layout: 'top' },
                { idx: 3, x: cx + rx * 0.44, y: cy - ry - 14, layout: 'top' },
                { idx: 1, x: cx - rx - 14,   y: cy + 10,      layout: 'side' },
                { idx: 4, x: cx + rx + 14,   y: cy + 10,      layout: 'side' },
            ];
        for (const sc of seatLayouts) {
            if (sc.idx < activeCount) {
                drawSeat(PLAYERS[sc.idx], sc.idx, sc.x, sc.y, avR, time, sc.layout);
            }
        }

        // Dealer 'D' badge
        const dealerMap = {
            0: { x: cx - totalW / 2 - 22, y: cardsY },
            1: { x: cx - rx * 0.72, y: cy + 44 },
            2: { x: cx - rx * 0.62, y: potY },
            3: { x: cx + rx * 0.62, y: potY },
            4: { x: cx + rx * 0.72, y: cy + 44 },
        };
        const dPos = dealerMap[dealerIdx] || dealerMap[3];
        ctx.save();
        ctx.translate(dPos.x, dPos.y);
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#451a03';
        ctx.font = '900 12px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('D', 0, 0.5);
        ctx.restore();

        if (phase === 'SHOWDOWN') {
            drawShowdownShowcase(cx, cy, time);
        }

        ctx.restore();
        requestAnimationFrame(render);
    }

    canvas.addEventListener('click', (e) => {
        if (phase !== 'DRAW' || turnIdx !== 0 || PLAYERS[0].drew || PLAYERS[0].folded) return;
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        for (const box of cardHitboxes) {
            if (mx >= box.x1 && mx <= box.x2 && my >= box.y1 && my <= box.y2) {
                const card = PLAYERS[0].hand[box.idx];
                const curSelected = PLAYERS[0].hand.filter((c) => c.change).length;
                if (!card.change && curSelected >= 3) return;
                card.change = !card.change;
                playCardFlick();
                syncUI();
                break;
            }
        }
    });

    const ONLINE_CFG = window.POKER_ROOM_CONFIG || null;

    function mapSuit(suitName) {
        return SUITS.find((s) => s.name === suitName) || SUITS[0];
    }

    function applyOnlinePokerState(srv) {
        if (!srv || !Array.isArray(srv.players)) return;
        const myIdx = Math.max(0, srv.your_index || 0);
        const n = srv.players.length;
        const palettes = [
            { skin: '#ecc098', hair: '#451a03', shirt: '#15803d', ring: '#eab308', acc: 'headphones', blinkAt: 3.9 },
            { skin: '#f4c29f', hair: '#111827', shirt: '#dc2626', ring: '#3b82f6', acc: 'none', blinkAt: 1.4 },
            { skin: '#f9cbb0', hair: '#6b3410', shirt: '#1e293b', ring: '#f59e0b', acc: 'female', blinkAt: 3.1 },
            { skin: '#f2be96', hair: '#27272a', shirt: '#16a34a', ring: '#f59e0b', acc: 'cap', blinkAt: 2.0 },
        ];

        PLAYERS.length = 0;
        for (let offset = 0; offset < n; offset++) {
            const srvIdx = (myIdx + offset) % n;
            const sp = srv.players[srvIdx];
            const pal = palettes[offset % palettes.length];
            PLAYERS.push({
                id: `p_${srvIdx}`,
                srvIndex: srvIdx,
                name: sp.name,
                isYou: offset === 0,
                chips: sp.chips,
                bet: sp.bet,
                hand: Array.isArray(sp.hand) ? sp.hand.map((c) => ({ rank: c.rank, suit: mapSuit(c.suit), change: false })) : [],
                folded: !!sp.folded,
                acted: !!sp.acted,
                drew: !!sp.drew,
                statusText: sp.status_text || '',
                eval: sp.eval || null,
                ...pal,
            });
        }

        const toLocalIdx = (srvIdx) => (srvIdx - myIdx + n) % n;
        const prevPhase = phase;
        dealerIdx = toLocalIdx(srv.dealer_idx || 0);
        turnIdx = toLocalIdx(srv.current_turn || 0);
        phase = srv.phase || 'BETTING_1';
        if (phase === 'SHOWDOWN' && prevPhase !== 'SHOWDOWN') {
            showdownAnim = 0;
            playSuspenseDrum();
            setTimeout(() => playWinChime(), 750);
        }
        potAmount = srv.pot || 0;
        currentBet = srv.current_bet || 0;
        winnerIndices = (srv.winner_indices || []).map(toLocalIdx);
        if (phase === 'SHOWDOWN' && winnerIndices.length) {
            const names = winnerIndices.map((li) => PLAYERS[li]?.name || '').join(', ');
            winnerBannerText = `${PK_T.winnerPrefix}${names} — ${trHand(srv.winning_hand || '')}`;
        } else {
            winnerBannerText = '';
        }
        if (srv.last_event) pushLog(srv.last_event, 'gold');
        syncUI();
    }

    async function sendOnlinePokerAction(action, payload = {}) {
        if (!ONLINE_CFG) return;
        try {
            const res = await fetch(ONLINE_CFG.actionUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': ONLINE_CFG.csrfToken,
                },
                body: JSON.stringify({ action, ...payload }),
            });
            const data = await res.json();
            if (data.status === 'ok' && data.state) {
                applyOnlinePokerState(data.state);
            }
        } catch (_) {}
    }

    window.pokerActionCallOrCheck = function () {
        if (ONLINE_CFG) { sendOnlinePokerAction('call'); return; }
        if (turnIdx === 0 && (phase === 'BETTING_1' || phase === 'BETTING_2')) applyBetAction(0, 'call');
    };
    window.pokerActionRaise = function (amt) {
        if (ONLINE_CFG) { sendOnlinePokerAction('raise', { amount: amt || raiseStep }); return; }
        if (turnIdx === 0 && (phase === 'BETTING_1' || phase === 'BETTING_2')) applyBetAction(0, 'raise', amt || raiseStep);
    };
    window.pokerActionFold = function () {
        if (ONLINE_CFG) { sendOnlinePokerAction(phase === 'SHOWDOWN' ? 'new_hand' : 'fold'); return; }
        if (phase === 'SHOWDOWN') { startNewHand(); return; }
        if (turnIdx === 0 && !PLAYERS[0].folded) applyBetAction(0, 'fold');
    };
    window.pokerActionConfirmDraw = function () {
        if (ONLINE_CFG) {
            if (phase === 'SHOWDOWN') { sendOnlinePokerAction('new_hand'); return; }
            const discards = [];
            PLAYERS[0].hand.forEach((c, i) => { if (c.change) discards.push(i); });
            sendOnlinePokerAction('draw', { indices: discards });
            return;
        }
        if (phase === 'SHOWDOWN') { startNewHand(); return; }
        if (phase === 'DRAW' && turnIdx === 0 && !PLAYERS[0].drew) {
            const discards = [];
            PLAYERS[0].hand.forEach((c, i) => { if (c.change) discards.push(i); });
            applyDrawAction(0, discards);
        }
    };
    window.pokerStartNewHand = function () {
        if (ONLINE_CFG) { sendOnlinePokerAction('new_hand'); return; }
        startNewHand();
    };
    window.pokerToggleMute = function () { muted = !muted; return muted; };

    if (ONLINE_CFG && ONLINE_CFG.initialState) {
        applyOnlinePokerState(ONLINE_CFG.initialState);
        const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
        try {
            const ws = new WebSocket(`${proto}//${location.host}${ONLINE_CFG.wsPath}`);
            ws.onmessage = (ev) => {
                try {
                    const msg = JSON.parse(ev.data);
                    if (msg.type === 'table_update' && msg.state) applyOnlinePokerState(msg.state);
                } catch (_) {}
            };
        } catch (_) {}
        setInterval(async () => {
            try {
                const r = await fetch(ONLINE_CFG.stateUrl);
                const d = await r.json();
                if (d.status === 'ok' && d.state) applyOnlinePokerState(d.state);
            } catch (_) {}
        }, 3500);
    } else {
        startNewHand();
    }
    requestAnimationFrame(render);
})();
