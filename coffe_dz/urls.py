"""
URL configuration for coffe_dz project.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from games import views as games_views

urlpatterns = [
    path('admin/', admin.site.urls),
    path('brain/', games_views.brain_club, name='brain_club'),
    path('games/', include('games.urls')),
    path('quran/', include('quran.urls')),
    path('', include('posts.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)