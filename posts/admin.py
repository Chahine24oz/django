from django.contrib import admin
from .models import (
    ChatRoom,
    Comment,
    FriendRequest,
    Friendship,
    Like,
    Message,
    Notification,
    Post,
    Profile,
    Repost,
    Story,
)


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ['recipient', 'actor', 'verb', 'is_read', 'created_at']
    list_filter = ['verb', 'is_read']
    search_fields = ['recipient__username', 'actor__username', 'text']


admin.site.register(Profile)
admin.site.register(Post)
admin.site.register(Comment)
admin.site.register(Like)
admin.site.register(Repost)
admin.site.register(Story)
admin.site.register(FriendRequest)
admin.site.register(Friendship)
admin.site.register(ChatRoom)
admin.site.register(Message)
