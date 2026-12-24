from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    re_path(r'^ws/worms/(?P<room_id>\d+)/$', consumers.WormsConsumer.as_asgi()),
    re_path(r'^ws/ludo/(?P<room_id>\d+)/$', consumers.LudoConsumer.as_asgi()),
    re_path(r'^ws/table/(?P<room_id>\d+)/$', consumers.TableRoomConsumer.as_asgi()),
]
