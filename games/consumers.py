"""
Django Channels WebSocket Consumers for CoffeDZ Games (Worms & Ludo).
"""
from __future__ import annotations

from collections import defaultdict
from typing import Dict, Set

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from django.db import transaction

from . import spectators, worms_engine
from .models import GameMove, GameRoom, GameState

_WORMS_CONNECTED: Dict[int, Set[int]] = defaultdict(set)

# =============================================================================
# CoffeDZ Worms — 2-4 Player Online Artillery WebSocket Consumer
# =============================================================================
class WormsConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        self.room_id = int(self.scope['url_route']['kwargs']['room_id'])
        self.group_name = f'worms_room_{self.room_id}'
        self.user = self.scope.get('user')

        if not self.user or not self.user.is_authenticated:
            await self.close(code=4401)
            return

        membership = await self._get_membership(self.room_id, self.user.id)
        if not membership:
            await self.close(code=4403)
            return

        self.is_spectator = bool(membership.get('is_spectator', False))
        self.team_index = -1 if self.is_spectator else membership['player_index']
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        if self.is_spectator:
            spec_info = spectators.add_spectator(self.room_id, self.user.id, self.user.username)
            await self.channel_layer.group_send(
                self.group_name,
                {
                    'type': 'broadcast_spectators',
                    'spectators': spec_info,
                    'joined_username': self.user.username,
                },
            )
        else:
            _WORMS_CONNECTED[self.room_id].add(self.user.id)

        snap = await self._load_snapshot(self.room_id)
        await self.send_json({
            'type': 'state_sync',
            'your_team': self.team_index,
            'is_spectator': self.is_spectator,
            'room_status': snap['room_status'],
            'waiting_players': snap['waiting_players'],
            'state': snap['state'],
            'spectators': spectators.get_spectators(self.room_id),
            'connected_user_ids': list(_WORMS_CONNECTED.get(self.room_id, set())),
        })

        if not self.is_spectator:
            await self.channel_layer.group_send(
                self.group_name,
                {
                    'type': 'worms_presence',
                    'connected_user_ids': list(_WORMS_CONNECTED[self.room_id]),
                    'room_status': snap['room_status'],
                    'waiting_players': snap['waiting_players'],
                    'actor_username': self.user.username,
                    'event': 'connected',
                },
            )

    async def disconnect(self, close_code):
        if hasattr(self, 'room_id') and getattr(self, 'user', None) and self.user.is_authenticated:
            if getattr(self, 'is_spectator', False):
                spec_info = spectators.remove_spectator(self.room_id, self.user.id)
                await self.channel_layer.group_send(
                    self.group_name,
                    {
                        'type': 'broadcast_spectators',
                        'spectators': spec_info,
                        'left_username': self.user.username,
                    },
                )
            else:
                _WORMS_CONNECTED[self.room_id].discard(self.user.id)
                if not _WORMS_CONNECTED[self.room_id]:
                    _WORMS_CONNECTED.pop(self.room_id, None)
                await self.channel_layer.group_send(
                    self.group_name,
                    {
                        'type': 'worms_presence',
                        'connected_user_ids': list(_WORMS_CONNECTED.get(self.room_id, set())),
                        'actor_username': self.user.username,
                        'event': 'disconnected',
                    },
                )
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive_json(self, content, **kwargs):
        if not isinstance(content, dict):
            return
        msg_type = content.get('type')
        if getattr(self, 'is_spectator', False):
            if msg_type == 'ping':
                await self.send_json({'type': 'pong'})
            elif msg_type == 'cheer':
                emoji = str(content.get('emoji', '🔥'))[:4]
                await self.channel_layer.group_send(
                    self.group_name,
                    {'type': 'broadcast_cheer', 'username': self.user.username, 'emoji': emoji},
                )
            return

        if msg_type == 'ping':
            await self.send_json({'type': 'pong'})
            return

        if msg_type == 'aim_preview':
            try:
                angle = float(content.get('angle', 0.0))
                weapon = str(content.get('weapon', 'bazooka'))
            except (TypeError, ValueError):
                return
            await self.channel_layer.group_send(
                self.group_name,
                {
                    'type': 'broadcast_aim',
                    'team_index': self.team_index,
                    'angle': round(angle, 3),
                    'weapon': weapon,
                },
            )
            return

        if msg_type == 'move':
            direction = content.get('dir', 'right')
            ok, err, res = await self._handle_move(self.room_id, self.team_index, direction)
            if not ok:
                await self.send_json({'type': 'error', 'message': err})
                return
            await self.channel_layer.group_send(
                self.group_name,
                {'type': 'broadcast_state', 'room_status': res['room_status'], 'state': res['state'], 'move_fx': res['fx']},
            )
            return

        if msg_type == 'jump':
            kind = content.get('kind', 'forward')
            ok, err, res = await self._handle_jump(self.room_id, self.team_index, kind)
            if not ok:
                await self.send_json({'type': 'error', 'message': err})
                return
            await self.channel_layer.group_send(
                self.group_name,
                {'type': 'broadcast_state', 'room_status': res['room_status'], 'state': res['state'], 'move_fx': res['fx']},
            )
            return

        if msg_type == 'fire':
            try:
                action_seq = int(content.get('action_seq', -1))
                weapon = str(content.get('weapon', 'bazooka'))
                angle = float(content.get('angle', 0.0))
                power = float(content.get('power', 0.6))
                target_x = content.get('target_x')
                target_x = float(target_x) if target_x is not None else None
            except (TypeError, ValueError):
                await self.send_json({'type': 'error', 'message': 'Invalid fire parameters.'})
                return

            ok, err, res = await self._handle_fire(
                self.room_id, self.user.id, self.team_index, action_seq, weapon, angle, power, target_x
            )
            if not ok:
                await self.send_json({'type': 'error', 'message': err})
                return
            await self.channel_layer.group_send(
                self.group_name,
                {
                    'type': 'broadcast_fire',
                    'room_status': res['room_status'],
                    'anim': res['anim'],
                    'state': res['state'],
                },
            )
            return

        if msg_type == 'bot_step':
            res = await self._handle_bot_step(self.room_id)
            if res:
                await self.channel_layer.group_send(
                    self.group_name,
                    {
                        'type': 'broadcast_fire',
                        'room_status': res['room_status'],
                        'anim': res['anim'],
                        'state': res['state'],
                    },
                )
            return

        if msg_type == 'timeout_check':
            res = await self._handle_timeout(self.room_id)
            if res:
                await self.channel_layer.group_send(
                    self.group_name,
                    {'type': 'broadcast_state', 'room_status': res['room_status'], 'state': res['state']},
                )
            return

        if msg_type == 'rematch':
            res = await self._handle_rematch(self.room_id)
            if res:
                await self.channel_layer.group_send(
                    self.group_name,
                    {'type': 'broadcast_state', 'room_status': res['room_status'], 'state': res['state']},
                )
            return

    # ---- Group Handlers ----
    async def worms_presence(self, event):
        await self.send_json({
            'type': 'presence',
            'connected_user_ids': event['connected_user_ids'],
            'room_status': event.get('room_status'),
            'waiting_players': event.get('waiting_players'),
            'actor_username': event.get('actor_username', ''),
            'event': event.get('event', 'connected'),
        })

    async def broadcast_aim(self, event):
        if event['team_index'] == self.team_index:
            return
        await self.send_json({
            'type': 'aim_preview',
            'team_index': event['team_index'],
            'angle': event['angle'],
            'weapon': event['weapon'],
        })

    async def broadcast_state(self, event):
        await self.send_json({
            'type': 'state_sync',
            'your_team': self.team_index,
            'room_status': event['room_status'],
            'state': event['state'],
            'move_fx': event.get('move_fx'),
            'connected_user_ids': list(_WORMS_CONNECTED.get(self.room_id, set())),
        })

    async def broadcast_fire(self, event):
        await self.send_json({
            'type': 'fire_result',
            'your_team': self.team_index,
            'room_status': event['room_status'],
            'anim': event['anim'],
            'state': event['state'],
        })

    async def broadcast_spectators(self, event):
        await self.send_json({
            'type': 'spectator_update',
            'spectators': event['spectators'],
            'joined_username': event.get('joined_username'),
            'left_username': event.get('left_username'),
        })

    async def broadcast_cheer(self, event):
        await self.send_json({
            'type': 'spectator_cheer',
            'username': event['username'],
            'emoji': event['emoji'],
        })

    # ---- DB Helpers ----
    @database_sync_to_async
    def _get_membership(self, room_id: int, user_id: int):
        try:
            room = GameRoom.objects.get(id=room_id, game_type='worms')
        except GameRoom.DoesNotExist:
            return None
        gp = room.players.filter(user_id=user_id).first()
        if gp:
            return {'player_index': gp.player_index, 'is_spectator': False}
        if room.status == 'playing':
            return {'player_index': -1, 'is_spectator': True}
        return None


    @database_sync_to_async
    def _load_snapshot(self, room_id: int):
        room = GameRoom.objects.get(id=room_id)
        roster = [
            {
                'username': p.user.username,
                'player_index': p.player_index,
                'is_host': p.user_id == room.created_by_id,
                'color': worms_engine.TEAM_COLORS[p.player_index % 4],
            }
            for p in room.players.select_related('user').order_by('player_index')
        ]
        gs, _ = GameState.objects.get_or_create(room=room, defaults={'current_turn': 0, 'data': {}})
        return {'room_status': room.status, 'waiting_players': roster, 'state': gs.data}

    @database_sync_to_async
    def _handle_move(self, room_id: int, team_idx: int, direction: str):
        with transaction.atomic():
            room = GameRoom.objects.select_for_update().get(id=room_id)
            if room.status != 'playing':
                return False, 'Match not playing.', {}
            gs = GameState.objects.select_for_update().get(room=room)
            data = gs.data
            ok, err, fx = worms_engine.process_move(data, team_idx, direction)
            if not ok:
                return False, err, {}
            gs.current_turn = data['turn_team']
            gs.data = data
            gs.save(update_fields=['current_turn', 'data', 'updated_at'])
            if data['status'] == 'finished' and room.status != 'finished':
                room.status = 'finished'
                room.save(update_fields=['status', 'updated_at'])
            return True, '', {'room_status': room.status, 'state': data, 'fx': fx}

    @database_sync_to_async
    def _handle_jump(self, room_id: int, team_idx: int, kind: str):
        with transaction.atomic():
            room = GameRoom.objects.select_for_update().get(id=room_id)
            if room.status != 'playing':
                return False, 'Match not playing.', {}
            gs = GameState.objects.select_for_update().get(room=room)
            data = gs.data
            ok, err, fx = worms_engine.process_jump(data, team_idx, kind)
            if not ok:
                return False, err, {}
            gs.current_turn = data['turn_team']
            gs.data = data
            gs.save(update_fields=['current_turn', 'data', 'updated_at'])
            if data['status'] == 'finished' and room.status != 'finished':
                room.status = 'finished'
                room.save(update_fields=['status', 'updated_at'])
            return True, '', {'room_status': room.status, 'state': data, 'fx': fx}

    @database_sync_to_async
    def _handle_fire(self, room_id, user_id, team_idx, action_seq, weapon, angle, power, target_x):
        with transaction.atomic():
            room = GameRoom.objects.select_for_update().get(id=room_id)
            if room.status != 'playing':
                return False, 'Match not playing.', {}
            gs = GameState.objects.select_for_update().get(room=room)
            data = gs.data
            ok, err, anim = worms_engine.process_fire(data, team_idx, action_seq, weapon, angle, power, target_x=target_x)
            if not ok:
                return False, err, {}
            gs.current_turn = data['turn_team']
            gs.data = data
            gs.save(update_fields=['current_turn', 'data', 'updated_at'])
            if data['status'] == 'finished' and room.status != 'finished':
                room.status = 'finished'
                room.save(update_fields=['status', 'updated_at'])
            gp = room.players.filter(user_id=user_id).first()
            if gp:
                GameMove.objects.create(room=room, player=gp, move_type=f'worms_{weapon}', data={'angle': angle, 'power': power})
            return True, '', {'room_status': room.status, 'anim': anim, 'state': data}

    @database_sync_to_async
    def _handle_bot_step(self, room_id: int):
        with transaction.atomic():
            room = GameRoom.objects.select_for_update().get(id=room_id)
            if room.status != 'playing':
                return None
            gs = GameState.objects.select_for_update().get(room=room)
            data = gs.data
            anim = worms_engine.run_bot_turn(data)
            if not anim:
                return None
            gs.current_turn = data['turn_team']
            gs.data = data
            gs.save(update_fields=['current_turn', 'data', 'updated_at'])
            if data['status'] == 'finished' and room.status != 'finished':
                room.status = 'finished'
                room.save(update_fields=['status', 'updated_at'])
            return {'room_status': room.status, 'anim': anim, 'state': data}

    @database_sync_to_async
    def _handle_timeout(self, room_id: int):
        with transaction.atomic():
            room = GameRoom.objects.select_for_update().get(id=room_id)
            if room.status != 'playing':
                return None
            gs = GameState.objects.select_for_update().get(room=room)
            data = gs.data
            if worms_engine.check_turn_timeout(data):
                gs.current_turn = data['turn_team']
                gs.data = data
                gs.save(update_fields=['current_turn', 'data', 'updated_at'])
                return {'room_status': room.status, 'state': data}
            return None

    @database_sync_to_async
    def _handle_rematch(self, room_id: int):
        with transaction.atomic():
            room = GameRoom.objects.select_for_update().get(id=room_id)
            gs = GameState.objects.select_for_update().get(room=room)
            old = gs.data or {}
            specs = [
                {'name': t['name'], 'user_id': t.get('user_id'), 'avatar': t.get('avatar', ''), 'is_bot': t.get('is_bot', False)}
                for t in old.get('teams', [])
            ]
            if len(specs) < 2:
                return None
            new_state = worms_engine.create_initial_state(specs, map_id=old.get('map_id', 'meadow'), mode=old.get('mode', 'online'))
            gs.current_turn = 0
            gs.data = new_state
            gs.save(update_fields=['current_turn', 'data', 'updated_at'])
            room.status = 'playing'
            room.save(update_fields=['status', 'updated_at'])
            return {'room_status': room.status, 'state': new_state}


# =============================================================================
# CoffeDZ Ludo — Real-Time WebSocket Room Sync Consumer
# =============================================================================

class LudoConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        user = self.scope.get('user')
        if not user or not user.is_authenticated:
            await self.close(code=4401)
            return

        self.room_id = int(self.scope['url_route']['kwargs']['room_id'])
        member = await self._get_membership(self.room_id, user.id)
        if member is None:
            await self.close(code=4403)
            return

        self.user = user
        self.is_spectator = bool(member.get('is_spectator', False))
        self.player_index = -1 if self.is_spectator else member['player_index']
        self.group_name = f'ludo_room_{self.room_id}'
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        if self.is_spectator:
            spec_info = spectators.add_spectator(self.room_id, user.id, user.username)
            await self.channel_layer.group_send(
                self.group_name,
                {
                    'type': 'spectator_update',
                    'spectators': spec_info,
                    'joined_username': user.username,
                },
            )

        await self.send_json({
            'type': 'connected',
            'room_id': self.room_id,
            'your_player_index': self.player_index,
            'is_spectator': self.is_spectator,
            'spectators': spectators.get_spectators(self.room_id),
        })

    async def disconnect(self, close_code):
        if getattr(self, 'is_spectator', False) and hasattr(self, 'room_id') and hasattr(self, 'user'):
            spec_info = spectators.remove_spectator(self.room_id, self.user.id)
            await self.channel_layer.group_send(
                self.group_name,
                {
                    'type': 'spectator_update',
                    'spectators': spec_info,
                    'left_username': self.user.username,
                },
            )
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive_json(self, content, **kwargs):
        if not isinstance(content, dict):
            return
        msg_type = content.get('type')
        if msg_type == 'ping':
            await self.send_json({'type': 'pong'})
        elif msg_type == 'cheer' and getattr(self, 'is_spectator', False):
            emoji = str(content.get('emoji', '🔥'))[:4]
            await self.channel_layer.group_send(
                self.group_name,
                {'type': 'spectator_cheer', 'username': self.user.username, 'emoji': emoji},
            )

    async def ludo_update(self, event):
        payload = dict(event.get('payload') or {})
        if getattr(self, 'is_spectator', False):
            payload['your_player_index'] = -1
        else:
            mode = payload.get('mode')
            if mode == 'local':
                payload['your_player_index'] = payload.get('current_turn', self.player_index)
            else:
                payload['your_player_index'] = self.player_index
        await self.send_json({'type': 'ludo_update', **payload})

    async def spectator_update(self, event):
        await self.send_json({
            'type': 'spectator_update',
            'spectators': event['spectators'],
            'joined_username': event.get('joined_username'),
            'left_username': event.get('left_username'),
        })

    async def spectator_cheer(self, event):
        await self.send_json({
            'type': 'spectator_cheer',
            'username': event['username'],
            'emoji': event['emoji'],
        })

    @database_sync_to_async
    def _get_membership(self, room_id: int, user_id: int):
        try:
            room = GameRoom.objects.get(id=room_id, game_type='ludo')
        except GameRoom.DoesNotExist:
            return None
        gp = room.players.filter(user_id=user_id).first()
        if gp:
            return {'player_index': gp.player_index, 'is_spectator': False}
        if room.status == 'playing':
            return {'player_index': -1, 'is_spectator': True}
        return None


class TableRoomConsumer(AsyncJsonWebsocketConsumer):
    """Real-time WebSocket consumer for online Domino & Poker table rooms."""

    async def connect(self):
        user = self.scope.get('user')
        if not user or not user.is_authenticated:
            await self.close(code=4401)
            return

        self.room_id = int(self.scope['url_route']['kwargs']['room_id'])
        membership = await self._get_membership(self.room_id, user.id)
        if not membership:
            await self.close(code=4403)
            return

        self.player_index = membership['player_index']
        self.group_name = f"table_{self.room_id}"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive_json(self, content, **kwargs):
        if not isinstance(content, dict):
            return
        msg_type = content.get('type')
        if msg_type == 'ping':
            await self.send_json({'type': 'pong'})
        elif msg_type == 'relay':
            await self.channel_layer.group_send(
                self.group_name,
                {
                    'type': 'table_relay',
                    'sender_index': self.player_index,
                    'payload': content.get('payload') or {},
                },
            )

    async def table_relay(self, event):
        if event.get('sender_index') == self.player_index:
            return
        await self.send_json({
            'type': 'table_relay',
            'sender_index': event.get('sender_index'),
            'payload': event.get('payload') or {},
        })

    async def table_update(self, event):
        from .table_engine import serialize_table_for_player

        raw_state = event.get('state') or {}
        game = raw_state.get('game', '')
        view_state = serialize_table_for_player(game, raw_state, self.player_index)
        await self.send_json({'type': 'table_update', 'state': view_state})

    @database_sync_to_async
    def _get_membership(self, room_id: int, user_id: int):
        try:
            room = GameRoom.objects.get(id=room_id, game_type__in=['domino', 'poker', 'chess', 'billiards', 'pingpong'])
        except GameRoom.DoesNotExist:
            return None
        gp = room.players.filter(user_id=user_id).first()
        if gp:
            return {'player_index': gp.player_index}
        return None



