/**
 * CoffeDZ Dominoes Café Pro 2D — Exact Continuous Connected-Chain Engine
 * Guarantees:
 *   - Matching pip halves ALWAYS touch face-to-face (e.g., 5 touches 5, 3 touches 3).
 *   - ZERO gaps and ZERO separated rows: seamless 90-degree L-turns around table edges.
 *   - Unique comic personality metadata for all 28 Double-Six tiles.
 */

export const TILE_PERSONALITIES = {
    '0-0': { name: 'الصابونة', mood: 'dizzy', accent: '#64748b', icon: '🧼' },
    '0-1': { name: 'نقطة بداية', mood: 'wink', accent: '#ef4444', icon: '☝️' },
    '0-2': { name: 'فنجان فارغ', mood: 'sleepy', accent: '#16a34a', icon: '☕' },
    '0-3': { name: 'ثلاثي خفيف', mood: 'happy', accent: '#d97706', icon: '🌤️' },
    '0-4': { name: 'رباعي هادئ', mood: 'chill', accent: '#2563eb', icon: '🧊' },
    '0-5': { name: 'خمسة ونص', mood: 'smirk', accent: '#7c3aed', icon: '😏' },
    '0-6': { name: 'الوحش الأبيض', mood: 'shocked', accent: '#0f172a', icon: '😮' },
    '1-1': { name: 'العين السحرية', mood: 'monocle', accent: '#dc2626', icon: '🧐' },
    '1-2': { name: 'ثنائي مرح', mood: 'happy', accent: '#15803d', icon: '😄' },
    '1-3': { name: 'المتواضع', mood: 'chill', accent: '#b45309', icon: '🙂' },
    '1-4': { name: 'السريع', mood: 'wink', accent: '#1d4ed8', icon: '⚡' },
    '1-5': { name: 'الفنان', mood: 'smirk', accent: '#7e22ce', icon: '🎨' },
    '1-6': { name: 'الطويل', mood: 'cool', accent: '#0f172a', icon: '🕶️' },
    '2-2': { name: 'التوأم الأخضر', mood: 'happy', accent: '#15803d', icon: '👯' },
    '2-3': { name: 'وسط الميدان', mood: 'smirk', accent: '#b45309', icon: '⚽' },
    '2-4': { name: 'المتوازن', mood: 'chill', accent: '#1d4ed8', icon: '⚖️' },
    '2-5': { name: 'المفاجأة', mood: 'shocked', accent: '#7e22ce', icon: '🎁' },
    '2-6': { name: 'العنيد', mood: 'angry', accent: '#0f172a', icon: '😤' },
    '3-3': { name: 'ثلاثة بالثلاثة', mood: 'cool', accent: '#d97706', icon: '🌟' },
    '3-4': { name: 'المشغول', mood: 'wink', accent: '#2563eb', icon: '📱' },
    '3-5': { name: 'المشاغب', mood: 'smirk', accent: '#7c3aed', icon: '😜' },
    '3-6': { name: 'الخطير', mood: 'angry', accent: '#0f172a', icon: '🔥' },
    '4-4': { name: 'المربع الذهبي', mood: 'monocle', accent: '#1d4ed8', icon: '💎' },
    '4-5': { name: 'صاحب الحظ', mood: 'happy', accent: '#7e22ce', icon: '🍀' },
    '4-6': { name: 'الثقيل', mood: 'sweat', accent: '#0f172a', icon: '🏋️' },
    '5-5': { name: 'الخامس البطل', mood: 'hero', accent: '#7e22ce', icon: '🦸' },
    '5-6': { name: 'الحكيم', mood: 'sweat', accent: '#0f172a', icon: '🧠' },
    '6-6': { name: 'الباشا الملك', mood: 'king', accent: '#b45309', icon: '👑' },
};

export function getTilePersonality(a, b) {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    return TILE_PERSONALITIES[`${lo}-${hi}`] || { name: `${lo}-${hi}`, mood: 'happy', accent: '#334155', icon: '🎲' };
}

export class DominoEngine {
    constructor() {
        this.players = [];
        this.boneyard = [];
        this.chain = []; // Ordered left-to-right: { id, a, b, leftVal, rightVal, isDouble, x, y, angle }
        this.anchorIdx = 0;
        this.leftEnd = null;
        this.rightEnd = null;
        this.currentPlayer = 0;
        this.roundNumber = 1;
        this.targetScore = 100;
        this.roundWinner = null;
        this.matchWinner = null;
        this.blocked = false;
        this.consecutivePasses = 0;
        this.lastAction = null;
        this.mode = 'vs1bot';
        this.aiLevel = 'medium';
        this._leftMarker = { side: 'left', x: 0, y: 0, angle: 0, needed: null };
        this._rightMarker = { side: 'right', x: 0, y: 0, angle: 0, needed: null };
    }

    static createDeck() {
        const deck = [];
        let id = 0;
        for (let a = 0; a <= 6; a++) {
            for (let b = a; b <= 6; b++) {
                deck.push({ id: id++, a, b, isDouble: a === b, pips: a + b });
            }
        }
        return deck;
    }

    static shuffle(arr) {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    startNewMatch({ mode = 'vs1bot', aiLevel = 'medium', targetScore = 100 } = {}) {
        this.mode = mode;
        this.aiLevel = aiLevel;
        this.targetScore = targetScore;
        this.roundNumber = 1;
        this.matchWinner = null;

        if (mode === 'vs3bots') {
            this.players = [
                { index: 0, seat: 0, name: 'أنت', isBot: false, hand: [], score: 0, avatar: 'hat' },
                { index: 1, seat: 1, name: 'عمي صالح', isBot: true, hand: [], score: 0, avatar: 'chechia' },
                { index: 2, seat: 2, name: 'كريم مول الدومينو', isBot: true, hand: [], score: 0, avatar: 'shades' },
                { index: 3, seat: 3, name: 'أمين الساكت', isBot: true, hand: [], score: 0, avatar: 'cap' },
            ];
        } else if (mode === 'local2') {
            this.players = [
                { index: 0, seat: 0, name: 'اللاعب 1', isBot: false, hand: [], score: 0, avatar: 'hat' },
                { index: 1, seat: 2, name: 'اللاعب 2', isBot: false, hand: [], score: 0, avatar: 'chechia' },
            ];
        } else {
            this.players = [
                { index: 0, seat: 0, name: 'أنت', isBot: false, hand: [], score: 0, avatar: 'hat' },
                { index: 1, seat: 2, name: 'معلم القهوة', isBot: true, hand: [], score: 0, avatar: 'chechia' },
            ];
        }

        this.startRound(null);
    }

    startRound(startingPlayerIndex = null) {
        const deck = DominoEngine.shuffle(DominoEngine.createDeck());
        for (const p of this.players) {
            p.hand = deck.splice(0, 7);
        }
        this.boneyard = deck;
        this.chain = [];
        this.anchorIdx = 0;
        this.leftEnd = null;
        this.rightEnd = null;
        this.roundWinner = null;
        this.blocked = false;
        this.consecutivePasses = 0;
        this.lastAction = null;

        if (startingPlayerIndex !== null && this.players[startingPlayerIndex]) {
            this.currentPlayer = startingPlayerIndex;
        } else {
            let bestPlayer = 0;
            let bestScore = -1;
            for (const p of this.players) {
                for (const t of p.hand) {
                    const s = (t.isDouble ? 100 : 0) + t.pips;
                    if (s > bestScore) {
                        bestScore = s;
                        bestPlayer = p.index;
                    }
                }
            }
            this.currentPlayer = bestPlayer;
        }
    }

    getCurrentPlayer() {
        return this.players[this.currentPlayer];
    }

    canPlayTileOnSide(tile, side) {
        if (this.chain.length === 0) return true;
        const target = side === 'left' ? this.leftEnd : this.rightEnd;
        return tile.a === target || tile.b === target;
    }

    getValidSides(tile) {
        if (this.chain.length === 0) return ['right'];
        const sides = [];
        if (this.canPlayTileOnSide(tile, 'left')) sides.push('left');
        if (this.canPlayTileOnSide(tile, 'right')) sides.push('right');
        return sides;
    }

    getValidMoves(playerIndex = this.currentPlayer) {
        if (this.roundWinner !== null || this.matchWinner !== null) return [];
        const p = this.players[playerIndex];
        if (!p) return [];
        const moves = [];
        for (const tile of p.hand) {
            const sides = this.getValidSides(tile);
            if (sides.length > 0) moves.push({ tile, sides });
        }
        return moves;
    }

    playTile(playerIndex, tileId, preferredSide = 'right') {
        if (playerIndex !== this.currentPlayer || this.roundWinner !== null) return null;
        const player = this.players[playerIndex];
        const idx = player.hand.findIndex((t) => t.id === tileId);
        if (idx === -1) return null;
        const tile = player.hand[idx];

        const validSides = this.getValidSides(tile);
        if (validSides.length === 0) return null;

        const side = validSides.includes(preferredSide) ? preferredSide : validSides[0];
        player.hand.splice(idx, 1);
        this.consecutivePasses = 0;

        let placed;
        if (this.chain.length === 0) {
            placed = { ...tile, leftVal: tile.a, rightVal: tile.b };
            this.chain.push(placed);
            this.anchorIdx = 0;
            this.leftEnd = tile.a;
            this.rightEnd = tile.b;
        } else if (side === 'left') {
            const leftVal = tile.b === this.leftEnd ? tile.a : tile.b;
            const rightVal = this.leftEnd;
            placed = { ...tile, leftVal, rightVal };
            this.chain.unshift(placed);
            this.anchorIdx += 1;
            this.leftEnd = leftVal;
        } else {
            const leftVal = this.rightEnd;
            const rightVal = tile.a === this.rightEnd ? tile.b : tile.a;
            placed = { ...tile, leftVal, rightVal };
            this.chain.push(placed);
            this.rightEnd = rightVal;
        }

        this.recomputeLayout();
        this.lastAction = { type: 'play', playerIndex, tile: placed, side };

        if (player.hand.length === 0) {
            return this._finishRound(playerIndex, false);
        }

        this._advanceTurn();
        return { ok: true, placed, side, roundEnded: false };
    }

    drawFromBoneyard(playerIndex = this.currentPlayer) {
        if (playerIndex !== this.currentPlayer || this.roundWinner !== null) return null;
        if (this.boneyard.length === 0 || this.getValidMoves(playerIndex).length > 0) return null;
        const tile = this.boneyard.pop();
        this.players[playerIndex].hand.push(tile);
        this.lastAction = { type: 'draw', playerIndex, tile };
        return { ok: true, tile, remainingBoneyard: this.boneyard.length };
    }

    passTurn(playerIndex = this.currentPlayer) {
        if (playerIndex !== this.currentPlayer || this.roundWinner !== null) return null;
        if (this.getValidMoves(playerIndex).length > 0 || this.boneyard.length > 0) return null;

        this.consecutivePasses += 1;
        this.lastAction = { type: 'pass', playerIndex };

        if (this.consecutivePasses >= this.players.length) {
            let bestIdx = 0;
            let bestPips = Infinity;
            for (const p of this.players) {
                const sum = DominoEngine.handPips(p.hand);
                if (sum < bestPips) {
                    bestPips = sum;
                    bestIdx = p.index;
                }
            }
            return this._finishRound(bestIdx, true);
        }

        this._advanceTurn();
        return { ok: true, passed: true, roundEnded: false };
    }

    _advanceTurn() {
        this.currentPlayer = (this.currentPlayer + 1) % this.players.length;
    }

    _finishRound(winnerIndex, blocked) {
        this.roundWinner = winnerIndex;
        this.blocked = blocked;
        let gainedPoints = 0;
        for (const p of this.players) {
            if (p.index !== winnerIndex) {
                gainedPoints += DominoEngine.handPips(p.hand);
            }
        }
        this.players[winnerIndex].score += gainedPoints;
        if (this.targetScore === 0 || this.players[winnerIndex].score >= this.targetScore) {
            this.matchWinner = winnerIndex;
        }
        return {
            ok: true,
            roundEnded: true,
            blocked,
            roundWinner: winnerIndex,
            gainedPoints,
            matchWinner: this.matchWinner,
        };
    }

    static handPips(hand) {
        return hand.reduce((sum, t) => sum + t.pips, 0);
    }

    /**
     * Exact 2D continuous connected-chain layout in normalized table coordinates (pixels at scale=1):
     *   - Tile size: L = 92, W = 46 (halfL = 46, halfW = 23), hairline gap = 2.
     *   - Local tile drawing convention: leftVal is at local (-halfL/2, 0), rightVal is at local (+halfL/2, 0).
     *   - Right wing moving in (dx, dy): angle = atan2(dy, dx) -> local -X touches previous tile!
     *   - Left wing moving in (dx, dy): angle = atan2(-dy, -dx) -> local +X touches previous tile!
     *   - Seamless 90-degree L-turns when approaching MAX_X = 330, ZERO gaps!
     */
    recomputeLayout() {
        const n = this.chain.length;
        if (n === 0) return;

        const HALF_L = 46;
        const HALF_W = 23;
        const GAP = 2;
        const MAX_X = 330;

        const anchor = this.chain[this.anchorIdx];
        anchor.x = 0;
        anchor.y = 0;
        anchor.angle = anchor.isDouble ? Math.PI / 2 : 0;

        const aSpan = anchor.isDouble ? HALF_W : HALF_L;

        const walkWing = (indices, startX, startY, initDx, turnSignY, isLeftWing) => {
            let ex = startX;
            let ey = startY;
            let dx = initDx;
            let dy = 0;
            let turnSteps = 0;
            let nextHorizDx = -initDx;

            for (const i of indices) {
                const t = this.chain[i];
                const needTurn = turnSteps === 0 && dy === 0 && Math.abs(ex + dx * (HALF_L * 2 + 10)) > MAX_X;

                if (needTurn) {
                    const prev = this.chain[isLeftWing ? i + 1 : i - 1];
                    const prevSpan = prev.isDouble ? HALF_W : HALF_L;
                    // Start vertical turn flush against the side of the previous tile's outer end
                    ex = prev.x + dx * (prevSpan - HALF_W);
                    ey = prev.y + turnSignY * HALF_W;
                    dx = 0;
                    dy = turnSignY;
                    turnSteps = 2; // 2 vertical tiles give comfortable clearance for the return row
                }

                const span = t.isDouble && turnSteps === 0 ? HALF_W : HALF_L;
                const cx = ex + dx * (span + GAP);
                const cy = ey + dy * (span + GAP);

                t.x = cx;
                t.y = cy;

                if (t.isDouble && turnSteps === 0) {
                    t.angle = Math.atan2(dy, dx) + Math.PI / 2;
                } else {
                    t.angle = isLeftWing ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx);
                }

                ex = cx + dx * span;
                ey = cy + dy * span;

                if (turnSteps > 0) {
                    turnSteps -= 1;
                    if (turnSteps === 0) {
                        ex = cx + nextHorizDx * HALF_W;
                        ey = cy + dy * (span - HALF_W);
                        dx = nextHorizDx;
                        dy = 0;
                        nextHorizDx *= -1;
                    }
                }
            }

            return { ex, ey, dx, dy };
        };

        const rightIndices = [];
        for (let i = this.anchorIdx + 1; i < n; i++) rightIndices.push(i);
        const rEnd = walkWing(rightIndices, aSpan, 0, 1, 1, false);

        const leftIndices = [];
        for (let i = this.anchorIdx - 1; i >= 0; i--) leftIndices.push(i);
        const lEnd = walkWing(leftIndices, -aSpan, 0, -1, -1, true);

        this._rightMarker = {
            side: 'right',
            x: rEnd.ex + rEnd.dx * (HALF_L + GAP),
            y: rEnd.ey + rEnd.dy * (HALF_L + GAP),
            angle: Math.atan2(rEnd.dy, rEnd.dx),
            needed: this.rightEnd,
        };
        this._leftMarker = {
            side: 'left',
            x: lEnd.ex + lEnd.dx * (HALF_L + GAP),
            y: lEnd.ey + lEnd.dy * (HALF_L + GAP),
            angle: Math.atan2(-lEnd.dy, -lEnd.dx),
            needed: this.leftEnd,
        };
    }

    getEndMarkers() {
        if (this.chain.length === 0) {
            return [{ side: 'right', x: 0, y: 0, angle: 0, needed: null }];
        }
        return [this._leftMarker, this._rightMarker];
    }

    chooseBotMove(playerIndex = this.currentPlayer) {
        const valid = this.getValidMoves(playerIndex);
        if (valid.length === 0) return null;

        if (this.aiLevel === 'easy') {
            const pick = valid[Math.floor(Math.random() * valid.length)];
            return { tileId: pick.tile.id, side: pick.sides[0] };
        }

        const hand = this.players[playerIndex].hand;
        const pipFreq = [0, 0, 0, 0, 0, 0, 0];
        for (const t of hand) {
            pipFreq[t.a] += 1;
            if (t.b !== t.a) pipFreq[t.b] += 1;
        }

        let bestMove = null;
        let bestScore = -Infinity;

        for (const m of valid) {
            for (const side of m.sides) {
                let score = m.tile.pips * 2.2;
                if (m.tile.isDouble) score += 8.0;

                let newEnd = m.tile.b;
                if (this.chain.length > 0) {
                    const target = side === 'left' ? this.leftEnd : this.rightEnd;
                    newEnd = m.tile.a === target ? m.tile.b : m.tile.a;
                }

                if (this.aiLevel === 'hard') {
                    score += pipFreq[newEnd] * 4.5;
                    const otherEnd = side === 'left' ? this.rightEnd : this.leftEnd;
                    if (otherEnd !== null && newEnd === otherEnd) score += 5.0;
                } else {
                    score += pipFreq[newEnd] * 2.0;
                }

                if (score > bestScore) {
                    bestScore = score;
                    bestMove = { tileId: m.tile.id, side };
                }
            }
        }
        return bestMove;
    }
}
