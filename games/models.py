from django.db import models
from django.contrib.auth.models import User


class GameRoom(models.Model):
    """A room where players can join and play games"""
    name = models.CharField(max_length=100)
    game_type = models.CharField(max_length=50, default='ludo')
    max_players = models.PositiveIntegerField(default=4)
    status = models.CharField(max_length=20, default='waiting', choices=[
        ('waiting', 'Waiting for players'),
        ('playing', 'In progress'),
        ('finished', 'Finished'),
    ])
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_rooms')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.game_type})"

    def get_players(self):
        return self.players.all()

    def get_player_count(self):
        return self.players.count()

    def is_full(self):
        return self.players.count() >= self.max_players


class GamePlayer(models.Model):
    """A player in a game room"""
    room = models.ForeignKey(GameRoom, on_delete=models.CASCADE, related_name='players')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='game_players')
    player_index = models.PositiveIntegerField(default=0)  # 0-3 for ludo (4 players)
    is_ready = models.BooleanField(default=False)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('room', 'user')
        ordering = ['player_index']

    def __str__(self):
        return f"{self.user.username} in {self.room.name}"


class GameState(models.Model):
    """Stores the game state for a room (for ludo, etc.)"""
    room = models.OneToOneField(GameRoom, on_delete=models.CASCADE, related_name='game_state')
    current_turn = models.PositiveIntegerField(default=0)  # Index of player whose turn it is
    data = models.JSONField(default=dict)  # Stores game-specific state as JSON
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Game state for {self.room.name}"


class GameMove(models.Model):
    """Records moves made in a game"""
    room = models.ForeignKey(GameRoom, on_delete=models.CASCADE, related_name='moves')
    player = models.ForeignKey(GamePlayer, on_delete=models.CASCADE, related_name='moves')
    move_type = models.CharField(max_length=50)
    data = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"{self.player.user.username}: {self.move_type}"