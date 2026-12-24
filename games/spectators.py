"""
Live Spectator Registry for CoffeDZ Game Streaming (Ludo & Worms).

Tracks authenticated spectators watching each live match room in real time
so players immediately see who is watching them and Live Stream cards display
accurate viewer counts.
"""
from collections import defaultdict
from threading import Lock
from typing import Dict, List

_LOCK = Lock()
# room_id -> {user_id: username}
_ROOM_SPECTATORS: Dict[int, Dict[int, str]] = defaultdict(dict)


def add_spectator(room_id: int, user_id: int, username: str) -> Dict:
    with _LOCK:
        _ROOM_SPECTATORS[room_id][user_id] = username
        names = list(_ROOM_SPECTATORS[room_id].values())
    return {'count': len(names), 'names': names}


def remove_spectator(room_id: int, user_id: int) -> Dict:
    with _LOCK:
        room_map = _ROOM_SPECTATORS.get(room_id)
        if room_map and user_id in room_map:
            del room_map[user_id]
        if room_map is not None and not room_map:
            _ROOM_SPECTATORS.pop(room_id, None)
            names: List[str] = []
        else:
            names = list((room_map or {}).values())
    return {'count': len(names), 'names': names}


def get_spectators(room_id: int) -> Dict:
    with _LOCK:
        names = list(_ROOM_SPECTATORS.get(room_id, {}).values())
    return {'count': len(names), 'names': names}
