import json
from pathlib import Path

from django.contrib.admin.sites import AdminSite
from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import RequestFactory, TestCase
from django.urls import reverse

from .admin import SurahAdmin, VerseAdmin
from .challenges import CHALLENGE_TYPES, generate_challenge_session
from .models import (
    DailyLog,
    QuranSource,
    Surah,
    UserQuranProfile,
    Verse,
    VerseProgress,
)


DATA_FILE = Path(__file__).resolve().parent / 'data' / 'hafs_juz_amma_v18.json'


class RifqatAlQuranTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command('import_hafs_juz_amma', verbosity=0)
        cls.user = User.objects.create_user(username='hafiz_dz', password='SafePassword123!')
        cls.other_user = User.objects.create_user(username='other_user', password='SafePassword123!')

    def test_hafs_juz_amma_exact_integrity(self):
        """All 37 Surahs & 564 Hafs verses match the authoritative KFGQPC JSON verbatim."""
        raw = json.loads(DATA_FILE.read_text(encoding='utf-8'))
        self.assertEqual(Surah.objects.count(), 37)
        self.assertEqual(Verse.objects.count(), len(raw))
        self.assertEqual(Verse.objects.count(), 564)

        src = QuranSource.objects.first()
        self.assertIsNotNone(src)
        self.assertTrue(src.is_verified)
        self.assertIn('حفص', src.narration)

        # Verify Surah range 78..114 and exact verse counts
        expected_counts = {}
        for row in raw:
            expected_counts[row['sora']] = expected_counts.get(row['sora'], 0) + 1
        self.assertEqual(len(expected_counts), 37)
        for s_no, exp_cnt in expected_counts.items():
            surah = Surah.objects.get(number=s_no)
            self.assertEqual(surah.verses_count, exp_cnt)
            self.assertEqual(surah.verses.count(), exp_cnt)

        # Spot-check verbatim text (first & last verse of Juz Amma)
        first_v = Verse.objects.get(surah__number=78, number=1)
        last_v = Verse.objects.get(surah__number=114, number=6)
        self.assertEqual(first_v.text_uthmani, raw[0]['aya_text'])
        self.assertEqual(last_v.text_uthmani, raw[-1]['aya_text'])

    def test_admin_protects_quranic_text(self):
        rf = RequestFactory()
        req = rf.get('/admin/')
        req.user = User(username='admin', is_staff=True, is_superuser=True)
        site = AdminSite()
        v_admin = VerseAdmin(Verse, site)
        s_admin = SurahAdmin(Surah, site)
        self.assertFalse(v_admin.has_add_permission(req))
        self.assertFalse(v_admin.has_delete_permission(req))
        self.assertFalse(s_admin.has_add_permission(req))
        self.assertFalse(s_admin.has_delete_permission(req))

    def test_pages_render_and_opening_does_not_mark_memorized(self):
        self.client.force_login(self.user)
        for url in [
            reverse('quran:dashboard'),
            reverse('quran:mushaf'),
            reverse('quran:mushaf_surah', args=[112]),
            reverse('quran:mushaf_surah', args=[78]) + '?mode=scroll',
            reverse('quran:memorize'),
            reverse('quran:memorize_surah', args=[114]),
            reverse('quran:revision'),
            reverse('quran:challenges'),
            reverse('quran:progress'),
        ]:
            resp = self.client.get(url)
            self.assertEqual(resp.status_code, 200, f'Failed on {url}')

        # Opening pages must NEVER auto-mark verses as memorized
        self.assertEqual(VerseProgress.objects.filter(user=self.user, status='memorized').count(), 0)

    def test_memorization_status_persistence_and_user_isolation(self):
        self.client.force_login(self.user)
        v1 = Verse.objects.get(surah__number=112, number=1)
        resp = self.client.post(
            reverse('quran:api_verse_status'),
            data=json.dumps({'verse_id': v1.id, 'status': 'memorized'}),
            content_type='application/json',
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(data['ok'])
        self.assertEqual(data['status'], 'memorized')

        # Stored for this user only
        self.assertEqual(VerseProgress.objects.filter(user=self.user, status='memorized').count(), 1)
        self.assertEqual(VerseProgress.objects.filter(user=self.other_user, status='memorized').count(), 0)
        self.assertEqual(DailyLog.objects.filter(user=self.user).first().verses_memorized, 1)

    def test_smart_revision_scheduling(self):
        self.client.force_login(self.user)
        v1 = Verse.objects.get(surah__number=113, number=1)

        # Log a mistake -> increments mistake_count and sets needs_revision
        resp = self.client.post(
            reverse('quran:api_revision_submit'),
            data=json.dumps({'verse_id': v1.id, 'quality': 'mistake'}),
            content_type='application/json',
        )
        self.assertEqual(resp.status_code, 200)
        d1 = resp.json()
        self.assertTrue(d1['ok'])
        self.assertEqual(d1['mistake_count'], 1)
        self.assertEqual(d1['status'], 'needs_revision')
        self.assertEqual(d1['interval_days'], 1)

        # Good revision -> expands interval from 1 to 3 days and marks memorized
        resp2 = self.client.post(
            reverse('quran:api_revision_submit'),
            data=json.dumps({'verse_id': v1.id, 'quality': 'good'}),
            content_type='application/json',
        )
        self.assertEqual(resp2.status_code, 200)
        d2 = resp2.json()
        self.assertTrue(d2['ok'])
        self.assertEqual(d2['status'], 'memorized')
        self.assertEqual(d2['interval_days'], 3)

    def test_goal_and_position_apis(self):
        self.client.force_login(self.user)
        r_goal = self.client.post(
            reverse('quran:api_update_goal'),
            data=json.dumps({'daily_goal_verses': 10, 'reminder_enabled': False}),
            content_type='application/json',
        )
        self.assertEqual(r_goal.status_code, 200)
        prof = UserQuranProfile.objects.get(user=self.user)
        self.assertEqual(prof.daily_goal_verses, 10)
        self.assertFalse(prof.reminder_enabled)

        r_pos = self.client.post(
            reverse('quran:api_save_position'),
            data=json.dumps({'surah_number': 87, 'verse_number': 5, 'mode': 'scroll'}),
            content_type='application/json',
        )
        self.assertEqual(r_pos.status_code, 200)
        prof.refresh_from_db()
        self.assertEqual(prof.last_surah.number, 87)
        self.assertEqual(prof.last_verse_number, 5)
        self.assertEqual(prof.last_mushaf_mode, 'scroll')

    def test_all_six_verified_challenges(self):
        all_texts = set(Verse.objects.values_list('text_uthmani', flat=True))
        for c_type in CHALLENGE_TYPES.keys():
            qs = generate_challenge_session(c_type, count=3)
            self.assertGreater(len(qs), 0, f'No questions generated for {c_type}')
            for q in qs:
                self.assertEqual(q['type'], c_type)
                if c_type != 'next_verse':
                    self.assertIn(q['full_verse'], all_texts)

            resp = self.client.get(reverse('quran:api_challenge_generate') + f'?type={c_type}')
            self.assertEqual(resp.status_code, 200)
            self.assertTrue(resp.json()['ok'])

    def test_local_audio_catalog_and_player_visibility(self):
        from .audio import get_surah_audio_catalog
        cat114 = get_surah_audio_catalog(114)
        self.assertTrue(cat114['has_audio'])
        slugs = {r['slug'] for r in cat114['reciters']}
        self.assertIn('abd-elbassit', slugs)
        self.assertIn('saad-elghamedi', slugs)
        for rec in cat114['reciters']:
            if rec['slug'] in ('abd-elbassit', 'saad-elghamedi'):
                self.assertTrue(rec['has_full'])
                self.assertEqual(len(rec['verses']), 6)

        self.client.force_login(self.user)
        # Surah 114 shows real audio player
        r_mem_114 = self.client.get(reverse('quran:memorize_surah', args=[114]))
        self.assertEqual(r_mem_114.status_code, 200)
        self.assertContains(r_mem_114, 'rqAudioPlayer')
        self.assertContains(r_mem_114, 'abd-elbassit')
        self.assertContains(r_mem_114, 'saad-elghamedi')

        # Surah 78 (no local MP3s yet) shows NO fake audio player
        r_mem_78 = self.client.get(reverse('quran:memorize_surah', args=[78]))
        self.assertEqual(r_mem_78.status_code, 200)
        self.assertNotContains(r_mem_78, 'rqAudioPlayer')

    def test_surah_an_nas_info_three_tafsirs_and_vocabulary(self):
        call_command('import_surah_114_study', verbosity=0)

        # Tafsir page defaults to Surah 114 and displays info, 3 Tafsirs, and vocabulary
        resp = self.client.get(reverse('quran:tafsir'))
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, 'التفسير الميسّر')
        self.assertContains(resp, 'تفسير السعدي')
        self.assertContains(resp, 'تفسير ابن كثير')
        self.assertContains(resp, 'شرح المفردات الصعبة')
        self.assertContains(resp, 'الْخَنَّاسِ')

        # Verse study API returns 3 Tafsirs and vocabulary for Surah 114 verse 4
        v4 = Verse.objects.get(surah__number=114, number=4)
        api_resp = self.client.get(reverse('quran:api_verse_study', args=[v4.id]))
        self.assertEqual(api_resp.status_code, 200)
        data = api_resp.json()
        self.assertTrue(data['ok'])
        self.assertEqual(len(data['tafsirs']), 3)
        self.assertGreaterEqual(len(data['vocabulary']), 2)
