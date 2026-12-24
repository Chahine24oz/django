"""
Authoritative server-side multiplayer state machines for:
  - Dominoes (2-4 players, 28 tiles, Algerian Café rules, target 100 pts)
  - Five-Card Draw Poker (2-5 players, 32-card French deck 7..A, 2 betting rounds + 0-3 draw + showdown)
"""
import random
from collections import Counter


# =============================================================================
# 1. DOMINOES ONLINE ENGINE
# =============================================================================
def _build_domino_set():
    tiles = []
    for a in range(7):
        for b in range(a, 7):
            tiles.append([a, b])
    random.shuffle(tiles)
    return tiles


def init_domino_state(players_meta, target_score=100):
    """Initialize a new online Domino match state."""
    deck = _build_domino_set()
    players = []
    for idx, pm in enumerate(players_meta):
        hand = deck[idx * 7:(idx + 1) * 7]
        players.append({
            'index': idx,
            'user_id': pm['user_id'],
            'name': pm['name'],
            'hand': hand,
            'score': 0,
        })
    boneyard = deck[len(players_meta) * 7:]

    # Highest double starts, or player 0
    starter = 0
    best_double = -1
    for idx, p in enumerate(players):
        for a, b in p['hand']:
            if a == b and a > best_double:
                best_double = a
                starter = idx

    return {
        'game': 'domino',
        'target_score': target_score,
        'round': 1,
        'board': [],          # list of [left, right]
        'left_end': None,
        'right_end': None,
        'boneyard': boneyard,
        'players': players,
        'current_turn': starter,
        'consecutive_passes': 0,
        'phase': 'playing',   # playing | round_over | match_over
        'winner_index': None,
        'last_event': '',
    }


def _domino_legal_sides(state, tile):
    if not state['board']:
        return ['left']
    sides = []
    a, b = tile
    if a == state['left_end'] or b == state['left_end']:
        sides.append('left')
    if a == state['right_end'] or b == state['right_end']:
        sides.append('right')
    return sides


def _finish_domino_round(state, winner_idx, reason):
    winner = state['players'][winner_idx]
    pts = 0
    for idx, p in enumerate(state['players']):
        if idx != winner_idx:
            pts += sum(a + b for a, b in p['hand'])
    winner['score'] += pts
    state['winner_index'] = winner_idx
    if state['target_score'] > 0 and winner['score'] >= state['target_score']:
        state['phase'] = 'match_over'
    else:
        state['phase'] = 'round_over'
    state['last_event'] = f"{winner['name']} +{pts} ({reason})"


def apply_domino_action(state, player_idx, action_type, payload=None):
    """Apply a validated move from player_idx to the Domino state."""
    payload = payload or {}
    if action_type == 'new_round' and state['phase'] in ('round_over', 'match_over'):
        scores = [0 if state['phase'] == 'match_over' else p['score'] for p in state['players']]
        fresh = init_domino_state(
            [{'user_id': p['user_id'], 'name': p['name']} for p in state['players']],
            target_score=state['target_score'],
        )
        fresh['round'] = 1 if state['phase'] == 'match_over' else state['round'] + 1
        for i, sc in enumerate(scores):
            fresh['players'][i]['score'] = sc
        return fresh, None

    if state['phase'] != 'playing':
        return state, 'round_not_active'
    if state['current_turn'] != player_idx:
        return state, 'not_your_turn'

    player = state['players'][player_idx]
    n_players = len(state['players'])

    if action_type == 'play':
        tile_idx = payload.get('tile_index')
        side = payload.get('side', 'left')
        if not isinstance(tile_idx, int) or tile_idx < 0 or tile_idx >= len(player['hand']):
            return state, 'invalid_tile'
        tile = player['hand'][tile_idx]
        legal = _domino_legal_sides(state, tile)
        if not legal:
            return state, 'illegal_move'
        if side not in legal:
            side = legal[0]

        player['hand'].pop(tile_idx)
        a, b = tile
        if not state['board']:
            state['board'].append([a, b])
            state['left_end'] = a
            state['right_end'] = b
        elif side == 'left':
            oriented = [a, b] if b == state['left_end'] else [b, a]
            state['board'].insert(0, oriented)
            state['left_end'] = oriented[0]
        else:
            oriented = [a, b] if a == state['right_end'] else [b, a]
            state['board'].append(oriented)
            state['right_end'] = oriented[1]

        state['consecutive_passes'] = 0
        state['last_event'] = f"{player['name']} [{a}|{b}]"

        if len(player['hand']) == 0:
            _finish_domino_round(state, player_idx, 'domino')
            return state, None

        state['current_turn'] = (player_idx + 1) % n_players
        return state, None

    if action_type == 'draw':
        if not state['boneyard']:
            return state, 'boneyard_empty'
        drawn = state['boneyard'].pop()
        player['hand'].append(drawn)
        state['last_event'] = f"{player['name']} drew"
        return state, None

    if action_type == 'pass':
        if state['boneyard']:
            return state, 'must_draw_first'
        if any(_domino_legal_sides(state, t) for t in player['hand']):
            return state, 'has_legal_move'
        state['consecutive_passes'] += 1
        state['last_event'] = f"{player['name']} pass"
        if state['consecutive_passes'] >= n_players:
            # Blocked game: lowest pip total wins
            best_idx = min(
                range(n_players),
                key=lambda i: sum(a + b for a, b in state['players'][i]['hand']),
            )
            _finish_domino_round(state, best_idx, 'blocked')
            return state, None
        state['current_turn'] = (player_idx + 1) % n_players
        return state, None

    return state, 'unknown_action'


def serialize_domino_for_player(state, viewer_idx):
    """Mask opponents' tile faces while preserving their tile counts."""
    players_out = []
    for idx, p in enumerate(state['players']):
        is_viewer = (idx == viewer_idx)
        players_out.append({
            'index': p['index'],
            'name': p['name'],
            'score': p['score'],
            'hand_count': len(p['hand']),
            'hand': p['hand'] if is_viewer or state['phase'] != 'playing' else None,
        })
    return {
        'game': 'domino',
        'target_score': state['target_score'],
        'round': state['round'],
        'board': state['board'],
        'left_end': state['left_end'],
        'right_end': state['right_end'],
        'boneyard_count': len(state['boneyard']),
        'players': players_out,
        'current_turn': state['current_turn'],
        'phase': state['phase'],
        'winner_index': state['winner_index'],
        'last_event': state['last_event'],
        'your_index': viewer_idx,
    }



# =============================================================================
# 2. FIVE-CARD DRAW POKER ONLINE ENGINE (32-Card Deck: 7, 8, 9, 10, V, D, R, A)
# =============================================================================
POKER_SUITS = ['spade', 'heart', 'diamond', 'club']
POKER_RANKS = ['7', '8', '9', '10', 'V', 'D', 'R', 'A']
POKER_RANK_VAL = {'7': 7, '8': 8, '9': 9, '10': 10, 'V': 11, 'D': 12, 'R': 13, 'A': 14}
POKER_ANTE = 500
POKER_MIN_BET = 1000


def evaluate_poker_hand(cards):
    vals = sorted((POKER_RANK_VAL[c['rank']] for c in cards), reverse=True)
    suits = [c['suit'] for c in cards]
    is_flush = len(set(suits)) == 1
    counts = Counter(vals)
    groups = sorted(counts.items(), key=lambda kv: (kv[1], kv[0]), reverse=True)

    unique = sorted(set(vals), reverse=True)
    is_straight = False
    straight_high = 0
    if len(unique) == 5:
        if unique[0] - unique[4] == 4:
            is_straight = True
            straight_high = unique[0]
        elif unique == [14, 10, 9, 8, 7]:
            is_straight = True
            straight_high = 10

    if is_flush and is_straight and straight_high == 14:
        return {'category': 9, 'nameEn': 'Royal Flush', 'kickers': [14]}
    if is_flush and is_straight:
        return {'category': 8, 'nameEn': 'Straight Flush', 'kickers': [straight_high]}
    if groups[0][1] == 4:
        return {'category': 7, 'nameEn': 'Four of a Kind', 'kickers': [groups[0][0], groups[1][0]]}
    if groups[0][1] == 3 and groups[1][1] == 2:
        return {'category': 6, 'nameEn': 'Full House', 'kickers': [groups[0][0], groups[1][0]]}
    if is_flush:
        return {'category': 5, 'nameEn': 'Flush', 'kickers': vals}
    if is_straight:
        return {'category': 4, 'nameEn': 'Straight', 'kickers': [straight_high]}
    if groups[0][1] == 3:
        return {'category': 3, 'nameEn': 'Three of a Kind', 'kickers': [groups[0][0], groups[1][0], groups[2][0]]}
    if groups[0][1] == 2 and groups[1][1] == 2:
        hp = max(groups[0][0], groups[1][0])
        lp = min(groups[0][0], groups[1][0])
        return {'category': 2, 'nameEn': 'Two Pair', 'kickers': [hp, lp, groups[2][0]]}
    if groups[0][1] == 2:
        return {'category': 1, 'nameEn': 'One Pair', 'kickers': [groups[0][0], groups[1][0], groups[2][0], groups[3][0]]}
    return {'category': 0, 'nameEn': 'High Card', 'kickers': vals}


def _poker_cmp(a, b):
    if a['category'] != b['category']:
        return a['category'] - b['category']
    for ka, kb in zip(a['kickers'], b['kickers']):
        if ka != kb:
            return ka - kb
    return 0


def _build_poker_deck():
    d = [{'rank': r, 'suit': s} for s in POKER_SUITS for r in POKER_RANKS]
    random.shuffle(d)
    return d


def init_poker_state(players_meta, dealer_idx=0, prev_chips=None):
    deck = _build_poker_deck()
    players = []
    pot = 0
    for idx, pm in enumerate(players_meta):
        chips = prev_chips[idx] if prev_chips else 20000
        if chips < POKER_ANTE:
            chips = 15000
        ante = min(POKER_ANTE, chips)
        chips -= ante
        pot += ante
        hand = [deck.pop() for _ in range(5)]
        players.append({
            'index': idx,
            'user_id': pm['user_id'],
            'name': pm['name'],
            'chips': chips,
            'bet': 0,
            'hand': hand,
            'folded': False,
            'acted': False,
            'drew': False,
            'status_text': '',
            'eval': evaluate_poker_hand(hand),
        })
    n = len(players)
    return {
        'game': 'poker',
        'deck': deck,
        'discard_pile': [],
        'dealer_idx': dealer_idx % n,
        'current_turn': (dealer_idx + 1) % n,
        'phase': 'BETTING_1',
        'pot': pot,
        'current_bet': 0,
        'players': players,
        'winner_indices': [],
        'winning_hand': '',
        'last_event': f"Ante {POKER_ANTE}",
    }


def _next_poker_active(state, from_idx):
    n = len(state['players'])
    for step in range(1, n + 1):
        idx = (from_idx + step) % n
        if not state['players'][idx]['folded']:
            return idx
    return from_idx


def _draw_poker_cards(state, count):
    out = []
    for _ in range(count):
        if not state['deck'] and state['discard_pile']:
            state['deck'] = list(state['discard_pile'])
            state['discard_pile'] = []
            random.shuffle(state['deck'])
        if state['deck']:
            out.append(state['deck'].pop())
    return out


def _advance_poker_state(state):
    alive = [p for p in state['players'] if not p['folded']]
    if len(alive) == 1:
        sole = alive[0]
        sole['chips'] += state['pot']
        state['winner_indices'] = [sole['index']]
        state['winning_hand'] = 'Fold Win'
        state['phase'] = 'SHOWDOWN'
        state['last_event'] = f"{sole['name']} +{state['pot']}"
        return

    phase = state['phase']
    if phase in ('BETTING_1', 'BETTING_2'):
        done = all(p['acted'] and (p['bet'] == state['current_bet'] or p['chips'] == 0) for p in alive)
        if done:
            for p in state['players']:
                p['bet'] = 0
                p['acted'] = False
            state['current_bet'] = 0
            if phase == 'BETTING_1':
                state['phase'] = 'DRAW'
                state['current_turn'] = _next_poker_active(state, state['dealer_idx'])
            else:
                # Showdown
                for p in alive:
                    p['eval'] = evaluate_poker_hand(p['hand'])
                best = alive[0]['eval']
                winners = [alive[0]]
                for p in alive[1:]:
                    c = _poker_cmp(p['eval'], best)
                    if c > 0:
                        best = p['eval']
                        winners = [p]
                    elif c == 0:
                        winners.append(p)
                share = state['pot'] // len(winners)
                rem = state['pot'] % len(winners)
                for i, w in enumerate(winners):
                    w['chips'] += share + (rem if i == 0 else 0)
                state['winner_indices'] = [w['index'] for w in winners]
                state['winning_hand'] = best['nameEn']
                state['phase'] = 'SHOWDOWN'
            return
        state['current_turn'] = _next_poker_active(state, state['current_turn'])
        return

    if phase == 'DRAW':
        if all(p['drew'] for p in alive):
            state['phase'] = 'BETTING_2'
            state['current_turn'] = _next_poker_active(state, state['dealer_idx'])
        else:
            state['current_turn'] = _next_poker_active(state, state['current_turn'])


def apply_poker_action(state, player_idx, action_type, payload=None):
    payload = payload or {}
    if action_type == 'new_hand' and state['phase'] == 'SHOWDOWN':
        n = len(state['players'])
        next_dealer = (state['dealer_idx'] + 1) % n
        return init_poker_state(
            [{'user_id': p['user_id'], 'name': p['name']} for p in state['players']],
            dealer_idx=next_dealer,
            prev_chips=[p['chips'] for p in state['players']],
        ), None

    if state['phase'] == 'SHOWDOWN':
        return state, 'hand_over'
    if state['current_turn'] != player_idx:
        return state, 'not_your_turn'

    p = state['players'][player_idx]
    if p['folded']:
        return state, 'player_folded'

    if action_type == 'fold':
        p['folded'] = True
        p['acted'] = True
        p['status_text'] = 'fold'
        state['last_event'] = f"{p['name']}: fold"
        _advance_poker_state(state)
        return state, None

    if state['phase'] in ('BETTING_1', 'BETTING_2'):
        if action_type == 'call':
            to_call = min(p['chips'], max(0, state['current_bet'] - p['bet']))
            p['chips'] -= to_call
            p['bet'] += to_call
            state['pot'] += to_call
            p['acted'] = True
            p['status_text'] = 'check' if to_call == 0 else f"call {to_call}"
            state['last_event'] = f"{p['name']}: {p['status_text']}"
            _advance_poker_state(state)
            return state, None

        if action_type == 'raise':
            try:
                raise_amt = max(POKER_MIN_BET, int(payload.get('amount', POKER_MIN_BET)))
            except (TypeError, ValueError):
                raise_amt = POKER_MIN_BET
            target = state['current_bet'] + raise_amt
            needed = min(p['chips'], max(0, target - p['bet']))
            p['chips'] -= needed
            p['bet'] += needed
            state['pot'] += needed
            if p['bet'] > state['current_bet']:
                state['current_bet'] = p['bet']
                for other in state['players']:
                    if other is not p and not other['folded']:
                        other['acted'] = False
            p['acted'] = True
            p['status_text'] = f"raise {p['bet']}"
            state['last_event'] = f"{p['name']}: {p['status_text']}"
            _advance_poker_state(state)
            return state, None

    if state['phase'] == 'DRAW' and action_type == 'draw':
        if p['drew']:
            return state, 'already_drew'
        indices = payload.get('indices', [])
        if not isinstance(indices, list):
            indices = []
        clean = [i for i in indices if isinstance(i, int) and 0 <= i < 5][:3]
        for ci in clean:
            state['discard_pile'].append(p['hand'][ci])
        repl = _draw_poker_cards(state, len(clean))
        for k, ci in enumerate(clean):
            if k < len(repl):
                p['hand'][ci] = repl[k]
        p['eval'] = evaluate_poker_hand(p['hand'])
        p['drew'] = True
        p['status_text'] = 'keep' if not clean else f"draw {len(clean)}"
        state['last_event'] = f"{p['name']}: {p['status_text']}"
        _advance_poker_state(state)
        return state, None

    return state, 'invalid_action'


def serialize_poker_for_player(state, viewer_idx):
    """Mask hidden hole cards of opponents until SHOWDOWN."""
    players_out = []
    for idx, p in enumerate(state['players']):
        reveal = (idx == viewer_idx) or (state['phase'] == 'SHOWDOWN' and not p['folded'])
        players_out.append({
            'index': p['index'],
            'name': p['name'],
            'chips': p['chips'],
            'bet': p['bet'],
            'folded': p['folded'],
            'acted': p['acted'],
            'drew': p['drew'],
            'status_text': p['status_text'],
            'hand': p['hand'] if reveal else None,
            'eval': p['eval'] if reveal else None,
        })
    return {
        'game': 'poker',
        'dealer_idx': state['dealer_idx'],
        'current_turn': state['current_turn'],
        'phase': state['phase'],
        'pot': state['pot'],
        'current_bet': state['current_bet'],
        'players': players_out,
        'winner_indices': state['winner_indices'],
        'winning_hand': state['winning_hand'],
        'last_event': state['last_event'],
        'your_index': viewer_idx,
    }


# =============================================================================
# 3. CHESS ONLINE ENGINE (2 players: White=0, Black=1)
# =============================================================================
def _initial_chess_board():
    return [
        ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
        ['p'] * 8,
        [''] * 8,
        [''] * 8,
        [''] * 8,
        [''] * 8,
        ['P'] * 8,
        ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
    ]


def init_chess_state(players_meta):
    players = [
        {
            'index': idx,
            'user_id': pm['user_id'],
            'name': pm['name'],
            'color': 'white' if idx == 0 else 'black',
        }
        for idx, pm in enumerate(players_meta[:2])
    ]
    return {
        'game': 'chess',
        'board': _initial_chess_board(),
        'players': players,
        'current_turn': 0,  # 0=white, 1=black
        'moves': [],
        'phase': 'playing',
        'winner_index': None,
        'last_event': 'Game started',
    }


def apply_chess_action(state, player_idx, action_type, payload=None):
    payload = payload or {}
    if action_type == 'rematch':
        return init_chess_state([{'user_id': p['user_id'], 'name': p['name']} for p in state['players']]), None
    if action_type == 'resign' and state['phase'] == 'playing':
        state['phase'] = 'finished'
        state['winner_index'] = 1 - player_idx
        state['last_event'] = f"{state['players'][player_idx]['name']} resigned"
        return state, None

    if state['phase'] != 'playing':
        return state, 'game_finished'
    if state['current_turn'] != player_idx:
        return state, 'not_your_turn'

    if action_type == 'move':
        fr, fc = payload.get('from_r'), payload.get('from_c')
        tr, tc = payload.get('to_r'), payload.get('to_c')
        if not all(isinstance(x, int) and 0 <= x < 8 for x in (fr, fc, tr, tc)):
            return state, 'invalid_coords'
        board = state['board']
        piece = board[fr][fc]
        if not piece:
            return state, 'no_piece'
        is_white = piece.isupper()
        if (player_idx == 0 and not is_white) or (player_idx == 1 and is_white):
            return state, 'not_your_piece'

        captured = board[tr][tc]
        board[tr][tc] = piece
        board[fr][fc] = ''
        # Pawn auto-queen promotion
        if piece == 'P' and tr == 0:
            board[tr][tc] = 'Q'
        elif piece == 'p' and tr == 7:
            board[tr][tc] = 'q'

        state['moves'].append({'from': [fr, fc], 'to': [tr, tc], 'piece': piece, 'captured': captured})
        state['last_event'] = f"{state['players'][player_idx]['name']}: {piece} ({fr},{fc})->({tr},{tc})"

        if captured.lower() == 'k':
            state['phase'] = 'finished'
            state['winner_index'] = player_idx
            return state, None

        state['current_turn'] = 1 - player_idx
        return state, None

    return state, 'unknown_action'


# =============================================================================
# 4. BILLIARDS & PING-PONG ONLINE ROOM ENGINES (2 players)
# =============================================================================
def init_billiards_state(players_meta):
    players = [
        {'index': idx, 'user_id': pm['user_id'], 'name': pm['name'], 'score': 0, 'suit': None}
        for idx, pm in enumerate(players_meta[:2])
    ]
    return {
        'game': 'billiards',
        'players': players,
        'current_turn': 0,
        'phase': 'playing',
        'winner_index': None,
        'last_shot': None,
        'snapshot': None,
        'last_event': 'Break shot!',
    }


def apply_billiards_action(state, player_idx, action_type, payload=None):
    payload = payload or {}
    if action_type == 'rematch':
        return init_billiards_state([{'user_id': p['user_id'], 'name': p['name']} for p in state['players']]), None
    if state['phase'] != 'playing':
        return state, 'game_finished'
    if action_type == 'shot':
        if state['current_turn'] != player_idx:
            return state, 'not_your_turn'
        state['last_shot'] = {
            'player_idx': player_idx,
            'vx': float(payload.get('vx', 0)),
            'vy': float(payload.get('vy', 0)),
            'spinX': float(payload.get('spinX', 0)),
            'spinY': float(payload.get('spinY', 0)),
            'seq': (state.get('last_shot') or {}).get('seq', 0) + 1,
        }
        state['last_event'] = f"{state['players'][player_idx]['name']} shot"
        return state, None
    if action_type == 'sync_turn':
        next_turn = payload.get('next_turn')
        if next_turn in (0, 1):
            state['current_turn'] = next_turn
        if isinstance(payload.get('snapshot'), dict):
            state['snapshot'] = payload['snapshot']
        winner = payload.get('winner_index')
        if winner in (0, 1):
            state['winner_index'] = winner
            state['phase'] = 'finished'
        return state, None
    return state, 'unknown_action'


def init_pingpong_state(players_meta):
    players = [
        {'index': idx, 'user_id': pm['user_id'], 'name': pm['name'], 'score': 0}
        for idx, pm in enumerate(players_meta[:2])
    ]
    return {
        'game': 'pingpong',
        'players': players,
        'current_turn': 0,
        'phase': 'playing',
        'winner_index': None,
        'target_score': 7,
        'last_event': 'Match started!',
    }


def apply_pingpong_action(state, player_idx, action_type, payload=None):
    payload = payload or {}
    if action_type == 'rematch':
        return init_pingpong_state([{'user_id': p['user_id'], 'name': p['name']} for p in state['players']]), None
    if action_type == 'score_point' and state['phase'] == 'playing':
        scorer = payload.get('scorer')
        if scorer in (0, 1):
            state['players'][scorer]['score'] += 1
            state['last_event'] = f"{state['players'][scorer]['name']} scored!"
            if state['players'][scorer]['score'] >= state.get('target_score', 7):
                state['phase'] = 'finished'
                state['winner_index'] = scorer
        return state, None
    return state, 'unknown_action'


# =============================================================================
# 5. UNIFIED DISPATCHERS
# =============================================================================
def init_table_state(game_type, players_meta):
    if game_type == 'domino':
        return init_domino_state(players_meta)
    if game_type == 'poker':
        return init_poker_state(players_meta)
    if game_type == 'chess':
        return init_chess_state(players_meta)
    if game_type == 'billiards':
        return init_billiards_state(players_meta)
    if game_type == 'pingpong':
        return init_pingpong_state(players_meta)
    return {}


def apply_table_action(game_type, state, player_idx, action_type, payload=None):
    if game_type == 'domino':
        return apply_domino_action(state, player_idx, action_type, payload)
    if game_type == 'poker':
        return apply_poker_action(state, player_idx, action_type, payload)
    if game_type == 'chess':
        return apply_chess_action(state, player_idx, action_type, payload)
    if game_type == 'billiards':
        return apply_billiards_action(state, player_idx, action_type, payload)
    if game_type == 'pingpong':
        return apply_pingpong_action(state, player_idx, action_type, payload)
    return state, 'unsupported_game'


def serialize_table_for_player(game_type, state, viewer_idx):
    if game_type == 'domino':
        return serialize_domino_for_player(state, viewer_idx)
    if game_type == 'poker':
        return serialize_poker_for_player(state, viewer_idx)
    out = dict(state or {})
    out['your_index'] = viewer_idx
    return out

