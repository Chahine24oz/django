from __future__ import annotations

import random
from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, List, Optional, Tuple


class GameValidationError(Exception):
    """Raised when a requested game action is invalid."""


class TokenState(str, Enum):
    InBase = 'InBase'
    Active = 'Active'
    HomePath = 'HomePath'
    Finished = 'Finished'


class AILevel(str, Enum):
    Easy = 'easy'
    Medium = 'medium'
    Hard = 'hard'


@dataclass
class Token:
    token_index: int
    position: int = -1
    state: TokenState = TokenState.InBase
    completed_lap: bool = False

    def update_state(self) -> None:
        if self.position == -1:
            self.state = TokenState.InBase
            self.completed_lap = False
        elif self.position == LudoGame.HOME_FINISH:
            self.state = TokenState.Finished
        elif self.position >= LudoGame.HOME_PATH_START:
            self.state = TokenState.HomePath
        else:
            self.state = TokenState.Active

    def to_dict(self) -> Dict[str, Any]:
        return {
            'token_index': self.token_index,
            'position': self.position,
            'state': self.state.value,
            'completed_lap': self.completed_lap,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Token':
        token = cls(
            token_index=int(data['token_index']),
            position=int(data['position']),
            state=TokenState(data['state']) if data.get('state') else TokenState.InBase,
            completed_lap=bool(data.get('completed_lap', False)),
        )
        token.update_state()
        return token


@dataclass
class Player:
    player_index: int
    color: str
    seat_index: int = 0
    name: str = ''
    is_bot: bool = False
    ai_level: str = 'medium'
    tokens: List[Token] = field(default_factory=list)
    rank: Optional[int] = None
    captures: int = 0
    captured_count: int = 0
    sixes: int = 0
    turns: int = 0
    total_rolls: int = 0
    total_steps: int = 0
    spared_count: int = 0
    best_six_streak: int = 0
    missed_turns: int = 0
    roll_counts: List[int] = field(default_factory=lambda: [0, 0, 0, 0, 0, 0])

    def __post_init__(self) -> None:
        if not self.tokens:
            self.tokens = [Token(token_index=i) for i in range(LudoGame.TOKENS_PER_PLAYER)]
        if not self.name:
            self.name = f"Player {self.player_index + 1}"
        if not self.roll_counts or len(self.roll_counts) != 6:
            self.roll_counts = [0, 0, 0, 0, 0, 0]

    def is_finished(self) -> bool:
        return all(token.state == TokenState.Finished for token in self.tokens)

    def finished_count(self) -> int:
        return sum(1 for token in self.tokens if token.state == TokenState.Finished)

    def active_count(self) -> int:
        return sum(1 for token in self.tokens if token.state in (TokenState.Active, TokenState.HomePath))

    def get_positions(self) -> List[int]:
        return [token.position for token in self.tokens]

    def to_dict(self) -> Dict[str, Any]:
        return {
            'player_index': self.player_index,
            'seat_index': self.seat_index,
            'color': self.color,
            'name': self.name,
            'is_bot': self.is_bot,
            'ai_level': self.ai_level,
            'rank': self.rank,
            'captures': self.captures,
            'captured_count': self.captured_count,
            'sixes': self.sixes,
            'turns': self.turns,
            'total_rolls': self.total_rolls,
            'total_steps': self.total_steps,
            'spared_count': self.spared_count,
            'best_six_streak': self.best_six_streak,
            'missed_turns': self.missed_turns,
            'roll_counts': list(self.roll_counts),
            'tokens': [token.to_dict() for token in self.tokens],
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Player':
        player_index = int(data['player_index'])
        color = data.get('color') or LudoGame.COLORS[player_index % 4]
        default_seat = LudoGame.COLORS.index(color) if color in LudoGame.COLORS else player_index % 4
        raw_rc = data.get('roll_counts')
        roll_counts = [int(x) for x in raw_rc[:6]] if isinstance(raw_rc, list) and len(raw_rc) >= 6 else [0, 0, 0, 0, 0, 0]
        player = cls(
            player_index=player_index,
            seat_index=int(data.get('seat_index', default_seat)),
            color=color,
            name=data.get('name', f"Player {player_index + 1}"),
            is_bot=bool(data.get('is_bot', False)),
            ai_level=data.get('ai_level', 'medium'),
            rank=data.get('rank'),
            captures=int(data.get('captures', 0)),
            captured_count=int(data.get('captured_count', 0)),
            sixes=int(data.get('sixes', 0)),
            turns=int(data.get('turns', 0)),
            total_rolls=int(data.get('total_rolls', data.get('turns', 0))),
            total_steps=int(data.get('total_steps', 0)),
            spared_count=int(data.get('spared_count', 0)),
            best_six_streak=int(data.get('best_six_streak', 0)),
            missed_turns=int(data.get('missed_turns', 0)),
            roll_counts=roll_counts,
        )
        player.tokens = [Token.from_dict(token_data) for token_data in data.get('tokens', [])]
        if not player.tokens:
            player.tokens = [Token(token_index=i) for i in range(LudoGame.TOKENS_PER_PLAYER)]
        return player


@dataclass
class Dice:
    value: Optional[int] = None

    def roll(self) -> int:
        self.value = random.randint(1, 6)
        return self.value


@dataclass
class GameActionResult:
    success: bool
    message: Optional[str] = None
    valid_moves: List[int] = field(default_factory=list)
    winner: Optional[int] = None
    rankings: List[int] = field(default_factory=list)
    dice_value: Optional[int] = None
    event: Optional[Dict[str, Any]] = None


class LudoGame:
    """Complete, standard 15x15 Ludo game engine with full rules, telemetry, and AI."""

    # Clockwise board corners matching classic Ludo layout:
    # 0: Top-Left (Red), 1: Top-Right (Green), 2: Bottom-Right (Yellow), 3: Bottom-Left (Blue)
    COLORS = ['red', 'green', 'yellow', 'blue']
    TOKEN_STATES = [TokenState.InBase, TokenState.Active, TokenState.HomePath, TokenState.Finished]

    PATH_LENGTH = 52
    STEPS_TO_HOME_ENTRY = 52  # Full 52-step lap back to player's own colored start square before entering home lane
    HOME_PATH_LENGTH = 6      # 5 colored stretch cells (100..104) + 1 center finish (105)
    TOKENS_PER_PLAYER = 4
    HOME_PATH_START = 100
    HOME_FINISH = HOME_PATH_START + HOME_PATH_LENGTH - 1  # 105

    # Safe squares: ONLY the 4 arrow/start squares next to each player's home base (no star squares)
    DEFAULT_SAFE_POSITIONS = [0, 13, 26, 39]
    # Start track index for each board seat (0..3)
    HOME_ENTRY = {0: 0, 1: 13, 2: 26, 3: 39}

    def __init__(
        self,
        player_count: int = 4,
        safe_positions: Optional[List[int]] = None,
        player_configs: Optional[List[Dict[str, Any]]] = None,
        mode: str = 'online',
    ):
        self.mode = mode  # 'online', 'vs_ai', or 'local'
        self.players: List[Player] = []

        if player_configs:
            for idx, cfg in enumerate(player_configs):
                seat = int(cfg.get('seat_index', idx)) % 4
                color = cfg.get('color') or self.COLORS[seat]
                self.players.append(
                    Player(
                        player_index=idx,
                        seat_index=seat,
                        color=color,
                        name=cfg.get('name', f"Player {idx + 1}"),
                        is_bot=bool(cfg.get('is_bot', False)),
                        ai_level=cfg.get('ai_level', 'medium'),
                    )
                )
        else:
            seats = self.default_seats(player_count)
            for idx, seat in enumerate(seats):
                self.players.append(
                    Player(
                        player_index=idx,
                        seat_index=seat,
                        color=self.COLORS[seat],
                        name=f"Player {idx + 1}",
                    )
                )

        self.current_player = 0
        self.dice = Dice()
        self.consecutive_sixes = 0
        self.rankings: List[int] = []
        self.winner: Optional[int] = None
        self.safe_positions = (
            list(safe_positions) if safe_positions is not None else list(self.DEFAULT_SAFE_POSITIONS)
        )
        self.event_id = 0
        self.last_event: Optional[Dict[str, Any]] = None
        self.history: List[Dict[str, Any]] = []
        self.reactions: List[Dict[str, Any]] = []
        self.chat_messages: List[Dict[str, Any]] = []
        self.chat_seq: int = 0
        self.pending_capture: Optional[Dict[str, Any]] = None

    @staticmethod
    def default_seats(player_count: int) -> List[int]:
        if player_count == 2:
            # Opposite corners (Red top-left vs Yellow bottom-right) for balanced 26-step distance
            return [0, 2]
        if player_count == 3:
            return [0, 1, 2]
        return [0, 1, 2, 3][: max(2, min(4, player_count))]

    @classmethod
    def create_initial_state(
        cls,
        player_count: int = 4,
        player_configs: Optional[List[Dict[str, Any]]] = None,
        mode: str = 'online',
    ) -> Dict[str, Any]:
        game = cls(player_count=player_count, player_configs=player_configs, mode=mode)
        return game.to_dict()

    @classmethod
    def from_dict(cls, data: Dict[str, Any], safe_positions: Optional[List[int]] = None) -> 'LudoGame':
        raw_players = data.get('players', [])
        player_count = len(raw_players) or 4
        game = cls(
            player_count=player_count,
            safe_positions=safe_positions,
            mode=data.get('mode', 'online'),
        )
        game.current_player = int(data.get('current_player', 0))
        dice_val = data.get('dice_value')
        game.dice.value = int(dice_val) if dice_val is not None else None
        game.consecutive_sixes = int(data.get('consecutive_sixes', 0))
        game.rankings = list(data.get('rankings', []))
        game.winner = data.get('winner')
        game.event_id = int(data.get('event_id', 0))
        game.last_event = data.get('last_event')
        game.history = list(data.get('history', []))
        game.reactions = list(data.get('reactions', []))
        game.chat_messages = list(data.get('chat_messages', []))
        game.chat_seq = int(data.get('chat_seq', len(game.chat_messages)))
        game.pending_capture = data.get('pending_capture')
        if raw_players:
            game.players = [Player.from_dict(player_data) for player_data in raw_players]
        return game

    def to_dict(self) -> Dict[str, Any]:
        return {
            'mode': self.mode,
            'current_player': self.current_player,
            'dice_value': self.dice.value,
            'consecutive_sixes': self.consecutive_sixes,
            'players': [
                {**player.to_dict(), 'progress_pct': self.get_player_progress_pct(player.player_index)}
                for player in self.players
            ],
            'winner': self.winner,
            'rankings': self.rankings,
            'event_id': self.event_id,
            'last_event': self.last_event,
            'history': self.history[-25:],
            'reactions': self.reactions[-10:],
            'chat_messages': self.chat_messages[-60:],
            'chat_seq': self.chat_seq,
            'pending_capture': self.pending_capture,
        }

    def to_ui_state(self) -> Dict[str, Any]:
        dice_val = self.dice.value or 0
        valid_moves = self.get_valid_moves(self.current_player, dice_val) if dice_val > 0 else []
        valid_move_targets: Dict[str, Dict[str, Any]] = {}
        if dice_val > 0 and valid_moves:
            for token_idx in valid_moves:
                token = self.get_token(self.current_player, token_idx)
                path = self.get_move_path(token, dice_val, self.current_player)
                if path:
                    target = path[-1]
                    will_capture = (
                        self.is_on_main_track(target)
                        and not self.is_safe_position(target)
                        and any(idx != self.current_player for idx, _ in self.get_tokens_at(target))
                    )
                    valid_move_targets[str(token_idx)] = {
                        'target': target,
                        'path': path,
                        'will_capture': will_capture,
                        'will_finish': target == self.HOME_FINISH,
                        'is_safe': self.is_on_main_track(target) and self.is_safe_position(target),
                    }

        return {
            'mode': self.mode,
            'current_player': self.current_player,
            'dice_value': dice_val,
            'consecutive_sixes': self.consecutive_sixes,
            'players': [
                {**player.to_dict(), 'progress_pct': self.get_player_progress_pct(player.player_index)}
                for player in self.players
            ],
            'tokens': [self.token_ui(token) for token in self.iter_tokens()],
            'winner': self.winner,
            'rankings': self.rankings,
            'pieces': self.get_pieces_shape(),
            'finished': [player.player_index for player in self.players if player.is_finished()],
            'valid_moves': valid_moves,
            'valid_move_targets': valid_move_targets,
            'event_id': self.event_id,
            'last_event': self.last_event,
            'history': self.history[-20:],
            'reactions': self.reactions[-6:],
            'chat_messages': self.chat_messages[-60:],
            'safe_positions': self.safe_positions,
            'is_bot_turn': self.is_bot_turn(),
            'pending_capture': self.pending_capture,
            'analytics': self.build_live_analytics(),
        }

    def build_live_analytics(self) -> Dict[str, Any]:
        """Compute real-time broadcast-grade match & per-player telemetry."""
        match_dice = [0, 0, 0, 0, 0, 0]
        total_rolls = 0
        total_captures = 0
        total_sixes = 0
        total_steps = 0
        dice_sum = 0

        raw_scores: List[float] = []
        player_stats: List[Dict[str, Any]] = []

        for p in self.players:
            rc = p.roll_counts if len(p.roll_counts) == 6 else [0, 0, 0, 0, 0, 0]
            p_rolls = max(p.total_rolls, sum(rc))
            p_sum = sum((i + 1) * rc[i] for i in range(6))
            p_avg = round(p_sum / p_rolls, 2) if p_rolls > 0 else 0.0
            six_rate = round((p.sixes / p_rolls) * 100) if p_rolls > 0 else 0
            prog = self.get_player_progress_pct(p.player_index)

            in_base = sum(1 for t in p.tokens if t.state == TokenState.InBase)
            on_track = sum(1 for t in p.tokens if t.state == TokenState.Active)
            in_home = sum(1 for t in p.tokens if t.state == TokenState.HomePath)
            finished = sum(1 for t in p.tokens if t.state == TokenState.Finished)

            for i in range(6):
                match_dice[i] += rc[i]
            total_rolls += p_rolls
            dice_sum += p_sum
            total_captures += p.captures
            total_sixes += p.sixes
            total_steps += p.total_steps

            # Real-time weighted win probability score
            if self.winner is not None:
                score = 100.0 if p.player_index == self.winner else 0.0
            else:
                score = 12.0 + (prog * 1.45) + (finished * 14.0) + (in_home * 6.0) + (on_track * 2.5) + (p.captures * 2.0)
            raw_scores.append(score)

            player_stats.append({
                'player_index': p.player_index,
                'name': p.name,
                'color': p.color,
                'is_bot': p.is_bot,
                'progress_pct': prog,
                'total_rolls': p_rolls,
                'avg_roll': p_avg,
                'sixes': p.sixes,
                'six_rate_pct': six_rate,
                'best_six_streak': p.best_six_streak,
                'captures': p.captures,
                'captured_count': p.captured_count,
                'spared_count': p.spared_count,
                'total_steps': p.total_steps,
                'missed_turns': p.missed_turns,
                'in_base': in_base,
                'on_track': on_track,
                'in_home': in_home,
                'finished': finished,
                'roll_counts': list(rc),
                'win_prob_pct': 0,
            })

        score_total = sum(raw_scores) or 1.0
        for idx, ps in enumerate(player_stats):
            ps['win_prob_pct'] = round((raw_scores[idx] / score_total) * 100)

        # Normalize rounding drift so probabilities sum cleanly to 100%
        if player_stats:
            diff = 100 - sum(ps['win_prob_pct'] for ps in player_stats)
            if diff != 0:
                top = max(player_stats, key=lambda x: x['win_prob_pct'])
                top['win_prob_pct'] = max(0, top['win_prob_pct'] + diff)

        leader = max(player_stats, key=lambda x: (x['finished'], x['progress_pct'], x['captures'])) if player_stats else None
        aggressor = max(player_stats, key=lambda x: (x['captures'], -x['captured_count'])) if player_stats else None
        luckiest = max(player_stats, key=lambda x: (x['sixes'], x['avg_roll'])) if player_stats else None

        return {
            'total_rolls': total_rolls,
            'avg_dice': round(dice_sum / total_rolls, 2) if total_rolls > 0 else 0.0,
            'total_sixes': total_sixes,
            'total_captures': total_captures,
            'total_steps': total_steps,
            'dice_distribution': match_dice,
            'leader_index': leader['player_index'] if leader else 0,
            'most_aggressive_index': aggressor['player_index'] if (aggressor and aggressor['captures'] > 0) else None,
            'luckiest_index': luckiest['player_index'] if (luckiest and luckiest['total_rolls'] > 0) else None,
            'players': player_stats,
        }

    def is_bot_turn(self) -> bool:
        if self.winner is not None:
            return False
        if 0 <= self.current_player < len(self.players):
            return self.players[self.current_player].is_bot
        return False

    def token_ui(self, token: Token) -> Dict[str, Any]:
        player_index = self.get_player_index_for_token(token)
        player = self.players[player_index]
        return {
            'player_index': player_index,
            'seat_index': player.seat_index,
            'color': player.color,
            'token_index': token.token_index,
            'position': token.position,
            'state': token.state.value,
        }

    def get_player_index_for_token(self, token: Token) -> int:
        for player in self.players:
            if token in player.tokens:
                return player.player_index
        raise ValueError('Token not assigned to a player')

    def get_pieces_shape(self) -> Dict[str, Any]:
        return {
            str(player.player_index): {
                'positions': player.get_positions(),
                'finished': player.is_finished(),
                'seat_index': player.seat_index,
                'color': player.color,
            }
            for player in self.players
        }

    def iter_tokens(self) -> List[Token]:
        return [token for player in self.players for token in player.tokens]

    def get_player(self, player_index: int) -> Player:
        if player_index < 0 or player_index >= len(self.players):
            raise GameValidationError('invalid_player')
        return self.players[player_index]

    def get_token(self, player_index: int, token_index: int) -> Token:
        player = self.get_player(player_index)
        if token_index < 0 or token_index >= len(player.tokens):
            raise GameValidationError('invalid_token')
        return player.tokens[token_index]

    def get_tokens_at(self, position: int) -> List[Tuple[int, Token]]:
        return [
            (player.player_index, token)
            for player in self.players
            for token in player.tokens
            if token.position == position
        ]

    def get_tokens_by_player_at(self, player_index: int, position: int) -> List[Token]:
        return [token for token in self.get_player(player_index).tokens if token.position == position]

    def is_block_at(self, position: int, player_index: Optional[int] = None) -> bool:
        if not self.is_on_main_track(position) or self.is_safe_position(position):
            return False
        occupants = self.get_tokens_at(position)
        if player_index is not None:
            occupants = [(idx, token) for idx, token in occupants if idx == player_index]
        return len(occupants) >= 2

    def is_enemy_block_at(self, position: int, player_index: int) -> bool:
        if not self.is_on_main_track(position) or self.is_safe_position(position):
            return False
        for opponent_index in range(len(self.players)):
            if opponent_index == player_index:
                continue
            if self.is_block_at(position, opponent_index):
                return True
        return False

    def is_safe_position(self, position: int) -> bool:
        return position in self.safe_positions

    def is_on_main_track(self, position: int) -> bool:
        return 0 <= position < self.PATH_LENGTH

    def is_on_home_path(self, position: int) -> bool:
        return self.HOME_PATH_START <= position <= self.HOME_FINISH

    def get_home_entry(self, player_index: int) -> int:
        player = self.get_player(player_index)
        return self.HOME_ENTRY[player.seat_index]

    def get_steps_taken(self, token: Token, player_index: int) -> int:
        """Return total steps taken along the player's journey (-1 in base, 0..52 track, 53..58 home)."""
        if token.state == TokenState.InBase:
            return -1
        if token.state == TokenState.Finished:
            return self.STEPS_TO_HOME_ENTRY + self.HOME_PATH_LENGTH  # 58
        if token.state == TokenState.HomePath:
            return self.STEPS_TO_HOME_ENTRY + 1 + (token.position - self.HOME_PATH_START)
        start_pos = self.get_home_entry(player_index)
        if token.position == start_pos and token.completed_lap:
            return self.STEPS_TO_HOME_ENTRY  # 52: completed full lap, standing on own start square ready to enter home
        return (token.position - start_pos) % self.PATH_LENGTH

    def get_player_progress_pct(self, player_index: int) -> int:
        """Return player's completion progress from 0 to 100% across all 4 tokens."""
        player = self.get_player(player_index)
        if player.is_finished():
            return 100
        max_per_token = self.STEPS_TO_HOME_ENTRY + self.HOME_PATH_LENGTH + 1  # 59 (including exiting base)
        max_total = max_per_token * len(player.tokens)
        if max_total <= 0:
            return 0
        total = 0
        for tk in player.tokens:
            steps = self.get_steps_taken(tk, player_index)
            if steps >= 0:
                total += steps + 1  # exiting base onto start counts as 1
        return max(0, min(100, int(round((total / max_total) * 100))))

    def get_move_path(self, token: Token, dice: int, player_index: int) -> List[int]:
        """Return the ordered list of board positions stepped through for this move."""
        if dice <= 0:
            return []

        if token.state == TokenState.Finished:
            return []

        if token.state == TokenState.InBase:
            if dice != 6:
                return []
            return [self.get_home_entry(player_index)]

        if token.state == TokenState.Active:
            start_pos = self.get_home_entry(player_index)
            steps_taken = self.get_steps_taken(token, player_index)
            new_steps = steps_taken + dice
            max_steps = self.STEPS_TO_HOME_ENTRY + self.HOME_PATH_LENGTH  # 58
            if new_steps > max_steps:
                return []

            path: List[int] = []
            for step in range(steps_taken + 1, new_steps + 1):
                if step <= self.STEPS_TO_HOME_ENTRY:
                    path.append((start_pos + step) % self.PATH_LENGTH)
                else:
                    path.append(self.HOME_PATH_START + (step - self.STEPS_TO_HOME_ENTRY - 1))
            return path

        if token.state == TokenState.HomePath:
            stretch_index = token.position - self.HOME_PATH_START
            new_index = stretch_index + dice
            if new_index > self.HOME_PATH_LENGTH - 1:
                return []
            return [self.HOME_PATH_START + i for i in range(stretch_index + 1, new_index + 1)]

        return []

    def get_target_position(self, token: Token, dice: int, player_index: int) -> Optional[int]:
        path = self.get_move_path(token, dice, player_index)
        return path[-1] if path else None

    def is_valid_move(self, player_index: int, token_index: int, dice: int) -> bool:
        token = self.get_token(player_index, token_index)
        path = self.get_move_path(token, dice, player_index)
        return bool(path)

    def get_valid_moves(self, player_index: int, dice: int) -> List[int]:
        if dice is None or dice <= 0:
            return []
        return [
            token.token_index
            for token in self.get_player(player_index).tokens
            if self.is_valid_move(player_index, token.token_index, dice)
        ]

    def get_capturable_enemies(self, player_index: int, target: int) -> List[Tuple[int, Token]]:
        """Return all enemy tokens on a non-safe target square (including stacked pairs)."""
        if not self.is_on_main_track(target) or self.is_safe_position(target):
            return []
        return [
            (idx, token) for idx, token in self.get_tokens_at(target) if idx != player_index
        ]

    def apply_capture(self, player_index: int, target: int) -> List[Dict[str, Any]]:
        """Capture any single enemy tokens on a non-safe target square and return capture details."""
        enemy_tokens = self.get_capturable_enemies(player_index, target)
        if not enemy_tokens:
            return []

        captured_info: List[Dict[str, Any]] = []
        attacker = self.get_player(player_index)
        for idx, token in enemy_tokens:
            victim = self.get_player(idx)
            from_pos = token.position
            token.position = -1
            token.update_state()
            attacker.captures += 1
            victim.captured_count += 1
            captured_info.append({
                'player_index': idx,
                'seat_index': victim.seat_index,
                'color': victim.color,
                'name': victim.name,
                'token_index': token.token_index,
                'from_pos': from_pos,
            })
        return captured_info

    def rank_player_if_finished(self, player_index: int) -> None:
        player = self.get_player(player_index)
        if player.is_finished() and player_index not in self.rankings:
            self.rankings.append(player_index)
            player.rank = len(self.rankings)
            if self.winner is None:
                self.winner = player_index

    def advance_turn(self) -> int:
        next_index = (self.current_player + 1) % len(self.players)
        for _ in range(len(self.players)):
            if not self.players[next_index].is_finished():
                return next_index
            next_index = (next_index + 1) % len(self.players)
        return self.current_player

    def _record_event(self, event: Dict[str, Any]) -> Dict[str, Any]:
        self.event_id += 1
        event['event_id'] = self.event_id
        self.last_event = event
        self.history.append(event)
        if len(self.history) > 25:
            self.history = self.history[-25:]
        return event

    def roll_dice(self, player_index: int) -> GameActionResult:
        if self.winner is not None:
            raise GameValidationError('game_finished')
        if self.pending_capture is not None:
            raise GameValidationError('capture_choice_required')
        if player_index != self.current_player:
            raise GameValidationError('not_your_turn')
        if self.dice.value is not None:
            raise GameValidationError('already_rolled')

        player = self.get_player(player_index)
        dice_value = self.dice.roll()
        self.dice.value = dice_value
        player.turns += 1
        player.total_rolls += 1
        if 1 <= dice_value <= 6:
            player.roll_counts[dice_value - 1] += 1

        # Unlimited consecutive 6s: players can keep rolling 6s until a non-6 is rolled
        if dice_value == 6:
            self.consecutive_sixes += 1
            player.sixes += 1
            if self.consecutive_sixes > player.best_six_streak:
                player.best_six_streak = self.consecutive_sixes
        else:
            self.consecutive_sixes = 0

        valid_moves = self.get_valid_moves(player_index, dice_value)
        if not valid_moves:
            player.missed_turns += 1
            self.dice.value = None
            if dice_value == 6:
                # Rolled 6 with no legal move (e.g. in final home stretch where 6 overshoots goal):
                # keep the turn so the player rolls again until a non-6 appears!
                event = self._record_event({
                    'type': 'no_moves',
                    'player_index': player_index,
                    'player_name': player.name,
                    'player_color': player.color,
                    'dice_value': dice_value,
                    'extra_turn': True,
                    'message_key': 'six_reroll_no_moves',
                    'next_player': self.current_player,
                })
                return GameActionResult(
                    success=True,
                    message='six_reroll_no_moves',
                    valid_moves=[],
                    winner=self.winner,
                    rankings=self.rankings,
                    dice_value=dice_value,
                    event=event,
                )
            self.consecutive_sixes = 0
            self.current_player = self.advance_turn()
            event = self._record_event({
                'type': 'no_moves',
                'player_index': player_index,
                'player_name': player.name,
                'player_color': player.color,
                'dice_value': dice_value,
                'message_key': 'no_valid_moves',
                'next_player': self.current_player,
            })
            return GameActionResult(
                success=True,
                message='no_valid_moves',
                valid_moves=[],
                winner=self.winner,
                rankings=self.rankings,
                dice_value=dice_value,
                event=event,
            )

        event = self._record_event({
            'type': 'roll',
            'player_index': player_index,
            'player_name': player.name,
            'player_color': player.color,
            'dice_value': dice_value,
            'valid_moves': valid_moves,
            'message_key': 'rolled',
        })
        return GameActionResult(
            success=True,
            message='rolled',
            valid_moves=valid_moves,
            winner=self.winner,
            rankings=self.rankings,
            dice_value=dice_value,
            event=event,
        )

    def move_token(self, player_index: int, token_index: int, auto_capture: bool = False) -> GameActionResult:
        if self.winner is not None:
            raise GameValidationError('game_finished')
        if self.pending_capture is not None:
            raise GameValidationError('capture_choice_required')
        if player_index != self.current_player:
            raise GameValidationError('not_your_turn')
        if self.dice.value is None:
            raise GameValidationError('roll_first')

        dice_value = self.dice.value
        if not self.is_valid_move(player_index, token_index, dice_value):
            raise GameValidationError('invalid_move')

        player = self.get_player(player_index)
        token = self.get_token(player_index, token_index)
        from_pos = token.position
        was_in_base = token.state == TokenState.InBase
        path = self.get_move_path(token, dice_value, player_index)
        if not path:
            raise GameValidationError('invalid_move')

        prev_steps = self.get_steps_taken(token, player_index)
        target = path[-1]
        token.position = target
        player.total_steps += (1 if was_in_base else dice_value)
        if was_in_base:
            token.completed_lap = False
        elif prev_steps >= 0 and (prev_steps + dice_value) >= self.STEPS_TO_HOME_ENTRY:
            token.completed_lap = True
        token.update_state()

        reached_home = token.state == TokenState.Finished

        # Optional Capture: let human players choose whether to send the enemy back or spare them
        capturable = self.get_capturable_enemies(player_index, target)
        if capturable and not auto_capture and not player.is_bot:
            victims = [
                {
                    'player_index': idx,
                    'seat_index': self.get_player(idx).seat_index,
                    'color': self.get_player(idx).color,
                    'name': self.get_player(idx).name,
                    'token_index': tok.token_index,
                }
                for idx, tok in capturable
            ]
            self.dice.value = None
            self.pending_capture = {
                'player_index': player_index,
                'token_index': token_index,
                'target': target,
                'dice_value': dice_value,
                'victims': victims,
            }
            event = self._record_event({
                'type': 'capture_choice',
                'player_index': player_index,
                'player_name': player.name,
                'player_color': player.color,
                'dice_value': dice_value,
                'token_index': token_index,
                'from_pos': from_pos,
                'to_pos': target,
                'path': path,
                'victims': victims,
                'released': was_in_base,
                'message_key': 'capture_choice',
                'next_player': self.current_player,
            })
            return GameActionResult(
                success=True,
                message='capture_choice',
                valid_moves=[],
                winner=self.winner,
                rankings=self.rankings,
                dice_value=dice_value,
                event=event,
            )

        captured = self.apply_capture(player_index, target)
        self.rank_player_if_finished(player_index)

        if reached_home and player.is_finished():
            # Assign remaining rankings by progress so scoreboard is complete on victory
            remaining = [p for p in self.players if p.player_index not in self.rankings]
            remaining.sort(
                key=lambda p: (
                    p.finished_count(),
                    sum(max(0, self.get_steps_taken(t, p.player_index)) for t in p.tokens),
                ),
                reverse=True,
            )
            for p in remaining:
                p.rank = len(self.rankings) + 1
                self.rankings.append(p.player_index)

            self.dice.value = None
            self.consecutive_sixes = 0
            event = self._record_event({
                'type': 'win',
                'player_index': player_index,
                'player_name': player.name,
                'player_color': player.color,
                'dice_value': dice_value,
                'token_index': token_index,
                'from_pos': from_pos,
                'to_pos': target,
                'path': path,
                'captured': captured,
                'reached_home': True,
                'released': was_in_base,
                'extra_turn': False,
                'message_key': 'finished',
            })
            return GameActionResult(
                success=True,
                message='finished',
                valid_moves=[],
                winner=self.winner,
                rankings=self.rankings,
                dice_value=dice_value,
                event=event,
            )

        # Reaching home/finish does NOT grant an extra turn (only capture or rolling 6 does)
        extra_turn_reason = None
        if captured:
            extra_turn_reason = 'capture'
        elif dice_value == 6:
            extra_turn_reason = 'six'

        if extra_turn_reason:
            self.dice.value = None
            if dice_value != 6:
                self.consecutive_sixes = 0
            msg = 'captured' if captured else 'roll_again'
            event = self._record_event({
                'type': 'move',
                'player_index': player_index,
                'player_name': player.name,
                'player_color': player.color,
                'dice_value': dice_value,
                'token_index': token_index,
                'from_pos': from_pos,
                'to_pos': target,
                'path': path,
                'captured': captured,
                'reached_home': reached_home,
                'released': was_in_base,
                'is_safe': self.is_on_main_track(target) and self.is_safe_position(target),
                'extra_turn': True,
                'extra_turn_reason': extra_turn_reason,
                'message_key': msg,
                'next_player': self.current_player,
            })
            return GameActionResult(
                success=True,
                message=msg,
                valid_moves=[],
                winner=self.winner,
                rankings=self.rankings,
                dice_value=dice_value,
                event=event,
            )

        self.dice.value = None
        self.consecutive_sixes = 0
        self.current_player = self.advance_turn()
        event = self._record_event({
            'type': 'move',
            'player_index': player_index,
            'player_name': player.name,
            'player_color': player.color,
            'dice_value': dice_value,
            'token_index': token_index,
            'from_pos': from_pos,
            'to_pos': target,
            'path': path,
            'captured': captured,
            'reached_home': reached_home,
            'released': was_in_base,
            'is_safe': self.is_on_main_track(target) and self.is_safe_position(target),
            'extra_turn': False,
            'message_key': 'moved',
            'next_player': self.current_player,
        })
        return GameActionResult(
            success=True,
            message='moved',
            valid_moves=[],
            winner=self.winner,
            rankings=self.rankings,
            dice_value=dice_value,
            event=event,
        )

    def resolve_capture(self, player_index: int, do_capture: bool) -> GameActionResult:
        """Resolve an optional capture decision: send enemy back to base or spare them."""
        if self.winner is not None:
            raise GameValidationError('game_finished')
        if self.pending_capture is None:
            raise GameValidationError('no_pending_capture')
        if int(self.pending_capture['player_index']) != player_index:
            raise GameValidationError('not_your_turn')

        pending = self.pending_capture
        self.pending_capture = None
        player = self.get_player(player_index)
        target = int(pending['target'])
        dice_value = int(pending['dice_value'])
        token_index = int(pending['token_index'])

        captured: List[Dict[str, Any]] = []
        if do_capture:
            captured = self.apply_capture(player_index, target)
        else:
            player.spared_count += len(pending.get('victims', []))

        extra_turn = bool(captured) or dice_value == 6
        extra_turn_reason = 'capture' if captured else ('six' if dice_value == 6 else None)

        if not extra_turn:
            self.consecutive_sixes = 0
            self.current_player = self.advance_turn()
        elif dice_value != 6:
            self.consecutive_sixes = 0

        msg = 'captured' if captured else ('roll_again' if extra_turn else 'spared')
        event = self._record_event({
            'type': 'capture_resolved',
            'player_index': player_index,
            'player_name': player.name,
            'player_color': player.color,
            'token_index': token_index,
            'to_pos': target,
            'dice_value': dice_value,
            'do_capture': bool(do_capture),
            'captured': captured,
            'spared': [] if captured else pending.get('victims', []),
            'extra_turn': extra_turn,
            'extra_turn_reason': extra_turn_reason,
            'message_key': msg,
            'next_player': self.current_player,
        })
        return GameActionResult(
            success=True,
            message=msg,
            valid_moves=[],
            winner=self.winner,
            rankings=self.rankings,
            dice_value=dice_value,
            event=event,
        )

    def add_reaction(self, player_index: int, emoji: str) -> Dict[str, Any]:
        player = self.get_player(player_index)
        self.event_id += 1
        reaction = {
            'id': self.event_id,
            'player_index': player_index,
            'player_name': player.name,
            'emoji': emoji,
        }
        self.reactions.append(reaction)
        if len(self.reactions) > 10:
            self.reactions = self.reactions[-10:]
        return reaction

    def add_chat_message(
        self,
        player_index: int,
        text: str,
        timestamp: str = '',
        is_system: bool = False,
    ) -> Dict[str, Any]:
        player = self.get_player(player_index)
        self.chat_seq += 1
        msg = {
            'id': self.chat_seq,
            'player_index': player_index,
            'name': player.name,
            'color': player.color,
            'is_bot': player.is_bot,
            'is_system': is_system,
            'text': text[:200],
            'time': timestamp,
        }
        self.chat_messages.append(msg)
        if len(self.chat_messages) > 60:
            self.chat_messages = self.chat_messages[-60:]
        return msg


class AIPlayer:
    """Tactical Ludo AI supporting Easy, Medium, and Hard difficulty levels."""

    def __init__(self, player_index: int, level: AILevel | str = AILevel.Medium):
        self.player_index = player_index
        self.level = AILevel(level) if isinstance(level, str) else level

    def choose_move(self, game: LudoGame) -> Optional[int]:
        if game.dice.value is None:
            return None
        dice = game.dice.value
        valid_moves = game.get_valid_moves(self.player_index, dice)
        if not valid_moves:
            return None
        if len(valid_moves) == 1:
            return valid_moves[0]

        if self.level == AILevel.Easy:
            # Slightly prefers finishing or releasing, mostly playful random
            finish_moves = [
                idx for idx in valid_moves
                if game.get_target_position(game.get_token(self.player_index, idx), dice, self.player_index)
                == LudoGame.HOME_FINISH
            ]
            if finish_moves and random.random() < 0.7:
                return random.choice(finish_moves)
            return random.choice(valid_moves)

        scored: List[Tuple[float, int]] = []
        for token_index in valid_moves:
            score = self._evaluate_move(game, token_index, dice)
            # Tiny jitter to break identical ties naturally
            score += random.uniform(0, 1.5 if self.level == AILevel.Hard else 8.0)
            scored.append((score, token_index))

        scored.sort(key=lambda item: item[0], reverse=True)
        return scored[0][1]

    def _danger_at(self, game: LudoGame, position: int) -> int:
        """Count enemy tokens within 1-6 squares behind `position` on the main track."""
        if not game.is_on_main_track(position) or game.is_safe_position(position):
            return 0
        threats = 0
        for p in game.players:
            if p.player_index == self.player_index:
                continue
            for t in p.tokens:
                if t.state != TokenState.Active:
                    continue
                dist = (position - t.position) % LudoGame.PATH_LENGTH
                if 1 <= dist <= 6:
                    # Make sure opponent wouldn't turn into their own home before reaching `position`
                    opp_steps = game.get_steps_taken(t, p.player_index)
                    if opp_steps + dist <= LudoGame.STEPS_TO_HOME_ENTRY:
                        threats += 1
        return threats

    def _evaluate_move(self, game: LudoGame, token_index: int, dice: int) -> float:
        token = game.get_token(self.player_index, token_index)
        target = game.get_target_position(token, dice, self.player_index)
        if target is None:
            return -9999.0

        score = 0.0
        cur_steps = game.get_steps_taken(token, self.player_index)

        # 1. Reaching exact finish (bonus roll + permanent safety!)
        if target == LudoGame.HOME_FINISH:
            score += 360.0

        # 2. Entering the safe colored home stretch
        elif game.is_on_home_path(target) and token.state == TokenState.Active:
            score += 220.0 + cur_steps

        # 3. Advancing inside home stretch
        elif game.is_on_home_path(target):
            score += 110.0 + (target - LudoGame.HOME_PATH_START) * 18.0

        # 4. Capturing an enemy token (huge swing + bonus roll!)
        if game.is_on_main_track(target) and not game.is_safe_position(target):
            enemies = [(idx, t) for idx, t in game.get_tokens_at(target) if idx != self.player_index]
            if enemies and not game.is_enemy_block_at(target, self.player_index):
                victim_progress = max(game.get_steps_taken(t, idx) for idx, t in enemies)
                score += 320.0 + victim_progress * 3.0

        # 5. Releasing a token from base on a 6
        if token.state == TokenState.InBase:
            active_tokens = game.get_player(self.player_index).active_count()
            score += 170.0 if active_tokens < 2 else 115.0

        # 6. Landing on a safe star/start square
        if game.is_on_main_track(target) and game.is_safe_position(target):
            score += 85.0

        # 7. Forming a protective double-stack with own token
        if game.is_on_main_track(target) and not game.is_safe_position(target):
            own_there = game.get_tokens_by_player_at(self.player_index, target)
            if len(own_there) == 1:
                score += 45.0

        # 8. Hard AI: Danger avoidance & escaping threats
        if self.level == AILevel.Hard:
            if token.state == TokenState.Active:
                current_danger = self._danger_at(game, token.position)
                if current_danger > 0:
                    # Escaping danger with a high-progress token is huge!
                    score += current_danger * (45.0 + cur_steps * 1.4)
                # Slightly discourage leaving a safe square into danger
                if game.is_safe_position(token.position):
                    score -= 18.0

            if game.is_on_main_track(target):
                target_danger = self._danger_at(game, target)
                # If we form a double-stack, we're immune!
                own_there = game.get_tokens_by_player_at(self.player_index, target)
                if not own_there and target_danger > 0:
                    score -= target_danger * (42.0 + cur_steps * 1.2)

        # 9. General forward progress preference
        score += max(0, cur_steps) * 1.2 + dice * 2.0
        return score
