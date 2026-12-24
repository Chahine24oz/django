import json
from datetime import timedelta

from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.db.models import Case, Count, F, IntegerField, Q, When
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, render
from django.utils import timezone
from django.utils.translation import get_language
from django.views.decorators.http import require_GET, require_POST

from posts.views import get_theme

from .audio import get_surah_audio_catalog, get_surahs_with_audio
from .challenges import CHALLENGE_TYPES, generate_challenge_session
from .models import (
    ChallengeConfig,
    DailyLog,
    QuranSource,
    Surah,
    SurahInfo,
    UserQuranProfile,
    Verse,
    VerseProgress,
    VerseTafsir,
    VerseVocabulary,
)


# Curated daily reflections — each references an authentic Juz Amma verse in DB
# by (surah_number, verse_number) so the verse text is ALWAYS loaded verbatim from DB.
DAILY_REFLECTIONS = [
    (94, 5, 'مع كل ضيقٍ يسرٌ يرافقه من الله، فاجعل قلبك مطمئناً بوعده الصادق.'),
    (93, 4, 'ما عند الله خيرٌ وأبقى، وكل خطوةٍ في طريق كتابه رفعةٌ وسكينة.'),
    (96, 1, 'أول ما نزل من الوحي دعوةٌ إلى القراءة والتدبّر باسم الله الكريم.'),
    (87, 14, 'الفلاح الحقيقي في تزكية النفس وذكر الله والصلة الدائمة بكلامه.'),
    (103, 2, 'الوقت رأس مال الإنسان؛ فاستثمر منه دقائق يومية في رفقة القرآن.'),
    (91, 9, 'حفظ الآيات وتدبّرها يزكّي القلب ويهذّب الروح يوماً بعد يوم.'),
    (99, 7, 'لا تستقلّ آيةً تحفظها أو دقيقةً تراجعها؛ فكل مثقال ذرةٍ من خيرٍ محفوظ.'),
    (112, 1, 'توحيد الله الخالص أساس الطمأنينة ونور القلوب.'),
    (89, 27, 'السكينة والطمأنينة ثمرة الأنس بذكر الله وكلامه.'),
    (78, 38, 'استشعار عظمة الله يملأ القلب خشوعاً وإقبالاً على كتابه.'),
]


def _base_context(request, active_tab='dashboard'):
    source = QuranSource.objects.filter(is_verified=True).first()
    return {
        'theme': get_theme(request),
        'current_lang': get_language() or 'ar',
        'quran_tab': active_tab,
        'quran_source': source,
    }


def _get_or_create_profile(user):
    profile, _ = UserQuranProfile.objects.get_or_create(user=user)
    if not profile.last_surah_id:
        first_surah = Surah.objects.order_by('number').first()
        if first_surah:
            profile.last_surah = first_surah
            profile.last_verse_number = 1
            profile.save(update_fields=['last_surah', 'last_verse_number'])
    return profile


def _get_daily_reflection():
    day_idx = timezone.localdate().toordinal() % len(DAILY_REFLECTIONS)
    s_no, v_no, note = DAILY_REFLECTIONS[day_idx]
    verse = Verse.objects.select_related('surah').filter(surah__number=s_no, number=v_no).first()
    if not verse:
        verse = Verse.objects.select_related('surah').first()
    return {'verse': verse, 'note': note}


def _compute_user_stats(user):
    """Efficiently compute memorization & revision metrics for authenticated user."""
    total_verses = Verse.objects.count()
    surahs = list(Surah.objects.order_by('number'))
    now = timezone.now()
    today = timezone.localdate()

    if not user.is_authenticated:
        surah_cards = [
            {
                'surah': s,
                'memorized': 0,
                'memorizing': 0,
                'needs_revision': 0,
                'percent': 0,
                'completed': False,
            }
            for s in surahs
        ]
        return {
            'total_verses': total_verses,
            'memorized_count': 0,
            'memorizing_count': 0,
            'due_revision_count': 0,
            'completed_surahs_count': 0,
            'overall_percent': 0,
            'daily_goal': 5,
            'today_memorized': 0,
            'today_revisions': 0,
            'daily_percent': 0,
            'profile': None,
            'surah_cards': surah_cards,
        }

    profile = _get_or_create_profile(user)
    per_surah = (
        VerseProgress.objects.filter(user=user)
        .values('verse__surah_id')
        .annotate(
            memorized=Count('id', filter=Q(status='memorized')),
            memorizing=Count('id', filter=Q(status='memorizing')),
            needs_revision=Count('id', filter=Q(status='needs_revision')),
        )
    )
    by_surah = {row['verse__surah_id']: row for row in per_surah}

    memorized_total = 0
    memorizing_total = 0
    completed_surahs = 0
    surah_cards = []
    for s in surahs:
        row = by_surah.get(s.id, {})
        mem = row.get('memorized', 0)
        ing = row.get('memorizing', 0)
        rev = row.get('needs_revision', 0)
        memorized_total += mem
        memorizing_total += ing
        pct = int(round((mem / s.verses_count) * 100)) if s.verses_count else 0
        done = s.verses_count > 0 and mem >= s.verses_count
        if done:
            completed_surahs += 1
        surah_cards.append({
            'surah': s,
            'memorized': mem,
            'memorizing': ing,
            'needs_revision': rev,
            'percent': pct,
            'completed': done,
        })

    due_revision_count = VerseProgress.objects.filter(
        user=user,
    ).filter(
        Q(status='needs_revision') |
        Q(status='memorized', next_review_at__lte=now)
    ).count()

    today_log = DailyLog.objects.filter(user=user, date=today).first()
    today_memorized = today_log.verses_memorized if today_log else 0
    today_revisions = today_log.revisions_done if today_log else 0
    daily_goal = max(1, profile.daily_goal_verses)
    daily_percent = min(100, int(round((today_memorized / daily_goal) * 100)))
    overall_percent = int(round((memorized_total / total_verses) * 100)) if total_verses else 0

    return {
        'total_verses': total_verses,
        'memorized_count': memorized_total,
        'memorizing_count': memorizing_total,
        'due_revision_count': due_revision_count,
        'completed_surahs_count': completed_surahs,
        'overall_percent': overall_percent,
        'daily_goal': daily_goal,
        'today_memorized': today_memorized,
        'today_revisions': today_revisions,
        'daily_percent': daily_percent,
        'profile': profile,
        'surah_cards': surah_cards,
    }


def _compute_badges(stats, user):
    """Respectful personal milestone badges (never shaming, never measuring faith)."""
    mem = stats['memorized_count']
    completed = stats['completed_surahs_count']
    profile = stats['profile']
    revisions = profile.total_revisions_completed if profile else 0
    challenges = profile.total_challenges_completed if profile else 0
    best_streak = profile.best_streak_days if profile else 0

    return [
        {
            'code': 'first_verse',
            'title': 'البداية المباركة',
            'desc': 'حفظ أول آية من جزء عمّ',
            'icon': 'fa-seedling',
            'unlocked': mem >= 1,
        },
        {
            'code': 'first_surah',
            'title': 'إتمام سورة كاملة',
            'desc': 'إتمام حفظ أول سورة في جزء عمّ',
            'icon': 'fa-book-open',
            'unlocked': completed >= 1,
        },
        {
            'code': 'fifty_verses',
            'title': 'خمسون آية',
            'desc': 'إتمام حفظ 50 آية كريمة',
            'icon': 'fa-star',
            'unlocked': mem >= 50,
        },
        {
            'code': 'ten_surahs',
            'title': 'عشر سور من جزء عمّ',
            'desc': 'إتمام حفظ 10 سور كاملة',
            'icon': 'fa-mosque',
            'unlocked': completed >= 10,
        },
        {
            'code': 'steady_reviewer',
            'title': 'تعهّد ومراجعة',
            'desc': 'إتمام 10 مراجعات ذكية للآيات',
            'icon': 'fa-sync-alt',
            'unlocked': revisions >= 10,
        },
        {
            'code': 'gentle_consistency',
            'title': 'صحبة مستمرة',
            'desc': 'الاستمرار 7 أيام في رفقة القرآن',
            'icon': 'fa-calendar-check',
            'unlocked': best_streak >= 7,
        },
        {
            'code': 'challenger',
            'title': 'تثبيت بالتحديات',
            'desc': 'إتمام 5 جلسات من التحديات القرآنية',
            'icon': 'fa-compass',
            'unlocked': challenges >= 5,
        },
        {
            'code': 'juz_amma_complete',
            'title': 'خاتم جزء عمّ',
            'desc': 'إتمام حفظ السور الـ 37 كاملة',
            'icon': 'fa-award',
            'unlocked': completed >= 37,
        },
    ]


# ---------------------------------------------------------------------------
# Pages
# ---------------------------------------------------------------------------

def dashboard(request):
    ctx = _base_context(request, 'dashboard')
    stats = _compute_user_stats(request.user)
    ctx.update(stats)
    ctx['reflection'] = _get_daily_reflection()

    # Determine Continue Memorization target Surah
    continue_surah = None
    if stats['profile'] and stats['profile'].last_surah:
        continue_surah = stats['profile'].last_surah
    elif stats['surah_cards']:
        continue_surah = stats['surah_cards'][0]['surah']
    ctx['continue_surah'] = continue_surah

    # In-app gentle reminder if user enabled reminders and hasn't met today's goal yet
    show_reminder = False
    if request.user.is_authenticated and stats['profile'] and stats['profile'].reminder_enabled:
        if stats['today_memorized'] < stats['daily_goal'] or stats['due_revision_count'] > 0:
            show_reminder = True
    ctx['show_reminder'] = show_reminder
    ctx['audio_surah_numbers'] = get_surahs_with_audio()
    return render(request, 'quran/dashboard.html', ctx)


def mushaf(request, surah_number=None):
    ctx = _base_context(request, 'mushaf')
    surahs = list(Surah.objects.order_by('number'))
    if not surahs:
        return render(request, 'quran/mushaf.html', ctx)

    mode = request.GET.get('mode')
    page_param = request.GET.get('page')

    profile = _get_or_create_profile(request.user) if request.user.is_authenticated else None
    if mode not in ('page', 'scroll'):
        mode = profile.last_mushaf_mode if profile else 'page'

    # Determine active Surah and KFGQPC page (582..604)
    if surah_number:
        current_surah = get_object_or_404(Surah, number=surah_number)
        current_page = int(page_param) if (page_param and page_param.isdigit()) else current_surah.start_page
    elif page_param and page_param.isdigit():
        current_page = max(582, min(604, int(page_param)))
        first_v = Verse.objects.select_related('surah').filter(page_num=current_page).first()
        current_surah = first_v.surah if first_v else surahs[0]
    elif profile and profile.last_surah:
        current_surah = profile.last_surah
        current_page = current_surah.start_page
    else:
        current_surah = surahs[0]
        current_page = current_surah.start_page

    current_page = max(582, min(604, current_page))

    # Build verses to render according to reading mode
    if mode == 'page':
        verses = list(
            Verse.objects.select_related('surah')
            .filter(page_num=current_page)
            .order_by('surah__number', 'number')
        )
    else:
        verses = list(
            Verse.objects.select_related('surah')
            .filter(surah=current_surah)
            .order_by('number')
        )

    # Group consecutive verses by Surah so Surah headers & Basmalah render cleanly
    surah_blocks = []
    for v in verses:
        if not surah_blocks or surah_blocks[-1]['surah'].id != v.surah_id:
            surah_blocks.append({
                'surah': v.surah,
                'starts_surah': (v.number == 1),
                'verses': [],
            })
        surah_blocks[-1]['verses'].append(v)

    # Attach user progress statuses (never modifies status on open!)
    progress_map = {}
    if request.user.is_authenticated and verses:
        v_ids = [v.id for v in verses]
        progress_map = dict(
            VerseProgress.objects.filter(user=request.user, verse_id__in=v_ids)
            .values_list('verse_id', 'status')
        )

    for block in surah_blocks:
        for v in block['verses']:
            v.user_status = progress_map.get(v.id, 'not_started')

    # Previous / Next navigation
    prev_surah = Surah.objects.filter(number__lt=current_surah.number).order_by('-number').first()
    next_surah = Surah.objects.filter(number__gt=current_surah.number).order_by('number').first()

    # Check audio for the active Surah (or any Surah displayed on this Mushaf page)
    audio_catalog = get_surah_audio_catalog(current_surah.number)
    if not audio_catalog['has_audio'] and surah_blocks:
        for blk in surah_blocks:
            cand = get_surah_audio_catalog(blk['surah'].number)
            if cand['has_audio']:
                audio_catalog = cand
                break

    surah_info = SurahInfo.objects.filter(surah=current_surah).first()

    ctx.update({
        'surahs': surahs,
        'current_surah': current_surah,
        'surah_info': surah_info,
        'current_page': current_page,
        'prev_page': current_page - 1 if current_page > 582 else None,
        'next_page': current_page + 1 if current_page < 604 else None,
        'prev_surah': prev_surah,
        'next_surah': next_surah,
        'mode': mode,
        'surah_blocks': surah_blocks,
        'basmalah': 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ',
        'has_audio': audio_catalog['has_audio'],
        'audio_catalog_json': json.dumps(audio_catalog, ensure_ascii=False),
    })
    return render(request, 'quran/mushaf.html', ctx)


def memorize(request, surah_number=None):
    ctx = _base_context(request, 'memorize')
    surahs = list(Surah.objects.order_by('number'))
    if not surahs:
        return render(request, 'quran/memorize.html', ctx)

    profile = _get_or_create_profile(request.user) if request.user.is_authenticated else None
    if surah_number:
        current_surah = get_object_or_404(Surah, number=surah_number)
    elif profile and profile.last_surah:
        current_surah = profile.last_surah
    else:
        current_surah = surahs[0]

    total_in_surah = current_surah.verses_count
    try:
        v_from = max(1, min(total_in_surah, int(request.GET.get('from', 1))))
    except (TypeError, ValueError):
        v_from = 1
    try:
        default_to = min(total_in_surah, v_from + 9)
        v_to = max(v_from, min(total_in_surah, int(request.GET.get('to', default_to))))
    except (TypeError, ValueError):
        v_to = min(total_in_surah, v_from + 9)

    verses = list(
        Verse.objects.filter(surah=current_surah, number__gte=v_from, number__lte=v_to)
        .order_by('number')
    )
    all_surah_verses = list(Verse.objects.filter(surah=current_surah).order_by('number'))

    progress_map = {}
    if request.user.is_authenticated:
        progress_map = dict(
            VerseProgress.objects.filter(user=request.user, verse__surah=current_surah)
            .values_list('verse_id', 'status')
        )

    verses_payload = []
    for v in verses:
        verses_payload.append({
            'id': v.id,
            'number': v.number,
            'text': v.text_uthmani,
            'words': v.clean_words(),
            'status': progress_map.get(v.id, 'not_started'),
        })

    all_surah_payload = [
        {'id': v.id, 'number': v.number, 'text': v.text_uthmani}
        for v in all_surah_verses
    ]

    audio_catalog = get_surah_audio_catalog(current_surah.number)

    ctx.update({
        'surahs': surahs,
        'current_surah': current_surah,
        'v_from': v_from,
        'v_to': v_to,
        'verses_json': json.dumps(verses_payload, ensure_ascii=False),
        'all_surah_verses_json': json.dumps(all_surah_payload, ensure_ascii=False),
        'has_audio': audio_catalog['has_audio'],
        'audio_catalog_json': json.dumps(audio_catalog, ensure_ascii=False),
    })
    return render(request, 'quran/memorize.html', ctx)


def tafsir_view(request, surah_number=None):
    """Tafsir (3 authoritative sources), Surah Info, and Difficult Vocabulary view."""
    ctx = _base_context(request, 'tafsir')
    surahs = list(Surah.objects.order_by('number'))
    if not surahs:
        return render(request, 'quran/tafsir.html', ctx)

    if surah_number:
        current_surah = get_object_or_404(Surah, number=surah_number)
    else:
        # Default to Surah An-Nas (114) as our primary study starting point
        current_surah = Surah.objects.filter(number=114).first() or surahs[0]

    surah_info = SurahInfo.objects.filter(surah=current_surah).first()
    verses = list(
        Verse.objects.filter(surah=current_surah)
        .prefetch_related('tafsirs', 'vocabulary')
        .order_by('number')
    )

    tafsir_order = ['muyassar', 'saadi', 'ibn_kathir']
    study_rows = []
    has_any_tafsir = False
    for v in verses:
        t_by_slug = {t.source_slug: t for t in v.tafsirs.all()}
        ordered_tafsirs = [t_by_slug[s] for s in tafsir_order if s in t_by_slug]
        if ordered_tafsirs:
            has_any_tafsir = True
        study_rows.append({
            'verse': v,
            'tafsirs': ordered_tafsirs,
            'vocabulary': list(v.vocabulary.all()),
        })

    surahs_with_tafsir = set(
        VerseTafsir.objects.values_list('verse__surah__number', flat=True).distinct()
    )
    audio_catalog = get_surah_audio_catalog(current_surah.number)

    ctx.update({
        'surahs': surahs,
        'current_surah': current_surah,
        'surah_info': surah_info,
        'study_rows': study_rows,
        'has_any_tafsir': has_any_tafsir,
        'surahs_with_tafsir': surahs_with_tafsir,
        'has_audio': audio_catalog['has_audio'],
        'audio_catalog_json': json.dumps(audio_catalog, ensure_ascii=False),
    })
    return render(request, 'quran/tafsir.html', ctx)


@require_GET
def api_audio_catalog(request):
    """Return all Surahs that have local MP3 recitations for the site-wide mini player."""
    audio_nums = sorted(get_surahs_with_audio())
    surahs_by_num = {s.number: s for s in Surah.objects.filter(number__in=audio_nums)}
    items = []
    for num in audio_nums:
        cat = get_surah_audio_catalog(num)
        if cat['has_audio']:
            s = surahs_by_num.get(num)
            cat['surah_name_ar'] = s.name_ar if s else str(num)
            items.append(cat)
    return JsonResponse({'ok': True, 'surahs': items})


@require_GET
def api_verse_study(request, verse_id):
    """Return the 3 authoritative Tafsirs and difficult vocabulary for a verse."""
    verse = get_object_or_404(
        Verse.objects.select_related('surah').prefetch_related('tafsirs', 'vocabulary'),
        id=verse_id,
    )
    order_map = {'muyassar': 0, 'saadi': 1, 'ibn_kathir': 2}
    tafsirs = sorted(verse.tafsirs.all(), key=lambda t: order_map.get(t.source_slug, 9))
    return JsonResponse({
        'ok': True,
        'verse_id': verse.id,
        'surah_number': verse.surah.number,
        'surah_name': verse.surah.name_ar,
        'verse_number': verse.number,
        'tafsirs': [
            {
                'slug': t.source_slug,
                'name': t.source_name_ar,
                'author': t.author_ar,
                'text': t.text_ar,
            }
            for t in tafsirs
        ],
        'vocabulary': [
            {'word': voc.word_ar, 'meaning': voc.meaning_ar}
            for voc in verse.vocabulary.all()
        ],
    })


@login_required
def revision(request):
    ctx = _base_context(request, 'revision')
    now = timezone.now()

    # Smart revision priority:
    # 1. Verses marked needs_revision or with mistakes
    # 2. Overdue memorized verses (oldest next_review_at first)
    due_qs = (
        VerseProgress.objects.select_related('verse', 'verse__surah')
        .filter(user=request.user)
        .filter(
            Q(status='needs_revision') |
            Q(status='memorized', next_review_at__lte=now)
        )
        .annotate(
            priority_bucket=Case(
                When(status='needs_revision', then=0),
                When(is_difficult=True, then=1),
                default=2,
                output_field=IntegerField(),
            )
        )
        .order_by('priority_bucket', '-mistake_count', 'next_review_at', 'verse__surah__number', 'verse__number')
    )
    due_items = list(due_qs[:30])

    # Upcoming scheduled revisions (for visibility)
    upcoming_items = list(
        VerseProgress.objects.select_related('verse', 'verse__surah')
        .filter(user=request.user, status='memorized', next_review_at__gt=now)
        .order_by('next_review_at')[:10]
    )

    difficult_count = VerseProgress.objects.filter(
        user=request.user,
    ).filter(Q(is_difficult=True) | Q(mistake_count__gt=0)).count()

    queue_payload = [
        {
            'progress_id': item.id,
            'verse_id': item.verse_id,
            'surah_name': item.verse.surah.name_ar,
            'surah_number': item.verse.surah.number,
            'verse_number': item.verse.number,
            'text': item.verse.text_uthmani,
            'words': item.verse.clean_words(),
            'status': item.status,
            'interval_days': item.interval_days,
            'review_count': item.review_count,
            'mistake_count': item.mistake_count,
            'is_difficult': item.is_difficult,
        }
        for item in due_items
    ]

    ctx.update({
        'due_count': len(due_items),
        'difficult_count': difficult_count,
        'upcoming_items': upcoming_items,
        'queue_json': json.dumps(queue_payload, ensure_ascii=False),
    })
    return render(request, 'quran/revision.html', ctx)


def challenges(request):
    ctx = _base_context(request, 'challenges')
    surahs = list(Surah.objects.order_by('number'))
    configs = list(ChallengeConfig.objects.filter(is_enabled=True))
    challenge_cards = []
    if configs:
        for cfg in configs:
            meta = CHALLENGE_TYPES.get(cfg.code, {})
            challenge_cards.append({
                'code': cfg.code,
                'title_ar': cfg.title_ar,
                'description_ar': cfg.description_ar or meta.get('subtitle_ar', ''),
                'icon': meta.get('icon', 'fa-star'),
                'questions_per_session': cfg.questions_per_session,
            })
    else:
        for code, meta in CHALLENGE_TYPES.items():
            challenge_cards.append({
                'code': code,
                'title_ar': meta['title_ar'],
                'description_ar': meta['subtitle_ar'],
                'icon': meta['icon'],
                'questions_per_session': 5,
            })

    ctx.update({
        'surahs': surahs,
        'challenge_cards': challenge_cards,
    })
    return render(request, 'quran/challenges.html', ctx)


@login_required
def progress(request):
    ctx = _base_context(request, 'progress')
    stats = _compute_user_stats(request.user)
    ctx.update(stats)
    ctx['badges'] = _compute_badges(stats, request.user)

    # Last 14 days gentle consistency calendar
    today = timezone.localdate()
    start_day = today - timedelta(days=13)
    logs = {
        log.date: log
        for log in DailyLog.objects.filter(user=request.user, date__gte=start_day)
    }
    days_history = []
    for i in range(14):
        d = start_day + timedelta(days=i)
        log = logs.get(d)
        active = bool(log and (log.verses_memorized > 0 or log.revisions_done > 0 or log.challenges_passed > 0))
        days_history.append({
            'date': d,
            'day_num': d.day,
            'active': active,
            'verses': log.verses_memorized if log else 0,
            'revisions': log.revisions_done if log else 0,
        })

    ctx['days_history'] = days_history
    ctx['active_days_14'] = sum(1 for d in days_history if d['active'])
    return render(request, 'quran/progress.html', ctx)


# ---------------------------------------------------------------------------
# JSON APIs (Authenticated, Transactional)
# ---------------------------------------------------------------------------

@login_required
@require_POST
def api_verse_status(request):
    try:
        payload = json.loads(request.body.decode('utf-8'))
    except (ValueError, UnicodeDecodeError):
        return JsonResponse({'ok': False, 'error': 'Invalid JSON'}, status=400)
    if not isinstance(payload, dict):
        return JsonResponse({'ok': False, 'error': 'Invalid JSON object'}, status=400)

    try:
        verse_id = int(payload.get('verse_id'))
    except (TypeError, ValueError):
        return JsonResponse({'ok': False, 'error': 'Invalid verse_id'}, status=400)
    new_status = payload.get('status')
    valid_statuses = {s[0] for s in VerseProgress.STATUS_CHOICES}
    if new_status not in valid_statuses:
        return JsonResponse({'ok': False, 'error': 'Invalid status'}, status=400)

    verse = get_object_or_404(Verse.objects.select_related('surah'), id=verse_id)

    with transaction.atomic():
        vp, _ = VerseProgress.objects.get_or_create(user=request.user, verse=verse)
        was_first_memorization = vp.memorized_at is None
        vp.record_status(new_status)

        profile = _get_or_create_profile(request.user)
        profile.last_surah = verse.surah
        profile.last_verse_number = verse.number
        profile.save(update_fields=['last_surah', 'last_verse_number', 'updated_at'])

        if new_status == 'memorized' and was_first_memorization:
            today_log, _ = DailyLog.objects.get_or_create(user=request.user, date=timezone.localdate())
            DailyLog.objects.filter(pk=today_log.pk).update(verses_memorized=F('verses_memorized') + 1)
            profile.touch_activity()
        elif new_status in ('memorizing', 'needs_revision', 'memorized'):
            profile.touch_activity()

    return JsonResponse({
        'ok': True,
        'verse_id': verse.id,
        'status': vp.status,
        'next_review_at': vp.next_review_at.isoformat() if vp.next_review_at else None,
        'interval_days': vp.interval_days,
    })


@login_required
@require_POST
def api_revision_submit(request):
    try:
        payload = json.loads(request.body.decode('utf-8'))
    except (ValueError, UnicodeDecodeError):
        return JsonResponse({'ok': False, 'error': 'Invalid JSON'}, status=400)
    if not isinstance(payload, dict):
        return JsonResponse({'ok': False, 'error': 'Invalid JSON object'}, status=400)

    try:
        verse_id = int(payload.get('verse_id'))
    except (TypeError, ValueError):
        return JsonResponse({'ok': False, 'error': 'Invalid verse_id'}, status=400)
    quality = payload.get('quality')
    if quality not in ('good', 'hard', 'mistake'):
        return JsonResponse({'ok': False, 'error': 'Invalid quality'}, status=400)

    verse = get_object_or_404(Verse, id=verse_id)

    with transaction.atomic():
        vp, _ = VerseProgress.objects.get_or_create(user=request.user, verse=verse)
        vp.record_revision(quality)

        profile = _get_or_create_profile(request.user)
        UserQuranProfile.objects.filter(pk=profile.pk).update(
            total_revisions_completed=F('total_revisions_completed') + 1
        )
        profile.refresh_from_db()
        profile.touch_activity()

        today_log, _ = DailyLog.objects.get_or_create(user=request.user, date=timezone.localdate())
        DailyLog.objects.filter(pk=today_log.pk).update(revisions_done=F('revisions_done') + 1)

    return JsonResponse({
        'ok': True,
        'verse_id': verse.id,
        'status': vp.status,
        'interval_days': vp.interval_days,
        'mistake_count': vp.mistake_count,
        'next_review_at': vp.next_review_at.isoformat() if vp.next_review_at else None,
    })


@login_required
@require_POST
def api_save_position(request):
    try:
        payload = json.loads(request.body.decode('utf-8'))
    except (ValueError, UnicodeDecodeError):
        return JsonResponse({'ok': False, 'error': 'Invalid JSON'}, status=400)
    if not isinstance(payload, dict):
        return JsonResponse({'ok': False, 'error': 'Invalid JSON object'}, status=400)

    surah_number = payload.get('surah_number')
    verse_number = payload.get('verse_number', 1)
    mode = payload.get('mode')

    profile = _get_or_create_profile(request.user)
    if surah_number is not None:
        try:
            surah_no = int(surah_number)
        except (TypeError, ValueError):
            surah_no = None
        if surah_no:
            surah = Surah.objects.filter(number=surah_no).first()
            if surah:
                profile.last_surah = surah
                try:
                    profile.last_verse_number = max(1, min(surah.verses_count, int(verse_number)))
                except (TypeError, ValueError):
                    profile.last_verse_number = 1
    if mode in ('page', 'scroll'):
        profile.last_mushaf_mode = mode
    profile.save(update_fields=['last_surah', 'last_verse_number', 'last_mushaf_mode', 'updated_at'])
    return JsonResponse({'ok': True})


@login_required
@require_POST
def api_update_goal(request):
    try:
        payload = json.loads(request.body.decode('utf-8'))
    except (ValueError, UnicodeDecodeError):
        return JsonResponse({'ok': False, 'error': 'Invalid JSON'}, status=400)
    if not isinstance(payload, dict):
        return JsonResponse({'ok': False, 'error': 'Invalid JSON object'}, status=400)

    try:
        goal = max(1, min(50, int(payload.get('daily_goal_verses', 5))))
    except (TypeError, ValueError):
        return JsonResponse({'ok': False, 'error': 'Invalid goal'}, status=400)

    reminder_enabled = bool(payload.get('reminder_enabled', True))
    profile = _get_or_create_profile(request.user)
    profile.daily_goal_verses = goal
    profile.reminder_enabled = reminder_enabled
    profile.save(update_fields=['daily_goal_verses', 'reminder_enabled', 'updated_at'])
    return JsonResponse({
        'ok': True,
        'daily_goal_verses': profile.daily_goal_verses,
        'reminder_enabled': profile.reminder_enabled,
    })


@require_GET
def api_challenge_generate(request):
    c_type = request.GET.get('type', 'missing_word')
    if c_type not in CHALLENGE_TYPES:
        return JsonResponse({'ok': False, 'error': 'Unknown challenge type'}, status=400)

    surah_raw = request.GET.get('surah')
    surah_no = int(surah_raw) if (surah_raw and surah_raw.isdigit()) else None

    cfg = ChallengeConfig.objects.filter(code=c_type).first()
    count = cfg.questions_per_session if cfg else 5
    questions = generate_challenge_session(c_type, surah_number=surah_no, count=count)
    return JsonResponse({
        'ok': True,
        'type': c_type,
        'meta': CHALLENGE_TYPES[c_type],
        'questions': questions,
    })


@login_required
@require_POST
def api_challenge_complete(request):
    with transaction.atomic():
        profile = _get_or_create_profile(request.user)
        UserQuranProfile.objects.filter(pk=profile.pk).update(
            total_challenges_completed=F('total_challenges_completed') + 1
        )
        profile.refresh_from_db()
        profile.touch_activity()
        today_log, _ = DailyLog.objects.get_or_create(user=request.user, date=timezone.localdate())
        DailyLog.objects.filter(pk=today_log.pk).update(challenges_passed=F('challenges_passed') + 1)

    return JsonResponse({
        'ok': True,
        'total_challenges_completed': profile.total_challenges_completed,
    })
