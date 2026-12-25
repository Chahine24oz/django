"""
Dynamic Local Quran Audio Catalog for رِفْقَةُ القُرْآن.

Automatically discovers reciter folders and MP3 files inside:
    <MEDIA_ROOT>/quran_audio/<reciter_slug>/
        - <SSS>.mp3       (full Surah recitation, e.g. 114.mp3)
        - <SSSVVV>.mp3    (verse-by-verse recitation, e.g. 114001.mp3)

Never shows fake audio controls: only returns reciters and tracks that
genuinely exist on disk.
"""
import re
from pathlib import Path
from typing import Dict, List, Set

from django.conf import settings


RECITER_NAMES_AR = {
    'abd-elbassit': 'الشيخ عبد الباسط عبد الصمد',
    'abdelbasset': 'الشيخ عبد الباسط عبد الصمد',
    'abdulbasit': 'الشيخ عبد الباسط عبد الصمد',
    'saad-elghamedi': 'الشيخ سعد الغامدي',
    'saad-elghamdi': 'الشيخ سعد الغامدي',
    'ghamdi': 'الشيخ سعد الغامدي',
    'husary': 'الشيخ محمود خليل الحصري',
    'al-husary': 'الشيخ محمود خليل الحصري',
    'minshawi': 'الشيخ محمد صديق المنشاوي',
    'afasy': 'الشيخ مشاري راشد العفاسي',
    'alafasy': 'الشيخ مشاري راشد العفاسي',
    'sudais': 'الشيخ عبد الرحمن السديس',
    'shuraim': 'الشيخ سعود الشريم',
    'dosari': 'الشيخ ياسر الدوسري',
    'maher': 'الشيخ ماهر المعيقلي',
    'ajmi': 'الشيخ أحمد العجمي',
    'hudhaify': 'الشيخ علي الحذيفي',
}

SURAH_FILE_RE = re.compile(r'^(\d{3})\.mp3$', re.IGNORECASE)
VERSE_FILE_RE = re.compile(r'^(\d{3})(\d{3})\.mp3$', re.IGNORECASE)


def _audio_root() -> Path:
    return Path(settings.MEDIA_ROOT) / 'quran_audio'


def _media_prefix() -> str:
    return '/' + str(settings.MEDIA_URL).lstrip('/') + 'quran_audio/'


def _static_prefix() -> str:
    return '/' + str(settings.STATIC_URL).lstrip('/') + 'quran/audio/'


def _audio_sources() -> List[tuple]:
    return [
        (_audio_root(), _media_prefix()),
        (Path(settings.BASE_DIR) / 'quran' / 'static' / 'quran' / 'audio', _static_prefix()),
    ]


def _display_name(slug: str) -> str:
    key = slug.strip().lower()
    if key in RECITER_NAMES_AR:
        return RECITER_NAMES_AR[key]
    return slug.replace('-', ' ').replace('_', ' ').title()


def get_surah_audio_catalog(surah_number: int) -> Dict:
    """Return available local reciters & MP3 URLs for a specific Surah."""
    surah_code = f'{int(surah_number):03d}'
    by_slug: Dict[str, Dict] = {}

    for root, prefix in _audio_sources():
        if not root.exists() or not root.is_dir():
            continue

        for rec_dir in sorted(root.iterdir(), key=lambda p: p.name.lower()):
            if not rec_dir.is_dir():
                continue
            slug = rec_dir.name
            entry = by_slug.setdefault(slug, {'full_url': None, 'verses': {}})

            for f in rec_dir.iterdir():
                if not f.is_file() or f.suffix.lower() != '.mp3':
                    continue
                m_surah = SURAH_FILE_RE.match(f.name)
                if m_surah and m_surah.group(1) == surah_code:
                    if not entry['full_url']:
                        entry['full_url'] = f'{prefix}{slug}/{f.name}'
                    continue
                m_verse = VERSE_FILE_RE.match(f.name)
                if m_verse and m_verse.group(1) == surah_code:
                    v_key = str(int(m_verse.group(2)))
                    entry['verses'].setdefault(v_key, f'{prefix}{slug}/{f.name}')

    reciters: List[Dict] = []
    for slug in sorted(by_slug.keys(), key=str.lower):
        entry = by_slug[slug]
        full_url = entry['full_url']
        verses_map = entry['verses']
        if full_url or verses_map:
            reciters.append({
                'slug': slug,
                'name_ar': _display_name(slug),
                'full_url': full_url,
                'verses': verses_map,
                'has_full': bool(full_url),
                'has_verses': bool(verses_map),
            })

    return {
        'surah_number': int(surah_number),
        'has_audio': bool(reciters),
        'reciters': reciters,
    }


def get_surahs_with_audio() -> Set[int]:
    """Return set of Surah numbers (78..114) that have at least one MP3 file."""
    found: Set[int] = set()
    for root, _ in _audio_sources():
        if not root.exists() or not root.is_dir():
            continue

        for rec_dir in root.iterdir():
            if not rec_dir.is_dir():
                continue
            for f in rec_dir.iterdir():
                if not f.is_file() or f.suffix.lower() != '.mp3':
                    continue
                m1 = SURAH_FILE_RE.match(f.name)
                if m1:
                    found.add(int(m1.group(1)))
                    continue
                m2 = VERSE_FILE_RE.match(f.name)
                if m2:
                    found.add(int(m2.group(1)))
    return found
