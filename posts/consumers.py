"""
Django Channels WebSocket Consumers for CoffeDZ Notifications & Chat.

- NotificationsConsumer: per-user authenticated channel for instant live notifications & badge counts.
- ChatConsumer: per-room authenticated channel with strict participant check, instant message delivery,
  typing indicator, and read receipts.
"""
from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer

from .models import ChatRoom


class NotificationsConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        user = self.scope.get('user')
        if not user or not user.is_authenticated:
            await self.close(code=4401)
            return
        self.user_id = user.id
        self.group_name = f'user_notif_{user.id}'
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        await self.send_json({'type': 'connected', 'user_id': user.id})

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive_json(self, content, **kwargs):
        if not isinstance(content, dict):
            return
        if content.get('type') == 'ping':
            await self.send_json({'type': 'pong'})

    async def notif_event(self, event):
        await self.send_json({
            'type': 'notification',
            **(event.get('payload') or {}),
        })

    async def call_event(self, event):
        await self.send_json({
            'type': 'incoming_call',
            **(event.get('payload') or {}),
        })


class ChatConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        user = self.scope.get('user')
        if not user or not user.is_authenticated:
            await self.close(code=4401)
            return

        self.room_id = int(self.scope['url_route']['kwargs']['room_id'])
        self.other_user_id = await self._get_other_member_id(self.room_id, user.id)
        if not self.other_user_id:
            await self.close(code=4403)
            return

        self.user = user
        self.group_name = f'chat_room_{self.room_id}'
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        await self.send_json({'type': 'connected', 'room_id': self.room_id})

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive_json(self, content, **kwargs):
        if not isinstance(content, dict):
            return
        msg_type = content.get('type')
        if msg_type == 'ping':
            await self.send_json({'type': 'pong'})
        elif msg_type == 'typing':
            await self.channel_layer.group_send(
                self.group_name,
                {
                    'type': 'chat_typing',
                    'payload': {
                        'user_id': self.user.id,
                        'username': self.user.username,
                        'is_typing': bool(content.get('is_typing', False)),
                    },
                },
            )
        elif msg_type in (
            'video_call_invite',
            'video_call_accept',
            'video_call_reject',
            'video_call_end',
            'webrtc_offer',
            'webrtc_answer',
            'webrtc_ice',
        ):
            payload = {
                'signal_type': msg_type,
                'sender_id': self.user.id,
                'sender_username': self.user.username,
                'room_id': self.room_id,
                'call_type': content.get('call_type', 'video'),
            }
            if 'sdp' in content:
                payload['sdp'] = content['sdp']
            if 'candidate' in content:
                payload['candidate'] = content['candidate']
            if 'reason' in content:
                payload['reason'] = content['reason']

            await self.channel_layer.group_send(
                self.group_name,
                {
                    'type': 'chat_signal',
                    'payload': payload,
                },
            )

            # Notify the other user globally even if they are not currently on the chat page
            if msg_type == 'video_call_invite' and getattr(self, 'other_user_id', None):
                await self.channel_layer.group_send(
                    f'user_notif_{self.other_user_id}',
                    {
                        'type': 'call_event',
                        'payload': {
                            'room_id': self.room_id,
                            'caller_id': self.user.id,
                            'caller_username': self.user.username,
                            'call_type': content.get('call_type', 'video'),
                        },
                    },
                )

    async def chat_message(self, event):
        payload = dict(event.get('payload') or {})
        # Personalize is_me per connected recipient socket
        payload['is_me'] = (payload.get('sender_id') == self.user.id)
        await self.send_json({
            'type': 'message',
            'message': payload,
        })

    async def chat_read(self, event):
        await self.send_json({
            'type': 'read',
            **(event.get('payload') or {}),
        })

    async def chat_typing(self, event):
        payload = event.get('payload') or {}
        if payload.get('user_id') == self.user.id:
            return
        await self.send_json({
            'type': 'typing',
            **payload,
        })

    async def chat_signal(self, event):
        payload = event.get('payload') or {}
        if payload.get('sender_id') == self.user.id:
            return
        await self.send_json({
            'type': 'signal',
            **payload,
        })

    @database_sync_to_async
    def _get_other_member_id(self, room_id: int, user_id: int):
        room = ChatRoom.objects.filter(id=room_id).only('user1_id', 'user2_id').first()
        if not room:
            return None
        if room.user1_id == user_id:
            return room.user2_id
        if room.user2_id == user_id:
            return room.user1_id
        return None
