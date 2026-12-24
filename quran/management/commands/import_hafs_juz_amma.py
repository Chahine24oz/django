"""
Management command to import the verified KFGQPC Hafs 'an Asim (v18)
Juz Amma dataset (Surahs 78 An-Naba through 114 An-Nas — 37 Surahs, 564 verses).

NEVER alters or generates Quranic text; imports verbatim from the verified
JSON extracted from King Fahd Glorious Quran Printing Complex (KFGQPC) Hafs v18.
"""
import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from quran.models import ChallengeConfig, QuranSource, Surah, UserQuranProfile, Verse


DATA_FILE = Path(__file__).resolve().parents[2] / 'data' / 'hafs_juz_amma_v18.json'

MADANI_SURAHS = {98, 99, 110}

DEFAULT_CHALLENGES = [
    ('missing_word', 'أكمل الكلمة الناقصة', 'اختر الكلمة القرآنية الصحيحة لإتمام الآية الكريمة'),
    ('arrange_words', 'رتّب كلمات الآية', 'أعد ترتيب كلمات الآية الكريمة بترتيبها الصحيح'),
    ('continuation', 'أكمل الآية الكريمة', 'اختر التكملة الصحيحة لبداية الآية المعروضة'),
    ('spot_error', 'اكتشف الكلمة الدخيلة', 'حدّد الكلمة التي لا تنتمي إلى الآية من بين البطاقات'),
    ('next_verse', 'ما هي الآية التالية؟', 'اقرأ الآية ثم اختر الآية التي تليها مباشرة في السورة'),
    ('verse_opening', 'تذكّر بداية الآية', 'اختر البداية الصحيحة للآية الكريمة المعروضة'),
]


class Command(BaseCommand):
    help = 'Import verified KFGQPC Hafs an Asim (v18) Juz Amma (37 Surahs, 564 verses).'

    def handle(self, *args, **options):
        if not DATA_FILE.exists():
            raise CommandError(f'Verified Hafs dataset not found at {DATA_FILE}')

        rows = json.loads(DATA_FILE.read_text(encoding='utf-8'))
        surah_numbers = sorted({int(r['sora']) for r in rows})
        if len(surah_numbers) != 37 or surah_numbers[0] != 78 or surah_numbers[-1] != 114:
            raise CommandError('Dataset integrity check failed: expected Surahs 78..114 (37 Surahs).')
        if len(rows) != 564:
            raise CommandError(f'Dataset integrity check failed: expected 564 Hafs Juz Amma verses, got {len(rows)}.')

        grouped = {}
        for row in rows:
            s_no = int(row['sora'])
            grouped.setdefault(s_no, []).append(row)

        with transaction.atomic():
            # Reset existing verses & surahs cleanly when switching narration to Hafs
            UserQuranProfile.objects.update(last_surah=None, last_verse_number=1)
            Verse.objects.all().delete()
            Surah.objects.all().delete()
            QuranSource.objects.all().delete()

            source = QuranSource.objects.create(
                name='مجمع الملك فهد لطباعة المصحف الشريف (KFGQPC)',
                narration='رواية حفص عن عاصم',
                version='v18',
                source_url='https://github.com/thetruetruth/quran-data-kfgqpc/tree/main/hafs',
                license_info='King Fahd Glorious Quran Printing Complex (KFGQPC) official Hafs Uthmani script & dataset (public religious distribution with attribution).',
                font_name='KFGQPC Uthmanic Script Hafs v18',
                is_verified=True,
                notes='Imported verbatim from KFGQPC hafsData_v18.json (full Mushaf = 6,236 Hafs verses; Juz Amma 78-114 = 37 Surahs, 564 verses).',
            )

            total_verses = 0
            for s_no in surah_numbers:
                s_rows = sorted(grouped[s_no], key=lambda x: int(x['aya_no']))
                pages = [int(str(r['page']).split('-')[0]) for r in s_rows]
                first = s_rows[0]
                surah = Surah.objects.create(
                    number=s_no,
                    name_ar=first['sora_name_ar'].strip(),
                    name_en=first['sora_name_en'].strip(),
                    revelation_place='madani' if s_no in MADANI_SURAHS else 'makki',
                    verses_count=len(s_rows),
                    juz_number=30,
                    start_page=min(pages),
                    end_page=max(pages),
                    source=source,
                )

                Verse.objects.bulk_create([
                    Verse(
                        surah=surah,
                        number=int(r['aya_no']),
                        global_id=int(r['id']),
                        text_uthmani=r['aya_text'],  # Verbatim, untouched!
                        page=str(r['page']),
                        page_num=int(str(r['page']).split('-')[0]),
                        line_start=int(r.get('line_start') or 1),
                        line_end=int(r.get('line_end') or 1),
                        juz=int(r.get('jozz') or 30),
                    )
                    for r in s_rows
                ])
                total_verses += len(s_rows)

            for code, title_ar, desc_ar in DEFAULT_CHALLENGES:
                ChallengeConfig.objects.get_or_create(
                    code=code,
                    defaults={
                        'title_ar': title_ar,
                        'description_ar': desc_ar,
                        'is_enabled': True,
                        'questions_per_session': 5,
                    },
                )

        self.stdout.write(self.style.SUCCESS(
            f'Successfully imported & verified 37 Surahs and {total_verses} Hafs verses (Juz Amma).'
        ))
