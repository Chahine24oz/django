"""
Verified-Text Interactive Quran Challenges Engine (رِفْقَةُ القُرْآن).

CRITICAL INTEGRITY RULE:
Every single verse, word, and option is taken verbatim from the verified
KFGQPC Warsh 'an Nafi (v10) database records. No Quranic wording is ever
invented, generated, or altered.
"""
import random
from typing import Dict, List, Optional

from .models import Verse


CHALLENGE_TYPES = {
    'missing_word': {
        'title_ar': 'أكمل الكلمة الناقصة',
        'subtitle_ar': 'اختر الكلمة القرآنية الصحيحة لإتمام الآية الكريمة',
        'icon': 'fa-puzzle-piece',
    },
    'arrange_words': {
        'title_ar': 'رتّب كلمات الآية',
        'subtitle_ar': 'أعد ترتيب كلمات الآية الكريمة بترتيبها الصحيح',
        'icon': 'fa-sort-amount-up',
    },
    'continuation': {
        'title_ar': 'أكمل الآية الكريمة',
        'subtitle_ar': 'اختر التكملة الصحيحة لبداية الآية المعروضة',
        'icon': 'fa-align-right',
    },
    'spot_error': {
        'title_ar': 'اكتشف الكلمة الدخيلة',
        'subtitle_ar': 'تظهر كلمة واحدة من سورة أخرى بجانب كلمات الآية — حدّدها لتمييزها',
        'icon': 'fa-search',
    },
    'next_verse': {
        'title_ar': 'ما هي الآية التالية؟',
        'subtitle_ar': 'اقرأ الآية ثم اختر الآية التي تليها مباشرة في السورة',
        'icon': 'fa-forward',
    },
    'verse_opening': {
        'title_ar': 'تذكّر بداية الآية',
        'subtitle_ar': 'اختر البداية الصحيحة للآية الكريمة المعروضة',
        'icon': 'fa-feather-alt',
    },
}


def _pool_verses(surah_number: Optional[int] = None) -> List[Verse]:
    qs = Verse.objects.select_related('surah').order_by('surah__number', 'number')
    if surah_number:
        scoped = list(qs.filter(surah__number=surah_number))
        if len(scoped) >= 3:
            return scoped
    return list(qs)


def _all_words_pool(all_verses: List[Verse], exclude_set: set) -> List[str]:
    pool = []
    for v in all_verses:
        for w in v.clean_words():
            if len(w) >= 2 and w not in exclude_set:
                pool.append(w)
    return pool


def _gen_missing_word(verses: List[Verse], all_verses: List[Verse], count: int) -> List[Dict]:
    candidates = [v for v in verses if len(v.clean_words()) >= 3]
    random.shuffle(candidates)
    questions = []
    for v in candidates[:count]:
        words = v.clean_words()
        hide_idx = random.randint(0, len(words) - 1)
        correct = words[hide_idx]
        distractor_pool = _all_words_pool(all_verses, set(words))
        distractors = random.sample(distractor_pool, min(3, len(distractor_pool)))
        options = [correct] + distractors
        random.shuffle(options)
        display_words = [w if i != hide_idx else '_____' for i, w in enumerate(words)]
        questions.append({
            'type': 'missing_word',
            'verse_id': v.id,
            'surah_name': v.surah.name_ar,
            'surah_number': v.surah.number,
            'verse_number': v.number,
            'prompt_label': 'اختر الكلمة الصحيحة لإتمام الآية:',
            'display_words': display_words,
            'blank_index': hide_idx,
            'options': options,
            'answer': correct,
            'full_verse': v.text_uthmani,
        })
    return questions


def _gen_arrange_words(verses: List[Verse], _all_verses: List[Verse], count: int) -> List[Dict]:
    candidates = [v for v in verses if 3 <= len(v.clean_words()) <= 8]
    if len(candidates) < count:
        candidates = [v for v in verses if 2 <= len(v.clean_words()) <= 10]
    random.shuffle(candidates)
    questions = []
    for v in candidates[:count]:
        words = v.clean_words()
        shuffled = list(words)
        # Ensure shuffled order differs from original when possible
        for _ in range(8):
            random.shuffle(shuffled)
            if shuffled != words:
                break
        questions.append({
            'type': 'arrange_words',
            'verse_id': v.id,
            'surah_name': v.surah.name_ar,
            'surah_number': v.surah.number,
            'verse_number': v.number,
            'prompt_label': 'اضغط على الكلمات بالترتيب الصحيح لتكوين الآية:',
            'shuffled_words': shuffled,
            'correct_order': words,
            'full_verse': v.text_uthmani,
        })
    return questions


def _gen_continuation(verses: List[Verse], all_verses: List[Verse], count: int) -> List[Dict]:
    candidates = [v for v in verses if len(v.clean_words()) >= 4]
    random.shuffle(candidates)
    questions = []
    other_endings_source = [v for v in all_verses if len(v.clean_words()) >= 4]
    for v in candidates[:count]:
        words = v.clean_words()
        split = max(2, len(words) // 2)
        first_half = ' '.join(words[:split])
        second_half = ' '.join(words[split:])
        distractors = []
        sample_others = random.sample(other_endings_source, min(20, len(other_endings_source)))
        for ov in sample_others:
            if ov.id == v.id:
                continue
            ow = ov.clean_words()
            osplit = max(2, len(ow) // 2)
            cand = ' '.join(ow[osplit:])
            if cand and cand != second_half and cand not in distractors:
                distractors.append(cand)
            if len(distractors) == 3:
                break
        options = [second_half] + distractors
        random.shuffle(options)
        questions.append({
            'type': 'continuation',
            'verse_id': v.id,
            'surah_name': v.surah.name_ar,
            'surah_number': v.surah.number,
            'verse_number': v.number,
            'prompt_label': 'اختر التكملة الصحيحة لهذه الآية:',
            'stem': first_half + ' ...',
            'options': options,
            'answer': second_half,
            'full_verse': v.text_uthmani,
        })
    return questions


def _gen_spot_error(verses: List[Verse], all_verses: List[Verse], count: int) -> List[Dict]:
    """
    Shows the authentic words of a verse alongside ONE clearly-sourced
    intruding word from a different Surah so the user identifies the word
    that does NOT belong to the verse. Always reveals the exact authentic
    verse verbatim in feedback.
    """
    candidates = [v for v in verses if 3 <= len(v.clean_words()) <= 9]
    random.shuffle(candidates)
    questions = []
    for v in candidates[:count]:
        words = v.clean_words()
        other_surah_verses = [ov for ov in all_verses if ov.surah_id != v.surah_id]
        other_pool = _all_words_pool(other_surah_verses, set(words))
        if not other_pool:
            continue
        intruder = random.choice(other_pool)
        # Insert the intruder as an extra card alongside the verse words (never altering the verse itself)
        insert_pos = random.randint(0, len(words))
        cards = list(words)
        cards.insert(insert_pos, intruder)
        questions.append({
            'type': 'spot_error',
            'verse_id': v.id,
            'surah_name': v.surah.name_ar,
            'surah_number': v.surah.number,
            'verse_number': v.number,
            'prompt_label': 'إحدى هذه البطاقات كلمة من سورة أخرى لا تنتمي إلى هذه الآية — حدّدها:',
            'cards': cards,
            'intruder_index': insert_pos,
            'answer': intruder,
            'full_verse': v.text_uthmani,
        })
    return questions


def _gen_next_verse(verses: List[Verse], all_verses: List[Verse], count: int) -> List[Dict]:
    by_key = {(v.surah_id, v.number): v for v in all_verses}
    pairs = []
    for v in verses:
        nxt = by_key.get((v.surah_id, v.number + 1))
        if nxt:
            pairs.append((v, nxt))
    random.shuffle(pairs)
    questions = []
    for cur, nxt in pairs[:count]:
        same_surah_others = [
            ov for ov in all_verses
            if ov.surah_id == cur.surah_id and ov.id not in (cur.id, nxt.id)
        ]
        other_pool = same_surah_others if len(same_surah_others) >= 3 else [
            ov for ov in all_verses if ov.id not in (cur.id, nxt.id)
        ]
        distractors = [ov.text_uthmani for ov in random.sample(other_pool, min(3, len(other_pool)))]
        options = [nxt.text_uthmani] + distractors
        random.shuffle(options)
        questions.append({
            'type': 'next_verse',
            'verse_id': cur.id,
            'surah_name': cur.surah.name_ar,
            'surah_number': cur.surah.number,
            'verse_number': cur.number,
            'prompt_label': 'اقرأ الآية ثم اختر الآية التي تليها مباشرة:',
            'stem': cur.text_uthmani,
            'options': options,
            'answer': nxt.text_uthmani,
            'full_verse': f"{cur.text_uthmani}  {nxt.text_uthmani}",
        })
    return questions


def _gen_verse_opening(verses: List[Verse], all_verses: List[Verse], count: int) -> List[Dict]:
    candidates = [v for v in verses if len(v.clean_words()) >= 4]
    random.shuffle(candidates)
    questions = []
    other_openings_src = [v for v in all_verses if len(v.clean_words()) >= 3]
    for v in candidates[:count]:
        words = v.clean_words()
        opening_len = 2 if len(words) >= 5 else 1
        opening = ' '.join(words[:opening_len])
        remainder = ' '.join(words[opening_len:])
        distractors = []
        for ov in random.sample(other_openings_src, min(25, len(other_openings_src))):
            if ov.id == v.id:
                continue
            ow = ov.clean_words()
            cand = ' '.join(ow[:opening_len])
            if cand and cand != opening and cand not in distractors:
                distractors.append(cand)
            if len(distractors) == 3:
                break
        options = [opening] + distractors
        random.shuffle(options)
        questions.append({
            'type': 'verse_opening',
            'verse_id': v.id,
            'surah_name': v.surah.name_ar,
            'surah_number': v.surah.number,
            'verse_number': v.number,
            'prompt_label': 'اختر بداية هذه الآية الكريمة:',
            'stem': '... ' + remainder,
            'options': options,
            'answer': opening,
            'full_verse': v.text_uthmani,
        })
    return questions


GENERATORS = {
    'missing_word': _gen_missing_word,
    'arrange_words': _gen_arrange_words,
    'continuation': _gen_continuation,
    'spot_error': _gen_spot_error,
    'next_verse': _gen_next_verse,
    'verse_opening': _gen_verse_opening,
}


def generate_challenge_session(
    challenge_type: str,
    surah_number: Optional[int] = None,
    count: int = 5,
) -> List[Dict]:
    """Generate a verified-text challenge session of `count` questions."""
    gen = GENERATORS.get(challenge_type, _gen_missing_word)
    all_verses = list(Verse.objects.select_related('surah').order_by('surah__number', 'number'))
    if not all_verses:
        return []
    scoped = _pool_verses(surah_number) if surah_number else all_verses
    return gen(scoped, all_verses, max(1, min(count, 10)))
