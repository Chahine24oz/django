from django.contrib import admin
from .models import GameRoom, GamePlayer, GameState, GameMove


@admin.register(GameRoom)
class GameRoomAdmin(admin.ModelAdmin):
    list_display = ['name', 'game_type', 'max_players', 'status', 'created_by', 'created_at']
    list_filter = ['game_type', 'status']
    search_fields = ['name', 'created_by__username']


@admin.register(GamePlayer)
class GamePlayerAdmin(admin.ModelAdmin):
    list_display = ['user', 'room', 'player_index', 'is_ready', 'joined_at']
    list_filter = ['is_ready']
    search_fields = ['user__username', 'room__name']


@admin.register(GameState)
class GameStateAdmin(admin.ModelAdmin):
    list_display = ['room', 'current_turn', 'updated_at']
    search_fields = ['room__name']


@admin.register(GameMove)
class GameMoveAdmin(admin.ModelAdmin):
    list_display = ['room', 'player', 'move_type', 'created_at']
    list_filter = ['move_type']
    search_fields = ['room__name', 'player__user__username']