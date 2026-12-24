from datetime import timedelta

from django.contrib.auth.models import User
from django.db import models
from django.utils import timezone


class QuranSource(models.Model):
    """Authoritative Quran text source, narration, and license provenance."""
    name = models.CharField(max_length=200)
    narration = models.CharField(max_length=120, default='رواية حفص عن عاصم')
    version = models.CharField(max_length=40, default='v18')
    source_url = models.URLField(blank=True)
    license_info = models.TextField(blank=True)
    font_name = models.CharField(max_length=160, default='KFGQPC Uthmanic Script Hafs v18')
    is_verified = models.BooleanField(default=True)
    verified_at = models.DateTimeField(default=timezone.now)
    notes = models.TextField(blank=True)

    class Meta:
        verbose_name = 'مصدر النص القرآني'
        verbose_name_plural = 'مصادر النص القرآني'

    def __str__(self):
        return f"{self.name} ({self.narration})"


class Surah(models.Model):
    """Surah metadata (Juz Amma: 78 An-Naba through 114 An-Nas)."""
    REVELATION_CHOICES = [
        ('makki', 'مكية'),
        ('madani', 'مدنية'),
    ]

    number = models.PositiveSmallIntegerField(unique=True, db_index=True)
    name_ar = models.CharField(max_length=100)
    name_en = models.CharField(max_length=100)
    revelation_place = models.CharField(max_length=10, choices=REVELATION_CHOICES, default='makki')
    verses_count = models.PositiveSmallIntegerField(default=0)
    juz_number = models.PositiveSmallIntegerField(default=30)
    start_page = models.PositiveSmallIntegerField(default=582)
    end_page = models.PositiveSmallIntegerField(default=604)
    source = models.ForeignKey(QuranSource, on_delete=models.PROTECT, related_name='surahs')

    class Meta:
        ordering = ['number']
        verbose_name = 'سورة'
        verbose_name_plural = 'السور'

    def __str__(self):
        return f"{self.number}. سورة {self.name_ar}"


class Verse(models.Model):
    """Verified verbatim Quranic verse (Warsh 'an Nafi Uthmani script)."""
    surah = models.ForeignKey(Surah, on_delete=models.CASCADE, related_name='verses')
    number = models.PositiveSmallIntegerField()
    global_id = models.PositiveIntegerField(unique=True)
    text_uthmani = models.TextField(help_text='Verbatim verified KFGQPC Warsh Uthmani text. Do not alter.')
    page = models.CharField(max_length=16, default='582')
    page_num = models.PositiveSmallIntegerField(default=582, db_index=True)
    line_start = models.PositiveSmallIntegerField(default=1)
    line_end = models.PositiveSmallIntegerField(default=1)
    juz = models.PositiveSmallIntegerField(default=30)

    class Meta:
        unique_together = ('surah', 'number')
        ordering = ['surah__number', 'number']
        verbose_name = 'آية'
        verbose_name_plural = 'الآيات'

    def __str__(self):
        return f"{self.surah.name_ar} : {self.number}"

    def clean_words(self):
        """Return list of Uthmani words excluding the trailing verse-number medallion and Mushaf markers."""
        import re
        raw = self.text_uthmani.strip()
        # Strip only the trailing verse-number medallion (Arabic-Indic digits)
        body = re.sub(r'[\s\u00a0]*[\u0660-\u0669]+\s*$', '', raw)
        words = [
            w for w in body.split()
            if w and any('\u0621' <= ch <= '\u064a' or '\u0670' <= ch <= '\u0671' for ch in w)
        ]
        return words


class UserQuranProfile(models.Model):
    """Personal memorization goals, last reading position, and gentle consistency tracking."""
    MUSHAF_MODES = [
        ('page', 'وضع الصفحات'),
        ('scroll', 'القراءة المستمرة'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='quran_profile')
    daily_goal_verses = models.PositiveSmallIntegerField(default=5)
    reminder_enabled = models.BooleanField(default=True)
    last_surah = models.ForeignKey(Surah, on_delete=models.SET_NULL, null=True, blank=True)
    last_verse_number = models.PositiveSmallIntegerField(default=1)
    last_mushaf_mode = models.CharField(max_length=12, choices=MUSHAF_MODES, default='page')
    current_streak_days = models.PositiveIntegerField(default=0)
    best_streak_days = models.PositiveIntegerField(default=0)
    last_activity_date = models.DateField(null=True, blank=True)
    total_revisions_completed = models.PositiveIntegerField(default=0)
    total_challenges_completed = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'ملف الحفظ الشخصي'
        verbose_name_plural = 'ملفات الحفظ الشخصية'

    def __str__(self):
        return f"ملف {self.user.username}"

    def touch_activity(self):
        today = timezone.localdate()
        if self.last_activity_date == today:
            return
        if self.last_activity_date == today - timedelta(days=1):
            self.current_streak_days += 1
        else:
            self.current_streak_days = 1
        if self.current_streak_days > self.best_streak_days:
            self.best_streak_days = self.current_streak_days
        self.last_activity_date = today
        self.save(update_fields=['current_streak_days', 'best_streak_days', 'last_activity_date', 'updated_at'])


class VerseProgress(models.Model):
    """Per-user memorization status and smart spaced-repetition revision schedule."""
    STATUS_CHOICES = [
        ('not_started', 'غير محفوظة'),
        ('memorizing', 'قيد الحفظ'),
        ('memorized', 'محفوظة'),
        ('needs_revision', 'تحتاج مراجعة'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='verse_progress')
    verse = models.ForeignKey(Verse, on_delete=models.CASCADE, related_name='user_progress')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='not_started', db_index=True)
    memorized_at = models.DateTimeField(null=True, blank=True)
    last_reviewed_at = models.DateTimeField(null=True, blank=True)
    next_review_at = models.DateTimeField(null=True, blank=True, db_index=True)
    interval_days = models.PositiveSmallIntegerField(default=1)
    ease_factor = models.FloatField(default=2.5)
    review_count = models.PositiveIntegerField(default=0)
    mistake_count = models.PositiveIntegerField(default=0)
    is_difficult = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('user', 'verse')
        ordering = ['verse__surah__number', 'verse__number']
        verbose_name = 'تقدم حفظ آية'
        verbose_name_plural = 'تقدم حفظ الآيات'

    def __str__(self):
        return f"{self.user.username} — {self.verse} ({self.status})"

    def record_status(self, new_status: str) -> None:
        now = timezone.now()
        self.status = new_status
        if new_status == 'memorized':
            if not self.memorized_at:
                self.memorized_at = now
            self.last_reviewed_at = now
            self.interval_days = max(1, self.interval_days)
            self.next_review_at = now + timedelta(days=self.interval_days)
        elif new_status == 'needs_revision':
            self.is_difficult = True
            self.interval_days = 1
            self.next_review_at = now
        elif new_status == 'memorizing':
            self.next_review_at = now + timedelta(days=1)
        else:
            self.is_difficult = False
            self.next_review_at = None
        self.save()

    def record_revision(self, quality: str) -> None:
        """
        Spaced-repetition scheduler:
        - 'good': expands interval (1 -> 3 -> 7 -> 14 -> 30 days)
        - 'hard': keeps short interval (1-2 days) & marks difficult
        - 'mistake': logs mistake, resets interval to 1 day, prioritizes in revision queue
        """
        now = timezone.now()
        self.last_reviewed_at = now
        self.review_count += 1

        if quality == 'good':
            ladder = [1, 3, 7, 14, 30, 60]
            next_int = next((d for d in ladder if d > self.interval_days), 60)
            self.interval_days = next_int
            self.ease_factor = min(3.0, self.ease_factor + 0.1)
            self.status = 'memorized'
            if not self.memorized_at:
                self.memorized_at = now
            if self.interval_days >= 7 or (self.review_count >= 2 and self.mistake_count == 0):
                self.is_difficult = False
            self.next_review_at = now + timedelta(days=self.interval_days)
        elif quality == 'hard':
            self.interval_days = 2
            self.ease_factor = max(1.3, self.ease_factor - 0.15)
            self.is_difficult = True
            self.status = 'needs_revision'
            self.next_review_at = now + timedelta(days=1)
        else:  # 'mistake'
            self.mistake_count += 1
            self.interval_days = 1
            self.ease_factor = max(1.3, self.ease_factor - 0.3)
            self.is_difficult = True
            self.status = 'needs_revision'
            self.next_review_at = now
        self.save()


class DailyLog(models.Model):
    """Per-day activity record for daily memorization goal & personal consistency."""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='quran_daily_logs')
    date = models.DateField(default=timezone.localdate, db_index=True)
    verses_memorized = models.PositiveSmallIntegerField(default=0)
    revisions_done = models.PositiveSmallIntegerField(default=0)
    challenges_passed = models.PositiveSmallIntegerField(default=0)

    class Meta:
        unique_together = ('user', 'date')
        ordering = ['-date']
        verbose_name = 'سجل يومي'
        verbose_name_plural = 'السجلات اليومية'


class ChallengeConfig(models.Model):
    """Admin-configurable settings for interactive Quran challenges."""
    code = models.CharField(max_length=40, unique=True)
    title_ar = models.CharField(max_length=120)
    description_ar = models.CharField(max_length=255, blank=True)
    is_enabled = models.BooleanField(default=True)
    questions_per_session = models.PositiveSmallIntegerField(default=5)

    class Meta:
        ordering = ['id']
        verbose_name = 'إعداد تحدي قرآني'
        verbose_name_plural = 'إعدادات التحديات القرآنية'

    def __str__(self):
        return self.title_ar


class QuranGroup(models.Model):
    """Future-ready architecture for private Quran memorization circles (حلقات الحفظ)."""
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_quran_groups')
    members = models.ManyToManyField(User, related_name='quran_groups', blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'حلقة حفظ'
        verbose_name_plural = 'حلقات الحفظ'

    def __str__(self):
        return self.name


class SurahInfo(models.Model):
    """Structured scholarly overview for a Surah (virtues, context, themes)."""
    surah = models.OneToOneField(Surah, on_delete=models.CASCADE, related_name='info')
    revelation_order = models.PositiveSmallIntegerField(default=0, help_text='ترتيب النزول')
    words_count = models.PositiveIntegerField(default=0)
    letters_count = models.PositiveIntegerField(default=0)
    summary_ar = models.TextField(blank=True, verbose_name='التعريف بالسورة')
    virtues_ar = models.TextField(blank=True, verbose_name='فضل السورة')
    revelation_context_ar = models.TextField(blank=True, verbose_name='سبب النزول ومناسبتها')
    themes_ar = models.TextField(blank=True, verbose_name='مقاصد السورة ومحاورها')

    class Meta:
        verbose_name = 'معلومات سورة'
        verbose_name_plural = 'معلومات السور'

    def __str__(self):
        return f"معلومات سورة {self.surah.name_ar}"


class VerseTafsir(models.Model):
    """Authoritative Tafsir entry for a specific verse (supports multiple Tafsirs)."""
    SOURCE_CHOICES = [
        ('muyassar', 'التفسير الميسّر'),
        ('saadi', 'تفسير السعدي'),
        ('ibn_kathir', 'تفسير ابن كثير'),
    ]

    verse = models.ForeignKey(Verse, on_delete=models.CASCADE, related_name='tafsirs')
    source_slug = models.CharField(max_length=32, choices=SOURCE_CHOICES, db_index=True)
    source_name_ar = models.CharField(max_length=120)
    author_ar = models.CharField(max_length=160, blank=True)
    text_ar = models.TextField()

    class Meta:
        unique_together = ('verse', 'source_slug')
        ordering = ['verse__surah__number', 'verse__number', 'id']
        verbose_name = 'تفسير آية'
        verbose_name_plural = 'تفاسير الآيات'

    def __str__(self):
        return f"{self.source_name_ar} — {self.verse}"


class VerseVocabulary(models.Model):
    """Explanation of difficult Quranic words (غريب القرآن ومعاني المفردات)."""
    verse = models.ForeignKey(Verse, on_delete=models.CASCADE, related_name='vocabulary')
    word_ar = models.CharField(max_length=100)
    meaning_ar = models.TextField()
    order = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ['verse__surah__number', 'verse__number', 'order']
        verbose_name = 'شرح مفردة'
        verbose_name_plural = 'شرح المفردات'

    def __str__(self):
        return f"{self.word_ar} ({self.verse})"
