from django.utils import timezone


class StaticCacheMiddleware:
    """Adds browser caching headers to /static/ and /media/ responses for instant page transitions."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        path = request.path
        if response.status_code == 200 and (path.startswith('/static/') or path.startswith('/media/')):
            if 'Cache-Control' not in response:
                response['Cache-Control'] = 'public, max-age=86400'
        return response


class UpdateLastSeenMiddleware:
    """Lightweight presence tracker: updates Profile.last_seen at most every 60 seconds."""

    THROTTLE_SECONDS = 60

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.user.is_authenticated and not request.path.startswith('/api/notifications/'):
            from django.core.cache import cache
            cache_key = f'last_seen:{request.user.id}'
            if cache.add(cache_key, 1, timeout=self.THROTTLE_SECONDS):
                now = timezone.now()
                from .models import Profile
                updated = Profile.objects.filter(user=request.user).update(last_seen=now)
                if not updated:
                    Profile.objects.get_or_create(user=request.user, defaults={'last_seen': now})

        return self.get_response(request)
