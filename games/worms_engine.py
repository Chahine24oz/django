"""
CoffeDZ Worms — Server-Authoritative 2D Side-View Artillery Engine.

Features:
- Real destructible bitmap terrain (640x340 collision grid at 2px resolution = 1280x680 world)
  reconstructed deterministically from (map_id, seed, craters) so all 4 clients share
  identical crater deformation & collision geometry with tiny WebSocket payloads.
- 4 themed environments: meadow, desert, arctic, volcano.
- Up to 4 online players (teams), 4 worms per team (up to 16 worms).
- Physics-based movement, slope climbing, jumping, gravity, wind, knockback, water drowning.
- 6 authentic weapons: Bazooka, Grenade, Dynamite, Shotgun (2 shots), Air Strike, Baseball Bat.
- Turn timer, victory conditions, player statistics, and tactical AI bots.
"""
from __future__ import annotations

import math
import random
import time
from typing import Dict, List, Optional, Tuple

# =============================================================================
# World & Terrain Constants (Logical 1280 x 680, Collision Grid 640 x 340)
# =============================================================================
W = 1280
H = 680
SCALE = 2
GW = W // SCALE   # 640
GH = H // SCALE   # 340
WATER_Y = 634
WORM_R = 13.0
WORMS_PER_TEAM = 2
GRAVITY = 520.0   # px/s^2
TURN_DURATION = 30.0

TEAM_COLORS = ['#ef4444', '#06b6d4', '#f59e0b', '#a855f7']
TEAM_NAMES = ['Red', 'Cyan', 'Gold', 'Violet']

WORM_NAME_POOL = [
    'Spud', 'Noodle', 'Turbo', 'Biscuit', 'Chico', 'Zaki', 'Milo', 'Kiko',
    'Rambo', 'Pesto', 'Taco', 'Gino', 'Sami', 'Lulu', 'Bobo', 'Rico',
]

MAPS = {
    'meadow': {
        'label': 'Emerald Hills',
        'sky_top': '#1e40af',
        'sky_bot': '#7dd3fc',
        'top_color': '#22c55e',
        'soil_color': '#78350f',
        'deep_color': '#451a03',
        'water_color': '#0284c7',
    },
    'desert': {
        'label': 'Sahara Dunes',
        'sky_top': '#7c2d12',
        'sky_bot': '#fdba74',
        'top_color': '#f59e0b',
        'soil_color': '#b45309',
        'deep_color': '#78350f',
        'water_color': '#0ea5e9',
    },
    'arctic': {
        'label': 'Frostbite Glacier',
        'sky_top': '#0f172a',
        'sky_bot': '#38bdf8',
        'top_color': '#f8fafc',
        'soil_color': '#60a5fa',
        'deep_color': '#1e3a8a',
        'water_color': '#0369a1',
    },
    'volcano': {
        'label': 'Magma Island',
        'sky_top': '#1c1917',
        'sky_bot': '#991b1b',
        'top_color': '#57534e',
        'soil_color': '#292524',
        'deep_color': '#1c1917',
        'water_color': '#ea580c',
    },
}

WEAPONS = {
    'bazooka': {
        'name': 'Bazooka',
        'ammo': -1,      # unlimited
        'radius': 48,
        'damage': 46,
        'wind': True,
        'icon': '🚀',
    },
    'grenade': {
        'name': 'Grenade',
        'ammo': -1,
        'radius': 54,
        'damage': 52,
        'wind': False,
        'icon': '💣',
    },
    'dynamite': {
        'name': 'Dynamite',
        'ammo': 2,
        'radius': 76,
        'damage': 75,
        'wind': False,
        'icon': '🧨',
    },
    'shotgun': {
        'name': 'Shotgun',
        'ammo': 4,
        'radius': 22,
        'damage': 28,
        'wind': False,
        'icon': '🔫',
    },
    'airstrike': {
        'name': 'Air Strike',
        'ammo': 1,
        'radius': 40,
        'damage': 32,
        'wind': True,
        'icon': '✈️',
    },
    'bat': {
        'name': 'Baseball Bat',
        'ammo': 3,
        'radius': 0,
        'damage': 30,
        'wind': False,
        'icon': '🏏',
    },
}


def get_constants_payload() -> Dict:
    return {
        'W': W,
        'H': H,
        'SCALE': SCALE,
        'WATER_Y': WATER_Y,
        'WORM_R': WORM_R,
        'WORMS_PER_TEAM': WORMS_PER_TEAM,
        'GRAVITY': GRAVITY,
        'TURN_DURATION': TURN_DURATION,
        'MAPS': MAPS,
        'WEAPONS': WEAPONS,
        'TEAM_COLORS': TEAM_COLORS,
    }


# =============================================================================
# Deterministic Procedural Terrain & Real Crater Carving
# =============================================================================
def surface_height_at(x: float, map_id: str, seed: int) -> float:
    """
    Deterministic rugged base terrain height y(x) shared identically by server and JS client.
    Produces dramatic cliffs, steep ravines, jagged peaks, mesas, and tactical cover!
    """
    nx = x / float(W)
    # Steep island cliffs at left & right borders so worms can be launched into the sea
    edge = 1.0
    if nx < 0.065:
        edge = max(0.0, nx / 0.065)
    elif nx > 0.935:
        edge = max(0.0, (1.0 - nx) / 0.065)
    edge = edge * edge * (3.0 - 2.0 * edge)

    p1 = (seed * 0.73) % 6.28318
    p2 = (seed * 1.37) % 6.28318
    p3 = (seed * 2.11) % 6.28318

    if map_id == 'desert':
        # Steep stepped sandstone mesas + deep central canyon gorge
        raw = 250.0 + 135.0 * math.sin(nx * 6.8 + p1) + 65.0 * math.cos(nx * 14.0 + p2)
        terraced = round(raw / 44.0) * 44.0
        canyon = -135.0 * math.exp(-((nx - 0.50) ** 2) / 0.0055)
        crags = 24.0 * math.sin(nx * 36.0 + p3)
        h = max(90.0, terraced * 0.78 + raw * 0.22 + canyon + crags)
    elif map_id == 'arctic':
        # Razor-sharp jagged glacier peaks + deep icy crevasses
        tri1 = abs(((nx * 3.8 + p1 * 0.15) % 2.0) - 1.0)
        tri2 = abs(((nx * 9.2 + p2 * 0.2) % 2.0) - 1.0)
        crevasse1 = -125.0 * math.exp(-((nx - 0.34) ** 2) / 0.0032)
        crevasse2 = -115.0 * math.exp(-((nx - 0.68) ** 2) / 0.0035)
        h = max(85.0, 145.0 + tri1 * 215.0 + tri2 * 78.0 + crevasse1 + crevasse2)
    elif map_id == 'volcano':
        # Towering jagged twin volcanic peaks + deep smoking caldera valley
        peak_l = math.exp(-((nx - 0.26) ** 2) / 0.013) * 265.0
        peak_r = math.exp(-((nx - 0.74) ** 2) / 0.013) * 255.0
        caldera = -110.0 * math.exp(-((nx - 0.50) ** 2) / 0.009)
        jagged = 46.0 * math.sin(nx * 19.0 + p1) + 24.0 * math.cos(nx * 39.0 + p3)
        h = max(80.0, 170.0 + peak_l + peak_r + caldera + jagged)
    else:  # meadow — Dramatic Emerald Cliffs, terraced ledges & central ravine
        hills = 245.0 + 130.0 * math.sin(nx * 7.2 + p1) + 74.0 * math.cos(nx * 15.5 + p2)
        ravine = -120.0 * math.exp(-((nx - 0.48) ** 2) / 0.0045)
        ridges = 32.0 * math.sin(nx * 31.0 + p3) + 14.0 * math.cos(nx * 54.0 + p1)
        h = max(90.0, hills + ravine + ridges)

    elev = min(435.0, h) * edge
    return float(WATER_Y + 26.0 - elev)


def map_structures(map_id: str, seed: int) -> Dict:
    """
    Deterministic tactical map architecture shared 1:1 between Python server and JS client:
    - `bridges`: destructible arched rock/wood bridges spanning canyons [[x1, x2, y, thickness], ...]
    - `islands`: floating sky platforms [[cx, cy, rx, ry], ...]
    - `caves`: natural carved tunnels & overhangs [[cx, cy, r], ...]
    """
    rng = random.Random(seed + 404)
    if map_id == 'desert':
        bridges = [[510.0, 770.0, 395.0, 22.0]]
        islands = [[340.0, 205.0, 76.0, 22.0], [940.0, 215.0, 76.0, 22.0]]
        caves = [[245.0, 485.0, 36.0], [1035.0, 485.0, 36.0]]
    elif map_id == 'arctic':
        bridges = [[365.0, 520.0, 365.0, 20.0], [760.0, 915.0, 365.0, 20.0]]
        islands = [[640.0, 185.0, 96.0, 24.0]]
        caves = [[640.0, 470.0, 40.0], [220.0, 475.0, 32.0]]
    elif map_id == 'volcano':
        bridges = [[485.0, 795.0, 375.0, 24.0]]
        islands = [[640.0, 175.0, 88.0, 24.0]]
        caves = [[330.0, 455.0, 38.0], [950.0, 455.0, 38.0]]
    else:  # meadow — Emerald Fortress with central sky-bridge & floating island
        bridges = [[495.0, 785.0, 380.0, 22.0]]
        islands = [[640.0, 185.0, 94.0, 24.0], [250.0, 220.0, 62.0, 20.0]]
        caves = [[260.0, 470.0, 36.0], [1020.0, 470.0, 36.0]]

    # Subtle seed-based horizontal/vertical variance so every match feels fresh
    jitter_y = rng.uniform(-12.0, 12.0)
    bridges = [[b[0], b[1], round(b[2] + jitter_y, 1), b[3]] for b in bridges]
    return {'bridges': bridges, 'islands': islands, 'caves': caves}


def initial_natural_caves(map_id: str, seed: int) -> List[List[float]]:
    return map_structures(map_id, seed)['caves']


class TerrainMask:
    """Server-side 2D solid collision bitmap (640x340) supporting bridges, sky-islands & real craters."""

    def __init__(self, map_id: str, seed: int, craters: List[List[float]]):
        self.map_id = map_id
        self.seed = seed
        self.grid = bytearray(GW * GH)
        for gx in range(GW):
            wx = gx * SCALE + 1.0
            sy = surface_height_at(wx, map_id, seed)
            start_gy = max(0, min(GH, int(sy / SCALE)))
            for gy in range(start_gy, GH):
                self.grid[gy * GW + gx] = 1

        # Add destructible bridges & floating sky islands!
        structs = map_structures(map_id, seed)
        for x1, x2, by, thick in structs['bridges']:
            gx0 = max(0, int(x1 // SCALE))
            gx1 = min(GW - 1, int(x2 // SCALE))
            span = max(1.0, x2 - x1)
            for gx in range(gx0, gx1 + 1):
                wx = gx * SCALE
                t = (wx - x1) / span
                arch = math.sin(t * math.pi) * 16.0
                top_y = by - arch
                gy0 = max(0, int(top_y // SCALE))
                gy1 = min(GH - 1, int((top_y + thick) // SCALE))
                for gy in range(gy0, gy1 + 1):
                    self.grid[gy * GW + gx] = 1

        for cx, cy, rx, ry in structs['islands']:
            gx0 = max(0, int((cx - rx) // SCALE))
            gx1 = min(GW - 1, int((cx + rx) // SCALE))
            gy0 = max(0, int((cy - ry) // SCALE))
            gy1 = min(GH - 1, int((cy + ry) // SCALE))
            for gy in range(gy0, gy1 + 1):
                dy = (gy * SCALE - cy) / ry
                for gx in range(gx0, gx1 + 1):
                    dx = (gx * SCALE - cx) / rx
                    if dx * dx + dy * dy <= 1.0:
                        self.grid[gy * GW + gx] = 1

        for cr in craters:
            self.carve_crater(cr[0], cr[1], cr[2])

    def carve_crater(self, cx: float, cy: float, radius: float) -> None:
        if radius <= 0:
            return
        gcx = cx / SCALE
        gcy = cy / SCALE
        gr = radius / SCALE
        gr2 = gr * gr
        x0 = max(0, int(gcx - gr - 1))
        x1 = min(GW - 1, int(gcx + gr + 1))
        y0 = max(0, int(gcy - gr - 1))
        y1 = min(GH - 1, int(gcy + gr + 1))
        for gy in range(y0, y1 + 1):
            dy = gy - gcy
            dy2 = dy * dy
            row_off = gy * GW
            for gx in range(x0, x1 + 1):
                dx = gx - gcx
                if dx * dx + dy2 <= gr2:
                    self.grid[row_off + gx] = 0

    def is_solid(self, x: float, y: float) -> bool:
        if x < 0 or x >= W or y < 0:
            return False
        if y >= H:
            return False
        gx = int(x // SCALE)
        gy = int(y // SCALE)
        if gx < 0 or gx >= GW or gy < 0 or gy >= GH:
            return False
        return self.grid[gy * GW + gx] == 1

    def surface_normal(self, x: float, y: float) -> Tuple[float, float]:
        """Estimate true terrain outward normal around (x, y) for accurate grenade & worm bounces."""
        nx, ny = 0.0, 0.0
        for dy in (-6, -3, 0, 3, 6):
            for dx in (-6, -3, 0, 3, 6):
                if dx == 0 and dy == 0:
                    continue
                if self.is_solid(x + dx, y + dy):
                    nx -= dx
                    ny -= dy
        mag = math.hypot(nx, ny)
        if mag < 1e-4:
            return 0.0, -1.0
        return nx / mag, ny / mag

    def rock_shield_factor(self, x1: float, y1: float, x2: float, y2: float) -> float:
        """Return 1.0 for clear blast line-of-sight, or reduced factor when solid rock shields the worm."""
        dx, dy = x2 - x1, y2 - y1
        dist = math.hypot(dx, dy)
        if dist < 8.0:
            return 1.0
        steps = max(4, int(dist // 6))
        solid_hits = 0
        for i in range(1, steps):
            t = i / steps
            if self.is_solid(x1 + dx * t, y1 + dy * t):
                solid_hits += 1
        if solid_hits == 0:
            return 1.0
        return max(0.38, 1.0 - solid_hits * 0.14)

    def find_ground_y(self, x: float, start_y: float = 40.0) -> Optional[float]:
        y = max(10.0, start_y)
        while y < WATER_Y + 6:
            if self.is_solid(x, y):
                return y - WORM_R
            y += 2.0
        return None


def _roll_wind(rng: Optional[random.Random] = None) -> float:
    r = rng or random
    return round(r.uniform(-10.0, 10.0), 1)


def create_initial_state(
    players_spec: List[Dict],
    map_id: str = 'meadow',
    mode: str = 'online',
    seed: Optional[int] = None,
    ai_level: str = 'medium',
) -> Dict:
    """Create a fresh 2-4 player CoffeDZ Worms match with 2 worms per team."""
    if map_id not in MAPS:
        map_id = 'meadow'
    if ai_level not in ('easy', 'medium', 'hard'):
        ai_level = 'medium'
    use_seed = seed if seed is not None else random.randint(100, 99999)
    rng = random.Random(use_seed)
    base_caves = initial_natural_caves(map_id, use_seed)
    terrain = TerrainMask(map_id, use_seed, base_caves)

    teams = []
    worms = []
    team_count = max(2, min(4, len(players_spec)))
    total_worms = team_count * WORMS_PER_TEAM

    # Spread spawn X positions cleanly across the island (150..1130)
    xs = [150.0 + (980.0 / max(1, total_worms - 1)) * i for i in range(total_worms)]
    rng.shuffle(xs)

    name_pool = list(WORM_NAME_POOL)
    rng.shuffle(name_pool)

    w_id = 0
    for t_idx in range(team_count):
        spec = players_spec[t_idx]
        ammo = {wk: wd['ammo'] for wk, wd in WEAPONS.items()}
        teams.append({
            'index': t_idx,
            'name': spec.get('name') or f'Team {t_idx + 1}',
            'user_id': spec.get('user_id'),
            'avatar': spec.get('avatar') or '',
            'is_bot': bool(spec.get('is_bot', False)),
            'color': TEAM_COLORS[t_idx],
            'ammo': ammo,
            'worm_cursor': 0,
            'damage_dealt': 0,
            'kills': 0,
        })
        for slot in range(WORMS_PER_TEAM):
            wx = xs[w_id]
            wy = terrain.find_ground_y(wx, 20.0)
            if wy is None:
                wx = W * 0.5 + (w_id - total_worms / 2) * 28.0
                wy = terrain.find_ground_y(wx, 20.0) or 300.0
            worms.append({
                'id': w_id,
                'team': t_idx,
                'slot': slot + 1,
                'name': name_pool[w_id % len(name_pool)],
                'x': round(wx, 1),
                'y': round(wy, 1),
                'hp': 100,
                'facing': 1 if wx < W * 0.5 else -1,
                'alive': True,
            })
            w_id += 1

    now = time.time()
    return {
        'mode': mode,
        'ai_level': ai_level,
        'status': 'playing',          # 'playing' | 'finished'
        'map_id': map_id,
        'seed': use_seed,
        'structures': map_structures(map_id, use_seed),
        'craters': list(base_caves),  # [[cx, cy, radius], ...] — authoritative terrain deformation!
        'teams': teams,
        'worms': worms,
        'turn_team': 0,
        'active_worm_id': 0,
        'action_seq': 0,
        'shots_remaining': 1,         # 2 for shotgun
        'wind': _roll_wind(rng),
        'turn_started_at': now,
        'turn_expires_at': now + TURN_DURATION,
        'winner_team': None,          # None | 0..3 | -1 (draw)
        'history': [],
        'updated_at': now,
    }


def _get_worm(state: Dict, worm_id: int) -> Optional[Dict]:
    for w in state['worms']:
        if w['id'] == worm_id:
            return w
    return None


def _settle_worm(terrain: TerrainMask, w: Dict, vx: float = 0.0, vy: float = 0.0) -> Tuple[List[List[float]], bool, int]:
    """
    Simulate a worm flying/falling under gravity until it lands on solid terrain or drowns in water.
    Returns (path_points, drowned, fall_damage).
    """
    path = [[round(w['x'], 1), round(w['y'], 1)]]
    if not w['alive']:
        return path, False, 0

    x, y = float(w['x']), float(w['y'])
    start_y = y
    dt = 1.0 / 30.0
    drowned = False

    for step in range(180):
        vy += GRAVITY * dt
        nx = x + vx * dt
        ny = y + vy * dt

        if nx < WORM_R:
            nx = WORM_R
            vx = abs(vx) * 0.35
        elif nx > W - WORM_R:
            nx = W - WORM_R
            vx = -abs(vx) * 0.35

        if ny + WORM_R >= WATER_Y:
            x, y = nx, float(WATER_Y + 12)
            drowned = True
            w['alive'] = False
            w['hp'] = 0
            path.append([round(x, 1), round(y, 1)])
            break

        # Check horizontal terrain collision
        if terrain.is_solid(nx + (WORM_R * 0.7 if vx >= 0 else -WORM_R * 0.7), y):
            nx = x
            vx = -vx * 0.3

        # Check landing on terrain beneath feet
        if vy > 0 and terrain.is_solid(nx, ny + WORM_R):
            # Pull up to exact surface
            while ny > 10 and terrain.is_solid(nx, ny + WORM_R - 1):
                ny -= 1.0
            x, y = nx, ny
            path.append([round(x, 1), round(y, 1)])
            break
        elif vy < 0 and terrain.is_solid(nx, ny - WORM_R):
            vy = 0.0
            ny = y

        x, y = nx, ny
        if step % 2 == 0:
            path.append([round(x, 1), round(y, 1)])

    w['x'] = round(x, 1)
    w['y'] = round(y, 1)

    fall_dmg = 0
    if not drowned and (y - start_y) > 165.0:
        fall_dmg = min(30, int((y - start_y - 165.0) * 0.16))
        if fall_dmg > 0:
            w['hp'] = max(0, w['hp'] - fall_dmg)
            if w['hp'] <= 0:
                w['alive'] = False

    return path, drowned, fall_dmg


def _check_victory(state: Dict) -> None:
    alive_teams = sorted({w['team'] for w in state['worms'] if w['alive']})
    if len(alive_teams) <= 1 and state['status'] == 'playing':
        state['status'] = 'finished'
        state['winner_team'] = alive_teams[0] if len(alive_teams) == 1 else -1
        state['updated_at'] = time.time()


def advance_turn(state: Dict, reason: str = '') -> None:
    """Move to the next alive team and cycle its active worm, rolling fresh wind & timer."""
    _check_victory(state)
    if state['status'] != 'playing':
        return

    n_teams = len(state['teams'])
    cur = state['turn_team']
    next_team = cur
    for offset in range(1, n_teams + 1):
        cand = (cur + offset) % n_teams
        if any(w['alive'] and w['team'] == cand for w in state['worms']):
            next_team = cand
            break

    state['turn_team'] = next_team
    team_worms = [w for w in state['worms'] if w['team'] == next_team and w['alive']]
    if team_worms:
        cursor = state['teams'][next_team]['worm_cursor'] % len(team_worms)
        state['active_worm_id'] = team_worms[cursor]['id']
        state['teams'][next_team]['worm_cursor'] = (cursor + 1) % len(team_worms)

    now = time.time()
    state['shots_remaining'] = 1
    state['wind'] = _roll_wind()
    state['turn_started_at'] = now
    state['turn_expires_at'] = now + TURN_DURATION
    state['updated_at'] = now
    if reason:
        hist = state.setdefault('history', [])
        hist.append({'text': reason, 'seq': state['action_seq']})
        if len(hist) > 20:
            del hist[:-20]


def check_turn_timeout(state: Dict) -> bool:
    """If the active turn's 30s timer expired, advance turn automatically."""
    if state.get('status') != 'playing':
        return False
    if time.time() >= float(state.get('turn_expires_at', 0)):
        state['action_seq'] += 1
        advance_turn(state, f"{state['teams'][state['turn_team']]['name']} ran out of time!")
        return True
    return False


# =============================================================================
# Server-Authoritative Movement & Jumping
# =============================================================================
def process_move(state: Dict, team_idx: int, direction: str) -> Tuple[bool, str, Dict]:
    """Walk the active worm left/right across deformed terrain with slope climbing & gravity."""
    if state['status'] != 'playing':
        return False, 'Match finished.', {}
    if state['turn_team'] != team_idx:
        return False, 'Not your turn.', {}
    w = _get_worm(state, state['active_worm_id'])
    if not w or not w['alive']:
        return False, 'Active worm is eliminated.', {}

    dx_dir = -1 if direction == 'left' else 1
    w['facing'] = dx_dir
    terrain = TerrainMask(state['map_id'], state['seed'], state['craters'])

    step_px = 18.0
    x, y = float(w['x']), float(w['y'])
    for _ in range(int(step_px // 3)):
        nx = max(WORM_R, min(W - WORM_R, x + dx_dir * 3.0))
        # Try climbing slopes up to 12px high
        climbed = False
        for lift in range(0, 14, 2):
            if not terrain.is_solid(nx, y + WORM_R - 2 - lift) and not terrain.is_solid(nx, y - WORM_R * 0.4 - lift):
                x = nx
                y = y - lift
                climbed = True
                break
        if not climbed:
            break
        # Step down gently if ground is right below
        for drop in range(1, 10):
            if terrain.is_solid(x, y + WORM_R + 1):
                break
            y += 1.0

    w['x'], w['y'] = round(x, 1), round(y, 1)
    # Apply gravity if walked off a cliff/crater edge
    path, drowned, fall_dmg = _settle_worm(terrain, w, 0.0, 0.0)
    state['updated_at'] = time.time()

    if drowned or not w['alive']:
        advance_turn(state, f"{w['name']} fell into the water!")

    return True, '', {'worm_id': w['id'], 'x': w['x'], 'y': w['y'], 'facing': w['facing'], 'path': path, 'drowned': drowned, 'fall_dmg': fall_dmg}


def process_jump(state: Dict, team_idx: int, kind: str = 'forward') -> Tuple[bool, str, Dict]:
    """Perform a parabolic forward jump or high backflip."""
    if state['status'] != 'playing':
        return False, 'Match finished.', {}
    if state['turn_team'] != team_idx:
        return False, 'Not your turn.', {}
    w = _get_worm(state, state['active_worm_id'])
    if not w or not w['alive']:
        return False, 'Active worm is eliminated.', {}

    terrain = TerrainMask(state['map_id'], state['seed'], state['craters'])
    if kind == 'backflip':
        vx = -w['facing'] * 75.0
        vy = -345.0
    else:
        vx = w['facing'] * 155.0
        vy = -265.0

    path, drowned, fall_dmg = _settle_worm(terrain, w, vx, vy)
    state['updated_at'] = time.time()
    if drowned or not w['alive']:
        advance_turn(state, f"{w['name']} splashed into the water!")

    return True, '', {'worm_id': w['id'], 'path': path, 'drowned': drowned, 'fall_dmg': fall_dmg}


# =============================================================================
# Explosions, Real Crater Carving & Splash Knockback
# =============================================================================
def _apply_explosion(
    state: Dict,
    terrain: TerrainMask,
    cx: float,
    cy: float,
    radius: float,
    max_dmg: int,
    attacker_team: int,
    new_craters: List,
    impacts: List,
    knockbacks: List,
) -> None:
    """Carve a real crater into terrain, apply splash damage + knockback, and settle affected worms."""
    if radius > 0:
        terrain.carve_crater(cx, cy, radius)
        cr = [round(cx, 1), round(cy, 1), round(radius, 1)]
        state['craters'].append(cr)
        new_craters.append(cr)

    impacts.append({'x': round(cx, 1), 'y': round(cy, 1), 'r': round(radius, 1)})

    blast_reach = radius * 1.72
    for w in state['worms']:
        if not w['alive']:
            continue
        dx = w['x'] - cx
        dy = w['y'] - cy
        dist = math.hypot(dx, dy)
        if dist < blast_reach:
            # Smooth non-linear distance falloff + real rock shielding attenuation!
            prox = max(0.0, 1.0 - (dist / blast_reach))
            shield = terrain.rock_shield_factor(cx, cy, w['x'], w['y']) if dist > radius * 0.6 else 1.0
            factor = (0.18 + 0.82 * (prox ** 1.25)) * shield
            dmg = max(3, int(round(max_dmg * factor)))
            w['hp'] = max(0, w['hp'] - dmg)
            if w['team'] != attacker_team:
                state['teams'][attacker_team]['damage_dealt'] += dmg
            if w['hp'] <= 0:
                w['alive'] = False
                if w['team'] != attacker_team:
                    state['teams'][attacker_team]['kills'] += 1
                knockbacks.append({'worm_id': w['id'], 'dmg': dmg, 'killed': True, 'path': [[w['x'], w['y']]]})
            else:
                nx = dx / max(1.0, dist)
                ny = (dy / max(1.0, dist)) - 0.62
                imp = 335.0 * factor
                path, drowned, fall_dmg = _settle_worm(terrain, w, nx * imp, ny * imp)
                if drowned and w['team'] != attacker_team:
                    state['teams'][attacker_team]['kills'] += 1
                knockbacks.append({'worm_id': w['id'], 'dmg': dmg + fall_dmg, 'killed': drowned or not w['alive'], 'path': path})
        else:
            # Even if outside blast reach, check if crater removed floor underneath this worm!
            if not terrain.is_solid(w['x'], w['y'] + WORM_R + 3):
                path, drowned, fall_dmg = _settle_worm(terrain, w, 0.0, 0.0)
                if drowned and w['team'] != attacker_team:
                    state['teams'][attacker_team]['kills'] += 1
                if len(path) > 1:
                    knockbacks.append({'worm_id': w['id'], 'dmg': fall_dmg, 'killed': drowned or not w['alive'], 'path': path})


# =============================================================================
# All 6 Weapons — Authoritative Simulation
# =============================================================================
def process_fire(
    state: Dict,
    team_idx: int,
    action_seq: int,
    weapon_id: str,
    angle: float,
    power: float,
    target_x: Optional[float] = None,
) -> Tuple[bool, str, Dict]:
    """Validate and execute any of the 6 weapons on the server."""
    if state['status'] != 'playing':
        return False, 'Match is finished.', {}
    if state['turn_team'] != team_idx:
        return False, 'Not your turn.', {}
    if action_seq != state['action_seq']:
        return False, 'Stale or duplicate action sequence.', {}
    if weapon_id not in WEAPONS:
        return False, 'Unknown weapon.', {}

    shooter = _get_worm(state, state['active_worm_id'])
    if not shooter or not shooter['alive']:
        return False, 'Active worm is dead.', {}

    team = state['teams'][team_idx]
    ammo_left = team['ammo'].get(weapon_id, 0)
    if ammo_left == 0:
        return False, f'No {WEAPONS[weapon_id]["name"]} ammo left.', {}

    # Deduct limited ammo (for shotgun, deduct only on 1st shot of the pair)
    if ammo_left > 0 and not (weapon_id == 'shotgun' and state.get('shots_remaining', 1) == 2):
        team['ammo'][weapon_id] = ammo_left - 1

    state['action_seq'] += 1
    clamped_power = max(0.12, min(1.0, float(power)))
    shooter['facing'] = 1 if math.cos(angle) >= 0 else -1

    terrain = TerrainMask(state['map_id'], state['seed'], state['craters'])
    w_spec = WEAPONS[weapon_id]

    projectiles: List[Dict] = []
    new_craters: List = []
    impacts: List = []
    knockbacks: List = []
    end_turn = True

    sx = shooter['x'] + math.cos(angle) * (WORM_R + 5.0)
    sy = shooter['y'] - 4.0 + math.sin(angle) * (WORM_R + 5.0)

    # 1. BAZOOKA — High-precision 120Hz Gravity + Wind rocket
    if weapon_id == 'bazooka':
        vx = math.cos(angle) * (clamped_power * 760.0)
        vy = math.sin(angle) * (clamped_power * 760.0)
        wind_acc = state['wind'] * 16.0
        path = [[round(sx, 1), round(sy, 1)]]
        px, py = sx, sy
        dt = 1.0 / 120.0
        hit = False
        for step in range(720):
            vx += wind_acc * dt
            vy += GRAVITY * dt
            px += vx * dt
            py += vy * dt
            if step % 4 == 0:
                path.append([round(px, 1), round(py, 1)])
            if px < -40 or px > W + 40 or py >= WATER_Y:
                break
            hit_worm = any(
                w['alive'] and w['id'] != shooter['id'] and math.hypot(px - w['x'], py - w['y']) < WORM_R + 3.5
                for w in state['worms']
            )
            if hit_worm or terrain.is_solid(px, py):
                path.append([round(px, 1), round(py, 1)])
                hit = True
                break
        projectiles.append({'kind': 'bazooka', 'path': path})
        if hit:
            _apply_explosion(state, terrain, px, py, w_spec['radius'], w_spec['damage'], team_idx, new_craters, impacts, knockbacks)

    # 2. GRENADE — True surface-normal bouncing 2.4s timed grenade (120Hz precision)
    elif weapon_id == 'grenade':
        vx = math.cos(angle) * (clamped_power * 680.0)
        vy = math.sin(angle) * (clamped_power * 680.0)
        path = [[round(sx, 1), round(sy, 1)]]
        px, py = sx, sy
        dt = 1.0 / 120.0
        drowned = False
        for step in range(288):  # 2.4 seconds fuse
            vy += GRAVITY * dt
            nx = px + vx * dt
            ny = py + vy * dt
            if nx < 6 or nx > W - 6:
                vx = -vx * 0.62
                nx = max(6.0, min(W - 6.0, nx))
            if ny >= WATER_Y:
                drowned = True
                path.append([round(nx, 1), round(WATER_Y, 1)])
                break
            if terrain.is_solid(nx, ny):
                snx, sny = terrain.surface_normal(nx, ny)
                vn = vx * snx + vy * sny
                if vn < 0:
                    vx = (vx - 1.58 * vn * snx) * 0.82
                    vy = (vy - 1.58 * vn * sny) * 0.72
                nx, ny = px + snx * 1.5, py + sny * 1.5
            px, py = nx, ny
            if step % 4 == 0:
                path.append([round(px, 1), round(py, 1)])
        projectiles.append({'kind': 'grenade', 'path': path})
        if not drowned:
            _apply_explosion(state, terrain, px, py, w_spec['radius'], w_spec['damage'], team_idx, new_craters, impacts, knockbacks)

    # 3. DYNAMITE — Placed at feet, massive crater & blast (worm auto-hops slightly back for safety!)
    elif weapon_id == 'dynamite':
        dx_drop = shooter['x'] + shooter['facing'] * 16.0
        dy_drop = shooter['y'] + 4.0
        # Give shooter a short tactical hop backward before fuse pops!
        retreat_path, _, _ = _settle_worm(terrain, shooter, -shooter['facing'] * 165.0, -240.0)
        knockbacks.append({'worm_id': shooter['id'], 'dmg': 0, 'killed': not shooter['alive'], 'path': retreat_path})
        projectiles.append({'kind': 'dynamite', 'path': [[round(dx_drop, 1), round(dy_drop, 1)]] * 24})
        _apply_explosion(state, terrain, dx_drop, dy_drop, w_spec['radius'], w_spec['damage'], team_idx, new_craters, impacts, knockbacks)

    # 4. SHOTGUN — Instant hitscan pellet ray (2 shots per turn!)
    elif weapon_id == 'shotgun':
        dx = math.cos(angle)
        dy = math.sin(angle)
        px, py = sx, sy
        hit = False
        for _ in range(280):
            px += dx * 4.0
            py += dy * 4.0
            if px < 0 or px > W or py < 0 or py >= WATER_Y:
                break
            hit_w = next(
                (w for w in state['worms'] if w['alive'] and w['id'] != shooter['id'] and math.hypot(px - w['x'], py - w['y']) < WORM_R + 3),
                None,
            )
            if hit_w or terrain.is_solid(px, py):
                hit = True
                break
        projectiles.append({'kind': 'shotgun', 'path': [[round(sx, 1), round(sy, 1)], [round(px, 1), round(py, 1)]]})
        if hit:
            _apply_explosion(state, terrain, px, py, w_spec['radius'], w_spec['damage'], team_idx, new_craters, impacts, knockbacks)
        # Shotgun gets 2 shots per turn!
        if state.get('shots_remaining', 1) == 1 and shooter['alive']:
            state['shots_remaining'] = 2
            end_turn = False

    # 5. AIR STRIKE — 5 wind-affected missiles dropped from plane over target_x
    elif weapon_id == 'airstrike':
        tx = float(target_x) if target_x is not None else float(W * 0.5)
        tx = max(140.0, min(W - 140.0, tx))
        wind_acc = state['wind'] * 12.0
        for m_i in range(5):
            mx = tx + (m_i - 2) * 44.0
            my = 18.0 - m_i * 14.0
            vx = 45.0
            vy = 120.0
            path = [[round(mx, 1), round(max(10.0, my), 1)]]
            dt = 1.0 / 60.0
            hit = False
            for step in range(240):
                vx += wind_acc * dt
                vy += GRAVITY * 0.72 * dt
                mx += vx * dt
                my += vy * dt
                if step % 3 == 0:
                    path.append([round(mx, 1), round(my, 1)])
                if mx < -20 or mx > W + 20 or my >= WATER_Y:
                    break
                hit_w = any(w['alive'] and math.hypot(mx - w['x'], my - w['y']) < WORM_R + 4 for w in state['worms'])
                if hit_w or (my > 30 and terrain.is_solid(mx, my)):
                    path.append([round(mx, 1), round(my, 1)])
                    hit = True
                    break
            projectiles.append({'kind': 'airstrike', 'path': path})
            if hit:
                _apply_explosion(state, terrain, mx, my, w_spec['radius'], w_spec['damage'], team_idx, new_craters, impacts, knockbacks)

    # 6. BASEBALL BAT — Close-range massive knockback swing!
    elif weapon_id == 'bat':
        projectiles.append({'kind': 'bat', 'path': [[round(sx, 1), round(sy, 1)]]})
        for w in state['worms']:
            if not w['alive'] or w['id'] == shooter['id']:
                continue
            if math.hypot(w['x'] - shooter['x'], w['y'] - shooter['y']) <= 56.0:
                dmg = w_spec['damage']
                w['hp'] = max(0, w['hp'] - dmg)
                if w['team'] != team_idx:
                    team['damage_dealt'] += dmg
                if w['hp'] <= 0:
                    w['alive'] = False
                    if w['team'] != team_idx:
                        team['kills'] += 1
                    knockbacks.append({'worm_id': w['id'], 'dmg': dmg, 'killed': True, 'path': [[w['x'], w['y']]]})
                else:
                    bvx = math.cos(angle) * 520.0
                    bvy = min(-260.0, math.sin(angle) * 480.0 - 190.0)
                    path, drowned, _ = _settle_worm(terrain, w, bvx, bvy)
                    if drowned and w['team'] != team_idx:
                        team['kills'] += 1
                    knockbacks.append({'worm_id': w['id'], 'dmg': dmg, 'killed': drowned, 'path': path})

    hist_entry = f"{shooter['name']} fired {w_spec['name']} {w_spec['icon']}"
    if end_turn:
        advance_turn(state, hist_entry)
    else:
        _check_victory(state)
        state['updated_at'] = time.time()

    return True, '', {
        'weapon': weapon_id,
        'shooter_id': shooter['id'],
        'projectiles': projectiles,
        'craters': new_craters,
        'impacts': impacts,
        'knockbacks': knockbacks,
    }


def _simulate_bazooka_landing(
    terrain: TerrainMask,
    sx: float,
    sy: float,
    angle: float,
    power: float,
    wind: float,
    target_x: float,
    target_y: float,
) -> float:
    """Fast dry-run ballistic trace returning minimum distance to (target_x, target_y)."""
    vx = math.cos(angle) * (power * 760.0)
    vy = math.sin(angle) * (power * 760.0)
    wind_acc = wind * 16.0
    px, py = sx, sy
    dt = 1.0 / 60.0
    best_d = 9999.0
    for _ in range(210):
        vx += wind_acc * dt
        vy += GRAVITY * dt
        px += vx * dt
        py += vy * dt
        d = math.hypot(px - target_x, py - target_y)
        if d < best_d:
            best_d = d
        if px < -30 or px > W + 30 or py >= WATER_Y or terrain.is_solid(px, py):
            return min(best_d, d)
    return best_d


def run_bot_turn(state: Dict) -> Optional[Dict]:
    """Execute a difficulty-scaled tactical AI turn using real ballistic trajectory search."""
    if state['status'] != 'playing':
        return None
    t_idx = state['turn_team']
    if not state['teams'][t_idx].get('is_bot'):
        return None
    shooter = _get_worm(state, state['active_worm_id'])
    if not shooter or not shooter['alive']:
        advance_turn(state)
        return None

    enemies = [w for w in state['worms'] if w['alive'] and w['team'] != t_idx]
    if not enemies:
        _check_victory(state)
        return None

    level = state.get('ai_level', 'medium')
    ammo = state['teams'][t_idx]['ammo']

    # Target nearest enemy worm (or lowest-HP enemy on Hard)
    if level == 'hard':
        target = min(enemies, key=lambda e: e['hp'] * 3.0 + math.hypot(e['x'] - shooter['x'], e['y'] - shooter['y']))
    else:
        target = min(enemies, key=lambda e: math.hypot(e['x'] - shooter['x'], e['y'] - shooter['y']))

    dx = target['x'] - shooter['x']
    dy = target['y'] - shooter['y']
    dist = math.hypot(dx, dy)

    # 1. Close range -> Baseball Bat KO!
    if dist < 54.0 and ammo.get('bat', 0) > 0:
        ang = math.atan2(dy - 18.0, dx)
        ok, _, anim = process_fire(state, t_idx, state['action_seq'], 'bat', ang, 0.92)
        return anim if ok else None

    terrain = TerrainMask(state['map_id'], state['seed'], state['craters'])

    # 2. Clear line-of-sight medium range -> Shotgun on Medium/Hard
    if level in ('medium', 'hard') and dist < 320.0 and ammo.get('shotgun', 0) > 0:
        if terrain.rock_shield_factor(shooter['x'], shooter['y'] - 4, target['x'], target['y']) >= 0.99:
            ang = math.atan2(dy, dx) + (random.uniform(-0.02, 0.02) if level == 'hard' else random.uniform(-0.06, 0.06))
            ok, _, anim = process_fire(state, t_idx, state['action_seq'], 'shotgun', ang, 0.9)
            return anim if ok else None

    # 3. Air Strike on Hard/Medium when enemy is shielded or far
    if ammo.get('airstrike', 0) > 0 and ((level == 'hard' and random.random() < 0.45) or (level == 'medium' and random.random() < 0.22)):
        jitter_x = random.uniform(-12.0, 12.0) if level == 'hard' else random.uniform(-45.0, 45.0)
        ok, _, anim = process_fire(state, t_idx, state['action_seq'], 'airstrike', -math.pi / 2, 0.85, target_x=target['x'] + jitter_x)
        return anim if ok else None

    # 4. Real ballistic solver for Bazooka (wind-compensated!)
    dir_sign = 1.0 if dx >= 0 else -1.0
    angles = [-0.35, -0.55, -0.75, -0.95, -1.15] if dir_sign > 0 else [-(math.pi - a) for a in (0.35, 0.55, 0.75, 0.95, 1.15)]
    powers = [0.35, 0.52, 0.68, 0.84, 0.98] if level == 'hard' else [0.42, 0.65, 0.88]

    best_ang = angles[1]
    best_pwr = 0.65
    best_err = 9999.0

    for ang in angles:
        sx = shooter['x'] + math.cos(ang) * (WORM_R + 5.0)
        sy = shooter['y'] - 4.0 + math.sin(ang) * (WORM_R + 5.0)
        for pwr in powers:
            err = _simulate_bazooka_landing(terrain, sx, sy, ang, pwr, state['wind'], target['x'], target['y'])
            if err < best_err:
                best_err = err
                best_ang = ang
                best_pwr = pwr

    jitter_ang = 0.16 if level == 'easy' else (0.055 if level == 'medium' else 0.015)
    jitter_pwr = 0.14 if level == 'easy' else (0.05 if level == 'medium' else 0.015)
    final_ang = best_ang + random.uniform(-jitter_ang, jitter_ang)
    final_pwr = max(0.2, min(1.0, best_pwr + random.uniform(-jitter_pwr, jitter_pwr)))

    ok, _, anim = process_fire(state, t_idx, state['action_seq'], 'bazooka', final_ang, final_pwr)
    return anim if ok else None
