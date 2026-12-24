/**
 * CoffeDZ Visual Word & Brain Arena — Richly Illustrated & Crystal-Clear Puzzles
 * 1. Picture Word (Wordle Pro with bespoke SVG illustrations & riddle clues)
 * 2. Crossword Island (True intersecting crossword grid + scenic board + swipe wheel)
 * 3. Visual Links 4x4 (Illustrated icon cards + smart "One Away" feedback)
 * 4. Visual Vault & Logic Lab (Interactive Balance Scale, Brass Combination Lock, 3x3 Visual Matrix)
 */
(function () {
    'use strict';

    const app = document.getElementById('pzApp');
    if (!app) return;

    let uiLang = (app.dataset.lang || 'ar').slice(0, 2);
    if (!['ar', 'fr', 'en'].includes(uiLang)) uiLang = 'en';

    const dictSelect = document.getElementById('pzDictLang');
    let puzzleLang = dictSelect ? dictSelect.value : uiLang;

    let totalXP = Number(localStorage.getItem('cdz_pz_xp') || '0');
    let streak = Number(localStorage.getItem('cdz_pz_streak') || '0');
    let muted = false;
    let audioCtx = null;

    function playSfx(type) {
        if (muted) return;
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const now = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.connect(g); g.connect(audioCtx.destination);
            if (type === 'tap') {
                osc.type = 'sine'; osc.frequency.setValueAtTime(540, now);
                g.gain.setValueAtTime(0.05, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
                osc.start(now); osc.stop(now + 0.06);
            } else if (type === 'good') {
                osc.type = 'triangle'; osc.frequency.setValueAtTime(587, now); osc.frequency.setValueAtTime(880, now + 0.08);
                g.gain.setValueAtTime(0.1, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
                osc.start(now); osc.stop(now + 0.22);
            } else if (type === 'bad') {
                osc.type = 'sawtooth'; osc.frequency.setValueAtTime(190, now); osc.frequency.linearRampToValueAtTime(130, now + 0.16);
                g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                osc.start(now); osc.stop(now + 0.18);
            } else if (type === 'win') {
                [523, 659, 784, 1046].forEach((f, i) => {
                    const o = audioCtx.createOscillator(); const gg = audioCtx.createGain();
                    o.type = 'triangle'; o.frequency.setValueAtTime(f, now + i * 0.08);
                    gg.gain.setValueAtTime(0.1, now + i * 0.08); gg.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);
                    o.connect(gg); gg.connect(audioCtx.destination);
                    o.start(now + i * 0.08); o.stop(now + i * 0.08 + 0.26);
                });
            }
        } catch (_) {}
    }

    // Celebratory Confetti Burst
    const confettiParticles = [];
    let confettiAnim = null;
    function launchConfetti() {
        const canvas = document.getElementById('pzConfettiCanvas');
        if (!canvas) return;
        const rect = canvas.parentElement.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
        const ctx = canvas.getContext('2d');
        const colors = ['#fde047', '#4ade80', '#38bdf8', '#f472b6', '#fb923c'];
        for (let i = 0; i < 65; i++) {
            confettiParticles.push({
                x: rect.width * (0.2 + Math.random() * 0.6),
                y: rect.height * 0.35,
                vx: (Math.random() - 0.5) * 9,
                vy: -Math.random() * 9 - 2,
                size: 5 + Math.random() * 5,
                color: colors[i % colors.length],
                life: 1.0,
            });
        }
        if (confettiAnim) return;
        function tick() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            for (let i = confettiParticles.length - 1; i >= 0; i--) {
                const p = confettiParticles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.28;
                p.life -= 0.016;
                ctx.globalAlpha = Math.max(0, p.life);
                ctx.fillStyle = p.color;
                ctx.fillRect(p.x, p.y, p.size, p.size * 0.7);
                if (p.life <= 0) confettiParticles.splice(i, 1);
            }
            ctx.globalAlpha = 1;
            if (confettiParticles.length > 0) confettiAnim = requestAnimationFrame(tick);
            else { confettiAnim = null; ctx.clearRect(0, 0, canvas.width, canvas.height); }
        }
        confettiAnim = requestAnimationFrame(tick);
    }

    function addXP(pts, bumpStreak = false) {
        totalXP += pts;
        if (bumpStreak) streak += 1;
        localStorage.setItem('cdz_pz_xp', String(totalXP));
        localStorage.setItem('cdz_pz_streak', String(streak));
        syncHUD();
    }
    function resetStreak() {
        streak = 0;
        localStorage.setItem('cdz_pz_streak', '0');
        syncHUD();
    }
    function syncHUD() {
        const xpEl = document.getElementById('pzTotalScore');
        const stEl = document.getElementById('pzStreak');
        if (xpEl) xpEl.textContent = totalXP.toLocaleString('en-US');
        if (stEl) stEl.textContent = streak;
    }

    let toastTimer = null;
    function toast(msg) {
        const el = document.getElementById('pzToast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
    }

    const I18N = {
        ar: {
            hint: 'تلميح', newPuzzle: 'كلمة جديدة', nextLevel: 'المرحلة التالية', nextPuzzle: 'اللغز التالي',
            submit: 'تحقق', checkGroup: 'تحقق من المجموعة',
            wdTitle: 'خمّن الكلمة المصوّرة (5 حروف)',
            wdHow: '👀 انظر للصورة واللغز ثم اكتب الكلمة: 🟩 مكان صحيح · 🟨 حرف موجود بمكان آخر',
            need5: 'أكمل 5 حروف أولاً!', winWord: 'ممتاز! الكلمة هي: ', loseWord: 'انتهت المحاولات! الكلمة: ',
            hintRevealed: 'تلميح: الحرف ',
            whTitle: 'جزيرة الكلمات المتقاطعة',
            whHow: '👆 اسحب بين حروف العجلة الذهبية (أو اضغطها) لتملأ المربعات المتقاطعة',
            whLevel: 'المرحلة ', whBonus: 'كلمات إضافية: ', whFound: 'أحسنت! كلمة صحيحة', whBonusFound: 'كلمة إضافية ذكية! +10 XP',
            whDup: 'تم إيجادها مسبقاً!', whBad: 'جرّب ترتيباً آخر للحروف', whDone: 'رائع! أتممت الجزيرة! +50 XP',
            cnTitle: 'روابط الصور والكلمات 4×4',
            cnHow: '🎯 اختر 4 بطاقات تشترك في موضوع واحد ثم اضغط «تحقق من المجموعة»',
            cnMistakes: 'المحاولات المتبقية:',
            cnOneAway: 'قريب جداً! 3 بطاقات صحيحة وواحدة فقط خاطئة!', cnWrong: 'هذه البطاقات لا تشترك في نفس الفئة',
            cnWin: 'عبقري! ربطت جميع الصور والكلمات! +60 XP', cnLose: 'انتهت المحاولات! إليك الحل',
            lgTitle: 'مختبر فك الشفرة والميزان البصري',
            lgHow: '🔍 تأمّل الرسم التفاعلي ثم فك الشفرة أو اختر الحل الصحيح',
            lgProg: 'لغز ', lgCorrect: 'عبقري! إجابة صحيحة +40 XP', lgWrong: 'حاول مجدداً وتأمل الرسم جيداً!',
            enterKey: 'إدخال', openVault: 'افتح الخزنة 🔐',
        },
        fr: {
            hint: 'Indice', newPuzzle: 'Nouveau mot', nextLevel: 'Niveau suivant', nextPuzzle: 'Énigme suivante',
            submit: 'Valider', checkGroup: 'Vérifier le groupe',
            wdTitle: 'Mot Illustré (5 lettres)',
            wdHow: '👀 Observez l’illustration et l’indice : 🟩 Bien placé · 🟨 Mal placé',
            need5: 'Entrez 5 lettres !', winWord: 'Bravo ! Le mot était : ', loseWord: 'Perdu ! C’était : ',
            hintRevealed: 'Lettre révélée : ',
            whTitle: 'Île des Mots Croisés',
            whHow: '👆 Reliez les lettres de la roue pour remplir la grille croisée',
            whLevel: 'Niveau ', whBonus: 'Bonus : ', whFound: 'Mot trouvé !', whBonusFound: 'Mot bonus ! +10 XP',
            whDup: 'Déjà trouvé !', whBad: 'Essayez une autre combinaison', whDone: 'Superbe ! Grille complète ! +50 XP',
            cnTitle: 'Connexions Visuelles 4×4',
            cnHow: '🎯 Sélectionnez 4 cartes ayant un point commun puis validez',
            cnMistakes: 'Essais restants :',
            cnOneAway: 'Presque ! 3 cartes sur 4 sont bonnes !', cnWrong: 'Ces cartes ne forment pas un groupe',
            cnWin: 'Génial ! Tous les liens trouvés ! +60 XP', cnLose: 'Plus d’essais ! Voici la solution',
            lgTitle: 'Coffre-Fort & Labo Visuel',
            lgHow: '🔍 Analysez le schéma visuel et débloquez l’énigme',
            lgProg: 'Énigme ', lgCorrect: 'Bravo ! +40 XP', lgWrong: 'Pas tout à fait, observez le dessin !',
            enterKey: 'OK', openVault: 'Ouvrir le coffre 🔐',
        },
        en: {
            hint: 'Hint', newPuzzle: 'New Word', nextLevel: 'Next Level', nextPuzzle: 'Next Puzzle',
            submit: 'Submit', checkGroup: 'Check Group',
            wdTitle: 'Picture Word Challenge (5 Letters)',
            wdHow: '👀 Use the illustration & clue: 🟩 Exact spot · 🟨 Wrong spot',
            need5: 'Enter 5 letters first!', winWord: 'Brilliant! Word: ', loseWord: 'Out of tries! Word: ',
            hintRevealed: 'Hint letter: ',
            whTitle: 'Crossword Island',
            whHow: '👆 Swipe or tap letters on the golden wheel to fill the crossword grid',
            whLevel: 'Level ', whBonus: 'Bonus: ', whFound: 'Word found!', whBonusFound: 'Bonus word! +10 XP',
            whDup: 'Already found!', whBad: 'Try another letter order', whDone: 'Island Cleared! +50 XP',
            cnTitle: 'Visual Links 4×4',
            cnHow: '🎯 Pick 4 cards that share a hidden theme, then tap Check Group',
            cnMistakes: 'Mistakes left:',
            cnOneAway: 'So close! 3 out of 4 match!', cnWrong: 'Not a matching group!',
            cnWin: 'Genius! All 4 groups solved! +60 XP', cnLose: 'Out of tries! Here are the answers',
            lgTitle: 'Visual Vault & Logic Lab',
            lgHow: '🔍 Inspect the interactive illustration to crack the puzzle',
            lgProg: 'Puzzle ', lgCorrect: 'Spot on! +40 XP', lgWrong: 'Look closer at the illustration!',
            enterKey: 'ENTER', openVault: 'Unlock Vault 🔐',
        },
    };
    const T = () => I18N[puzzleLang] || I18N.en;

    function applyStaticI18n() {
        const t = T();
        document.querySelectorAll('[data-i18n]').forEach((el) => {
            const k = el.dataset.i18n;
            if (t[k]) el.textContent = t[k];
        });
    }

    // Bespoke crisp SVG Artwork Library for Wordle Clues
    const ART_SVGS = {
        book: `<svg viewBox="0 0 120 120"><rect x="16" y="18" width="88" height="84" rx="10" fill="#78350f" stroke="#fbbf24" stroke-width="3"/><rect x="24" y="26" width="72" height="28" rx="4" fill="#0f172a"/><rect x="24" y="62" width="72" height="28" rx="4" fill="#0f172a"/><rect x="28" y="30" width="12" height="22" rx="2" fill="#ef4444"/><rect x="42" y="28" width="10" height="24" rx="2" fill="#38bdf8"/><rect x="54" y="31" width="12" height="21" rx="2" fill="#22c55e"/><rect x="68" y="29" width="12" height="23" rx="2" fill="#eab308"/><rect x="30" y="66" width="14" height="22" rx="2" fill="#a855f7"/><rect x="46" y="64" width="12" height="24" rx="2" fill="#f97316"/><rect x="62" y="67" width="14" height="21" rx="2" fill="#14b8a6"/></svg>`,
        ship: `<svg viewBox="0 0 120 120"><circle cx="90" cy="28" r="14" fill="#fde047"/><path d="M10 86 Q30 78 50 86 T90 86 T115 86 L115 108 L10 108 Z" fill="#0284c7"/><path d="M26 70 L94 70 L82 88 L38 88 Z" fill="#92400e" stroke="#fde68a" stroke-width="2.5"/><rect x="58" y="24" width="5" height="46" fill="#fef3c7"/><path d="M63 26 L94 58 L63 62 Z" fill="#f8fafc"/><path d="M57 32 L34 58 L57 60 Z" fill="#bae6fd"/></svg>`,
        olive: `<svg viewBox="0 0 120 120"><path d="M24 88 Q56 64 94 30" fill="none" stroke="#854d0e" stroke-width="5" stroke-linecap="round"/><ellipse cx="48" cy="54" rx="14" ry="7" transform="rotate(-35 48 54)" fill="#22c55e" stroke="#86efac" stroke-width="1.5"/><ellipse cx="76" cy="52" rx="14" ry="7" transform="rotate(25 76 52)" fill="#16a34a" stroke="#86efac" stroke-width="1.5"/><ellipse cx="64" cy="34" rx="13" ry="6" transform="rotate(-15 64 34)" fill="#4ade80"/><ellipse cx="56" cy="74" rx="11" ry="15" fill="#4d7c0f" stroke="#bef264" stroke-width="2"/><ellipse cx="80" cy="70" rx="10" ry="14" fill="#3f6212" stroke="#bef264" stroke-width="2"/></svg>`,
        lantern: `<svg viewBox="0 0 120 120"><circle cx="60" cy="64" r="38" fill="rgba(251,191,36,0.22)"/><path d="M60 12 L60 24" stroke="#fbbf24" stroke-width="4"/><circle cx="60" cy="24" r="5" fill="none" stroke="#fbbf24" stroke-width="3"/><polygon points="44,34 76,34 84,46 36,46" fill="#d97706" stroke="#fde047" stroke-width="2"/><rect x="40" y="46" width="40" height="44" rx="4" fill="#fef08a" stroke="#d97706" stroke-width="3"/><path d="M60 54 Q68 68 60 78 Q52 68 60 54 Z" fill="#f97316"/><polygon points="36,90 84,90 76,102 44,102" fill="#b45309" stroke="#fde047" stroke-width="2"/></svg>`,
        desert: `<svg viewBox="0 0 120 120"><circle cx="88" cy="30" r="14" fill="#fbbf24"/><path d="M8 90 Q36 56 72 86 T116 78 L116 108 L8 108 Z" fill="#d97706"/><path d="M8 96 Q44 72 84 96 L116 90 L116 108 L8 108 Z" fill="#f59e0b"/><rect x="34" y="54" width="5" height="28" fill="#78350f"/><path d="M36 54 Q24 44 18 52 M36 54 Q48 42 54 50 M36 54 Q30 38 40 36" fill="none" stroke="#16a34a" stroke-width="4" stroke-linecap="round"/></svg>`,
        rocket: `<svg viewBox="0 0 120 120"><circle cx="24" cy="28" r="2" fill="#fff"/><circle cx="94" cy="34" r="2.5" fill="#fde047"/><circle cx="88" cy="84" r="2" fill="#fff"/><path d="M60 16 C76 34 78 62 72 82 L48 82 C42 62 44 34 60 16 Z" fill="#f8fafc" stroke="#38bdf8" stroke-width="3"/><circle cx="60" cy="48" r="9" fill="#0284c7" stroke="#bae6fd" stroke-width="2.5"/><path d="M48 68 L32 84 L46 84 Z" fill="#ef4444"/><path d="M72 68 L88 84 L74 84 Z" fill="#ef4444"/><path d="M52 84 L60 106 L68 84 Z" fill="#f97316"/></svg>`,
        crown: `<svg viewBox="0 0 120 120"><path d="M18 82 L24 38 L44 58 L60 26 L76 58 L96 38 L102 82 Z" fill="#fbbf24" stroke="#fef08a" stroke-width="3" stroke-linejoin="round"/><rect x="18" y="82" width="84" height="14" rx="5" fill="#d97706" stroke="#fef08a" stroke-width="2"/><circle cx="60" cy="24" r="5" fill="#ef4444"/><circle cx="24" cy="36" r="4" fill="#38bdf8"/><circle cx="96" cy="36" r="4" fill="#38bdf8"/><circle cx="60" cy="66" r="6" fill="#22c55e"/></svg>`,
        key: `<svg viewBox="0 0 120 120"><circle cx="38" cy="60" r="20" fill="none" stroke="#fbbf24" stroke-width="8"/><circle cx="38" cy="60" r="9" fill="#0f172a" stroke="#fde047" stroke-width="2"/><rect x="56" y="55" width="48" height="10" rx="4" fill="#fbbf24"/><rect x="82" y="65" width="8" height="14" rx="2" fill="#f59e0b"/><rect x="94" y="65" width="8" height="18" rx="2" fill="#f59e0b"/></svg>`,
        piano: `<svg viewBox="0 0 120 120"><rect x="16" y="28" width="88" height="64" rx="10" fill="#f8fafc" stroke="#38bdf8" stroke-width="3"/><line x1="38" y1="28" x2="38" y2="92" stroke="#94a3b8" stroke-width="2"/><line x1="60" y1="28" x2="60" y2="92" stroke="#94a3b8" stroke-width="2"/><line x1="82" y1="28" x2="82" y2="92" stroke="#94a3b8" stroke-width="2"/><rect x="31" y="28" width="14" height="38" rx="3" fill="#0f172a"/><rect x="53" y="28" width="14" height="38" rx="3" fill="#0f172a"/><rect x="75" y="28" width="14" height="38" rx="3" fill="#0f172a"/></svg>`,
    };

    // =========================================================================
    // 1. ILLUSTRATED SECRET WORD (WORDLE PRO)
    // =========================================================================
    const WORDLE_ITEMS = {
        ar: [
            { word: 'مكتبة', cat: 'مكان ومعرفة', art: 'book', clue: 'مكان مليء بالرفوف والكتب للمطالعة والبحث' },
            { word: 'سفينة', cat: 'مواصلات بحرية', art: 'ship', clue: 'مركب ضخم يبحر فوق أمواج المحيط بالأشرعة' },
            { word: 'زيتون', cat: 'نبات مبارك', art: 'olive', clue: 'شجرة مباركة خضراء نستخرج من ثمارها الزيت' },
            { word: 'فانوس', cat: 'إضاءة تراثية', art: 'lantern', clue: 'مصباح تقليدي يضيء الليالي بضوء دافئ' },
            { word: 'صحراء', cat: 'جغرافيا', art: 'desert', clue: 'أرض واسعة من الرمال الذهبية والواحات' },
            { word: 'مفتاح', cat: 'أداة', art: 'key', clue: 'أداة معدنية صغيرة نفتح بها الأبواب المغلقة' },
            { word: 'مدرسة', cat: 'تعليم', art: 'book', clue: 'مكان يجتمع فيه التلاميذ والأساتذة للتعلم' },
            { word: 'حديقة', cat: 'طبيعة', art: 'olive', clue: 'مساحة خضراء مزينة بالأشجار والورود' },
        ],
        fr: [
            { word: 'LIVRE', cat: 'Culture', art: 'book', clue: 'On tourne ses pages pour lire une histoire' },
            { word: 'PLAGE', cat: 'Nature', art: 'desert', clue: 'Sable chaud au bord de la mer' },
            { word: 'LAMPE', cat: 'Objet', art: 'lantern', clue: 'Elle éclaire la pièce la nuit' },
            { word: 'PIANO', cat: 'Musique', art: 'piano', clue: 'Instrument avec des touches noires et blanches' },
            { word: 'PORTE', cat: 'Maison', art: 'key', clue: 'On l’ouvre avec une clé pour entrer' },
        ],
        en: [
            { word: 'BRAIN', cat: 'Science', art: 'book', clue: 'The organ inside your head that solves puzzles' },
            { word: 'CROWN', cat: 'Royalty', art: 'crown', clue: 'A golden headpiece worn by kings and queens' },
            { word: 'PIANO', cat: 'Music', art: 'piano', clue: 'Musical instrument with black and white keys' },
            { word: 'LIGHT', cat: 'Energy', art: 'lantern', clue: 'Shines brightly in the dark from a lamp' },
            { word: 'OCEAN', cat: 'Nature', art: 'ship', clue: 'Huge body of blue salt water crossed by ships' },
        ],
    };

    const KB_LAYOUTS = {
        ar: [
            ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
            ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'],
            ['ENTER', 'ئ', 'ء', 'ؤ', 'ر', 'ى', 'ة', 'و', 'ز', 'ظ', 'BACK'],
        ],
        fr: [
            ['A', 'Z', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
            ['Q', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'M'],
            ['ENTER', 'W', 'X', 'C', 'V', 'B', 'N', 'BACK'],
        ],
        en: [
            ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
            ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
            ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
        ],
    };

    function normAr(ch) {
        if (ch === 'أ' || ch === 'إ' || ch === 'آ') return 'ا';
        return ch;
    }

    let wdItem = null;
    let wdGuesses = [];
    let wdCurrent = '';
    let wdOver = false;
    let wdKeyStates = {};

    function initWordle() {
        const list = WORDLE_ITEMS[puzzleLang] || WORDLE_ITEMS.en;
        wdItem = list[Math.floor(Math.random() * list.length)];
        wdGuesses = [];
        wdCurrent = '';
        wdOver = false;
        wdKeyStates = {};
        document.getElementById('wdTitle').textContent = T().wdTitle;
        document.getElementById('wdHowTo').textContent = T().wdHow;
        document.getElementById('wdArtFrame').innerHTML = ART_SVGS[wdItem.art] || ART_SVGS.book;
        document.getElementById('wdCatBadge').textContent = wdItem.cat;
        document.getElementById('wdRiddleTxt').textContent = wdItem.clue;
        renderWordle();
    }

    function renderWordle() {
        const board = document.getElementById('wdBoard');
        board.innerHTML = '';
        board.dir = puzzleLang === 'ar' ? 'rtl' : 'ltr';
        for (let r = 0; r < 6; r++) {
            const row = document.createElement('div');
            row.className = 'wd-row';
            row.id = `wdRow-${r}`;
            const g = wdGuesses[r];
            for (let c = 0; c < 5; c++) {
                const cell = document.createElement('div');
                cell.className = 'wd-cell';
                if (g) {
                    cell.textContent = g.word[c] || '';
                    cell.classList.add(g.states[c]);
                } else if (r === wdGuesses.length && c < wdCurrent.length) {
                    cell.textContent = wdCurrent[c];
                    cell.classList.add('filled');
                }
                row.appendChild(cell);
            }
            board.appendChild(row);
        }

        const kb = document.getElementById('wdKeyboard');
        kb.innerHTML = '';
        const rows = KB_LAYOUTS[puzzleLang] || KB_LAYOUTS.en;
        rows.forEach((keys) => {
            const rEl = document.createElement('div');
            rEl.className = 'wd-krow';
            keys.forEach((k) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'wd-key';
                if (k === 'ENTER' || k === 'BACK') {
                    btn.classList.add('wide');
                    btn.textContent = k === 'ENTER' ? T().enterKey : '⌫';
                } else {
                    btn.textContent = k;
                    if (wdKeyStates[k]) btn.classList.add(wdKeyStates[k]);
                }
                btn.addEventListener('click', () => handleWordleKey(k));
                rEl.appendChild(btn);
            });
            kb.appendChild(rEl);
        });
    }

    function evaluateWordleGuess(guess, target) {
        const gArr = [...guess].map(normAr);
        const tArr = [...target].map(normAr);
        const res = Array(5).fill('absent');
        const counts = {};
        for (let i = 0; i < 5; i++) {
            if (gArr[i] === tArr[i]) res[i] = 'correct';
            else counts[tArr[i]] = (counts[tArr[i]] || 0) + 1;
        }
        for (let i = 0; i < 5; i++) {
            if (res[i] === 'correct') continue;
            if (counts[gArr[i]] > 0) {
                res[i] = 'present';
                counts[gArr[i]] -= 1;
            }
        }
        return res;
    }

    function handleWordleKey(k) {
        if (wdOver) return;
        if (k === 'BACK') {
            if (wdCurrent.length > 0) {
                wdCurrent = wdCurrent.slice(0, -1);
                playSfx('tap');
                renderWordle();
            }
            return;
        }
        if (k === 'ENTER') {
            if (wdCurrent.length < 5) {
                playSfx('bad');
                toast(T().need5);
                const rEl = document.getElementById(`wdRow-${wdGuesses.length}`);
                rEl?.classList.add('shake');
                setTimeout(() => rEl?.classList.remove('shake'), 380);
                return;
            }
            const states = evaluateWordleGuess(wdCurrent, wdItem.word);
            wdGuesses.push({ word: wdCurrent, states });
            const prio = { absent: 1, present: 2, correct: 3 };
            for (let i = 0; i < 5; i++) {
                const ch = normAr(wdCurrent[i]);
                if (!wdKeyStates[ch] || prio[states[i]] > prio[wdKeyStates[ch]]) wdKeyStates[ch] = states[i];
            }
            if (states.every((s) => s === 'correct')) {
                wdOver = true;
                const pts = (7 - wdGuesses.length) * 15;
                addXP(pts, true);
                playSfx('win');
                launchConfetti();
                toast(`${T().winWord}${wdItem.word} (+${pts} XP)`);
            } else if (wdGuesses.length >= 6) {
                wdOver = true;
                resetStreak();
                playSfx('bad');
                toast(`${T().loseWord}${wdItem.word}`);
            } else {
                playSfx('tap');
            }
            wdCurrent = '';
            renderWordle();
            return;
        }
        if (wdCurrent.length < 5 && k.length === 1) {
            wdCurrent += normAr(k);
            playSfx('tap');
            renderWordle();
        }
    }

    document.getElementById('wdNewBtn')?.addEventListener('click', initWordle);
    document.getElementById('wdHintBtn')?.addEventListener('click', () => {
        if (wdOver) return;
        for (let i = 0; i < 5; i++) {
            const ch = normAr(wdItem.word[i]);
            if (wdKeyStates[ch] !== 'correct') {
                wdKeyStates[ch] = 'present';
                playSfx('good');
                toast(`${T().hintRevealed} "${ch}" (${i + 1})`);
                renderWordle();
                return;
            }
        }
    });

    window.addEventListener('keydown', (e) => {
        if (document.querySelector('.pz-panel.active')?.id !== 'panel-wordle') return;
        if (e.key === 'Backspace') handleWordleKey('BACK');
        else if (e.key === 'Enter') handleWordleKey('ENTER');
        else if (e.key.length === 1) {
            const ch = puzzleLang === 'ar' ? normAr(e.key) : e.key.toUpperCase();
            if (/^[A-Z\u0621-\u064A]$/.test(ch)) handleWordleKey(ch);
        }
    });

    // =========================================================================
    // 2. CROSSWORD ISLAND (TRUE INTERSECTING GRID + SWIPE WHEEL)
    // =========================================================================
    const CROSSWORD_LEVELS = {
        ar: [
            {
                letters: ['ب', 'ح', 'ر', 'ي', 'ة'],
                rows: 4, cols: 3,
                words: [
                    { word: 'بحر', clue: '🌊 مياه مالحة واسعة', cells: [[0, 0], [0, 1], [0, 2]] },
                    { word: 'حرية', clue: '🕊️ عكس القيد والأسر', cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
                    { word: 'حية', clue: '🐍 تزحف على بطنها', cells: [[2, 0], [2, 1], [2, 2]] },
                    { word: 'بر', clue: '🏜️ اليابسة', cells: [[0, 0], [1, 0]] },
                ],
                bonus: ['حب', 'ري'],
            },
            {
                letters: ['ك', 'ت', 'ا', 'ب', 'ن'],
                rows: 4, cols: 4,
                words: [
                    { word: 'كتاب', clue: '📖 تقرأ فيه القصص والعلوم', cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
                    { word: 'تاب', clue: '🤲 رجع عن الخطأ', cells: [[0, 1], [1, 1], [2, 1]] },
                    { word: 'بات', clue: '🌙 أمضى الليل', cells: [[1, 0], [1, 1], [1, 2]] },
                    { word: 'بنات', clue: '👧 جمع بنت', cells: [[0, 3], [1, 3], [2, 3], [3, 3]] },
                    { word: 'نبات', clue: '🌿 كائن حي ينمو بالتراب', cells: [[3, 0], [3, 1], [3, 2], [3, 3]] },
                ],
                bonus: ['ناب', 'كبت'],
            },
        ],
        fr: [
            {
                letters: ['P', 'A', 'R', 'I', 'S'],
                rows: 5, cols: 5,
                words: [
                    { word: 'PARIS', clue: '🗼 Capitale de la France', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]] },
                    { word: 'AIRS', clue: '🎵 Mélodies', cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
                    { word: 'PRIS', clue: '✋ Attrapé', cells: [[2, 0], [2, 1], [2, 2], [2, 3]] },
                    { word: 'PAS', clue: '👣 Enjambée', cells: [[2, 0], [3, 0], [4, 0]] },
                ],
                bonus: ['PAR', 'AIR'],
            },
        ],
        en: [
            {
                letters: ['S', 'T', 'A', 'R', 'E'],
                rows: 4, cols: 5,
                words: [
                    { word: 'STARE', clue: '👀 Look fixedly', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]] },
                    { word: 'STAR', clue: '⭐ Shines in the night sky', cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },
                    { word: 'ART', clue: '🎨 Painting & sculpture', cells: [[0, 2], [1, 2], [2, 2]] },
                    { word: 'RATE', clue: '📊 Speed or score', cells: [[3, 0], [3, 1], [3, 2], [3, 3]] },
                ],
                bonus: ['TEA', 'EAT', 'EAR'],
            },
        ],
    };

    let whIdx = 0;
    let whLetters = [];
    let whSolved = new Set();
    let whBonusSolved = new Set();
    let whSelectedIndices = [];
    let whDragging = false;

    function initWheel(idx = 0) {
        const levels = CROSSWORD_LEVELS[puzzleLang] || CROSSWORD_LEVELS.en;
        whIdx = idx % levels.length;
        const lv = levels[whIdx];
        whLetters = [...lv.letters];
        whSolved = new Set();
        whBonusSolved = new Set();
        whSelectedIndices = [];
        document.getElementById('whHowTo').textContent = T().whHow;
        renderWheel();
    }

    function renderWheel() {
        const levels = CROSSWORD_LEVELS[puzzleLang] || CROSSWORD_LEVELS.en;
        const lv = levels[whIdx];
        document.getElementById('whLevelLabel').textContent = `${T().whTitle} · ${T().whLevel}${whIdx + 1}/${levels.length}`;
        document.getElementById('whBonusBadge').textContent = `${T().whBonus}${whBonusSolved.size}`;

        // Build 2D Crossword Matrix
        const cellMap = new Map();
        lv.words.forEach((wObj) => {
            const isSolved = whSolved.has(wObj.word);
            wObj.cells.forEach(([r, c], i) => {
                const k = `${r},${c}`;
                const existing = cellMap.get(k);
                cellMap.set(k, {
                    ch: wObj.word[i],
                    revealed: (existing && existing.revealed) || isSolved,
                });
            });
        });

        const gridEl = document.getElementById('whCrossGrid');
        gridEl.innerHTML = '';
        gridEl.dir = puzzleLang === 'ar' ? 'rtl' : 'ltr';
        gridEl.style.gridTemplateColumns = `repeat(${lv.cols}, auto)`;
        for (let r = 0; r < lv.rows; r++) {
            for (let c = 0; c < lv.cols; c++) {
                const data = cellMap.get(`${r},${c}`);
                const cell = document.createElement('div');
                if (!data) {
                    cell.className = 'wh-xcell empty';
                } else if (data.revealed) {
                    cell.className = 'wh-xcell revealed';
                    cell.textContent = data.ch;
                } else {
                    cell.className = 'wh-xcell hidden-slot';
                }
                gridEl.appendChild(cell);
            }
        }

        // Clue Pills
        const cluesEl = document.getElementById('whCluePills');
        cluesEl.innerHTML = '';
        lv.words.forEach((wObj) => {
            const pill = document.createElement('span');
            pill.className = 'wh-clue-pill' + (whSolved.has(wObj.word) ? ' done' : '');
            pill.textContent = `${wObj.clue} (${wObj.word.length})`;
            cluesEl.appendChild(pill);
        });

        const nodesWrap = document.getElementById('whNodes');
        nodesWrap.innerHTML = '';
        const cx = 125, cy = 125, rad = 86;
        const coords = [];
        whLetters.forEach((ch, i) => {
            const ang = (Math.PI * 2 * i) / whLetters.length - Math.PI / 2;
            const nx = cx + rad * Math.cos(ang);
            const ny = cy + rad * Math.sin(ang);
            coords.push({ nx, ny });
            const node = document.createElement('button');
            node.type = 'button';
            node.className = 'wh-node' + (whSelectedIndices.includes(i) ? ' active' : '');
            node.style.left = `${(nx / 250) * 100}%`;
            node.style.top = `${(ny / 250) * 100}%`;
            node.textContent = ch;
            node.dataset.idx = String(i);
            node.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                whDragging = true;
                if (!whSelectedIndices.includes(i)) {
                    whSelectedIndices.push(i);
                    playSfx('tap');
                    updateWheelSelectionUI(coords);
                }
            });
            nodesWrap.appendChild(node);
        });
        updateWheelSelectionUI(coords);
    }

    function updateWheelSelectionUI(coords) {
        const prev = document.getElementById('whPreview');
        const word = whSelectedIndices.map((i) => whLetters[i]).join('');
        prev.textContent = word || '\u00A0';
        document.querySelectorAll('.wh-node').forEach((el) => {
            el.classList.toggle('active', whSelectedIndices.includes(Number(el.dataset.idx)));
        });
        const svg = document.getElementById('whSvgLines');
        svg.innerHTML = '';
        if (whSelectedIndices.length > 1 && coords) {
            const pts = whSelectedIndices.map((i) => {
                const c = coords[i];
                return `${(c.nx / 250) * 260},${(c.ny / 250) * 260}`;
            }).join(' ');
            const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
            poly.setAttribute('points', pts);
            poly.setAttribute('fill', 'none');
            poly.setAttribute('stroke', '#38bdf8');
            poly.setAttribute('stroke-width', '8');
            poly.setAttribute('stroke-linecap', 'round');
            poly.setAttribute('stroke-linejoin', 'round');
            svg.appendChild(poly);
        }
    }

    document.getElementById('whWheel')?.addEventListener('pointermove', (e) => {
        if (!whDragging) return;
        const node = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.wh-node');
        if (node) {
            const idx = Number(node.dataset.idx);
            if (!whSelectedIndices.includes(idx)) {
                whSelectedIndices.push(idx);
                playSfx('tap');
                const cx = 125, cy = 125, rad = 86;
                const coords = whLetters.map((_, i) => {
                    const ang = (Math.PI * 2 * i) / whLetters.length - Math.PI / 2;
                    return { nx: cx + rad * Math.cos(ang), ny: cy + rad * Math.sin(ang) };
                });
                updateWheelSelectionUI(coords);
            }
        }
    });
    window.addEventListener('pointerup', () => {
        if (whDragging) {
            whDragging = false;
            if (whSelectedIndices.length >= 2) submitWheelWord();
        }
    });

    function submitWheelWord() {
        const levels = CROSSWORD_LEVELS[puzzleLang] || CROSSWORD_LEVELS.en;
        const lv = levels[whIdx];
        const word = whSelectedIndices.map((i) => whLetters[i]).join('');
        whSelectedIndices = [];
        if (!word) return;

        const targetObj = lv.words.find((w) => w.word === word);
        if (targetObj) {
            if (whSolved.has(word)) {
                playSfx('tap'); toast(T().whDup);
            } else {
                whSolved.add(word);
                addXP(20);
                playSfx('good');
                toast(T().whFound);
                if (whSolved.size === lv.words.length) {
                    addXP(50, true);
                    playSfx('win');
                    launchConfetti();
                    toast(T().whDone);
                }
            }
        } else if (lv.bonus.includes(word)) {
            if (!whBonusSolved.has(word)) {
                whBonusSolved.add(word);
                addXP(10);
                playSfx('good');
                toast(T().whBonusFound);
            } else {
                toast(T().whDup);
            }
        } else {
            playSfx('bad');
            toast(T().whBad);
        }
        renderWheel();
    }

    document.getElementById('whSubmitTap')?.addEventListener('click', submitWheelWord);
    document.getElementById('whCheckBtn')?.addEventListener('click', submitWheelWord);
    document.getElementById('whClearBtn')?.addEventListener('click', () => { whSelectedIndices = []; renderWheel(); });
    document.getElementById('whShuffleBtn')?.addEventListener('click', () => {
        whLetters.sort(() => Math.random() - 0.5);
        whSelectedIndices = [];
        renderWheel();
    });
    document.getElementById('whNextBtn')?.addEventListener('click', () => initWheel(whIdx + 1));
    document.getElementById('whHintBtn')?.addEventListener('click', () => {
        const lv = (CROSSWORD_LEVELS[puzzleLang] || CROSSWORD_LEVELS.en)[whIdx];
        const rem = lv.words.find((w) => !whSolved.has(w.word));
        if (rem) {
            whSolved.add(rem.word);
            playSfx('good');
            toast(`${T().hintRevealed} "${rem.word}"`);
            renderWheel();
        }
    });

    // =========================================================================
    // 3. VISUAL CONNECTIONS 4x4 (ILLUSTRATED CARDS)
    // =========================================================================
    const CONNECTIONS_DATA = {
        ar: [
            [
                { title: '🍲 أطباق جزائرية تقليدية', items: [{ ico: '🍲', text: 'كسكس' }, { ico: '🥘', text: 'شخشوخة' }, { ico: '🫓', text: 'محاجب' }, { ico: '🫕', text: 'طاجين' }] },
                { title: '🪐 كواكب المجموعة الشمسية', items: [{ ico: '☿️', text: 'عطارد' }, { ico: '🌕', text: 'الزهرة' }, { ico: '🔴', text: 'المريخ' }, { ico: '🪐', text: 'زحل' }] },
                { title: '📐 أدوات الهندسة', items: [{ ico: '📏', text: 'مسطرة' }, { ico: '🧭', text: 'فرجار' }, { ico: '📐', text: 'منقلة' }, { ico: '🔺', text: 'مثلث' }] },
                { title: '🪽 أشياء لها أجنحة', items: [{ ico: '✈️', text: 'طائرة' }, { ico: '🦅', text: 'نسر' }, { ico: '🦋', text: 'فراشة' }, { ico: '🐝', text: 'نحلة' }] },
            ],
            [
                { title: '🏛️ عواصم عربية', items: [{ ico: '🇩🇿', text: 'الجزائر' }, { ico: '🇪🇬', text: 'القاهرة' }, { ico: '🇲🇦', text: 'الرباط' }, { ico: '🇹🇳', text: 'تونس' }] },
                { title: '🌈 ألوان قوس قزح', items: [{ ico: '🟥', text: 'أحمر' }, { ico: '🟨', text: 'أصفر' }, { ico: '🟦', text: 'أزرق' }, { ico: '🟩', text: 'أخضر' }] },
                { title: '⚡ طاقات متجددة', items: [{ ico: '☀️', text: 'شمس' }, { ico: '💨', text: 'رياح' }, { ico: '💧', text: 'ماء' }, { ico: '🌊', text: 'أمواج' }] },
                { title: '📚 أجزاء الكتاب', items: [{ ico: '📕', text: 'غلاف' }, { ico: '📑', text: 'فهرس' }, { ico: '📄', text: 'فصل' }, { ico: '🏁', text: 'خاتمة' }] },
            ],
        ],
        fr: [
            [
                { title: '🍲 Plats du Maghreb', items: [{ ico: '🍲', text: 'COUSCOUS' }, { ico: '🫕', text: 'TAJINE' }, { ico: '🥘', text: 'CHAKCHOUKA' }, { ico: '🥟', text: 'BRIK' }] },
                { title: '🪐 Planètes', items: [{ ico: '🔴', text: 'MARS' }, { ico: '🌕', text: 'VÉNUS' }, { ico: '🪐', text: 'SATURNE' }, { ico: '☿️', text: 'MERCURE' }] },
                { title: '🎶 Instruments', items: [{ ico: '🎹', text: 'PIANO' }, { ico: '🎻', text: 'VIOLON' }, { ico: '🪈', text: 'FLÛTE' }, { ico: '🎸', text: 'OUD' }] },
                { title: '🦈 Ont des dents', items: [{ ico: '🪚', text: 'SCIE' }, { ico: '💇', text: 'PEIGNE' }, { ico: '🍴', text: 'FOURCHETTE' }, { ico: '🦈', text: 'REQUIN' }] },
            ],
        ],
        en: [
            [
                { title: '🪐 Planets', items: [{ ico: '🔴', text: 'MARS' }, { ico: '🌕', text: 'VENUS' }, { ico: '🪐', text: 'SATURN' }, { ico: '☿️', text: 'MERCURY' }] },
                { title: '♟️ Chess Pieces', items: [{ ico: '♞', text: 'KNIGHT' }, { ico: '♝', text: 'BISHOP' }, { ico: '♜', text: 'ROOK' }, { ico: '♟️', text: 'PAWN' }] },
                { title: '💻 Coding Terms', items: [{ ico: '🔁', text: 'LOOP' }, { ico: '📊', text: 'ARRAY' }, { ico: '📦', text: 'CLASS' }, { ico: '📚', text: 'STACK' }] },
                { title: '🔑 Things with Keys', items: [{ ico: '🎹', text: 'PIANO' }, { ico: '💻', text: 'LAPTOP' }, { ico: '🔒', text: 'LOCK' }, { ico: '🗺️', text: 'MAP' }] },
            ],
        ],
    };

    let cnSetIdx = 0;
    let cnGroups = [];
    let cnBoardItems = [];
    let cnSolvedGroups = [];
    let cnSelected = new Set();
    let cnMistakes = 4;

    function initConnections(idx = 0) {
        const sets = CONNECTIONS_DATA[puzzleLang] || CONNECTIONS_DATA.en;
        cnSetIdx = idx % sets.length;
        cnGroups = sets[cnSetIdx].map((g, tier) => ({ ...g, tier }));
        cnSolvedGroups = [];
        cnSelected = new Set();
        cnMistakes = 4;
        cnBoardItems = cnGroups.flatMap((g) => g.items.map((it) => ({ ico: it.ico, text: it.text, tier: g.tier })));
        cnBoardItems.sort(() => Math.random() - 0.5);
        document.getElementById('cnHowTo').textContent = T().cnHow;
        renderConnections();
    }

    function renderConnections() {
        document.getElementById('cnTitle').textContent = T().cnTitle;
        const mEl = document.getElementById('cnMistakes');
        mEl.innerHTML = `<span>${T().cnMistakes}</span> ` + [0, 1, 2, 3].map((i) => `<span class="cn-dot ${i >= cnMistakes ? 'used' : ''}"></span>`).join('');

        const sEl = document.getElementById('cnSolvedList');
        sEl.innerHTML = '';
        cnSolvedGroups.forEach((g) => {
            const bar = document.createElement('div');
            bar.className = `cn-solved-bar cn-t${g.tier}`;
            bar.innerHTML = `<strong>${g.title}</strong><span>${g.items.map((i) => `${i.ico} ${i.text}`).join(' · ')}</span>`;
            sEl.appendChild(bar);
        });

        const grid = document.getElementById('cnGrid');
        grid.innerHTML = '';
        cnBoardItems.forEach((item) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cn-tile' + (cnSelected.has(item.text) ? ' selected' : '');
            btn.innerHTML = `<span class="cn-tile-ico">${item.ico}</span><span>${item.text}</span>`;
            btn.addEventListener('click', () => {
                if (cnMistakes <= 0) return;
                if (cnSelected.has(item.text)) cnSelected.delete(item.text);
                else if (cnSelected.size < 4) cnSelected.add(item.text);
                playSfx('tap');
                renderConnections();
            });
            grid.appendChild(btn);
        });

        const sub = document.getElementById('cnSubmitBtn');
        if (sub) sub.disabled = cnSelected.size !== 4 || cnMistakes <= 0;
    }

    document.getElementById('cnShuffleBtn')?.addEventListener('click', () => {
        cnBoardItems.sort(() => Math.random() - 0.5);
        renderConnections();
    });
    document.getElementById('cnDeselectBtn')?.addEventListener('click', () => {
        cnSelected.clear();
        renderConnections();
    });
    document.getElementById('cnNewBtn')?.addEventListener('click', () => initConnections(cnSetIdx + 1));
    document.getElementById('cnSubmitBtn')?.addEventListener('click', () => {
        if (cnSelected.size !== 4) return;
        const chosen = cnBoardItems.filter((it) => cnSelected.has(it.text));
        const counts = {};
        chosen.forEach((it) => { counts[it.tier] = (counts[it.tier] || 0) + 1; });
        const maxMatch = Math.max(...Object.values(counts));
        if (maxMatch === 4) {
            const tier = chosen[0].tier;
            const grp = cnGroups.find((g) => g.tier === tier);
            cnSolvedGroups.push(grp);
            cnBoardItems = cnBoardItems.filter((it) => it.tier !== tier);
            cnSelected.clear();
            addXP(20);
            playSfx('good');
            if (cnBoardItems.length === 0) {
                addXP(60, true);
                playSfx('win');
                launchConfetti();
                toast(T().cnWin);
            }
        } else {
            cnMistakes -= 1;
            playSfx('bad');
            if (cnMistakes <= 0) {
                resetStreak();
                cnGroups.forEach((g) => {
                    if (!cnSolvedGroups.some((sg) => sg.tier === g.tier)) cnSolvedGroups.push(g);
                });
                cnBoardItems = [];
                cnSelected.clear();
                toast(T().cnLose);
            } else {
                toast(maxMatch === 3 ? T().cnOneAway : T().cnWrong);
            }
        }
        renderConnections();
    });

    // =========================================================================
    // 4. VISUAL VAULT & LOGIC LAB (INTERACTIVE SVG SCENES + DIAL LOCK)
    // =========================================================================
    const SCALE_SVG = `
    <svg viewBox="0 0 420 175" style="width:100%;max-width:420px;">
        <rect x="10" y="10" width="190" height="72" rx="12" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>
        <polygon points="34,54 48,28 62,54" fill="#ef4444"/><polygon points="72,54 86,28 100,54" fill="#ef4444"/>
        <text x="116" y="47" fill="#fff" font-size="20" font-weight="900">=</text>
        <text x="140" y="47" fill="#fde047" font-size="20" font-weight="900">14</text>

        <rect x="220" y="10" width="190" height="72" rx="12" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>
        <polygon points="242,54 256,28 270,54" fill="#ef4444"/>
        <text x="282" y="47" fill="#fff" font-size="18" font-weight="900">×</text>
        <polygon points="315,26 332,42 315,58 298,42" fill="#38bdf8"/>
        <text x="344" y="47" fill="#fff" font-size="20" font-weight="900">=</text>
        <text x="366" y="47" fill="#fde047" font-size="20" font-weight="900">35</text>

        <rect x="70" y="96" width="280" height="66" rx="14" fill="#1e293b" stroke="#fbbf24" stroke-width="2.5"/>
        <polygon points="118,112 135,128 118,144 101,128" fill="#38bdf8"/>
        <text x="145" y="135" fill="#fff" font-size="20" font-weight="900">+</text>
        <polygon points="180,112 197,128 180,144 163,128" fill="#38bdf8"/>
        <text x="206" y="135" fill="#fff" font-size="20" font-weight="900">+</text>
        <polygon points="226,142 240,114 254,142" fill="#ef4444"/>
        <text x="268" y="135" fill="#fff" font-size="20" font-weight="900">=</text>
        <text x="296" y="137" fill="#fde047" font-size="24" font-weight="900">?</text>
    </svg>`;

    const MATRIX_SVG = `
    <svg viewBox="0 0 260 220" style="width:100%;max-width:250px;">
        <rect x="10" y="10" width="240" height="200" rx="14" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>
        <!-- Row 1: 1 dot, 2 dots, 3 dots -->
        <rect x="22" y="22" width="64" height="54" rx="8" fill="#1e293b"/><circle cx="54" cy="49" r="8" fill="#38bdf8"/>
        <rect x="98" y="22" width="64" height="54" rx="8" fill="#1e293b"/><circle cx="118" cy="49" r="8" fill="#38bdf8"/><circle cx="142" cy="49" r="8" fill="#38bdf8"/>
        <rect x="174" y="22" width="64" height="54" rx="8" fill="#1e293b"/><circle cx="188" cy="49" r="7" fill="#38bdf8"/><circle cx="206" cy="49" r="7" fill="#38bdf8"/><circle cx="224" cy="49" r="7" fill="#38bdf8"/>
        <!-- Row 2: squares 2, 4, 6 -->
        <rect x="22" y="84" width="64" height="54" rx="8" fill="#1e293b"/><text x="54" y="117" text-anchor="middle" fill="#4ade80" font-size="22" font-weight="900">2</text>
        <rect x="98" y="84" width="64" height="54" rx="8" fill="#1e293b"/><text x="130" y="117" text-anchor="middle" fill="#4ade80" font-size="22" font-weight="900">4</text>
        <rect x="174" y="84" width="64" height="54" rx="8" fill="#1e293b"/><text x="206" y="117" text-anchor="middle" fill="#4ade80" font-size="22" font-weight="900">6</text>
        <!-- Row 3: 3, 6, ? -->
        <rect x="22" y="146" width="64" height="54" rx="8" fill="#1e293b"/><text x="54" y="179" text-anchor="middle" fill="#f472b6" font-size="22" font-weight="900">3</text>
        <rect x="98" y="146" width="64" height="54" rx="8" fill="#1e293b"/><text x="130" y="179" text-anchor="middle" fill="#f472b6" font-size="22" font-weight="900">6</text>
        <rect x="174" y="146" width="64" height="54" rx="8" fill="#312e81" stroke="#fbbf24" stroke-width="2.5"/><text x="206" y="180" text-anchor="middle" fill="#fde047" font-size="26" font-weight="900">?</text>
    </svg>`;

    const VAULT_SVG = `
    <svg viewBox="0 0 380 155" style="width:100%;max-width:380px;">
        <rect x="10" y="10" width="360" height="135" rx="14" fill="#0f172a" stroke="#fbbf24" stroke-width="2.5"/>
        <text x="190" y="34" text-anchor="middle" fill="#fde047" font-size="14" font-weight="900">🔐 3-DIGIT VAULT CLUES</text>
        <text x="28" y="64" fill="#38bdf8" font-size="17" font-weight="900" font-family="Outfit">6 8 2</text>
        <text x="105" y="64" fill="#cbd5e1" font-size="13" font-weight="700">→ 1 digit right &amp; in place</text>
        <text x="28" y="94" fill="#38bdf8" font-size="17" font-weight="900" font-family="Outfit">6 1 4</text>
        <text x="105" y="94" fill="#cbd5e1" font-size="13" font-weight="700">→ 1 digit right, wrong place</text>
        <text x="28" y="124" fill="#38bdf8" font-size="17" font-weight="900" font-family="Outfit">2 0 6</text>
        <text x="105" y="124" fill="#cbd5e1" font-size="13" font-weight="700">→ 2 digits right, wrong place</text>
    </svg>`;

    const LOGIC_PUZZLES = {
        ar: [
            {
                kind: 'vault',
                type: '🔐 خزنة الأرقام التفاعلية', diff: 'ذكي جداً',
                svg: VAULT_SVG,
                prompt: 'حرّك أزرار الخزنة الثلاثة لاكتشاف الرمز السري (تلميح إضافي: 7-3-8 كلها خاطئة، و 7-8-0 رقم واحد صحيح بمكان خطأ = 0 أولاً!)',
                code: [0, 4, 2],
                hint: 'من (6-8-2) و(6-1-4) نستنتج أن 6 مستبعد، إذن 2 في مكانه الصحيح بالأخير، و0 في البداية!',
                explain: 'الرمز هو 0 - 4 - 2! لأن 6 مستبعد، فتبقى 2 في الخانة الثالثة، و0 في الأولى، و4 في الوسط.',
            },
            {
                kind: 'mcq',
                type: '⚖️ معادلة الأشكال', diff: 'متوسط',
                svg: SCALE_SVG,
                prompt: 'تأمّل قيم الأشكال في الصورة أعلاه، ثم احسب قيمة المجموع المجهول:',
                options: ['17', '19', '21', '15'], answer: 0,
                hint: 'المثلث الأحمر يساوي نصف 14 أي 7.',
                explain: '🔺 = 7، ومنه 🔷 = 35 ÷ 7 = 5، إذن 5 + 5 + 7 = 17.',
            },
            {
                kind: 'mcq',
                type: '🧩 مصفوفة الذكاء 3×3', diff: 'منطقي',
                svg: MATRIX_SVG,
                prompt: 'ما الرقم الناقص مكان علامة الاستفهام في المصفوفة البصرية؟',
                options: ['8', '9', '10', '12'], answer: 1,
                hint: 'لاحظ أن كل صف يضاعف أو يزيد بنفس الرقم (الصف الثالث: 3، 6، ...).',
                explain: 'الصف الأول (1، 2، 3)، الثاني (2، 4، 6)، الثالث (3، 6، 9)!',
            },
        ],
        fr: [
            {
                kind: 'vault',
                type: '🔐 Coffre-Fort Interactif', diff: 'Astucieux',
                svg: VAULT_SVG,
                prompt: 'Réglez les 3 cadrans pour ouvrir le coffre (indice bonus : 7-3-8 n’a aucun bon chiffre, 0 est bien présent !)',
                code: [0, 4, 2],
                hint: '6 est éliminé car il est au même endroit dans les 2 premiers indices avec des résultats opposés.',
                explain: 'Le code est 0 - 4 - 2 ! 2 est à la fin, 0 est au début, et 4 au milieu.',
            },
            {
                kind: 'mcq',
                type: '⚖️ Équation Visuelle', diff: 'Moyen',
                svg: SCALE_SVG,
                prompt: 'Observez les formes illustrées ci-dessus et calculez le résultat :',
                options: ['17', '19', '21', '15'], answer: 0,
                hint: 'Le triangle rouge vaut la moitié de 14.',
                explain: '🔺 = 7 et 🔷 = 5, donc 5 + 5 + 7 = 17.',
            },
            {
                kind: 'mcq',
                type: '🧩 Matrice IQ 3×3', diff: 'Logique',
                svg: MATRIX_SVG,
                prompt: 'Quel nombre remplace le point d’interrogation ?',
                options: ['8', '9', '10', '12'], answer: 1,
                hint: 'Regardez la progression de la 3e ligne : 3, 6, ...',
                explain: 'Ligne 1 (+1), Ligne 2 (+2), Ligne 3 (+3) → 9.',
            },
        ],
        en: [
            {
                kind: 'vault',
                type: '🔐 Interactive Combination Vault', diff: 'Genius',
                svg: VAULT_SVG,
                prompt: 'Spin the 3 dials to crack the code! (Bonus clue: 7-3-8 has NO right digits, and 0 belongs in the code!)',
                code: [0, 4, 2],
                hint: '6 cannot be in the code (conflicts between clue 1 and 2). So 2 stays last and 0 goes first!',
                explain: 'Code is 0 - 4 - 2! 2 is last, 0 moves to first, and 4 moves to middle.',
            },
            {
                kind: 'mcq',
                type: '⚖️ Visual Shape Balance', diff: 'Medium',
                svg: SCALE_SVG,
                prompt: 'Look at the illustrated shapes above and find the missing total:',
                options: ['17', '19', '21', '15'], answer: 0,
                hint: 'The red triangle equals half of 14.',
                explain: '🔺 = 7 and 🔷 = 5, so 5 + 5 + 7 = 17.',
            },
            {
                kind: 'mcq',
                type: '🧩 Visual 3×3 IQ Matrix', diff: 'Logic',
                svg: MATRIX_SVG,
                prompt: 'Which number completes the 3×3 visual pattern?',
                options: ['8', '9', '10', '12'], answer: 1,
                hint: 'Check Row 3 step size: 3, 6, ...',
                explain: 'Row 1 counts by 1s, Row 2 by 2s, Row 3 by 3s → 9.',
            },
        ],
    };

    let lgIdx = 0;
    let lgAnswered = false;
    let dialVals = [0, 0, 0];

    function initLogic(idx = 0) {
        const list = LOGIC_PUZZLES[puzzleLang] || LOGIC_PUZZLES.en;
        lgIdx = idx % list.length;
        lgAnswered = false;
        dialVals = [0, 0, 0];
        const q = list[lgIdx];
        document.getElementById('lgTitle').textContent = T().lgTitle;
        document.getElementById('lgHowTo').textContent = T().lgHow;
        document.getElementById('lgProgress').textContent = `${T().lgProg}${lgIdx + 1}/${list.length}`;
        document.getElementById('lgTypePill').textContent = q.type;
        document.getElementById('lgDiffPill').textContent = q.diff;
        document.getElementById('lgVisualStage').innerHTML = q.svg;
        document.getElementById('lgPrompt').textContent = q.prompt;

        const hintBox = document.getElementById('lgHintBox');
        hintBox.hidden = true;
        hintBox.textContent = q.hint;

        const expBox = document.getElementById('lgExplain');
        expBox.hidden = true;
        expBox.textContent = q.explain;

        const area = document.getElementById('lgInteractiveArea');
        area.innerHTML = '';

        if (q.kind === 'vault') {
            const wrap = document.createElement('div');
            wrap.style.display = 'flex';
            wrap.style.flexDirection = 'column';
            wrap.style.alignItems = 'center';
            wrap.style.gap = '12px';

            const dialsRow = document.createElement('div');
            dialsRow.className = 'lg-vault-dials';
            [0, 1, 2].forEach((dIdx) => {
                const d = document.createElement('div');
                d.className = 'lg-dial';
                const up = document.createElement('button');
                up.type = 'button'; up.textContent = '▲';
                const valEl = document.createElement('span');
                valEl.textContent = String(dialVals[dIdx]);
                const dn = document.createElement('button');
                dn.type = 'button'; dn.textContent = '▼';
                up.addEventListener('click', () => {
                    if (lgAnswered) return;
                    dialVals[dIdx] = (dialVals[dIdx] + 1) % 10;
                    valEl.textContent = String(dialVals[dIdx]);
                    playSfx('tap');
                });
                dn.addEventListener('click', () => {
                    if (lgAnswered) return;
                    dialVals[dIdx] = (dialVals[dIdx] + 9) % 10;
                    valEl.textContent = String(dialVals[dIdx]);
                    playSfx('tap');
                });
                d.append(up, valEl, dn);
                dialsRow.appendChild(d);
            });

            const unlockBtn = document.createElement('button');
            unlockBtn.type = 'button';
            unlockBtn.className = 'pz-btn gold lg';
            unlockBtn.textContent = T().openVault;
            unlockBtn.addEventListener('click', () => {
                if (lgAnswered) return;
                if (dialVals[0] === q.code[0] && dialVals[1] === q.code[1] && dialVals[2] === q.code[2]) {
                    lgAnswered = true;
                    addXP(40, true);
                    playSfx('win');
                    launchConfetti();
                    toast(T().lgCorrect);
                    expBox.hidden = false;
                } else {
                    playSfx('bad');
                    toast(T().lgWrong);
                }
            });

            wrap.append(dialsRow, unlockBtn);
            area.appendChild(wrap);
        } else {
            const optsEl = document.createElement('div');
            optsEl.className = 'lg-options';
            q.options.forEach((opt, i) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'lg-opt';
                btn.textContent = opt;
                btn.addEventListener('click', () => {
                    if (lgAnswered) return;
                    lgAnswered = true;
                    if (i === q.answer) {
                        btn.classList.add('correct');
                        addXP(40, true);
                        playSfx('win');
                        launchConfetti();
                        toast(T().lgCorrect);
                    } else {
                        btn.classList.add('wrong');
                        optsEl.children[q.answer]?.classList.add('correct');
                        resetStreak();
                        playSfx('bad');
                        toast(T().lgWrong);
                    }
                    expBox.hidden = false;
                });
                optsEl.appendChild(btn);
            });
            area.appendChild(optsEl);
        }
    }

    document.getElementById('lgHintBtn')?.addEventListener('click', () => {
        const hb = document.getElementById('lgHintBox');
        if (hb) hb.hidden = false;
        playSfx('tap');
    });
    document.getElementById('lgNextBtn')?.addEventListener('click', () => initLogic(lgIdx + 1));

    // =========================================================================
    // TABS, LANGUAGE SWITCH & INIT
    // =========================================================================
    function switchMode(mode) {
        document.querySelectorAll('.pz-tab').forEach((t) => t.classList.toggle('active', t.dataset.mode === mode));
        document.querySelectorAll('.pz-panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${mode}`));
    }
    document.querySelectorAll('.pz-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
            playSfx('tap');
            switchMode(btn.dataset.mode);
        });
    });

    dictSelect?.addEventListener('change', () => {
        puzzleLang = dictSelect.value;
        applyStaticI18n();
        initWordle();
        initWheel(0);
        initConnections(0);
        initLogic(0);
    });

    document.getElementById('pzSoundBtn')?.addEventListener('click', (e) => {
        muted = !muted;
        e.currentTarget.classList.toggle('active', !muted);
        e.currentTarget.innerHTML = muted ? '<i class="fas fa-volume-xmark"></i>' : '<i class="fas fa-volume-high"></i>';
    });

    const urlMode = new URLSearchParams(window.location.search).get('mode');
    if (urlMode && ['wordle', 'wheel', 'connections', 'logic'].includes(urlMode)) switchMode(urlMode);

    syncHUD();
    applyStaticI18n();
    initWordle();
    initWheel(0);
    initConnections(0);
    initLogic(0);
})();
