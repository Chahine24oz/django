/* ==========================================================================
   CoffeDZ LUDO 3D — Core Rules Engine, 3D Board Mapping & Smart Bot AI
   100% parity with CoffeDZ Ludo rules (games/ludo_engine.py):
   - 52-tile main track + 5 colored home-stretch tiles + Golden Center Finish (105)
   - Safe squares ONLY on the 4 start/arrow squares [0, 13, 26, 39]
   - Unlimited consecutive 6s (including re-roll if 6 cannot reach exact finish)
   - Optional capture (destroy 1 or multiple stacked enemies, or pass if roll > distance)
   - No extra roll on reaching finish or capturing (extra roll on 6 only)
   ========================================================================== */

export const COLORS = ['red', 'green', 'yellow', 'blue'];
export const PATH_LENGTH = 52;
export const STEPS_TO_HOME_ENTRY = 52;
export const HOME_PATH_START = 100;
export const HOME_PATH_LENGTH = 6; // 100..104 colored lane, 105 = Golden Finish
export const HOME_FINISH = HOME_PATH_START + HOME_PATH_LENGTH - 1; // 105
export const SAFE_POSITIONS = [0, 13, 26, 39];
export const HOME_ENTRY = { 0: 0, 1: 13, 2: 26, 3: 39 };

// Clockwise 52-tile main track in 15x15 board (row, col) coordinates.
// Matches 3D board tile coordinates: x = col - 7, z = row - 7.
export const MAIN_TRACK_RC = [
    // Red side -> Top (0..12)
    [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
    [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
    [0, 7], [0, 8],
    // Green side -> Right (13..25)
    [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
    [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
    [7, 14], [8, 14],
    // Yellow side -> Bottom (26..38)
    [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
    [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
    [14, 7], [14, 6],
    // Blue side -> Left (39..51)
    [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
    [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
    [7, 0], [6, 0],
];

// Colored Home Stretch (100..104) + Center Sanctuary Finish (105) per seat_index (0..3)
export const HOME_LANES_RC = {
    0: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6.35]], // Red
    1: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6.35, 7]], // Green
    2: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 7.65]], // Yellow
    3: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [7.65, 7]], // Blue
};

// Base pedestal world positions (x, y, z) relative to boardGroup, matching ludo3d_scene.js
export const BASE_SLOTS_3D = {
    0: [[-5.65, 0.76, -5.65], [-3.35, 0.76, -5.65], [-5.65, 0.76, -3.35], [-3.35, 0.76, -3.35]], // Red
    1: [[3.35, 0.76, -5.65],  [5.65, 0.76, -5.65],  [3.35, 0.76, -3.35],  [5.65, 0.76, -3.35]],  // Green
    2: [[3.35, 0.76, 3.35],   [5.65, 0.76, 3.35],   [3.35, 0.76, 5.65],   [5.65, 0.76, 5.65]],   // Yellow
    3: [[-5.65, 0.76, 3.35],  [-3.35, 0.76, 3.35],  [-5.65, 0.76, 5.65],  [-3.35, 0.76, 5.65]],  // Blue
};

export const BASE_YAW = {
    0: Math.PI * 0.25,
    1: -Math.PI * 0.25,
    2: -Math.PI * 0.75,
    3: Math.PI * 0.75,
};

// Convert any logical position (-1, 0..51, 100..105) into 3D boardGroup coordinates {x, y, z}
export function positionToWorld3D(seatIndex, tokenIndex, pos) {
    if (pos === -1) {
        const [bx, by, bz] = BASE_SLOTS_3D[seatIndex][tokenIndex];
        return { x: bx, y: by, z: bz };
    }
    if (pos >= 0 && pos < PATH_LENGTH) {
        const [r, c] = MAIN_TRACK_RC[pos];
        return { x: c - 7, y: 0.56, z: r - 7 };
    }
    if (pos >= HOME_PATH_START && pos <= HOME_FINISH) {
        const laneIdx = pos - HOME_PATH_START;
        const [r, c] = HOME_LANES_RC[seatIndex][laneIdx];
        if (pos === HOME_FINISH) {
            // Arrange finished tokens neatly around their side of the golden sanctuary
            const spread = (tokenIndex - 1.5) * 0.34;
            const isHoriz = seatIndex === 1 || seatIndex === 3;
            return {
                x: (c - 7) + (isHoriz ? spread : 0),
                y: 0.78,
                z: (r - 7) + (isHoriz ? 0 : spread),
            };
        }
        return { x: c - 7, y: 0.56, z: r - 7 };
    }
    return { x: 0, y: 0.56, z: 0 };
}

export class Ludo3DEngine {
    constructor(playerConfigs) {
        this.reset(playerConfigs);
    }

    reset(playerConfigs) {
        const defaults = [
            { seatIndex: 0, color: 'red',    name: 'أنت (الأحمر)',    isBot: false },
            { seatIndex: 1, color: 'green',  name: 'بوت الأخضر',      isBot: true },
            { seatIndex: 2, color: 'yellow', name: 'بوت الأصفر',      isBot: true },
            { seatIndex: 3, color: 'blue',   name: 'بوت الأزرق',      isBot: true },
        ];
        const cfgs = playerConfigs && playerConfigs.length >= 2 ? playerConfigs : defaults;
        this.players = cfgs.map((c, idx) => ({
            playerIndex: idx,
            seatIndex: c.seatIndex,
            color: c.color || COLORS[c.seatIndex],
            name: c.name,
            isBot: Boolean(c.isBot),
            captures: 0,
            capturedCount: 0,
            sixes: 0,
            rolls: 0,
            tokens: [0, 1, 2, 3].map((ti) => ({
                tokenIndex: ti,
                position: -1,
                completedLap: false,
            })),
        }));
        this.currentPlayer = 0;
        this.diceValue = null;
        this.winner = null;
        this.pendingCapture = null;
    }

    getCurrentPlayer() {
        return this.players[this.currentPlayer];
    }

    isSafe(pos) {
        return SAFE_POSITIONS.includes(pos);
    }

    isOnMainTrack(pos) {
        return pos >= 0 && pos < PATH_LENGTH;
    }

    getStepsTaken(token, player) {
        if (token.position === -1) return -1;
        if (token.position === HOME_FINISH) return STEPS_TO_HOME_ENTRY + HOME_PATH_LENGTH; // 58
        if (token.position >= HOME_PATH_START) {
            return STEPS_TO_HOME_ENTRY + 1 + (token.position - HOME_PATH_START);
        }
        const startPos = HOME_ENTRY[player.seatIndex];
        if (token.position === startPos && token.completedLap) {
            return STEPS_TO_HOME_ENTRY; // 52
        }
        return (token.position - startPos + PATH_LENGTH) % PATH_LENGTH;
    }

    getPlayerProgressPct(playerIndex) {
        const player = this.players[playerIndex];
        if (!player) return 0;
        if (player.tokens.every((t) => t.position === HOME_FINISH)) return 100;
        const maxPerToken = STEPS_TO_HOME_ENTRY + HOME_PATH_LENGTH + 1; // 59
        const maxTotal = maxPerToken * 4;
        let total = 0;
        for (const tk of player.tokens) {
            const steps = this.getStepsTaken(tk, player);
            if (steps >= 0) total += steps + 1;
        }
        return Math.max(0, Math.min(100, Math.round((total / maxTotal) * 100)));
    }

    getMovePath(token, dice, player) {
        if (!dice || dice <= 0 || token.position === HOME_FINISH) return [];
        if (token.position === -1) {
            return dice === 6 ? [HOME_ENTRY[player.seatIndex]] : [];
        }
        if (this.isOnMainTrack(token.position)) {
            const startPos = HOME_ENTRY[player.seatIndex];
            const stepsTaken = this.getStepsTaken(token, player);
            const newSteps = stepsTaken + dice;
            const maxSteps = STEPS_TO_HOME_ENTRY + HOME_PATH_LENGTH; // 58
            if (newSteps > maxSteps) return [];
            const path = [];
            for (let s = stepsTaken + 1; s <= newSteps; s++) {
                if (s <= STEPS_TO_HOME_ENTRY) {
                    path.push((startPos + s) % PATH_LENGTH);
                } else {
                    path.push(HOME_PATH_START + (s - STEPS_TO_HOME_ENTRY - 1));
                }
            }
            return path;
        }
        if (token.position >= HOME_PATH_START && token.position < HOME_FINISH) {
            const stretchIdx = token.position - HOME_PATH_START;
            const newIdx = stretchIdx + dice;
            if (newIdx > HOME_PATH_LENGTH - 1) return [];
            const path = [];
            for (let i = stretchIdx + 1; i <= newIdx; i++) {
                path.push(HOME_PATH_START + i);
            }
            return path;
        }
        return [];
    }

    getValidMoves(playerIndex, dice) {
        const player = this.players[playerIndex];
        if (!player || !dice) return [];
        return player.tokens
            .filter((t) => this.getMovePath(t, dice, player).length > 0)
            .map((t) => t.tokenIndex);
    }

    getCapturableEnemies(playerIndex, targetPos) {
        if (!this.isOnMainTrack(targetPos) || this.isSafe(targetPos)) return [];
        const enemies = [];
        for (const p of this.players) {
            if (p.playerIndex === playerIndex) continue;
            for (const t of p.tokens) {
                if (t.position === targetPos) {
                    enemies.push({ playerIndex: p.playerIndex, seatIndex: p.seatIndex, tokenIndex: t.tokenIndex, player: p, token: t });
                }
            }
        }
        return enemies;
    }

    rollDice(forcedValue = null) {
        if (this.winner !== null || this.pendingCapture) return null;
        const val = forcedValue || (1 + Math.floor(Math.random() * 6));
        const player = this.getCurrentPlayer();
        this.diceValue = val;
        player.rolls += 1;
        if (val === 6) player.sixes += 1;

        const validMoves = this.getValidMoves(this.currentPlayer, val);
        if (validMoves.length === 0) {
            // CoffeDZ rule: If player rolled 6 and has tokens in final home stretch that cannot fit 6, allow re-roll!
            const hasHomeStretch = player.tokens.some(
                (t) => t.position >= HOME_PATH_START && t.position < HOME_FINISH
            );
            const rerollSix = val === 6 && hasHomeStretch;
            this.diceValue = null;
            if (!rerollSix) {
                this.advanceTurn();
            }
            return { dice: val, validMoves: [], rerollSix, turnPassed: !rerollSix };
        }
        return { dice: val, validMoves, rerollSix: false, turnPassed: false };
    }

    moveToken(tokenIndex) {
        if (this.winner !== null || this.pendingCapture || !this.diceValue) return null;
        const player = this.getCurrentPlayer();
        const token = player.tokens[tokenIndex];
        const dice = this.diceValue;
        const path = this.getMovePath(token, dice, player);
        if (!path.length) return null;

        const fromPos = token.position;
        const targetPos = path[path.length - 1];
        const startPos = HOME_ENTRY[player.seatIndex];

        if (fromPos !== -1 && this.isOnMainTrack(fromPos)) {
            const stepsAfter = this.getStepsTaken(token, player) + dice;
            if (stepsAfter >= STEPS_TO_HOME_ENTRY) {
                token.completedLap = true;
            }
        } else if (fromPos === -1) {
            token.completedLap = false;
        }
        token.position = targetPos;
        const finishedNow = targetPos === HOME_FINISH;

        // Check capturable enemies on target square
        const enemies = this.getCapturableEnemies(this.currentPlayer, targetPos);
        const keepTurn = (dice === 6);
        this.diceValue = null;

        if (player.tokens.every((t) => t.position === HOME_FINISH)) {
            this.winner = this.currentPlayer;
            return {
                playerIndex: player.playerIndex,
                seatIndex: player.seatIndex,
                tokenIndex,
                fromPos,
                path,
                targetPos,
                finishedNow,
                enemies: [],
                pendingCapture: false,
                keepTurn: false,
                winner: this.winner,
            };
        }

        if (enemies.length > 0) {
            this.pendingCapture = {
                attackerIndex: this.currentPlayer,
                attackerSeat: player.seatIndex,
                attackerTokenIndex: tokenIndex,
                targetPos,
                enemies: enemies.map((e) => ({
                    playerIndex: e.playerIndex,
                    seatIndex: e.seatIndex,
                    tokenIndex: e.tokenIndex,
                    name: e.player.name,
                    color: e.player.color,
                })),
                keepTurn,
            };
            return {
                playerIndex: player.playerIndex,
                seatIndex: player.seatIndex,
                tokenIndex,
                fromPos,
                path,
                targetPos,
                finishedNow,
                enemies: this.pendingCapture.enemies,
                pendingCapture: true,
                keepTurn,
                winner: null,
            };
        }

        if (!keepTurn) {
            this.advanceTurn();
        }
        return {
            playerIndex: player.playerIndex,
            seatIndex: player.seatIndex,
            tokenIndex,
            fromPos,
            path,
            targetPos,
            finishedNow,
            enemies: [],
            pendingCapture: false,
            keepTurn,
            winner: null,
        };
    }

    resolveCapture(shouldCapture) {
        if (!this.pendingCapture) return null;
        const pc = this.pendingCapture;
        this.pendingCapture = null;
        const captured = [];

        if (shouldCapture) {
            const attacker = this.players[pc.attackerIndex];
            for (const e of pc.enemies) {
                const victim = this.players[e.playerIndex];
                const tk = victim.tokens[e.tokenIndex];
                tk.position = -1;
                tk.completedLap = false;
                attacker.captures += 1;
                victim.capturedCount += 1;
                captured.push({ ...e });
            }
        }

        if (!pc.keepTurn) {
            this.advanceTurn();
        }
        return { captured, spared: !shouldCapture, keepTurn: pc.keepTurn, attacker: pc };
    }

    advanceTurn() {
        const n = this.players.length;
        for (let i = 1; i <= n; i++) {
            const next = (this.currentPlayer + i) % n;
            if (!this.players[next].tokens.every((t) => t.position === HOME_FINISH)) {
                this.currentPlayer = next;
                return next;
            }
        }
        return this.currentPlayer;
    }

    // Smart Bot Move Selector
    chooseBotMove(playerIndex, dice) {
        const valid = this.getValidMoves(playerIndex, dice);
        if (!valid.length) return null;
        if (valid.length === 1) return valid[0];

        const player = this.players[playerIndex];
        let bestToken = valid[0];
        let bestScore = -1e9;

        for (const ti of valid) {
            const tk = player.tokens[ti];
            const path = this.getMovePath(tk, dice, player);
            const target = path[path.length - 1];
            let score = 0;

            if (target === HOME_FINISH) score += 120;
            const enemies = this.getCapturableEnemies(playerIndex, target);
            if (enemies.length > 0) score += 95 * enemies.length;
            if (tk.position === -1 && dice === 6) score += 62;
            if (target >= HOME_PATH_START && tk.position < HOME_PATH_START) score += 55;
            if (this.isOnMainTrack(target) && this.isSafe(target)) score += 32;

            // Escape danger if currently unsafe and an opponent is 1..6 steps behind
            if (this.isOnMainTrack(tk.position) && !this.isSafe(tk.position)) {
                const inDanger = this.players.some((op) =>
                    op.playerIndex !== playerIndex &&
                    op.tokens.some((ot) => {
                        if (!this.isOnMainTrack(ot.position)) return false;
                        const d = (tk.position - ot.position + PATH_LENGTH) % PATH_LENGTH;
                        return d >= 1 && d <= 6;
                    })
                );
                if (inDanger) score += 40;
            }

            // Prefer advancing tokens closer to home
            const steps = this.getStepsTaken(tk, player);
            score += Math.max(0, steps) * 0.6 + Math.random() * 4;

            if (score > bestScore) {
                bestScore = score;
                bestToken = ti;
            }
        }
        return bestToken;
    }
}
