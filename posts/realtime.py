"""
Safe, non-blocking real-time WebSocket broadcast helper for CoffeDZ.

Works seamlessly with both InMemoryChannelLayer (local dev) and
RedisChannelLayer (production VPS with multiple Daphne/Uvicorn workers).
"""
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer


def broadcast_to_group(group_name: str, event_type: str, payload: dict) -> None:
    """Broadcast a JSON event to a Channels group without ever raising into HTTP views."""
    try:
        channel_layer = get_channel_layer()
        if channel_layer is None:
            return
        async_to_sync(channel_layer.group_send)(
            group_name,
            {
                'type': event_type,
                'payload': payload,
            },
        )
    except Exception:
        # Never break HTTP responses or tests if channel layer is momentarily unavailable
        pass


def notify_user_realtime(user_id: int, payload: dict) -> None:
    broadcast_to_group(f'user_notif_{user_id}', 'notif_event', payload)


def broadcast_chat_message(room_id: int, message_payload: dict) -> None:
    broadcast_to_group(f'chat_room_{room_id}', 'chat_message', message_payload)


def broadcast_chat_read(room_id: int, reader_id: int, read_ids: list) -> None:
    broadcast_to_group(
        f'chat_room_{room_id}',
        'chat_read',
        {'reader_id': reader_id, 'read_ids': read_ids},
    )
