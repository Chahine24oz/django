from django.db import models
from django.contrib.auth.models import User


class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    picture = models.ImageField(upload_to='profile_pics/', default='default_avatar.png', blank=True)
    cover = models.ImageField(upload_to='covers/', default='default_cover.jpg', blank=True)
    bio = models.TextField(blank=True, default='')
    theme = models.CharField(max_length=10, default='dark', choices=[
        ('light', 'Light'),
        ('dark', 'Dark'),
        ('auto', 'Auto'),
    ])
    last_seen = models.DateTimeField(null=True, blank=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    ONLINE_WINDOW_SECONDS = 120

    @property
    def is_online(self):
        if not self.last_seen:
            return False
        from django.utils import timezone
        return (timezone.now() - self.last_seen).total_seconds() <= self.ONLINE_WINDOW_SECONDS

    def __str__(self):
        return f"{self.user.username}'s Profile"


class Post(models.Model):
    POST_TYPE_CHOICES = [
        ('text', 'Text Only'),
        ('image', 'Single Image'),
        ('images', 'Multiple Images'),
        ('video', 'Video'),
    ]

    TEMPLATE_CHOICES = [
        ('default', 'Default'),
        ('quote', 'Quote'),
        ('story', 'Story Style'),
        ('minimal', 'Minimal'),
        ('featured', 'Featured'),
    ]

    POST_BACKGROUNDS = {
        'none': '',
        'sunset': 'linear-gradient(135deg, #ff512f 0%, #dd2476 100%)',
        'ocean': 'linear-gradient(135deg, #0072ff 0%, #00c6ff 100%)',
        'emerald': 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
        'royal': 'linear-gradient(135deg, #654ea3 0%, #eaafc8 100%)',
        'coffee': 'linear-gradient(135deg, #4b2c20 0%, #8d5524 55%, #c68642 100%)',
        'midnight': 'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)',
        'rose': 'linear-gradient(135deg, #eb3349 0%, #f45c43 100%)',
        'gold': 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)',
        'aurora': 'linear-gradient(135deg, #7f00ff 0%, #e100ff 50%, #00d4ff 100%)',
        'peach': 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
        'forest': 'linear-gradient(135deg, #134e5e 0%, #71b280 100%)',
    }

    title = models.CharField(max_length=200, blank=True, default='')
    content = models.TextField(blank=True, default='')
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='posts')
    post_type = models.CharField(max_length=10, choices=POST_TYPE_CHOICES, default='text')
    template = models.CharField(max_length=20, choices=TEMPLATE_CHOICES, default='default')
    style_data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title or f"Post by {self.author.username}"

    def get_media_count(self):
        return self.media.count()

    @property
    def has_styled_background(self):
        bg = (self.style_data or {}).get('background', 'none')
        return bool(bg and bg != 'none')

    def get_background_css(self):
        sd = self.style_data or {}
        bg = sd.get('background', 'none')
        if not bg or bg == 'none':
            return ''
        if bg == 'custom':
            custom = sd.get('custom_bg', '')
            if isinstance(custom, str) and custom.startswith('#') and len(custom) in (4, 7):
                return custom
            return ''
        return self.POST_BACKGROUNDS.get(bg, '')

    class Meta:
        ordering = ['-created_at']


class PostMedia(models.Model):
    MEDIA_TYPE_CHOICES = [
        ('image', 'Image'),
        ('video', 'Video'),
    ]

    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='media')
    file = models.FileField(upload_to='posts/')
    media_type = models.CharField(max_length=10, choices=MEDIA_TYPE_CHOICES, default='image')
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order']


class Story(models.Model):
    STORY_TYPE_CHOICES = [
        ('image', 'Photo'),
        ('text', 'Text'),
    ]

    STORY_BACKGROUNDS = {
        'sunset': 'linear-gradient(135deg, #ff512f 0%, #dd2476 100%)',
        'ocean': 'linear-gradient(135deg, #1877f2 0%, #00c6ff 100%)',
        'emerald': 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
        'royal': 'linear-gradient(135deg, #654ea3 0%, #eaafc8 100%)',
        'aurora': 'linear-gradient(135deg, #7f00ff 0%, #e100ff 50%, #00d4ff 100%)',
        'gold': 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)',
        'rose': 'linear-gradient(135deg, #eb3349 0%, #f45c43 100%)',
        'midnight': 'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)',
        'coffee': 'linear-gradient(135deg, #4b2c20 0%, #8d5524 55%, #c68642 100%)',
        'candy': 'linear-gradient(135deg, #ff6a88 0%, #ff99ac 50%, #fcb69f 100%)',
        'forest': 'linear-gradient(135deg, #134e5e 0%, #71b280 100%)',
        'neon': 'linear-gradient(135deg, #00f260 0%, #0575e6 100%)',
    }

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='stories')
    story_type = models.CharField(max_length=10, choices=STORY_TYPE_CHOICES, default='image')
    image = models.ImageField(upload_to='stories/', blank=True, null=True)
    text_content = models.TextField(blank=True, default='')
    background = models.CharField(max_length=32, blank=True, default='ocean')
    style_data = models.JSONField(default=dict, blank=True)
    caption = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"Story by {self.user.username} ({self.story_type})"

    def is_expired(self):
        from django.utils import timezone
        return timezone.now() > self.expires_at

    def get_background_css(self):
        return self.STORY_BACKGROUNDS.get(self.background, self.STORY_BACKGROUNDS['ocean'])


class StoryView(models.Model):
    story = models.ForeignKey(Story, on_delete=models.CASCADE, related_name='views')
    viewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='story_views')
    viewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('story', 'viewer')
        ordering = ['-viewed_at']

    def __str__(self):
        return f"{self.viewer.username} viewed story {self.story_id}"


class StoryReaction(models.Model):
    ALLOWED_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '😡', '🔥']

    story = models.ForeignKey(Story, on_delete=models.CASCADE, related_name='reactions')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='story_reactions')
    emoji = models.CharField(max_length=12)
    created_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('story', 'user')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username} reacted {self.emoji} to story {self.story_id}"


class Like(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='likes')
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='likes')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'post')

    def __str__(self):
        return f"{self.user.username} liked {self.post.id}"


class Comment(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='comments')
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Comment by {self.author.username} on post {self.post.id}"


class Repost(models.Model):
    original_post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='reposts')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reposts')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'original_post')

    def __str__(self):
        return f"{self.user.username} reposted {self.original_post.id}"


class FriendRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('accepted', 'Accepted'),
        ('rejected', 'Rejected'),
    ]

    from_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='friend_requests_sent')
    to_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='friend_requests_received')
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('from_user', 'to_user')

    def __str__(self):
        return f"{self.from_user.username} -> {self.to_user.username} ({self.status})"


class Friendship(models.Model):
    user1 = models.ForeignKey(User, on_delete=models.CASCADE, related_name='friendships1')
    user2 = models.ForeignKey(User, on_delete=models.CASCADE, related_name='friendships2')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user1', 'user2')

    def __str__(self):
        return f"{self.user1.username} & {self.user2.username}"


class ChatRoom(models.Model):
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('archived', 'Archived'),
    ]

    user1 = models.ForeignKey(User, on_delete=models.CASCADE, related_name='chat_rooms1')
    user2 = models.ForeignKey(User, on_delete=models.CASCADE, related_name='chat_rooms2')
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='active')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f"Chat: {self.user1.username} & {self.user2.username}"

    def get_other_user(self, user):
        return self.user2 if self.user1 == user else self.user1


class Message(models.Model):
    ATTACHMENT_TYPES = [
        ('', 'None'),
        ('image', 'Image'),
        ('video', 'Video'),
        ('audio', 'Audio'),
        ('file', 'File'),
    ]

    room = models.ForeignKey(ChatRoom, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='messages')
    content = models.TextField(blank=True, default='')
    attachment = models.FileField(upload_to='chat_attachments/', blank=True, null=True)
    attachment_name = models.CharField(max_length=255, blank=True, default='')
    attachment_size = models.PositiveIntegerField(default=0)
    attachment_type = models.CharField(max_length=20, choices=ATTACHMENT_TYPES, blank=True, default='')
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def get_attachment_size_label(self):
        size = self.attachment_size or 0
        if size < 1024:
            return f'{size} B'
        if size < 1024 * 1024:
            return f'{size / 1024:.1f} KB'
        return f'{size / (1024 * 1024):.1f} MB'

    def __str__(self):
        preview = self.content[:30] if self.content else (f'📎 {self.attachment_name}' if self.attachment_name else 'Message')
        return f"{self.sender.username}: {preview}"


class Notification(models.Model):
    VERB_CHOICES = [
        ('like', 'Like'),
        ('comment', 'Comment'),
        ('repost', 'Repost'),
        ('friend_request', 'Friend Request'),
        ('friend_accept', 'Friend Accepted'),
        ('message', 'New Message'),
        ('game_join', 'Game Room Joined'),
        ('game_invite', 'Game Invite'),
        ('story_reaction', 'Story Reaction'),
        ('story_reply', 'Story Reply'),
    ]

    recipient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    actor = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='sent_notifications',
        null=True,
        blank=True,
    )
    verb = models.CharField(max_length=30, choices=VERB_CHOICES)
    text = models.CharField(max_length=255, blank=True, default='')
    target_url = models.CharField(max_length=255, blank=True, default='/')
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['recipient', 'is_read', '-created_at']),
        ]

    def __str__(self):
        actor_name = self.actor.username if self.actor else 'System'
        return f"To {self.recipient.username}: {actor_name} ({self.verb})"


def create_notification(recipient, actor, verb, text='', target_url='/', deduplicate_unread=False):
    """Create (or refresh an unread) notification while preventing self-notifications."""
    if not recipient or (actor and recipient.id == actor.id):
        return None

    clean_text = (text or '').strip()[:250]

    if deduplicate_unread and actor:
        existing = Notification.objects.filter(
            recipient=recipient,
            actor=actor,
            verb=verb,
            is_read=False,
        ).first()
        if existing:
            from django.utils import timezone
            existing.text = clean_text
            existing.target_url = target_url or existing.target_url
            existing.created_at = timezone.now()
            existing.save(update_fields=['text', 'target_url', 'created_at'])
            from .realtime import notify_user_realtime
            notify_user_realtime(recipient.id, {
                'id': existing.id,
                'verb': existing.verb,
                'text': existing.text,
                'target_url': existing.target_url,
                'actor': actor.username if actor else '',
            })
            return existing

    notif = Notification.objects.create(
        recipient=recipient,
        actor=actor,
        verb=verb,
        text=clean_text,
        target_url=target_url or '/',
    )
    from .realtime import notify_user_realtime
    notify_user_realtime(recipient.id, {
        'id': notif.id,
        'verb': notif.verb,
        'text': notif.text,
        'target_url': notif.target_url,
        'actor': actor.username if actor else '',
    })
    return notif


class Book(models.Model):
    CATEGORY_CHOICES = [
        ('general', 'General'),
        ('novel', 'Novel & Literature'),
        ('science', 'Science'),
        ('history', 'History'),
        ('religion', 'Religion'),
        ('tech', 'Technology & Programming'),
        ('self_dev', 'Self Development'),
        ('other', 'Other'),
    ]

    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='books')
    title = models.CharField(max_length=200)
    author_name = models.CharField(max_length=150, blank=True, default='')
    category = models.CharField(max_length=32, choices=CATEGORY_CHOICES, default='general')
    description = models.TextField(blank=True, default='')
    pdf_file = models.FileField(upload_to='library/pdfs/')
    cover_image = models.ImageField(upload_to='library/covers/', blank=True, null=True)
    file_size = models.PositiveIntegerField(default=0)
    is_public = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def get_size_label(self):
        size = self.file_size or 0
        if size < 1024:
            return f'{size} B'
        if size < 1024 * 1024:
            return f'{size / 1024:.1f} KB'
        return f'{size / (1024 * 1024):.1f} MB'

    def __str__(self):
        return f"{self.title} ({self.owner.username})"


class BookProgress(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='book_progress')
    book = models.ForeignKey(Book, on_delete=models.CASCADE, related_name='progress_records')
    current_page = models.PositiveIntegerField(default=1)
    total_pages = models.PositiveIntegerField(default=0)
    zoom = models.FloatField(default=1.0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('user', 'book')

    @property
    def progress_pct(self):
        if not self.total_pages:
            return 0
        return max(0, min(100, int(round((self.current_page / self.total_pages) * 100))))

    def __str__(self):
        return f"{self.user.username} - {self.book.title}: p.{self.current_page}/{self.total_pages}"