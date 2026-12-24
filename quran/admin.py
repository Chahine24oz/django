from django.contrib import admin

from .models import (
    ChallengeConfig,
    DailyLog,
    QuranGroup,
    QuranSource,
    Surah,
    SurahInfo,
    UserQuranProfile,
    Verse,
    VerseProgress,
    VerseTafsir,
    VerseVocabulary,
)


@admin.register(QuranSource)
class QuranSourceAdmin(admin.ModelAdmin):
    list_display = ('name', 'narration', 'version', 'font_name', 'is_verified', 'verified_at')
    list_filter = ('is_verified', 'narration')
    search_fields = ('name', 'narration', 'version')


@admin.register(Surah)
class SurahAdmin(admin.ModelAdmin):
    list_display = ('number', 'name_ar', 'name_en', 'revelation_place', 'verses_count', 'start_page', 'end_page', 'source')
    list_filter = ('revelation_place', 'juz_number', 'source')
    search_fields = ('name_ar', 'name_en')
    readonly_fields = ('number', 'name_ar', 'name_en', 'verses_count', 'juz_number', 'start_page', 'end_page', 'source')

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Verse)
class VerseAdmin(admin.ModelAdmin):
    """Protected Quranic text administration — prevents accidental editing of sacred text."""
    list_display = ('surah', 'number', 'page', 'juz', 'short_text')
    list_filter = ('surah', 'juz')
    search_fields = ('text_uthmani', 'surah__name_ar')
    readonly_fields = ('surah', 'number', 'global_id', 'text_uthmani', 'page', 'page_num', 'line_start', 'line_end', 'juz')

    def short_text(self, obj):
        return obj.text_uthmani[:65]
    short_text.short_description = 'النص القرآني (حفص)'

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(UserQuranProfile)
class UserQuranProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'daily_goal_verses', 'current_streak_days', 'best_streak_days', 'last_surah', 'last_verse_number')
    search_fields = ('user__username',)


@admin.register(VerseProgress)
class VerseProgressAdmin(admin.ModelAdmin):
    list_display = ('user', 'verse', 'status', 'interval_days', 'review_count', 'mistake_count', 'is_difficult', 'next_review_at')
    list_filter = ('status', 'is_difficult', 'verse__surah')
    search_fields = ('user__username', 'verse__surah__name_ar')


@admin.register(DailyLog)
class DailyLogAdmin(admin.ModelAdmin):
    list_display = ('user', 'date', 'verses_memorized', 'revisions_done', 'challenges_passed')
    list_filter = ('date',)


@admin.register(ChallengeConfig)
class ChallengeConfigAdmin(admin.ModelAdmin):
    list_display = ('code', 'title_ar', 'is_enabled', 'questions_per_session')
    list_editable = ('is_enabled', 'questions_per_session')


@admin.register(QuranGroup)
class QuranGroupAdmin(admin.ModelAdmin):
    list_display = ('name', 'created_by', 'is_active', 'created_at')
    filter_horizontal = ('members',)


@admin.register(SurahInfo)
class SurahInfoAdmin(admin.ModelAdmin):
    list_display = ('surah', 'revelation_order', 'words_count', 'letters_count')
    search_fields = ('surah__name_ar', 'summary_ar')


@admin.register(VerseTafsir)
class VerseTafsirAdmin(admin.ModelAdmin):
    list_display = ('verse', 'source_slug', 'source_name_ar')
    list_filter = ('source_slug', 'verse__surah')
    search_fields = ('text_ar', 'verse__surah__name_ar')


@admin.register(VerseVocabulary)
class VerseVocabularyAdmin(admin.ModelAdmin):
    list_display = ('verse', 'word_ar', 'order')
    list_filter = ('verse__surah',)
    search_fields = ('word_ar', 'meaning_ar')
