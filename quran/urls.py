from django.urls import path
from . import views

app_name = 'quran'

urlpatterns = [
    path('', views.dashboard, name='dashboard'),
    path('mushaf/', views.mushaf, name='mushaf'),
    path('mushaf/<int:surah_number>/', views.mushaf, name='mushaf_surah'),
    path('tafsir/', views.tafsir_view, name='tafsir'),
    path('tafsir/<int:surah_number>/', views.tafsir_view, name='tafsir_surah'),
    path('memorize/', views.memorize, name='memorize'),
    path('memorize/<int:surah_number>/', views.memorize, name='memorize_surah'),
    path('revision/', views.revision, name='revision'),
    path('challenges/', views.challenges, name='challenges'),
    path('progress/', views.progress, name='progress'),

    # Authenticated & Study JSON APIs
    path('api/audio-catalog/', views.api_audio_catalog, name='api_audio_catalog'),
    path('api/verse/<int:verse_id>/study/', views.api_verse_study, name='api_verse_study'),
    path('api/verse-status/', views.api_verse_status, name='api_verse_status'),
    path('api/revision-submit/', views.api_revision_submit, name='api_revision_submit'),
    path('api/save-position/', views.api_save_position, name='api_save_position'),
    path('api/update-goal/', views.api_update_goal, name='api_update_goal'),
    path('api/challenge/generate/', views.api_challenge_generate, name='api_challenge_generate'),
    path('api/challenge/complete/', views.api_challenge_complete, name='api_challenge_complete'),
]
