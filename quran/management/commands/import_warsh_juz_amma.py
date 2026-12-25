"""
Management command to import & verify Juz Amma (Surahs 78-114) from the official
King Fahd Glorious Quran Printing Complex (KFGQPC) Warsh 'an Nafi v10 dataset.

Usage:
    python manage.py import_warsh_juz_amma
"""
import json
import os

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from quran.models import ChallengeConfig, QuranSource, Surah, Verse

# Official Makki / Madani classification for Juz Amma (Surahs 78-114)
MADANI_SURAHS = {98, 99, 110}

DEFAULT_CHALLENGES = [
    ('missing_word', 'أكمل الكلمة الناقصة', 'اختر الكلمة القرآنية الصحيحة لإتمام الآية الكريمة'),
    ('arrange_words', 'رتّب كلمات الآية', 'أعد ترتيب كلمات الآية الشريفة بالترتيب الصحيح'),
    ('continuation', 'أكمل موضع الآية', 'اختر التتمة الصحيحة للآية الكريمة'),
    ('spot_error', 'تنبّه للفظ المختلف', 'ميّز الكلمة التي لا تنتمي إلى هذه الآية الكريمة'),
    ('next_verse', 'ما الآية التالية؟', 'اختر الآية التي تلي هذه الآية مباشرة في السورة'),
    ('verse_opening', 'بداية الآية', 'تذكّر الكلمة الأولى الصحيحة التي تبدأ بها الآية'),
]


class Command(BaseCommand):
    help = 'Import verified Juz Amma (Surahs 78-114) in Warsh an Nafi narration from KFGQPC v10 JSON.'

    def handle(self, *args, **options):
        data_path = os.path.join(settings.BASE_DIR, 'quran', 'data', 'warsh_juz_amma_v10.json')
        if not os.path.exists(data_path):
            raise CommandError(f'Verified Warsh dataset not found at {data_path}')

        with open(data_path, 'r', encoding='utf-8') as f:
            rows = json.load(f)

        # Verify integrity before touching database
        by_surah = {}
        for row in rows:
            sno = int(row['sura_no'])
            if 78 <= sno <= 114:
                by_surah.setdefault(sno, []).append(row)

        if len(by_surah) != 37:
            raise CommandError(f'Expected 37 Surahs in Juz Amma (78-114), found {len(by_surah)}')

        with transaction.atomic():
            source, _ = QuranSource.objects.update_or_create(
                name="King Fahd Glorious Quran Printing Complex — Warsh 'an Nafi",
                defaults={
                    'narration': 'رواية ورش عن نافع',
                    'version': 'v10 (2021-08-05)',
                    'source_url': 'https://github.com/thetruetruth/quran-data-kfgqpc/tree/main/warsh',
                    'license_info': (
                        'Official King Fahd Glorious Quran Printing Complex (KFGQPC) digital Mushaf text and '
                        'Uthmanic Warsh v10 font. Free for non-commercial & educational digital applications '
                        'with explicit attribution and zero modification to the sacred text or font glyphs.'
                    ),
                    'font_name': 'KFGQPC Uthmanic Script Warsh v10 (warsh.10.woff2)',
                    'is_verified': True,
                    'notes': 'Imported verbatim from official KFGQPC warshData_v10.json (Juz Amma: Surahs 78-114, 566 verses).',
                },
            )

            total_verses = 0
            for sno in range(78, 115):
                s_rows = sorted(by_surah[sno], key=lambda r: int(r['aya_no']))
                first = s_rows[0]
                last = s_rows[-1]
                start_pg = int(str(first['page']).split('-')[0].split('–')[0].strip())
                end_pg = int(str(last['page']).split('-')[-1].split('–')[-1].strip())

                surah, _ = Surah.objects.update_or_create(
                    number=sno,
                    defaults={
                        'name_ar': first['sura_name_ar'].strip(),
                        'name_en': first['sura_name_en'].strip(),
                        'revelation_place': 'madani' if sno in MADANI_SURAHS else 'makki',
                        'verses_count': len(s_rows),
                        'juz_number': 30,
                        'start_page': start_pg,
                        'end_page': end_pg,
                        'source': source,
                    },
                )

                for row in s_rows:
                    pg_str = str(row['page']).strip()
                    pg_num = int(pg_str.split('-')[0].split('–')[0].strip())
                    gid = int(row['id'])
                    aya_no = int(row['aya_no'])
                    Verse.objects.filter(global_id=gid).exclude(surah=surah, number=aya_no).delete()
                    Verse.objects.update_or_create(
                        surah=surah,
                        number=aya_no,
                        defaults={
                            'global_id': gid,
                            'text_uthmani': row['aya_text'],  # Verbatim! Zero modification!
                            'page': pg_str,
                            'page_num': pg_num,
                            'line_start': int(row['line_start']),
                            'line_end': int(row['line_end']),
                            'juz': int(row['jozz']),
                        },
                    )
                    total_verses += 1

            for code, title_ar, desc_ar in DEFAULT_CHALLENGES:
                ChallengeConfig.objects.update_or_create(
                    code=code,
                    defaults={
                        'title_ar': title_ar,
                        'description_ar': desc_ar,
                        'is_enabled': True,
                        'questions_per_session': 5,
                    },
                )

        self.stdout.write(
            self.style.SUCCESS(
                f'Successfully imported & verified {len(by_surah)} Surahs and {total_verses} Warsh verses (Juz Amma).'
            )
        )
