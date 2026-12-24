"""
Import authoritative Surah info, 3 verified Tafsirs (Al-Muyassar, Al-Sa'di, Ibn Kathir),
and difficult vocabulary glossary (شرح المفردات) for Surah An-Nas (114).
"""
import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from quran.models import Surah, SurahInfo, Verse, VerseTafsir, VerseVocabulary


TAFSIR_114_FILE = Path(__file__).resolve().parents[2] / 'data' / 'tafsir_114_raw.json'

TAFSIR_META = {
    'muyassar': (
        'التفسير الميسّر',
        'نخبة من العلماء — مجمع الملك فهد لطباعة المصحف الشريف',
    ),
    'saadi': (
        'تفسير السعدي',
        'الشيخ عبد الرحمن بن ناصر السعدي (تيسير الكريم الرحمن)',
    ),
    'ibn_kathir': (
        'تفسير ابن كثير',
        'الإمام إسماعيل بن عمر بن كثير الدمشقي',
    ),
}

# Authentic Arabic vocabulary meanings (معاني الكلمات وغريب القرآن) for Surah An-Nas (114)
VOCAB_114 = {
    1: [
        ('أَعُوذُ', 'أعتصمُ وألتجئُ وأتحصّنُ بالله تعالى.'),
        ('رَبِّ النَّاسِ', 'خالقهم ومالك أمرهم ومربّيهم ومدبّر شؤونهم بنعمه.'),
    ],
    2: [
        ('مَلِكِ النَّاسِ', 'المتصرف في شؤون الخلق جميعاً، صاحب الملك التام والسلطان المطلق.'),
    ],
    3: [
        ('إِلَٰهِ النَّاسِ', 'معبودهم الحق الذي لا يستحق العبادة والتوكل سواه.'),
    ],
    4: [
        ('الْوَسْوَاسِ', 'الشيطان الذي يُلقي الشرّ والشكّ والخواطر الفاسدة في النفس بخفاء.'),
        ('الْخَنَّاسِ', 'الذي يتأخّر وينقبض ويختفي عندما يذكر العبدُ ربَّه، ويعود إذا غفل.'),
    ],
    5: [
        ('يُوَسْوِسُ', 'يُلقي حديث السوء والشكّ والغفلة في القلوب بصوت خفيّ متكرر.'),
        ('صُدُورِ النَّاسِ', 'قلوبهم وبواطنهم التي هي محلّ الإيمان والنية.'),
    ],
    6: [
        ('الْجِنَّةِ', 'الجنّ؛ وهم عالم غيبيّ خُلق من نار، ومنهم شياطين توسوس للبشر.'),
        ('وَالنَّاسِ', 'شياطين الإنس الذين يزيّنون السوء ويضلّون غيرهم بالقول والعمل.'),
    ],
}


class Command(BaseCommand):
    help = 'Import Surah An-Nas (114) overview, 3 verified Tafsirs, and vocabulary.'

    def handle(self, *args, **options):
        if not TAFSIR_114_FILE.exists():
            raise CommandError(f'Tafsir data file not found: {TAFSIR_114_FILE}')

        surah = Surah.objects.filter(number=114).first()
        if not surah:
            raise CommandError('Surah 114 (An-Nas) not found in DB. Run import_hafs_juz_amma first.')

        raw = json.loads(TAFSIR_114_FILE.read_text(encoding='utf-8'))
        verses_by_num = {v.number: v for v in Verse.objects.filter(surah=surah)}

        with transaction.atomic():
            SurahInfo.objects.update_or_create(
                surah=surah,
                defaults={
                    'revelation_order': 21,
                    'words_count': 20,
                    'letters_count': 80,
                    'summary_ar': (
                        'سورة الناس هي السورة الأخيرة في ترتيب المصحف الشريف (رقم 114)، وتُعدّ مع سورة الفلق «المعوّذتين». '
                        'تعلّم المسلم كيف يلجأ إلى الله وحده بربوبيته وملكه وألوهيته للاستعاذة من أخطر شرٍّ خفيّ وهو وسوسة الشياطين من الجنّ والإنس.'
                    ),
                    'virtues_ar': (
                        'ثبت في صحيح مسلم عن عقبة بن عامر رضي الله عنه أن النبي ﷺ قال: '
                        '«أَلَمْ تَرَ آيَاتٍ أُنْزِلَتِ اللَّيْلَةَ لَمْ يُرَ مِثْلُهُنَّ قَطُّ: قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ، وَقُلْ أَعُوذُ بِرَبِّ النَّاسِ». '
                        'وكان النبي ﷺ يقرؤهما مع الإخلاص في أذكار الصباح والمساء وعند النوم وبعد الصلوات.'
                    ),
                    'revelation_context_ar': (
                        'تُختم بها آيات المصحف كما افتُتح بسورة الفاتحة؛ ففي الفاتحة استعانة بالله على الهداية، '
                        'وفي الناس استعاذة بالله من كل ما يصدّ عن الهداية من وساوس الجنّ والإنس.'
                    ),
                    'themes_ar': (
                        '• التوسّل إلى الله بصفاته الثلاث: الربّ، الملك، الإله.\n'
                        '• التحذير من شرّ الوسواس الخنّاس الذي يتربص بالقلب عند الغفلة وينسحب عند الذكر.\n'
                        '• بيان أن الوسوسة تأتي من شياطين الجنّ وشياطين الإنس على حدّ سواء.'
                    ),
                },
            )

            tafsir_count = 0
            for slug, (name_ar, author_ar) in TAFSIR_META.items():
                for row in raw.get(slug, []):
                    v_num = int(row.get('ayah', 0))
                    verse = verses_by_num.get(v_num)
                    if not verse:
                        continue
                    VerseTafsir.objects.update_or_create(
                        verse=verse,
                        source_slug=slug,
                        defaults={
                            'source_name_ar': name_ar,
                            'author_ar': author_ar,
                            'text_ar': (row.get('text') or '').strip(),
                        },
                    )
                    tafsir_count += 1

            VerseVocabulary.objects.filter(verse__surah=surah).delete()
            vocab_count = 0
            for v_num, items in VOCAB_114.items():
                verse = verses_by_num.get(v_num)
                if not verse:
                    continue
                for idx, (word_ar, meaning_ar) in enumerate(items, start=1):
                    VerseVocabulary.objects.create(
                        verse=verse,
                        word_ar=word_ar,
                        meaning_ar=meaning_ar,
                        order=idx,
                    )
                    vocab_count += 1

        self.stdout.write(self.style.SUCCESS(
            f'Imported Surah 114 study data: SurahInfo + {tafsir_count} Tafsirs (3 sources) + {vocab_count} vocabulary entries.'
        ))
