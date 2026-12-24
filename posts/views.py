from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.forms import UserCreationForm, PasswordChangeForm
from django.contrib.auth import login, authenticate, logout, update_session_auth_hash
from django.contrib import messages
from django.utils.translation import activate, get_language
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from django.http import JsonResponse, FileResponse
from django.conf import settings
from django.db import models
from django.urls import reverse
from django.utils.timesince import timesince
from urllib.parse import quote
from django.views.decorators.clickjacking import xframe_options_sameorigin
from django.views.decorators.http import require_http_methods
from django.utils.http import url_has_allowed_host_and_scheme
from django.db import transaction
from django.contrib.auth.validators import UnicodeUsernameValidator
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
import mimetypes
from .models import (
    Post, Story, StoryView, StoryReaction, Book, BookProgress, Profile, PostMedia, Like, Comment, Repost,
    FriendRequest, Friendship, ChatRoom, Message, Notification, create_notification
)
import json
import os


ALLOWED_LANGUAGES = {'en', 'fr', 'ar'}
ALLOWED_THEMES = {'light', 'dark', 'auto'}
DANGEROUS_UPLOAD_EXTS = {
    '.html', '.htm', '.xhtml', '.svg', '.xml', '.js', '.mjs',
    '.php', '.py', '.exe', '.bat', '.cmd', '.sh', '.ps1',
}


def _safe_redirect_url(request, url, fallback='/'):
    if url and url != 'None' and url_has_allowed_host_and_scheme(
        url, allowed_hosts={request.get_host()}, require_https=request.is_secure()
    ):
        return url
    return fallback


def _is_safe_upload(uploaded_file):
    if not uploaded_file:
        return False
    ext = os.path.splitext(getattr(uploaded_file, 'name', '') or '')[1].lower()
    return ext not in DANGEROUS_UPLOAD_EXTS


def set_language(request):
    lang = request.GET.get('lang', 'en')
    if lang not in ALLOWED_LANGUAGES:
        lang = 'en'
    activate(lang)
    next_url = _safe_redirect_url(request, request.GET.get('next', '/'), '/')
    response = redirect(next_url)
    response.set_cookie('django_language', lang, max_age=365 * 24 * 3600, path='/', samesite='Lax')
    return response


def set_theme(request):
    theme = request.GET.get('theme', 'dark')
    if theme not in ALLOWED_THEMES:
        theme = 'dark'
    next_url = _safe_redirect_url(request, request.META.get('HTTP_REFERER', '/'), '/')
    response = redirect(next_url)
    response.set_cookie('theme', theme, max_age=365 * 24 * 3600, path='/', samesite='Lax')
    return response


def get_theme(request):
    theme = request.COOKIES.get('theme')
    if theme in ALLOWED_THEMES:
        return theme
    if request.user.is_authenticated:
        try:
            prof_theme = request.user.profile.theme
            if prof_theme in ALLOWED_THEMES:
                return prof_theme
        except Exception:
            pass
    return 'dark'


def _optimize_uploaded_image(uploaded_file, max_dim=1400, quality=82):
    """Downscale and compress large uploaded images so feeds & profiles stay super fast."""
    try:
        content_type = getattr(uploaded_file, 'content_type', '') or ''
        if not content_type.startswith('image/') or content_type == 'image/gif':
            return uploaded_file
        if getattr(uploaded_file, 'size', 0) < 180 * 1024:
            return uploaded_file
        from io import BytesIO
        from PIL import Image, ImageOps
        from django.core.files.uploadedfile import InMemoryUploadedFile

        uploaded_file.seek(0)
        img = Image.open(uploaded_file)
        img = ImageOps.exif_transpose(img)
        if img.width > max_dim or img.height > max_dim:
            img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
        if img.mode in ('RGBA', 'P', 'LA'):
            bg = Image.new('RGB', img.size, (255, 255, 255))
            if img.mode == 'P':
                img = img.convert('RGBA')
            bg.paste(img, mask=img.split()[-1] if 'A' in img.mode else None)
            img = bg
        elif img.mode != 'RGB':
            img = img.convert('RGB')

        buf = BytesIO()
        img.save(buf, format='JPEG', quality=quality, optimize=True)
        buf.seek(0)
        base_name = os.path.splitext(uploaded_file.name)[0] + '.jpg'
        return InMemoryUploadedFile(
            buf,
            getattr(uploaded_file, 'field_name', 'file'),
            base_name,
            'image/jpeg',
            buf.getbuffer().nbytes,
            None,
        )
    except Exception:
        try:
            uploaded_file.seek(0)
        except Exception:
            pass
        return uploaded_file


def home(request):
    from django.core.paginator import Paginator
    lang = get_language() or 'en'
    theme = get_theme(request)

    # Paginate feed (12 posts per page) with prefetched media & annotated counts
    posts_qs = (
        Post.objects.select_related('author', 'author__profile')
        .prefetch_related('media')
        .annotate(
            likes_total=models.Count('likes', distinct=True),
            comments_total=models.Count('comments', distinct=True),
            reposts_total=models.Count('reposts', distinct=True),
        )
        .order_by('-created_at')
    )
    paginator = Paginator(posts_qs, 12)
    posts = paginator.get_page(request.GET.get('page', 1))
    page_post_ids = [p.id for p in posts]

    # Fetch first repost ONLY for posts visible on this page
    first_reposts = {}
    if page_post_ids:
        for repost in (
            Repost.objects.filter(original_post_id__in=page_post_ids)
            .select_related('user', 'user__profile')
            .order_by('created_at')
        ):
            if repost.original_post_id not in first_reposts:
                first_reposts[repost.original_post_id] = {
                    'user': repost.user,
                    'created_at': repost.created_at,
                }

    # Get active stories grouped by user (Facebook Stories style)
    story_groups = _serialize_story_groups(request.user, lang)
    active_stories = []
    if request.user.is_authenticated:
        active_stories = list(
            Story.objects.filter(expires_at__gt=timezone.now())
            .select_related('user')
            .order_by('-created_at')[:20]
        )

    # Get user's friends for quick chat popup (with live Online/Offline & last seen)
    friends_list = _get_friends_list(request.user, lang) if request.user.is_authenticated else []

    liked_post_ids = set()
    reposted_post_ids = set()
    if request.user.is_authenticated and page_post_ids:
        liked_post_ids = set(
            Like.objects.filter(user=request.user, post_id__in=page_post_ids).values_list('post_id', flat=True)
        )
        reposted_post_ids = set(
            Repost.objects.filter(user=request.user, original_post_id__in=page_post_ids).values_list('original_post_id', flat=True)
        )

    return render(request, 'home.html', {
        'posts': posts,
        'first_reposts': first_reposts,
        'liked_post_ids': liked_post_ids,
        'reposted_post_ids': reposted_post_ids,
        'current_lang': lang,
        'theme': theme,
        'stories': active_stories,
        'story_groups': story_groups,
        'story_groups_json': json.dumps(story_groups),
        'story_backgrounds_json': json.dumps(Story.STORY_BACKGROUNDS),
        'friends_list': friends_list
    })


def post_detail(request, post_id):
    lang = get_language() or 'en'
    theme = get_theme(request)
    post = get_object_or_404(
        Post.objects.select_related('author', 'author__profile')
        .prefetch_related('media', 'comments__author__profile'),
        id=post_id,
    )
    is_liked = request.user.is_authenticated and Like.objects.filter(user=request.user, post=post).exists()
    is_reposted = request.user.is_authenticated and Repost.objects.filter(user=request.user, original_post=post).exists()
    return render(request, 'post_detail.html', {
        'post': post,
        'is_liked': is_liked,
        'is_reposted': is_reposted,
        'current_lang': lang,
        'theme': theme
    })


def _sanitize_post_style(raw_value):
    """Validate and sanitize Post.style_data JSON to prevent invalid/unsafe CSS."""
    import re
    if not raw_value:
        return {}
    try:
        data = json.loads(raw_value) if isinstance(raw_value, str) else dict(raw_value)
    except (ValueError, TypeError):
        return {}
    if not isinstance(data, dict):
        return {}

    hex_re = re.compile(r'^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$')
    allowed_bgs = set(Post.POST_BACKGROUNDS.keys()) | {'custom'}
    allowed_fonts = {'cairo', 'outfit', 'serif', 'mono'}
    allowed_sizes = {'sm', 'md', 'lg', 'xl'}
    allowed_align = {'start', 'center', 'end'}

    bg = data.get('background', 'none')
    if bg not in allowed_bgs:
        bg = 'none'

    custom_bg = str(data.get('custom_bg', '')).strip()
    if not hex_re.match(custom_bg):
        custom_bg = '#6f4e37'

    text_color = str(data.get('text_color', '')).strip()
    if text_color and not hex_re.match(text_color):
        text_color = ''

    font_family = data.get('font_family', 'cairo')
    if font_family not in allowed_fonts:
        font_family = 'cairo'

    font_size = data.get('font_size', 'md')
    if font_size not in allowed_sizes:
        font_size = 'md'

    text_align = data.get('text_align', 'start')
    if text_align not in allowed_align:
        text_align = 'start'

    return {
        'background': bg,
        'custom_bg': custom_bg if bg == 'custom' else '',
        'text_color': text_color,
        'font_family': font_family,
        'font_size': font_size,
        'text_align': text_align,
        'is_bold': bool(data.get('is_bold', False)),
        'is_italic': bool(data.get('is_italic', False)),
        'is_underline': bool(data.get('is_underline', False)),
    }


@login_required
def create_post(request):
    lang = get_language() or 'en'
    theme = get_theme(request)

    if request.method == 'POST':
        post_type = request.POST.get('post_type', 'text')
        template = request.POST.get('template', 'default')
        title = request.POST.get('title', '').strip()
        content = request.POST.get('content', '').strip()
        style_data = _sanitize_post_style(request.POST.get('style_data', ''))
        files = request.FILES.getlist('media')

        # Auto-infer post_type if media was attached
        if files:
            has_video = any(getattr(f, 'content_type', '').startswith('video/') for f in files)
            if has_video:
                post_type = 'video'
            elif len(files) > 1:
                post_type = 'images'
            else:
                post_type = 'image'
        elif post_type not in ('text', 'image', 'images', 'video'):
            post_type = 'text'

        if not title and not content and not files:
            if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
                return JsonResponse({'status': 'error', 'message': 'Please add text or media.'}, status=400)
            messages.error(request, 'Please add text or media to publish.')
            return render(request, 'create_post.html', {'current_lang': lang, 'theme': theme})

        post = Post.objects.create(
            title=title,
            content=content,
            author=request.user,
            post_type=post_type,
            template=template,
            style_data=style_data,
        )

        for i, file in enumerate(files):
            if not _is_safe_upload(file):
                continue
            media_type = 'video' if getattr(file, 'content_type', '').startswith('video/') else 'image'
            if media_type == 'image':
                file = _optimize_uploaded_image(file)
            PostMedia.objects.create(
                post=post,
                file=file,
                media_type=media_type,
                order=i
            )

        messages.success(request, 'Post created successfully!')
        if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
            return JsonResponse({'status': 'ok', 'redirect_url': reverse('home'), 'post_id': post.id})
        return redirect('home')

    return render(request, 'create_post.html', {
        'current_lang': lang,
        'theme': theme
    })


@login_required
def edit_post(request, post_id):
    lang = get_language() or 'en'
    theme = get_theme(request)
    post = get_object_or_404(Post, id=post_id)

    # Only author can edit
    if post.author != request.user:
        messages.error(request, 'You can only edit your own posts.')
        return redirect('home')

    if request.method == 'POST':
        post.title = request.POST.get('title', '').strip()
        post.content = request.POST.get('content', '').strip()
        post.post_type = request.POST.get('post_type', post.post_type or 'text')
        post.template = request.POST.get('template', post.template or 'default')
        if 'style_data' in request.POST:
            post.style_data = _sanitize_post_style(request.POST.get('style_data', ''))
        post.save()

        # Handle new media uploads
        files = request.FILES.getlist('media')
        if files:
            for media in post.media.all():
                try:
                    os.remove(media.file.path)
                except Exception:
                    pass
            post.media.all().delete()

            for i, file in enumerate(files):
                if not _is_safe_upload(file):
                    continue
                media_type = 'video' if getattr(file, 'content_type', '').startswith('video/') else 'image'
                if media_type == 'image':
                    file = _optimize_uploaded_image(file)
                PostMedia.objects.create(
                    post=post,
                    file=file,
                    media_type=media_type,
                    order=i
                )

        messages.success(request, 'Post updated successfully!')
        if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
            return JsonResponse({'status': 'ok', 'redirect_url': reverse('post_detail', args=[post.id])})
        return redirect('post_detail', post_id=post.id)

    return render(request, 'edit_post.html', {
        'post': post,
        'style_json': json.dumps(post.style_data or {}),
        'current_lang': lang,
        'theme': theme
    })


@login_required
def delete_post(request, post_id):
    post = get_object_or_404(Post, id=post_id)

    # Only author can delete
    if post.author != request.user:
        messages.error(request, 'You can only delete your own posts.')
        return redirect('home')

    if request.method == 'POST':
        # Delete media files
        for media in post.media.all():
            try:
                os.remove(media.file.path)
            except:
                pass

        post.delete()
        messages.success(request, 'Post deleted successfully!')
        return redirect('home')

    return redirect('home')


@login_required
@require_http_methods(["POST"])
def like_post(request, post_id):
    post = get_object_or_404(Post, id=post_id)
    like, created = Like.objects.get_or_create(user=request.user, post=post)

    if not created:
        like.delete()
    else:
        create_notification(
            recipient=post.author,
            actor=request.user,
            verb='like',
            text=(post.title or post.content)[:80],
            target_url=reverse('post_detail', args=[post.id]),
        )

    if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
        return JsonResponse({
            'liked': created,
            'likes_count': post.likes.count()
        })

    return redirect(_safe_redirect_url(request, request.META.get('HTTP_REFERER', ''), reverse('home')))


def _serialize_comment(c, request_user, lang='en'):
    return {
        'id': c.id,
        'author': c.author.username,
        'author_initial': c.author.username[:1].upper(),
        'author_avatar': _user_avatar_url(c.author),
        'author_url': reverse('user_profile', args=[c.author.username]),
        'content': c.content,
        'time_ago': _format_last_seen_duration(c.created_at, lang),
        'is_mine': bool(request_user and request_user.is_authenticated and c.author_id == request_user.id),
    }


def api_post_comments(request, post_id):
    lang = get_language() or 'en'
    post = get_object_or_404(Post, id=post_id)
    comments = post.comments.select_related('author', 'author__profile').order_by('created_at')
    return JsonResponse({
        'status': 'ok',
        'comments_count': comments.count(),
        'comments': [_serialize_comment(c, request.user, lang) for c in comments],
    })


@login_required
def add_comment(request, post_id):
    lang = get_language() or 'en'
    post = get_object_or_404(Post, id=post_id)
    is_ajax = _is_ajax_request(request) or (request.content_type and 'application/json' in request.content_type)

    if request.method == 'POST':
        content = request.POST.get('content', '').strip()
        if not content and request.content_type and 'application/json' in request.content_type:
            try:
                content = (json.loads(request.body.decode('utf-8') or '{}').get('content') or '').strip()
            except (ValueError, TypeError):
                content = ''
        if content:
            comment = Comment.objects.create(post=post, author=request.user, content=content[:1000])
            create_notification(
                recipient=post.author,
                actor=request.user,
                verb='comment',
                text=content[:100],
                target_url=f"{reverse('post_detail', args=[post.id])}#comment-section",
            )
            if is_ajax:
                return JsonResponse({
                    'status': 'ok',
                    'comment': _serialize_comment(comment, request.user, lang),
                    'comments_count': post.comments.count(),
                })
            messages.success(request, 'Comment added!')
        elif is_ajax:
            return JsonResponse({'status': 'error', 'message': 'Empty comment'}, status=400)

    return redirect('post_detail', post_id=post_id)


@login_required
@require_http_methods(["POST"])
def delete_comment(request, comment_id):
    comment = get_object_or_404(Comment, id=comment_id)
    post_id = comment.post_id
    is_ajax = _is_ajax_request(request)

    if comment.author == request.user:
        comment.delete()
        if is_ajax:
            return JsonResponse({
                'status': 'ok',
                'comments_count': Comment.objects.filter(post_id=post_id).count(),
            })
        messages.success(request, 'Comment deleted!')
    elif is_ajax:
        return JsonResponse({'status': 'error', 'message': 'Forbidden'}, status=403)

    return redirect('post_detail', post_id=post_id)


@login_required
@require_http_methods(["POST"])
def api_share_post_to_chat(request, post_id):
    """Send/share a post directly to a friend in their 1-on-1 chat with a clickable link."""
    lang = (get_language() or 'en')[:2]
    post = get_object_or_404(Post.objects.select_related('author'), id=post_id)
    try:
        payload = json.loads(request.body.decode('utf-8') or '{}')
    except (ValueError, TypeError):
        payload = {}

    target_username = (payload.get('username') or '').strip()
    note = (payload.get('note') or '').strip()[:300]
    if not target_username:
        return JsonResponse({'status': 'error', 'message': 'Target user required'}, status=400)

    target_user = get_object_or_404(User, username=target_username)
    if target_user == request.user:
        return JsonResponse({'status': 'error', 'message': 'Cannot send to yourself'}, status=400)

    post_url = request.build_absolute_uri(reverse('post_detail', args=[post.id]))
    snippet = (post.title or post.content or '').strip()[:90]
    header = (
        f'📌 مشاركة منشور من @{post.author.username}'
        if lang == 'ar'
        else (f'📌 Post partagé de @{post.author.username}' if lang == 'fr' else f'📌 Shared post by @{post.author.username}')
    )
    parts = [header]
    if note:
        parts.append(note)
    if snippet:
        parts.append(f'«{snippet}»')
    parts.append(post_url)
    msg_text = '\n'.join(parts)

    room = get_room_for_users(request.user, target_user)
    msg = Message.objects.create(room=room, sender=request.user, content=msg_text)
    room.updated_at = timezone.now()
    room.save(update_fields=['updated_at'])

    from .realtime import broadcast_chat_message
    broadcast_chat_message(room.id, {**_serialize_message(msg, request.user), 'sender_id': request.user.id})

    create_notification(
        recipient=target_user,
        actor=request.user,
        verb='message',
        text=f'{header}: {snippet}'[:100],
        target_url=reverse('chat_view', args=[request.user.username]),
        deduplicate_unread=True,
    )

    return JsonResponse({
        'status': 'ok',
        'message_id': msg.id,
        'chat_url': reverse('chat_view', args=[target_user.username]),
    })


@login_required
@require_http_methods(["POST"])
def repost(request, post_id):
    original_post = get_object_or_404(Post, id=post_id)

    repost, created = Repost.objects.get_or_create(user=request.user, original_post=original_post)

    if not created:
        repost.delete()
        messages.success(request, 'Repost removed!')
    else:
        create_notification(
            recipient=original_post.author,
            actor=request.user,
            verb='repost',
            text=(original_post.title or original_post.content)[:80],
            target_url=reverse('post_detail', args=[original_post.id]),
        )
        messages.success(request, 'Post reposted!')

    if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
        return JsonResponse({
            'reposted': created,
            'reposts_count': original_post.reposts.count()
        })

    return redirect('post_detail', post_id=post_id)


def download_media(request, media_id):
    media = get_object_or_404(PostMedia, id=media_id)
    guessed, _ = mimetypes.guess_type(media.file.name or '')
    content_type = guessed or ('video/mp4' if media.media_type == 'video' else 'application/octet-stream')
    filename = os.path.basename(media.file.name or f'media_{media.id}')
    return FileResponse(media.file.open('rb'), content_type=content_type, as_attachment=True, filename=filename)


def register(request):
    lang = get_language() or 'en'
    theme = get_theme(request)
    if request.user.is_authenticated:
        return redirect('home')

    if request.method == 'POST':
        username = (request.POST.get('username') or '').strip()
        email = (request.POST.get('email') or '').strip()
        password1 = request.POST.get('password1') or ''
        password2 = request.POST.get('password2') or ''

        errors = []
        if not username:
            errors.append('Username is required.')
        else:
            try:
                UnicodeUsernameValidator()(username)
            except ValidationError:
                errors.append('Enter a valid username (letters, digits, and @/./+/-/_ only).')
        if username and User.objects.filter(username=username).exists():
            errors.append('Username already exists.')
        if email and User.objects.filter(email=email).exists():
            errors.append('This email is already registered.')
        if password1 != password2:
            errors.append('Passwords do not match.')
        if len(password1) < 8:
            errors.append('Password must be at least 8 characters.')
        else:
            try:
                validate_password(password1)
            except ValidationError as exc:
                errors.extend(exc.messages)

        if errors:
            for error in errors:
                messages.error(request, error)
            return render(request, 'register.html', {
                'current_lang': lang,
                'theme': theme
            })

        user = User.objects.create_user(username=username, email=email, password=password1)
        login(request, user)
        messages.success(request, 'Registration successful!')
        return redirect('home')

    return render(request, 'register.html', {
        'current_lang': lang,
        'theme': theme
    })


def login_view(request):
    lang = get_language() or 'en'
    theme = get_theme(request)
    if request.user.is_authenticated:
        return redirect('home')

    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            Profile.objects.filter(user=user).update(last_seen=timezone.now())
            messages.success(request, 'Login successful')
            return redirect('home')
        else:
            messages.error(request, 'Invalid username or password.')

    return render(request, 'login.html', {
        'current_lang': lang,
        'theme': theme
    })


@require_http_methods(["POST"])
def logout_view(request):
    if request.user.is_authenticated:
        Profile.objects.filter(user=request.user).update(
            last_seen=timezone.now() - timedelta(seconds=Profile.ONLINE_WINDOW_SECONDS + 5)
        )
    logout(request)
    messages.success(request, 'Logout successful')
    return redirect('home')


@login_required
def profile(request):
    lang = get_language() or 'en'
    theme = get_theme(request)
    user = request.user

    # Ensure profile exists
    profile, created = Profile.objects.get_or_create(user=user)

    # Get user stories
    user_stories = Story.objects.filter(
        user=user,
        expires_at__gt=timezone.now()
    ).order_by('-created_at')

    if request.method == 'POST':
        if 'update_profile' in request.POST:
            user.first_name = request.POST.get('first_name', '')
            user.last_name = request.POST.get('last_name', '')
            user.email = request.POST.get('email', '')
            user.save()

            # Use the existing profile variable
            profile.bio = request.POST.get('bio', '')
            profile.theme = request.POST.get('theme', 'dark')

            if 'picture' in request.FILES:
                # Delete old picture if exists and not default
                if profile.picture and profile.picture.name != 'default_avatar.png':
                    try:
                        os.remove(profile.picture.path)
                    except:
                        pass
                profile.picture = request.FILES['picture']

            if 'cover' in request.FILES:
                # Delete old cover if exists and not default
                if profile.cover and profile.cover.name != 'default_cover.jpg':
                    try:
                        os.remove(profile.cover.path)
                    except:
                        pass
                profile.cover = request.FILES['cover']

            profile.save()
            messages.success(request, 'Profile updated successfully!')

        elif 'change_password' in request.POST:
            current_password = request.POST.get('current_password') or ''
            new_password1 = request.POST.get('new_password1') or ''
            new_password2 = request.POST.get('new_password2') or ''

            if not user.check_password(current_password):
                messages.error(request, 'Incorrect current password.')
            elif new_password1 != new_password2:
                messages.error(request, 'Passwords do not match.')
            elif len(new_password1) < 8:
                messages.error(request, 'Password must be at least 8 characters.')
            else:
                try:
                    validate_password(new_password1, user=user)
                except ValidationError as exc:
                    for msg in exc.messages:
                        messages.error(request, msg)
                else:
                    user.set_password(new_password1)
                    user.save()
                    update_session_auth_hash(request, user)
                    messages.success(request, 'Password changed successfully!')

        elif 'delete_account' in request.POST:
            # Delete user media files
            if user.profile.picture and user.profile.picture.name != 'default_avatar.png':
                try:
                    os.remove(user.profile.picture.path)
                except Exception:
                    pass
            if user.profile.cover and user.profile.cover.name != 'default_cover.jpg':
                try:
                    os.remove(user.profile.cover.path)
                except Exception:
                    pass

            logout(request)
            user.delete()
            messages.success(request, 'Account deleted successfully.')
            return redirect('home')

    # Get user's own posts
    user_posts_qs = user.posts.all()

    # Get posts that this user has reposted with repost metadata
    user_reposts_qs = Repost.objects.filter(user=user).select_related('original_post', 'original_post__author', 'original_post__author__profile')

    # Merge into single list with type indicator
    all_posts_data = []

    for post in user_posts_qs:
        all_posts_data.append({
            'post': post,
            'is_repost': False,
            'repost_time': None
        })

    for repost in user_reposts_qs:
        all_posts_data.append({
            'post': repost.original_post,
            'is_repost': True,
            'reposted_by': user,
            'repost_time': repost.created_at
        })

    # Sort by date (repost time if repost, else post creation time)
    all_posts_data.sort(key=lambda x: x['repost_time'] if x['is_repost'] else x['post'].created_at, reverse=True)
    all_posts_data = all_posts_data[:20]

    import json
    from django.core.serializers.json import DjangoJSONEncoder
    stories_json = []
    for story in user_stories:
        stories_json.append({
            'id': story.id,
            'image': story.image.url if story.image else '',
            'caption': story.caption,
            'created_at': story.created_at.isoformat(),
            'expires_at': story.expires_at.isoformat()
        })

    post_ids = [item['post'].id for item in all_posts_data]
    liked_post_ids = set(Like.objects.filter(user=user, post_id__in=post_ids).values_list('post_id', flat=True)) if post_ids else set()
    reposted_post_ids = set(Repost.objects.filter(user=user, original_post_id__in=post_ids).values_list('original_post_id', flat=True)) if post_ids else set()

    return render(request, 'profile.html', {
        'user': user,
        'current_lang': lang,
        'theme': theme,
        'stories': user_stories,
        'stories_data': stories_json,
        'all_posts_data': all_posts_data,
        'liked_post_ids': liked_post_ids,
        'reposted_post_ids': reposted_post_ids,
        'is_own_profile': True
    })


def user_profile(request, username):
    """View another user's profile and their posts"""
    lang = get_language() or 'en'
    theme = get_theme(request)

    try:
        view_user = User.objects.get(username=username)
    except User.DoesNotExist:
        return redirect('home')

    # Get user's profile
    profile, created = Profile.objects.get_or_create(user=view_user)

    # Get user's stories
    user_stories = Story.objects.filter(
        user=view_user,
        expires_at__gt=timezone.now()
    ).order_by('-created_at')

    # Get user's own posts
    user_posts_qs = view_user.posts.all()

    # Get posts that this user has reposted with repost metadata
    user_reposts_qs = Repost.objects.filter(user=view_user).select_related('original_post', 'original_post__author', 'original_post__author__profile')

    # Merge into single list with type indicator
    all_posts_data = []

    for post in user_posts_qs:
        all_posts_data.append({
            'post': post,
            'is_repost': False,
            'repost_time': None
        })

    for repost in user_reposts_qs:
        all_posts_data.append({
            'post': repost.original_post,
            'is_repost': True,
            'reposted_by': view_user,
            'repost_time': repost.created_at
        })

    # Sort by date (repost time if repost, else post creation time)
    all_posts_data.sort(key=lambda x: x['repost_time'] if x['is_repost'] else x['post'].created_at, reverse=True)
    all_posts_data = all_posts_data[:20]

    # Check if viewing own profile
    is_own_profile = request.user.is_authenticated and request.user == view_user

    import json
    stories_json = []
    for story in user_stories:
        stories_json.append({
            'id': story.id,
            'image': story.image.url if story.image else '',
            'caption': story.caption,
            'created_at': story.created_at.isoformat(),
            'expires_at': story.expires_at.isoformat()
        })

    post_ids = [item['post'].id for item in all_posts_data]
    liked_post_ids = set(Like.objects.filter(user=request.user, post_id__in=post_ids).values_list('post_id', flat=True)) if (request.user.is_authenticated and post_ids) else set()
    reposted_post_ids = set(Repost.objects.filter(user=request.user, original_post_id__in=post_ids).values_list('original_post_id', flat=True)) if (request.user.is_authenticated and post_ids) else set()
    received_req = FriendRequest.objects.filter(
        from_user=view_user, to_user=request.user, status='pending'
    ).first() if request.user.is_authenticated else None

    return render(request, 'profile.html', {
        'view_user': view_user,
        'profile': profile,
        'current_lang': lang,
        'theme': theme,
        'stories': user_stories,
        'stories_data': stories_json,
        'all_posts_data': all_posts_data,
        'liked_post_ids': liked_post_ids,
        'reposted_post_ids': reposted_post_ids,
        'is_own_profile': is_own_profile,
        'is_friend': Friendship.objects.filter(
            models.Q(user1=request.user, user2=view_user) | models.Q(user1=view_user, user2=request.user)
        ).exists() if request.user.is_authenticated else False,
        'has_pending_request': FriendRequest.objects.filter(
            from_user=request.user, to_user=view_user, status='pending'
        ).exists() if request.user.is_authenticated else False,
        'has_received_request': bool(received_req),
        'received_request_id': received_req.id if received_req else None,
        'user': request.user if request.user.is_authenticated else None
    })


def _is_ajax_request(request):
    return (
        request.headers.get('X-Requested-With') == 'XMLHttpRequest'
        or 'application/json' in (request.headers.get('Accept') or '')
    )


def _user_avatar_url(user):
    try:
        pic = user.profile.picture
        if pic and pic.name and pic.name != 'default_avatar.png':
            return pic.url
    except Exception:
        pass
    return ''


def _serialize_story_groups(request_user, lang='en'):
    """Group active (<24h) stories by user, ordered like Facebook Stories."""
    now = timezone.now()
    qs = (
        Story.objects.filter(expires_at__gt=now)
        .select_related('user', 'user__profile')
        .prefetch_related('views__viewer__profile', 'reactions__user__profile')
        .order_by('created_at')
    )

    is_auth = bool(request_user and request_user.is_authenticated)
    grouped = {}

    for story in qs:
        uid = story.user_id
        is_me = is_auth and uid == request_user.id

        views_list = list(story.views.all())
        reactions_list = list(story.reactions.all())
        viewed_ids = {v.viewer_id for v in views_list}
        reaction_by_uid = {r.user_id: r.emoji for r in reactions_list}

        reaction_counts = {}
        for r in reactions_list:
            reaction_counts[r.emoji] = reaction_counts.get(r.emoji, 0) + 1

        is_seen = True if is_me else (is_auth and request_user.id in viewed_ids)
        my_reaction = reaction_by_uid.get(request_user.id, '') if is_auth else ''

        viewers_payload = []
        if is_me:
            for v in views_list:
                if v.viewer_id == uid:
                    continue
                viewers_payload.append({
                    'username': v.viewer.username,
                    'avatar': _user_avatar_url(v.viewer),
                    'initial': v.viewer.username[:1].upper(),
                    'time_ago': _format_last_seen_duration(v.viewed_at, lang),
                    'reaction': reaction_by_uid.get(v.viewer_id, ''),
                })

        item = {
            'id': story.id,
            'story_type': story.story_type,
            'image': story.image.url if story.image else '',
            'text_content': story.text_content or '',
            'caption': story.caption or '',
            'background': story.background or 'ocean',
            'background_css': story.get_background_css(),
            'style_data': story.style_data or {},
            'created_at': story.created_at.isoformat(),
            'time_ago': _format_last_seen_duration(story.created_at, lang),
            'is_seen': is_seen,
            'my_reaction': my_reaction,
            'reaction_counts': reaction_counts,
            'total_reactions': len(reactions_list),
            'view_count': sum(1 for v in views_list if v.viewer_id != uid),
            'viewers': viewers_payload,
        }

        if uid not in grouped:
            grouped[uid] = {
                'user_id': uid,
                'username': story.user.username,
                'avatar': _user_avatar_url(story.user),
                'initial': story.user.username[:1].upper(),
                'profile_url': reverse('user_profile', args=[story.user.username]),
                'is_me': is_me,
                'has_unseen': False,
                'latest_ts': story.created_at.timestamp(),
                'latest_time_ago': item['time_ago'],
                'latest_preview': item,
                'stories': [],
            }

        g = grouped[uid]
        g['stories'].append(item)
        if not is_seen:
            g['has_unseen'] = True
        if story.created_at.timestamp() >= g['latest_ts']:
            g['latest_ts'] = story.created_at.timestamp()
            g['latest_time_ago'] = item['time_ago']
            g['latest_preview'] = item

    groups = list(grouped.values())
    # Facebook order: Your Story first, then unseen stories (newest first), then seen stories (newest first)
    groups.sort(key=lambda g: (
        0 if g['is_me'] else (1 if g['has_unseen'] else 2),
        -g['latest_ts'],
    ))
    return groups


@login_required
def create_story(request):
    lang = get_language() or 'en'
    is_ajax = _is_ajax_request(request)

    if request.method == 'POST':
        story_type = request.POST.get('story_type', 'image')
        if story_type not in ('image', 'text'):
            story_type = 'image'

        image = request.FILES.get('image')
        caption = (request.POST.get('caption') or '').strip()[:300]
        text_content = (request.POST.get('text_content') or '').strip()[:400]
        background = request.POST.get('background', 'ocean')
        if background not in Story.STORY_BACKGROUNDS:
            background = 'ocean'

        raw_style = request.POST.get('style_data', '')
        style_data = {}
        if raw_style:
            try:
                parsed = json.loads(raw_style)
                if isinstance(parsed, dict):
                    style_data = parsed
            except (ValueError, TypeError):
                style_data = {}

        if story_type == 'text' and not text_content:
            if is_ajax:
                return JsonResponse({'status': 'error', 'message': 'Please write some text for your story.'}, status=400)
            messages.error(request, 'Please write some text for your story.')
            return redirect('home')

        if story_type == 'image' and not image:
            if is_ajax:
                return JsonResponse({'status': 'error', 'message': 'Please select an image.'}, status=400)
            messages.error(request, 'Please select an image.')
            return redirect('home')

        expires_at = timezone.now() + timedelta(hours=24)
        story = Story.objects.create(
            user=request.user,
            story_type=story_type,
            image=image if story_type == 'image' else None,
            text_content=text_content if story_type == 'text' else '',
            background=background,
            style_data=style_data,
            caption=caption,
            expires_at=expires_at,
        )

        if is_ajax:
            return JsonResponse({
                'status': 'ok',
                'story_id': story.id,
                'groups': _serialize_story_groups(request.user, lang),
            })

        messages.success(request, 'Story created successfully!')
        return redirect('home')

    return redirect('home')


@login_required
@require_http_methods(["POST"])
def delete_story(request, story_id):
    lang = get_language() or 'en'
    story = get_object_or_404(Story, id=story_id, user=request.user)
    if story.image:
        try:
            if os.path.isfile(story.image.path):
                os.remove(story.image.path)
        except Exception:
            pass
    story.delete()
    if _is_ajax_request(request):
        return JsonResponse({
            'status': 'ok',
            'groups': _serialize_story_groups(request.user, lang),
        })
    messages.success(request, 'Story deleted.')
    return redirect('home')


def api_stories(request):
    lang = get_language() or 'en'
    return JsonResponse({
        'status': 'ok',
        'groups': _serialize_story_groups(request.user, lang),
    })


@login_required
@require_http_methods(["POST"])
def api_story_view(request, story_id):
    story = get_object_or_404(Story, id=story_id, expires_at__gt=timezone.now())
    if story.user_id != request.user.id:
        StoryView.objects.get_or_create(story=story, viewer=request.user)
    view_count = story.views.exclude(viewer_id=story.user_id).count()
    return JsonResponse({'status': 'ok', 'view_count': view_count})


@login_required
@require_http_methods(["POST"])
def api_story_react(request, story_id):
    story = get_object_or_404(Story, id=story_id, expires_at__gt=timezone.now())
    try:
        payload = json.loads(request.body.decode('utf-8') or '{}')
    except (ValueError, TypeError):
        payload = {}
    emoji = (payload.get('emoji') or '').strip()
    if emoji not in StoryReaction.ALLOWED_EMOJIS:
        return JsonResponse({'status': 'error', 'message': 'Invalid reaction'}, status=400)

    StoryReaction.objects.update_or_create(
        story=story,
        user=request.user,
        defaults={'emoji': emoji},
    )
    if story.user_id != request.user.id:
        StoryView.objects.get_or_create(story=story, viewer=request.user)
        create_notification(
            recipient=story.user,
            actor=request.user,
            verb='story_reaction',
            text=f'{request.user.username} reacted {emoji} to your story',
            target_url='/',
            deduplicate_unread=True,
        )

    counts = {}
    for r in story.reactions.all():
        counts[r.emoji] = counts.get(r.emoji, 0) + 1
    return JsonResponse({
        'status': 'ok',
        'emoji': emoji,
        'reaction_counts': counts,
        'total_reactions': sum(counts.values()),
    })


@login_required
@require_http_methods(["POST"])
def api_story_reply(request, story_id):
    lang = (get_language() or 'en')[:2]
    story = get_object_or_404(Story, id=story_id, expires_at__gt=timezone.now())
    if story.user_id == request.user.id:
        return JsonResponse({'status': 'error', 'message': 'Cannot reply to your own story'}, status=400)

    try:
        payload = json.loads(request.body.decode('utf-8') or '{}')
    except (ValueError, TypeError):
        payload = {}
    text = (payload.get('text') or '').strip()[:500]
    if not text:
        return JsonResponse({'status': 'error', 'message': 'Empty reply'}, status=400)

    prefix = '💬 [رد على قصتك]' if lang == 'ar' else ('💬 [Réponse à ta story]' if lang == 'fr' else '💬 [Replied to your story]')
    room = get_room_for_users(request.user, story.user)
    msg = Message.objects.create(room=room, sender=request.user, content=f'{prefix} {text}')
    room.save(update_fields=['updated_at'])

    from .realtime import broadcast_chat_message
    broadcast_chat_message(room.id, {**_serialize_message(msg, request.user), 'sender_id': request.user.id})

    StoryView.objects.get_or_create(story=story, viewer=request.user)
    create_notification(
        recipient=story.user,
        actor=request.user,
        verb='story_reply',
        text=f'{request.user.username}: {text[:80]}',
        target_url=reverse('chat_view', args=[request.user.username]),
    )
    return JsonResponse({'status': 'ok'})


def password_reset(request):
    lang = get_language() or 'en'
    theme = get_theme(request)
    if request.method == 'POST':
        email = request.POST.get('email')
        if User.objects.filter(email=email).exists():
            messages.success(request, 'Password reset email sent!')
        else:
            messages.error(request, 'Email not found.')
    return render(request, 'password_reset.html', {
        'current_lang': lang,
        'theme': theme
    })


# Friend Request Views
@login_required
@require_http_methods(["POST"])
def send_friend_request(request, username):
    to_user = get_object_or_404(User, username=username)

    if to_user == request.user:
        messages.error(request, 'You cannot send a friend request to yourself.')
        return redirect('user_profile', username=username)

    # Check if already friends
    if Friendship.objects.filter(
        models.Q(user1=request.user, user2=to_user) | models.Q(user1=to_user, user2=request.user)
    ).exists():
        messages.info(request, 'You are already friends.')
        return redirect('user_profile', username=username)

    # Check if request already exists
    request_obj, created = FriendRequest.objects.get_or_create(
        from_user=request.user,
        to_user=to_user
    )

    if not created and request_obj.status == 'pending':
        messages.info(request, 'Friend request already sent.')
    else:
        if not created:
            request_obj.status = 'pending'
            request_obj.save(update_fields=['status'])
        create_notification(
            recipient=to_user,
            actor=request.user,
            verb='friend_request',
            text='',
            target_url=reverse('friends'),
            deduplicate_unread=True,
        )
        messages.success(request, 'Friend request sent!')

    return redirect('user_profile', username=username)


@login_required
@require_http_methods(["POST"])
def accept_friend_request(request, request_id):
    friend_request = get_object_or_404(FriendRequest, id=request_id, to_user=request.user)

    if friend_request.status == 'pending':
        with transaction.atomic():
            friend_request.status = 'accepted'
            friend_request.save(update_fields=['status'])

            u1, u2 = (
                (friend_request.from_user, request.user)
                if friend_request.from_user.id < request.user.id
                else (request.user, friend_request.from_user)
            )
            Friendship.objects.get_or_create(user1=u1, user2=u2)
            ChatRoom.objects.get_or_create(user1=u1, user2=u2)
            FriendRequest.objects.filter(
                from_user=request.user, to_user=friend_request.from_user, status='pending'
            ).update(status='accepted')

        Notification.objects.filter(
            recipient=request.user,
            actor=friend_request.from_user,
            verb='friend_request',
            is_read=False,
        ).update(is_read=True)

        create_notification(
            recipient=friend_request.from_user,
            actor=request.user,
            verb='friend_accept',
            text='',
            target_url=reverse('chat_view', args=[request.user.username]),
        )

        messages.success(request, 'Friend request accepted! You can now chat.')

    return redirect('friends')


@login_required
@require_http_methods(["POST"])
def reject_friend_request(request, request_id):
    friend_request = get_object_or_404(FriendRequest, id=request_id, to_user=request.user)

    if friend_request.status == 'pending':
        friend_request.status = 'rejected'
        friend_request.save()
        messages.info(request, 'Friend request rejected.')

    return redirect('friends')


@login_required
@require_http_methods(["POST"])
def cancel_friend_request(request, request_id):
    friend_request = get_object_or_404(FriendRequest, id=request_id, from_user=request.user)
    friend_request.delete()
    messages.info(request, 'Friend request cancelled.')
    return redirect('friends')


@login_required
@require_http_methods(["POST"])
def remove_friend(request, username):
    friend_user = get_object_or_404(User, username=username)

    # Remove friendship and any stale FriendRequest rows so users can re-add later
    Friendship.objects.filter(
        models.Q(user1=request.user, user2=friend_user) | models.Q(user1=friend_user, user2=request.user)
    ).delete()
    FriendRequest.objects.filter(
        models.Q(from_user=request.user, to_user=friend_user) | models.Q(from_user=friend_user, to_user=request.user)
    ).delete()

    messages.success(request, f'{friend_user.username} removed from friends.')
    return redirect('friends')


@login_required
def friends(request):
    lang = get_language() or 'en'
    theme = get_theme(request)

    # Get user's friends
    friendships = Friendship.objects.filter(
        models.Q(user1=request.user) | models.Q(user2=request.user)
    ).select_related('user1', 'user2')

    friends_list = []
    for fs in friendships:
        friend = fs.user2 if fs.user1 == request.user else fs.user1
        friends_list.append({
            'user': friend,
            'friendship': fs
        })

    # Get pending friend requests received
    incoming_requests = FriendRequest.objects.filter(
        to_user=request.user,
        status='pending'
    ).select_related('from_user', 'from_user__profile')

    # Get pending friend requests sent
    outgoing_requests = FriendRequest.objects.filter(
        from_user=request.user,
        status='pending'
    ).select_related('to_user', 'to_user__profile')

    return render(request, 'friends.html', {
        'friends_list': friends_list,
        'incoming_requests': incoming_requests,
        'outgoing_requests': outgoing_requests,
        'current_lang': lang,
        'theme': theme
    })


# ==============================================================================
# Notification Helpers, Page & APIs
# ==============================================================================

NOTIFICATION_LABELS = {
    'ar': {
        'like': 'أعجب بمنشورك',
        'comment': 'علّق على منشورك',
        'repost': 'أعاد نشر منشورك',
        'friend_request': 'أرسل لك طلب صداقة',
        'friend_accept': 'قبل طلب صداقتك — يمكنك المحادثة الآن!',
        'message': 'أرسل لك رسالة جديدة',
        'game_join': 'انضم إلى غرفة اللعب الخاصة بك',
        'game_invite': 'دعاك للعب مباراة لودو!',
        'story_reaction': 'تفاعل مع قصتك',
        'story_reply': 'ردّ على قصتك',
    },
    'fr': {
        'like': 'a aimé votre publication',
        'comment': 'a commenté votre publication',
        'repost': 'a republié votre publication',
        'friend_request': 'vous a envoyé une demande d’ami',
        'friend_accept': 'a accepté votre demande d’ami',
        'message': 'vous a envoyé un nouveau message',
        'game_join': 'a rejoint votre salle de jeu',
        'game_invite': 'vous invite à une partie de Ludo !',
        'story_reaction': 'a réagi à votre story',
        'story_reply': 'a répondu à votre story',
    },
    'en': {
        'like': 'liked your post',
        'comment': 'commented on your post',
        'repost': 'reposted your post',
        'friend_request': 'sent you a friend request',
        'friend_accept': 'accepted your friend request — say hi!',
        'message': 'sent you a new message',
        'game_join': 'joined your game room',
        'game_invite': 'invited you to a Ludo match!',
        'story_reaction': 'reacted to your story',
        'story_reply': 'replied to your story',
    },
}

NOTIFICATION_ICONS = {
    'like': ('fas fa-heart', '#ef4444'),
    'comment': ('fas fa-comment-alt', '#3b82f6'),
    'repost': ('fas fa-retweet', '#10b981'),
    'friend_request': ('fas fa-user-plus', '#f59e0b'),
    'friend_accept': ('fas fa-user-check', '#10b981'),
    'message': ('fas fa-comment-dots', '#00a896'),
    'game_join': ('fas fa-gamepad', '#8b5cf6'),
    'game_invite': ('fas fa-dice', '#f5b700'),
    'story_reaction': ('fas fa-smile', '#ec4899'),
    'story_reply': ('fas fa-reply', '#06b6d4'),
}


def _user_avatar_url(user):
    profile = getattr(user, 'profile', None)
    if profile and profile.picture and profile.picture.name and profile.picture.name != 'default_avatar.png':
        try:
            return profile.picture.url
        except Exception:
            return None
    return None


def _serialize_notification(notif, lang='en'):
    code = (lang or 'en')[:2]
    labels = NOTIFICATION_LABELS.get(code, NOTIFICATION_LABELS['en'])
    icon_cls, icon_color = NOTIFICATION_ICONS.get(notif.verb, ('fas fa-bell', '#00a896'))
    actor_name = notif.actor.username if notif.actor else 'CoffeDZ'
    return {
        'id': notif.id,
        'verb': notif.verb,
        'actor': actor_name,
        'actor_initial': actor_name[:1].upper(),
        'actor_picture': _user_avatar_url(notif.actor) if notif.actor else None,
        'label': labels.get(notif.verb, notif.get_verb_display()),
        'text': notif.text,
        'target_url': notif.target_url or '/',
        'is_read': notif.is_read,
        'icon': icon_cls,
        'color': icon_color,
        'time_ago': timesince(notif.created_at),
        'created_at': notif.created_at.isoformat(),
    }


def _get_unread_messages_count(user):
    return Message.objects.filter(
        models.Q(room__user1=user) | models.Q(room__user2=user),
        is_read=False,
    ).exclude(sender=user).count()


@login_required
def notifications_page(request):
    """Full Notification Center page with category filters."""
    lang = get_language() or 'en'
    theme = get_theme(request)
    filter_type = request.GET.get('filter', 'all')

    qs = Notification.objects.filter(recipient=request.user).select_related('actor', 'actor__profile')
    if filter_type == 'unread':
        qs = qs.filter(is_read=False)
    elif filter_type == 'messages':
        qs = qs.filter(verb='message')
    elif filter_type == 'social':
        qs = qs.filter(verb__in=['like', 'comment', 'repost', 'friend_request', 'friend_accept', 'story_reaction', 'story_reply'])
    elif filter_type == 'games':
        qs = qs.filter(verb__in=['game_join', 'game_invite'])

    items = [_serialize_notification(n, lang) for n in qs[:60]]
    unread_count = Notification.objects.filter(recipient=request.user, is_read=False).count()

    return render(request, 'notifications.html', {
        'notifications': items,
        'unread_count': unread_count,
        'active_filter': filter_type,
        'current_lang': lang,
        'theme': theme,
    })


@login_required
def api_notifications(request):
    """Lightweight polling API for navbar notification bell & chat badge."""
    lang = get_language() or 'en'
    qs = Notification.objects.filter(recipient=request.user).select_related('actor', 'actor__profile')
    unread_count = qs.filter(is_read=False).count()
    unread_messages_count = _get_unread_messages_count(request.user)
    recent = list(qs[:15])
    latest_id = recent[0].id if recent else 0

    return JsonResponse({
        'status': 'ok',
        'unread_count': unread_count,
        'unread_messages_count': unread_messages_count,
        'latest_id': latest_id,
        'notifications': [_serialize_notification(n, lang) for n in recent],
    })


@login_required
@require_http_methods(["POST"])
def api_mark_notification_read(request, notif_id):
    notif = get_object_or_404(Notification, id=notif_id, recipient=request.user)
    if not notif.is_read:
        notif.is_read = True
        notif.save(update_fields=['is_read'])
    unread_count = Notification.objects.filter(recipient=request.user, is_read=False).count()
    return JsonResponse({'status': 'ok', 'unread_count': unread_count})


@login_required
@require_http_methods(["POST"])
def api_mark_all_notifications_read(request):
    Notification.objects.filter(recipient=request.user, is_read=False).update(is_read=True)
    return JsonResponse({'status': 'ok', 'unread_count': 0})


@login_required
@require_http_methods(["POST"])
def api_delete_notification(request, notif_id):
    Notification.objects.filter(id=notif_id, recipient=request.user).delete()
    unread_count = Notification.objects.filter(recipient=request.user, is_read=False).count()
    return JsonResponse({'status': 'ok', 'unread_count': unread_count})


# ==============================================================================
# Messenger Chat & Start-a-Chat System
# ==============================================================================

def get_room_for_users(user1, user2):
    """Get or create a deterministic 1-to-1 chat room between two users."""
    if user1.id < user2.id:
        room, _ = ChatRoom.objects.get_or_create(user1=user1, user2=user2)
    else:
        room, _ = ChatRoom.objects.get_or_create(user1=user2, user2=user1)
    return room


def _get_friend_ids(user):
    friendships = Friendship.objects.filter(models.Q(user1=user) | models.Q(user2=user))
    ids = set()
    for fs in friendships:
        ids.add(fs.user2_id if fs.user1_id == user.id else fs.user1_id)
    return ids


def _format_last_seen_duration(dt, lang='en'):
    """Format human-friendly duration since `dt` in Arabic, French, or English."""
    if not dt:
        return ''
    code = (lang or 'en')[:2]
    diff = max(0, int((timezone.now() - dt).total_seconds()))

    if diff < 60:
        if code == 'ar':
            return 'لحظات'
        if code == 'fr':
            return 'quelques secondes'
        return 'just now'

    mins = diff // 60
    if mins < 60:
        if code == 'ar':
            if mins == 1:
                return 'دقيقة'
            if mins == 2:
                return 'دقيقتين'
            if 3 <= mins <= 10:
                return f'{mins} دقائق'
            return f'{mins} دقيقة'
        if code == 'fr':
            return f'{mins} min'
        return f'{mins}m ago'

    hours = mins // 60
    if hours < 24:
        if code == 'ar':
            if hours == 1:
                return 'ساعة'
            if hours == 2:
                return 'ساعتين'
            if 3 <= hours <= 10:
                return f'{hours} ساعات'
            return f'{hours} ساعة'
        if code == 'fr':
            return f'{hours} h'
        return f'{hours}h ago'

    days = hours // 24
    if days < 30:
        if code == 'ar':
            if days == 1:
                return 'يوم'
            if days == 2:
                return 'يومين'
            if 3 <= days <= 10:
                return f'{days} أيام'
            return f'{days} يوم'
        if code == 'fr':
            return f'{days} j'
        return f'{days}d ago'

    return timezone.localtime(dt).strftime('%Y-%m-%d')


def _get_user_presence(user, lang='en'):
    """Return Online/Offline status and formatted last-seen duration for `user`."""
    code = (lang or 'en')[:2]
    profile = getattr(user, 'profile', None)
    last_seen = profile.last_seen if profile else None
    is_online = bool(profile and profile.is_online)

    if is_online:
        if code == 'ar':
            label = 'متصل الآن'
        elif code == 'fr':
            label = 'En ligne'
        else:
            label = 'Online'
        return {
            'is_online': True,
            'status_short': label,
            'status_full': label,
            'last_seen_short': label,
            'last_seen_iso': last_seen.isoformat() if last_seen else None,
        }

    dur = _format_last_seen_duration(last_seen, code)
    if code == 'ar':
        short = 'غير متصل'
        if dur:
            prefix = '' if dur.startswith('20') else 'منذ '
            full = f'غير متصل · آخر ظهور {prefix}{dur}'
            compact = f'آخر ظهور {prefix}{dur}'
        else:
            full = short
            compact = short
    elif code == 'fr':
        short = 'Hors ligne'
        if dur:
            prefix = 'le ' if dur.startswith('20') else 'il y a '
            full = f'Hors ligne · vu {prefix}{dur}'
            compact = f'Vu {prefix}{dur}'
        else:
            full = short
            compact = short
    else:
        short = 'Offline'
        if dur:
            full = f'Offline · last seen {dur}'
            compact = f'Last seen {dur}'
        else:
            full = short
            compact = short

    return {
        'is_online': False,
        'status_short': short,
        'status_full': full,
        'last_seen_short': compact,
        'last_seen_iso': last_seen.isoformat() if last_seen else None,
    }


def _build_conversations(user, lang='en'):
    """Build sorted list of conversations with latest message, unread counts & live presence."""
    friend_ids = _get_friend_ids(user)
    rooms = (
        ChatRoom.objects.filter(models.Q(user1=user) | models.Q(user2=user))
        .select_related('user1', 'user1__profile', 'user2', 'user2__profile')
        .order_by('-updated_at')
    )
    conversations = []
    for room in rooms:
        other = room.get_other_user(user)
        last_msg = room.messages.select_related('sender').order_by('-created_at').first()
        unread = room.messages.filter(sender=other, is_read=False).count()
        presence = _get_user_presence(other, lang)
        conversations.append({
            'room_id': room.id,
            'other_user': other,
            'username': other.username,
            'initial': other.username[:1].upper(),
            'avatar_url': _user_avatar_url(other),
            'is_friend': other.id in friend_ids,
            'is_online': presence['is_online'],
            'status_short': presence['status_short'],
            'status_full': presence['status_full'],
            'last_seen_short': presence['last_seen_short'],
            'last_message': (
                last_msg.content
                if (last_msg and last_msg.content)
                else (f'📎 {last_msg.attachment_name}' if (last_msg and last_msg.attachment_name) else '')
            ),
            'last_sender_mine': (last_msg.sender_id == user.id) if last_msg else False,
            'last_time': last_msg.created_at if last_msg else room.updated_at,
            'last_time_ago': _format_last_seen_duration(last_msg.created_at, lang) if last_msg else '',
            'unread_count': unread,
        })
    return conversations


def _get_friends_list(user, lang='en'):
    friendships = Friendship.objects.filter(
        models.Q(user1=user) | models.Q(user2=user)
    ).select_related('user1', 'user1__profile', 'user2', 'user2__profile')
    result = []
    for fs in friendships:
        friend = fs.user2 if fs.user1 == user else fs.user1
        presence = _get_user_presence(friend, lang)
        profile = getattr(friend, 'profile', None)
        last_seen_ts = profile.last_seen.timestamp() if (profile and profile.last_seen) else 0
        result.append({
            'user': friend,
            'username': friend.username,
            'initial': friend.username[:1].upper(),
            'avatar_url': _user_avatar_url(friend),
            'friendship': fs,
            'is_online': presence['is_online'],
            'status_short': presence['status_short'],
            'status_full': presence['status_full'],
            'last_seen_short': presence['last_seen_short'],
            '_sort_seen': last_seen_ts,
        })
    # Online friends first, then most recently seen, then alphabetical
    result.sort(key=lambda item: (0 if item['is_online'] else 1, -item['_sort_seen'], item['username'].lower()))
    return result


@login_required
def chat_page(request):
    """Full Messenger inbox page with conversation list, friends presence & live search."""
    friend_param = request.GET.get('friend', '').strip()
    if friend_param:
        return redirect('chat_view', username=friend_param)

    lang = get_language() or 'en'
    theme = get_theme(request)

    conversations = _build_conversations(request.user, lang)
    friends_list = _get_friends_list(request.user, lang)
    online_friends_count = sum(1 for f in friends_list if f['is_online'])

    return render(request, 'chat.html', {
        'active_room': None,
        'other_user': None,
        'other_avatar': None,
        'other_presence': None,
        'is_friend': False,
        'chat_messages': [],
        'conversations': conversations,
        'friends_list': friends_list,
        'online_friends_count': online_friends_count,
        'current_lang': lang,
        'theme': theme,
    })


@login_required
def chat_view(request, username):
    """Open or start a direct conversation with any user."""
    lang = get_language() or 'en'
    theme = get_theme(request)

    other_user = get_object_or_404(User.objects.select_related('profile'), username=username)
    if other_user == request.user:
        return redirect('chat_page')

    is_friend = Friendship.objects.filter(
        models.Q(user1=request.user, user2=other_user) | models.Q(user1=other_user, user2=request.user)
    ).exists()

    room = get_room_for_users(request.user, other_user)

    # Mark incoming messages & message notifications from this user as read
    unread_ids = list(Message.objects.filter(room=room, sender=other_user, is_read=False).values_list('id', flat=True))
    if unread_ids:
        Message.objects.filter(id__in=unread_ids).update(is_read=True)
        from .realtime import broadcast_chat_read
        broadcast_chat_read(room.id, request.user.id, unread_ids)
    Notification.objects.filter(
        recipient=request.user,
        actor=other_user,
        verb='message',
        is_read=False,
    ).update(is_read=True)

    messages_qs = room.messages.select_related('sender', 'sender__profile').order_by('created_at')
    total_count = messages_qs.count()
    chat_messages = list(messages_qs[max(0, total_count - 100):])

    conversations = _build_conversations(request.user, lang)
    friends_list = _get_friends_list(request.user, lang)
    online_friends_count = sum(1 for f in friends_list if f['is_online'])
    other_presence = _get_user_presence(other_user, lang)

    return render(request, 'chat.html', {
        'active_room': room,
        'other_user': other_user,
        'other_avatar': _user_avatar_url(other_user),
        'other_presence': other_presence,
        'is_friend': is_friend,
        'chat_messages': chat_messages,
        'conversations': conversations,
        'friends_list': friends_list,
        'online_friends_count': online_friends_count,
        'current_lang': lang,
        'theme': theme,
    })


@login_required
def api_chat_conversations(request):
    """Live JSON endpoint for updating sidebar conversations, friends list & Online/Offline presence."""
    lang = get_language() or 'en'
    conversations = _build_conversations(request.user, lang)
    friends_list = _get_friends_list(request.user, lang)

    conv_data = [{
        'room_id': c['room_id'],
        'username': c['username'],
        'initial': c['initial'],
        'avatar_url': c['avatar_url'],
        'is_friend': c['is_friend'],
        'is_online': c['is_online'],
        'status_short': c['status_short'],
        'status_full': c['status_full'],
        'last_seen_short': c['last_seen_short'],
        'last_message': c['last_message'],
        'last_sender_mine': c['last_sender_mine'],
        'last_time_ago': c['last_time_ago'],
        'unread_count': c['unread_count'],
    } for c in conversations]

    friends_data = [{
        'username': f['username'],
        'initial': f['initial'],
        'avatar_url': f['avatar_url'],
        'is_online': f['is_online'],
        'status_short': f['status_short'],
        'status_full': f['status_full'],
        'last_seen_short': f['last_seen_short'],
        'chat_url': reverse('chat_view', args=[f['username']]),
    } for f in friends_list]

    return JsonResponse({
        'status': 'ok',
        'conversations': conv_data,
        'friends': friends_data,
        'online_friends_count': sum(1 for f in friends_data if f['is_online']),
    })


@login_required
def api_chat_search_users(request):
    """Search friends & CoffeDZ users with live Online/Offline & last-seen status."""
    lang = get_language() or 'en'
    q = request.GET.get('q', '').strip()
    friends_only = request.GET.get('friends_only') == '1'
    friend_ids = _get_friend_ids(request.user)

    qs = User.objects.exclude(id=request.user.id).select_related('profile')
    if friends_only:
        qs = qs.filter(id__in=friend_ids)
    if q:
        qs = qs.filter(
            models.Q(username__icontains=q)
            | models.Q(first_name__icontains=q)
            | models.Q(last_name__icontains=q)
        )

    users = list(qs[:40])
    enriched = []
    for u in users:
        presence = _get_user_presence(u, lang)
        profile = getattr(u, 'profile', None)
        last_seen_ts = profile.last_seen.timestamp() if (profile and profile.last_seen) else 0
        enriched.append({
            'username': u.username,
            'initial': u.username[:1].upper(),
            'avatar_url': _user_avatar_url(u),
            'is_friend': u.id in friend_ids,
            'is_online': presence['is_online'],
            'status_short': presence['status_short'],
            'status_full': presence['status_full'],
            'last_seen_short': presence['last_seen_short'],
            'chat_url': reverse('chat_view', args=[u.username]),
            '_sort': (0 if u.id in friend_ids else 1, 0 if presence['is_online'] else 1, -last_seen_ts, u.username.lower()),
        })

    enriched.sort(key=lambda item: item['_sort'])
    for item in enriched:
        item.pop('_sort', None)

    return JsonResponse({'status': 'ok', 'users': enriched[:25]})


def _extract_message_content(request):
    if request.content_type and 'application/json' in request.content_type:
        try:
            payload = json.loads(request.body or '{}')
            return str(payload.get('content', '')).strip()
        except json.JSONDecodeError:
            return ''
    return request.POST.get('content', '').strip()


MAX_CHAT_ATTACHMENT_BYTES = 25 * 1024 * 1024  # 25 MB


def _classify_chat_attachment(uploaded_file):
    name = (getattr(uploaded_file, 'name', '') or '').strip()
    ext = os.path.splitext(name)[1].lower()
    ctype = (getattr(uploaded_file, 'content_type', '') or '').lower()
    if ctype.startswith('image/') or ext in ('.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'):
        return 'image'
    if ctype.startswith('video/') or ext in ('.mp4', '.webm', '.mov', '.m4v', '.ogg'):
        return 'video'
    if ctype.startswith('audio/') or ext in ('.mp3', '.wav', '.m4a', '.aac', '.flac'):
        return 'audio'
    return 'file'


def _serialize_message(m, current_user):
    return {
        'id': m.id,
        'sender': m.sender.username,
        'sender_initial': m.sender.username[:1].upper(),
        'sender_picture': _user_avatar_url(m.sender),
        'content': m.content or '',
        'attachment_url': m.attachment.url if m.attachment else '',
        'attachment_name': m.attachment_name or '',
        'attachment_size': m.attachment_size or 0,
        'attachment_size_label': m.get_attachment_size_label() if m.attachment else '',
        'attachment_type': m.attachment_type or '',
        'created_at': m.created_at.isoformat(),
        'time_str': timezone.localtime(m.created_at).strftime('%H:%M'),
        'is_mine': m.sender_id == current_user.id,
        'is_read': m.is_read,
    }


@login_required
def send_message(request, room_id):
    if request.method == 'POST':
        room = get_object_or_404(ChatRoom, id=room_id)
        content = _extract_message_content(request)

        if content and (request.user == room.user1 or request.user == room.user2):
            other_user = room.get_other_user(request.user)
            msg = Message.objects.create(room=room, sender=request.user, content=content)
            room.updated_at = timezone.now()
            room.save(update_fields=['updated_at'])

            create_notification(
                recipient=other_user,
                actor=request.user,
                verb='message',
                text=content[:100],
                target_url=reverse('chat_view', args=[request.user.username]),
                deduplicate_unread=True,
            )

            serialized = _serialize_message(msg, request.user)
            from .realtime import broadcast_chat_message
            broadcast_chat_message(room.id, {**serialized, 'sender_id': request.user.id})

            if request.headers.get('X-Requested-With') == 'XMLHttpRequest' or (
                request.content_type and 'application/json' in request.content_type
            ):
                return JsonResponse({'status': 'ok', 'message': serialized})

        return redirect('chat_view', username=room.get_other_user(request.user).username)

    return redirect('chat_page')


@login_required
def send_message_by_user(request, username):
    """Send message using username (supports both AJAX JSON/Form and regular POST)."""
    if request.method == 'POST':
        other_user = get_object_or_404(User, username=username)
        if other_user == request.user:
            return JsonResponse({'status': 'error', 'message': 'Cannot message yourself'}, status=400)

        room = get_room_for_users(request.user, other_user)
        content = _extract_message_content(request)
        uploaded = request.FILES.get('attachment')

        is_ajax = request.headers.get('X-Requested-With') == 'XMLHttpRequest' or (
            request.content_type and 'application/json' in request.content_type
        )

        if not content and not uploaded:
            if is_ajax:
                return JsonResponse({'status': 'error', 'message': 'Empty message'}, status=400)
            return redirect('chat_view', username=other_user.username)

        if uploaded and not _is_safe_upload(uploaded):
            if is_ajax:
                return JsonResponse({'status': 'error', 'message': 'Unsupported file type'}, status=400)
            messages.error(request, 'Unsupported file type')
            return redirect('chat_view', username=other_user.username)

        if uploaded and uploaded.size > MAX_CHAT_ATTACHMENT_BYTES:
            if is_ajax:
                return JsonResponse({'status': 'error', 'message': 'File too large (max 25MB)'}, status=400)
            messages.error(request, 'File too large (max 25MB)')
            return redirect('chat_view', username=other_user.username)

        msg = Message(room=room, sender=request.user, content=content)
        if uploaded:
            msg.attachment = uploaded
            msg.attachment_name = os.path.basename(uploaded.name)[:250]
            msg.attachment_size = uploaded.size or 0
            msg.attachment_type = _classify_chat_attachment(uploaded)
        msg.save()

        room.updated_at = timezone.now()
        room.save(update_fields=['updated_at'])

        notif_preview = content[:100] if content else f'📎 {msg.attachment_name}'
        create_notification(
            recipient=other_user,
            actor=request.user,
            verb='message',
            text=notif_preview,
            target_url=reverse('chat_view', args=[request.user.username]),
            deduplicate_unread=True,
        )

        serialized = _serialize_message(msg, request.user)
        from .realtime import broadcast_chat_message
        broadcast_chat_message(room.id, {**serialized, 'sender_id': request.user.id})

        if is_ajax:
            return JsonResponse({'status': 'ok', 'message': serialized})

        return redirect('chat_view', username=other_user.username)

    return redirect('chat_page')


@login_required
def get_messages(request, room_id):
    room = get_object_or_404(ChatRoom, id=room_id)
    if request.user != room.user1 and request.user != room.user2:
        return JsonResponse({'error': 'Unauthorized'}, status=403)

    other_user = room.get_other_user(request.user)
    try:
        after_id = int(request.GET.get('after_id', 0))
    except (TypeError, ValueError):
        after_id = 0

    unread_ids = list(Message.objects.filter(room=room, sender=other_user, is_read=False).values_list('id', flat=True))
    if unread_ids:
        Message.objects.filter(id__in=unread_ids).update(is_read=True)
        from .realtime import broadcast_chat_read
        broadcast_chat_read(room.id, request.user.id, unread_ids)
    Notification.objects.filter(
        recipient=request.user, actor=other_user, verb='message', is_read=False
    ).update(is_read=True)

    messages_list = room.messages.filter(id__gt=after_id).select_related('sender', 'sender__profile')
    read_ids = list(
        room.messages.filter(sender=request.user, is_read=True).values_list('id', flat=True)
    )
    return JsonResponse({
        'messages': [_serialize_message(m, request.user) for m in messages_list],
        'read_ids': read_ids,
    })


@login_required
def get_messages_by_user(request, username):
    """Fetch new messages with a user, mark incoming as read, return read receipts & live presence."""
    lang = get_language() or 'en'
    other_user = get_object_or_404(User.objects.select_related('profile'), username=username)
    room = get_room_for_users(request.user, other_user)

    try:
        after_id = int(request.GET.get('after_id', 0))
    except (TypeError, ValueError):
        after_id = 0

    unread_ids = list(Message.objects.filter(room=room, sender=other_user, is_read=False).values_list('id', flat=True))
    if unread_ids:
        Message.objects.filter(id__in=unread_ids).update(is_read=True)
        from .realtime import broadcast_chat_read
        broadcast_chat_read(room.id, request.user.id, unread_ids)
    Notification.objects.filter(
        recipient=request.user, actor=other_user, verb='message', is_read=False
    ).update(is_read=True)

    messages_list = room.messages.filter(id__gt=after_id).select_related('sender', 'sender__profile')
    read_ids = list(
        room.messages.filter(sender=request.user, is_read=True).values_list('id', flat=True)
    )
    return JsonResponse({
        'messages': [_serialize_message(m, request.user) for m in messages_list],
        'read_ids': read_ids,
        'other_presence': _get_user_presence(other_user, lang),
    })


# ==============================================================================
# Personal & Community Digital Library (PDF Books + Covers + Built-in Reader)
# ==============================================================================

MAX_BOOK_PDF_BYTES = 50 * 1024 * 1024  # 50 MB


def library_page(request):
    lang = get_language() or 'en'
    theme = get_theme(request)

    my_books = []
    progress_map = {}
    if request.user.is_authenticated:
        my_books = list(Book.objects.filter(owner=request.user).select_related('owner'))
        for prog in BookProgress.objects.filter(user=request.user):
            progress_map[prog.book_id] = prog

    community_books = list(
        Book.objects.filter(is_public=True).select_related('owner').order_by('-created_at')[:60]
    )

    # Attach saved progress directly onto book objects for clean template rendering
    for b in my_books + community_books:
        prog = progress_map.get(b.id)
        b.saved_page = prog.current_page if prog else 0
        b.saved_total = prog.total_pages if prog else 0
        b.saved_pct = prog.progress_pct if prog else 0

    return render(request, 'library.html', {
        'my_books': my_books,
        'community_books': community_books,
        'categories': Book.CATEGORY_CHOICES,
        'current_lang': lang,
        'theme': theme,
    })


@login_required
@require_http_methods(["POST"])
def add_book(request):
    is_ajax = _is_ajax_request(request)
    title = (request.POST.get('title') or '').strip()[:200]
    author_name = (request.POST.get('author_name') or '').strip()[:150]
    category = request.POST.get('category', 'general')
    valid_cats = {c[0] for c in Book.CATEGORY_CHOICES}
    if category not in valid_cats:
        category = 'general'
    description = (request.POST.get('description') or '').strip()[:600]
    is_public = request.POST.get('is_public', '1') in ('1', 'true', 'on', 'yes')

    pdf_file = request.FILES.get('pdf_file')
    cover_image = request.FILES.get('cover_image')

    if not pdf_file:
        msg = 'Please select a PDF file.'
        if is_ajax:
            return JsonResponse({'status': 'error', 'message': msg}, status=400)
        messages.error(request, msg)
        return redirect('library_page')

    ext = os.path.splitext(pdf_file.name or '')[1].lower()
    header_bytes = pdf_file.read(5)
    pdf_file.seek(0)
    if ext != '.pdf' or header_bytes != b'%PDF-':
        msg = 'Only valid PDF files are supported.'
        if is_ajax:
            return JsonResponse({'status': 'error', 'message': msg}, status=400)
        messages.error(request, msg)
        return redirect('library_page')

    if pdf_file.size > MAX_BOOK_PDF_BYTES:
        msg = 'PDF file is too large (max 50 MB).'
        if is_ajax:
            return JsonResponse({'status': 'error', 'message': msg}, status=400)
        messages.error(request, msg)
        return redirect('library_page')

    if not title:
        title = os.path.splitext(os.path.basename(pdf_file.name or 'Book'))[0][:200]

    book = Book.objects.create(
        owner=request.user,
        title=title,
        author_name=author_name,
        category=category,
        description=description,
        pdf_file=pdf_file,
        cover_image=cover_image if cover_image else None,
        file_size=pdf_file.size or 0,
        is_public=is_public,
    )

    if is_ajax:
        return JsonResponse({
            'status': 'ok',
            'book_id': book.id,
            'read_url': reverse('read_book', args=[book.id]),
        })

    messages.success(request, f'Added "{book.title}" to your library!')
    return redirect('library_page')


def read_book(request, book_id):
    lang = get_language() or 'en'
    theme = get_theme(request)
    book = get_object_or_404(Book.objects.select_related('owner'), id=book_id)
    if not book.is_public and (not request.user.is_authenticated or book.owner_id != request.user.id):
        messages.error(request, 'This book is private.')
        return redirect('library_page')

    saved_page = 1
    saved_zoom = 1.0
    if request.user.is_authenticated:
        prog = BookProgress.objects.filter(user=request.user, book=book).first()
        if prog:
            saved_page = max(1, prog.current_page)
            saved_zoom = max(0.6, min(2.5, prog.zoom or 1.0))

    static_prefix = '/' + str(settings.STATIC_URL).lstrip('/')
    config_payload = {
        'bookId': book.id,
        'pdfUrl': reverse('serve_book_pdf', args=[book.id]),
        'workerUrl': f"{static_prefix}posts/vendor/pdfjs/pdf.worker.min.js",
        'cMapUrl': f"{static_prefix}posts/vendor/pdfjs/cmaps/",
        'standardFontDataUrl': f"{static_prefix}posts/vendor/pdfjs/standard_fonts/",
        'progressUrl': reverse('api_save_book_progress', args=[book.id]),
        'savedPage': int(saved_page),
        'savedZoom': float(saved_zoom),
        'isAuthenticated': bool(request.user.is_authenticated),
        'lang': lang,
    }

    return render(request, 'book_reader.html', {
        'book': book,
        'saved_page': saved_page,
        'saved_zoom': saved_zoom,
        'book_reader_config_json': json.dumps(config_payload),
        'current_lang': lang,
        'theme': theme,
    })


@login_required
@require_http_methods(["POST"])
def api_save_book_progress(request, book_id):
    book = get_object_or_404(Book, id=book_id)
    if not book.is_public and book.owner_id != request.user.id:
        return JsonResponse({'status': 'error', 'message': 'Forbidden'}, status=403)
    try:
        payload = json.loads(request.body.decode('utf-8') or '{}')
    except (ValueError, TypeError):
        payload = {}

    try:
        current_page = max(1, int(payload.get('current_page', 1)))
    except (TypeError, ValueError):
        current_page = 1
    try:
        total_pages = max(0, int(payload.get('total_pages', 0)))
    except (TypeError, ValueError):
        total_pages = 0
    try:
        zoom = max(0.6, min(2.5, float(payload.get('zoom', 1.0))))
    except (TypeError, ValueError):
        zoom = 1.0

    if total_pages > 0:
        current_page = min(current_page, total_pages)

    prog, _ = BookProgress.objects.update_or_create(
        user=request.user,
        book=book,
        defaults={
            'current_page': current_page,
            'total_pages': total_pages,
            'zoom': zoom,
        },
    )
    return JsonResponse({
        'status': 'ok',
        'current_page': prog.current_page,
        'total_pages': prog.total_pages,
        'progress_pct': prog.progress_pct,
    })


@xframe_options_sameorigin
def serve_book_pdf(request, book_id):
    """Serve a book's PDF inline with SAMEORIGIN framing allowed so the built-in reader opens it cleanly."""
    book = get_object_or_404(Book, id=book_id)
    if not book.is_public and (not request.user.is_authenticated or book.owner_id != request.user.id):
        return JsonResponse({'error': 'Forbidden'}, status=403)
    if not book.pdf_file:
        return JsonResponse({'error': 'File not found'}, status=404)

    response = FileResponse(book.pdf_file.open('rb'), content_type='application/pdf')
    safe_name = os.path.basename(book.pdf_file.name or f'book_{book.id}.pdf').replace('"', '')
    response['Content-Disposition'] = (
        f'inline; filename="book_{book.id}.pdf"; filename*=UTF-8\'\'{quote(safe_name)}'
    )
    return response


@login_required
@require_http_methods(["POST"])
def delete_book(request, book_id):
    book = get_object_or_404(Book, id=book_id, owner=request.user)
    for field in (book.pdf_file, book.cover_image):
        if field:
            try:
                if os.path.isfile(field.path):
                    os.remove(field.path)
            except Exception:
                pass
    book.delete()
    if _is_ajax_request(request):
        return JsonResponse({'status': 'ok'})
    messages.success(request, 'Book removed from your library.')
    return redirect('library_page')


@login_required
def api_ensure_https(request):
    """Ensure local HTTPS/WSS server is running in DEBUG mode so video/mic calls work automatically."""
    import socket
    import subprocess
    import sys
    import time

    https_port = int(os.environ.get('COFFEDZ_HTTPS_PORT', '8443'))
    if not settings.DEBUG:
        return JsonResponse({'ok': True, 'https_port': 443, 'ready': True})

    def _port_open(port):
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.settimeout(0.3)
                return s.connect_ex(('127.0.0.1', port)) == 0
        except Exception:
            return False

    ready = _port_open(https_port)
    if not ready:
        run_https_path = settings.BASE_DIR / 'run_https.py'
        if run_https_path.is_file():
            env = os.environ.copy()
            env['COFFEDZ_HTTPS_CHILD'] = '1'
            kwargs = {
                'cwd': str(settings.BASE_DIR),
                'env': env,
                'stdout': subprocess.DEVNULL,
                'stderr': subprocess.DEVNULL,
            }
            if os.name == 'nt':
                kwargs['creationflags'] = getattr(subprocess, 'CREATE_NO_WINDOW', 0x08000000) | getattr(subprocess, 'DETACHED_PROCESS', 0x00000008)
            else:
                kwargs['start_new_session'] = True
            try:
                subprocess.Popen([sys.executable, str(run_https_path)], **kwargs)
                deadline = time.monotonic() + 10.0
                while time.monotonic() < deadline:
                    if _port_open(https_port):
                        ready = True
                        break
                    time.sleep(0.2)
            except Exception:
                pass

    return JsonResponse({'ok': True, 'https_port': https_port, 'ready': ready})