/* ==========================================================================
   رِفْقَةُ القُرْآن — Interactive Client Engine (Vanilla JS, Lightweight)
   ========================================================================== */
(function () {
    'use strict';

    function getCookie(name) {
        const parts = ('; ' + document.cookie).split('; ' + name + '=');
        if (parts.length === 2) return parts.pop().split(';').shift();
        return '';
    }

    async function postJSON(url, body) {
        const res = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken'),
            },
            body: JSON.stringify(body || {}),
        });
        return res.json();
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    /* ----------------------------------------------------------------------
       1. DASHBOARD: Progress Ring + Surah Search
       ---------------------------------------------------------------------- */
    function initDashboard() {
        document.querySelectorAll('.rq-ring-fill').forEach(function (circle) {
            const pct = Math.max(0, Math.min(100, parseFloat(circle.dataset.percent || '0')));
            const radius = 50;
            const circ = 2 * Math.PI * radius;
            const offset = circ * (1 - pct / 100);
            requestAnimationFrame(function () {
                circle.style.strokeDashoffset = offset.toFixed(2);
            });
        });

        const searchInput = document.getElementById('rqSurahSearch');
        const grid = document.getElementById('rqSurahGrid');
        if (searchInput && grid) {
            searchInput.addEventListener('input', function () {
                const q = searchInput.value.trim().toLowerCase();
                grid.querySelectorAll('.rq-surah-card').forEach(function (card) {
                    const hay = (card.dataset.search || '').toLowerCase();
                    card.style.display = (!q || hay.includes(q)) ? '' : 'none';
                });
            });
        }
    }

    /* ----------------------------------------------------------------------
       2. DIGITAL MUSHAF: Typography, Theme, Position, Quick Verse Popover
       ---------------------------------------------------------------------- */
    function initMushaf() {
        const pageEl = document.getElementById('rqMushafPage');
        if (!pageEl) return;

        const isAuth = pageEl.dataset.authenticated === '1';
        const savePosUrl = pageEl.dataset.savePosUrl;
        const statusUrl = pageEl.dataset.statusUrl;
        const surahNo = parseInt(pageEl.dataset.surah || '78', 10);
        const mode = pageEl.dataset.mode || 'page';

        // Surah dropdown navigation
        const surahSelect = document.getElementById('rqMushafSurahSelect');
        if (surahSelect) {
            surahSelect.addEventListener('change', function () {
                window.location.href = '/quran/mushaf/' + surahSelect.value + '/?mode=' + encodeURIComponent(mode);
            });
        }

        // Responsive font size controls
        let fontSize = parseFloat(localStorage.getItem('rq_mushaf_font') || (window.innerWidth < 640 ? '1.6' : '2.05'));
        function applyFont() {
            fontSize = Math.max(1.25, Math.min(3.1, fontSize));
            pageEl.style.setProperty('--mushaf-font-size', fontSize.toFixed(2) + 'rem');
            localStorage.setItem('rq_mushaf_font', fontSize.toFixed(2));
        }
        applyFont();

        const btnMinus = document.getElementById('rqFontMinus');
        const btnPlus = document.getElementById('rqFontPlus');
        if (btnMinus) btnMinus.addEventListener('click', function () { fontSize -= 0.15; applyFont(); });
        if (btnPlus) btnPlus.addEventListener('click', function () { fontSize += 0.15; applyFont(); });

        // Parchment / Night theme toggle
        const themeBtn = document.getElementById('rqMushafThemeBtn');
        if (localStorage.getItem('rq_mushaf_night') === '1') {
            pageEl.classList.add('mushaf-night');
        }
        if (themeBtn) {
            themeBtn.addEventListener('click', function () {
                pageEl.classList.toggle('mushaf-night');
                localStorage.setItem('rq_mushaf_night', pageEl.classList.contains('mushaf-night') ? '1' : '0');
            });
        }

        // Save reading position silently (does NOT mark verses memorized)
        if (isAuth && savePosUrl) {
            const firstAyah = pageEl.querySelector('.rq-ayah-span');
            const vNum = firstAyah ? parseInt(firstAyah.dataset.verseNum || '1', 10) : 1;
            postJSON(savePosUrl, { surah_number: surahNo, verse_number: vNum, mode: mode }).catch(function () {});
        }

        // Verse click -> status popover
        const popover = document.getElementById('rqVersePopover');
        const popTitle = document.getElementById('rqPopTitle');
        const popText = document.getElementById('rqPopVerseText');
        const popClose = document.getElementById('rqPopClose');
        const popBtnsWrap = document.getElementById('rqPopStatusBtns');
        let activeSpan = null;

        function closePopover() {
            if (popover) popover.classList.remove('open');
            activeSpan = null;
        }

        if (popClose) popClose.addEventListener('click', closePopover);
        if (popover) {
            popover.addEventListener('click', function (e) {
                if (e.target === popover) closePopover();
            });
        }

        pageEl.querySelectorAll('.rq-ayah-span').forEach(function (span) {
            span.addEventListener('click', function () {
                activeSpan = span;
                if (popTitle) {
                    popTitle.textContent = 'سورة ' + span.dataset.surahName + ' — الآية ' + span.dataset.verseNum;
                }
                if (popText) popText.textContent = span.textContent;
                const popAudioRow = document.getElementById('rqPopAudioRow');
                const popPlayBtn = document.getElementById('rqPopPlayVerseBtn');
                if (popAudioRow && popPlayBtn && window.rqPlayVerseAudio) {
                    const canPlay = window.rqHasVerseAudio && window.rqHasVerseAudio(
                        parseInt(span.dataset.surahNum || '0', 10),
                        parseInt(span.dataset.verseNum || '0', 10)
                    );
                    popAudioRow.style.display = canPlay ? 'block' : 'none';
                    popPlayBtn.onclick = function () {
                        window.rqPlayVerseAudio(parseInt(span.dataset.verseNum || '1', 10));
                        closePopover();
                    };
                }
                const studyBox = document.getElementById('rqPopStudyBox');
                if (studyBox) {
                    studyBox.style.display = 'none';
                    studyBox.innerHTML = '';
                    fetch('/quran/api/verse/' + span.dataset.verseId + '/study/')
                        .then(function (r) { return r.json(); })
                        .then(function (d) {
                            if (!d || !d.ok || (!d.tafsirs.length && !d.vocabulary.length)) return;
                            let html = '';
                            if (d.vocabulary && d.vocabulary.length) {
                                html += '<div class="rq-vocab-block" style="margin-bottom:0.6rem;padding:0.65rem 0.8rem;">' +
                                    '<div class="rq-vocab-title"><i class="fas fa-language"></i> شرح المفردات:</div>' +
                                    d.vocabulary.map(function (v) {
                                        return '<div class="rq-vocab-item"><span class="rq-vocab-word">' + escapeHtml(v.word) + ':</span> ' + escapeHtml(v.meaning) + '</div>';
                                    }).join('') + '</div>';
                            }
                            if (d.tafsirs && d.tafsirs.length) {
                                html += '<div class="rq-pop-tabs">' + d.tafsirs.map(function (t, i) {
                                    return '<button type="button" class="rq-pop-tab' + (i === 0 ? ' active' : '') + '" data-pt="' + i + '">' + escapeHtml(t.name) + '</button>';
                                }).join('') + '</div>';
                                html += '<div id="rqPopTafsirBody" style="font-size:0.84rem;line-height:1.8;">' + escapeHtml(d.tafsirs[0].text) + '</div>';
                            }
                            studyBox.innerHTML = html;
                            studyBox.style.display = 'block';
                            studyBox.querySelectorAll('.rq-pop-tab').forEach(function (tb) {
                                tb.addEventListener('click', function () {
                                    const idx = parseInt(tb.dataset.pt, 10);
                                    studyBox.querySelectorAll('.rq-pop-tab').forEach(function (x) { x.classList.toggle('active', x === tb); });
                                    const bd = document.getElementById('rqPopTafsirBody');
                                    if (bd && d.tafsirs[idx]) bd.textContent = d.tafsirs[idx].text;
                                });
                            });
                        })
                        .catch(function () {});
                }
                if (popBtnsWrap) {
                    const cur = span.dataset.status || 'not_started';
                    popBtnsWrap.querySelectorAll('.rq-status-btn').forEach(function (b) {
                        b.classList.toggle('active', b.dataset.status === cur);
                    });
                }
                if (popover) popover.classList.add('open');
            });
        });

        if (popBtnsWrap && isAuth) {
            popBtnsWrap.querySelectorAll('.rq-status-btn').forEach(function (btn) {
                btn.addEventListener('click', async function () {
                    if (!activeSpan) return;
                    const newStatus = btn.dataset.status;
                    const verseId = parseInt(activeSpan.dataset.verseId, 10);
                    const data = await postJSON(statusUrl, { verse_id: verseId, status: newStatus });
                    if (data && data.ok) {
                        activeSpan.classList.remove('status-not_started', 'status-memorizing', 'status-memorized', 'status-needs_revision');
                        activeSpan.classList.add('status-' + newStatus);
                        activeSpan.dataset.status = newStatus;
                        popBtnsWrap.querySelectorAll('.rq-status-btn').forEach(function (b) {
                            b.classList.toggle('active', b.dataset.status === newStatus);
                        });
                    }
                });
            });
        }
    }

    /* ----------------------------------------------------------------------
       3. INTERACTIVE MEMORIZATION ENGINE (All 7 Modes)
       ---------------------------------------------------------------------- */
    function initMemorize() {
        const container = document.getElementById('rqMemContainer');
        const versesScript = document.getElementById('rqVersesData');
        if (!container || !versesScript) return;

        const verses = JSON.parse(versesScript.textContent || '[]');
        const allSurahVerses = JSON.parse((document.getElementById('rqAllSurahVersesData') || {}).textContent || '[]');
        const surahName = container.dataset.surahName || '';
        const isAuth = container.dataset.authenticated === '1';
        const statusUrl = container.dataset.statusUrl;

        const surahSelect = document.getElementById('rqMemSurahSelect');
        if (surahSelect) {
            surahSelect.addEventListener('change', function () {
                window.location.href = '/quran/memorize/' + surahSelect.value + '/';
            });
        }

        let currentMode = 'read';
        const modeBtns = document.querySelectorAll('#rqMemModes .rq-mode-btn');
        modeBtns.forEach(function (btn) {
            btn.addEventListener('click', function () {
                modeBtns.forEach(function (b) { b.classList.remove('active'); });
                btn.classList.add('active');
                currentMode = btn.dataset.mode;
                renderVerses();
            });
        });

        function statusButtonsHtml(v) {
            if (!isAuth) {
                return '<span style="font-size:0.8rem;color:var(--rq-ink-muted);">سجّل دخولك لحفظ تقدمك</span>';
            }
            const opts = [
                ['not_started', 'غير محفوظة'],
                ['memorizing', 'قيد الحفظ'],
                ['memorized', 'محفوظة'],
                ['needs_revision', 'تحتاج مراجعة'],
            ];
            return '<div class="rq-status-pills">' + opts.map(function (o) {
                const active = v.status === o[0] ? ' active' : '';
                return '<button type="button" class="rq-status-btn' + active + '" data-verse-id="' + v.id + '" data-status="' + o[0] + '">' + o[1] + '</button>';
            }).join('') + '</div>';
        }

        function attachStatusHandlers(card, v) {
            card.querySelectorAll('.rq-status-btn').forEach(function (btn) {
                btn.addEventListener('click', async function () {
                    const st = btn.dataset.status;
                    const res = await postJSON(statusUrl, { verse_id: v.id, status: st });
                    if (res && res.ok) {
                        v.status = st;
                        card.querySelectorAll('.rq-status-btn').forEach(function (b) {
                            b.classList.toggle('active', b.dataset.status === st);
                        });
                    }
                });
            });
        }

        function shuffleArr(arr) {
            const copy = arr.slice();
            for (let i = copy.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = copy[i];
                copy[i] = copy[j];
                copy[j] = tmp;
            }
            return copy;
        }

        function renderVerses() {
            container.innerHTML = '';
            if (!verses.length) {
                container.innerHTML = '<div class="rq-card" style="text-align:center;">لا توجد آيات في هذا النطاق.</div>';
                return;
            }

            verses.forEach(function (v) {
                const card = document.createElement('article');
                card.className = 'rq-verse-card';

                const canPlayVerse = window.rqHasVerseAudio && window.rqHasVerseAudio(
                    parseInt(container.dataset.surahNumber || '0', 10),
                    v.number
                );
                const playMiniBtn = canPlayVerse
                    ? '<button type="button" class="rq-btn rq-btn-gold rq-btn-sm rq-verse-play-btn" data-play-verse="' + v.number + '" title="استماع للآية"><i class="fas fa-play"></i> استماع</button>'
                    : '';

                const headerHtml =
                    '<div class="rq-status-row">' +
                    '<div style="display:flex;align-items:center;gap:0.55rem;flex-wrap:wrap;">' +
                    '<strong style="color:var(--rq-emerald);">سورة ' + escapeHtml(surahName) + ' — الآية ' + v.number + '</strong>' +
                    playMiniBtn +
                    '</div>' +
                    statusButtonsHtml(v) +
                    '</div>';

                card.dataset.verseNum = String(v.number);
                card.innerHTML = headerHtml;
                const vpBtn = card.querySelector('.rq-verse-play-btn');
                if (vpBtn) {
                    vpBtn.addEventListener('click', function () {
                        if (window.rqPlayVerseAudio) window.rqPlayVerseAudio(v.number);
                    });
                }
                const stage = document.createElement('div');
                stage.className = 'rq-verse-stage quran-text';
                const controls = document.createElement('div');
                controls.style.cssText = 'display:flex;flex-wrap:wrap;gap:0.5rem;justify-content:center;margin-top:0.5rem;';

                if (currentMode === 'read') {
                    stage.textContent = v.text;
                } else if (currentMode === 'hide_all') {
                    let revealed = false;
                    stage.innerHTML = '<span style="font-family:Cairo,sans-serif;font-size:1rem;color:var(--rq-ink-muted);">الآية مخفية — اسمعها في نفسك ثم اضغط «كشف الآية»</span>';
                    const toggleBtn = document.createElement('button');
                    toggleBtn.type = 'button';
                    toggleBtn.className = 'rq-btn rq-btn-outline rq-btn-sm';
                    toggleBtn.innerHTML = '<i class="fas fa-eye"></i> كشف الآية';
                    toggleBtn.addEventListener('click', function () {
                        revealed = !revealed;
                        if (revealed) {
                            stage.textContent = v.text;
                            toggleBtn.innerHTML = '<i class="fas fa-eye-slash"></i> إخفاء الآية';
                        } else {
                            stage.innerHTML = '<span style="font-family:Cairo,sans-serif;font-size:1rem;color:var(--rq-ink-muted);">الآية مخفية — اسمعها في نفسك ثم اضغط «كشف الآية»</span>';
                            toggleBtn.innerHTML = '<i class="fas fa-eye"></i> كشف الآية';
                        }
                    });
                    controls.appendChild(toggleBtn);
                } else if (currentMode === 'reveal_word') {
                    let shown = 0;
                    function drawReveal() {
                        stage.innerHTML = '';
                        v.words.forEach(function (w, idx) {
                            const sp = document.createElement('span');
                            sp.className = 'rq-word-chip' + (idx >= shown ? ' is-hidden' : '');
                            sp.textContent = w;
                            stage.appendChild(sp);
                        });
                    }
                    drawReveal();

                    const nextW = document.createElement('button');
                    nextW.type = 'button';
                    nextW.className = 'rq-btn rq-btn-primary rq-btn-sm';
                    nextW.innerHTML = '<i class="fas fa-plus"></i> كشف الكلمة التالية';
                    nextW.addEventListener('click', function () {
                        if (shown < v.words.length) {
                            shown += 1;
                            drawReveal();
                        }
                    });

                    const resetW = document.createElement('button');
                    resetW.type = 'button';
                    resetW.className = 'rq-btn rq-btn-outline rq-btn-sm';
                    resetW.innerHTML = '<i class="fas fa-redo"></i> إعادة الإخفاء';
                    resetW.addEventListener('click', function () {
                        shown = 0;
                        drawReveal();
                    });

                    controls.appendChild(nextW);
                    controls.appendChild(resetW);
                } else if (currentMode === 'hide_selected') {
                    v.words.forEach(function (w) {
                        const sp = document.createElement('span');
                        sp.className = 'rq-word-chip';
                        sp.textContent = w;
                        sp.title = 'اضغط لإخفاء أو إظهار هذه الكلمة';
                        sp.addEventListener('click', function () {
                            sp.classList.toggle('is-hidden');
                        });
                        stage.appendChild(sp);
                    });
                    const hint = document.createElement('span');
                    hint.style.cssText = 'font-size:0.82rem;color:var(--rq-ink-muted);';
                    hint.textContent = 'اضغط على أي كلمة لإخفائها أو إظهارها أثناء الحفظ.';
                    controls.appendChild(hint);
                } else if (currentMode === 'missing_words') {
                    const hideIdx = Math.floor(Math.random() * v.words.length);
                    const targetWord = v.words[hideIdx];
                    let solved = false;

                    function drawMissing() {
                        stage.innerHTML = '';
                        v.words.forEach(function (w, i) {
                            const sp = document.createElement('span');
                            sp.className = 'rq-word-chip' + (i === hideIdx && !solved ? ' is-hidden' : '');
                            sp.textContent = w;
                            stage.appendChild(sp);
                        });
                    }
                    drawMissing();

                    // Build 4 real word choices from the Surah's verses
                    const pool = [];
                    verses.forEach(function (ov) {
                        ov.words.forEach(function (ow) {
                            if (ow !== targetWord && pool.indexOf(ow) === -1) pool.push(ow);
                        });
                    });
                    const distractors = shuffleArr(pool).slice(0, 3);
                    const choices = shuffleArr([targetWord].concat(distractors));

                    choices.forEach(function (ch) {
                        const b = document.createElement('button');
                        b.type = 'button';
                        b.className = 'rq-btn rq-btn-outline quran-text';
                        b.style.fontSize = '1.35rem';
                        b.textContent = ch;
                        b.addEventListener('click', function () {
                            if (ch === targetWord) {
                                solved = true;
                                drawMissing();
                                b.style.borderColor = '#10b981';
                                b.style.background = 'rgba(16,185,129,0.18)';
                            } else {
                                b.style.borderColor = '#d97706';
                            }
                        });
                        controls.appendChild(b);
                    });
                } else if (currentMode === 'arrange') {
                    let chosen = [];
                    const shuffled = shuffleArr(v.words);
                    const feedback = document.createElement('div');
                    feedback.style.cssText = 'width:100%;text-align:center;font-size:0.88rem;font-weight:700;margin-top:0.35rem;';

                    function drawArrange() {
                        stage.innerHTML = chosen.length
                            ? chosen.map(function (w) { return '<span class="rq-word-chip">' + escapeHtml(w) + '</span>'; }).join(' ')
                            : '<span style="font-family:Cairo,sans-serif;font-size:0.95rem;color:var(--rq-ink-muted);">اضغط على الكلمات بالترتيب الصحيح لبناء الآية</span>';
                    }
                    drawArrange();

                    shuffled.forEach(function (w) {
                        const b = document.createElement('button');
                        b.type = 'button';
                        b.className = 'rq-btn rq-btn-outline quran-text';
                        b.style.fontSize = '1.3rem';
                        b.textContent = w;
                        b.addEventListener('click', function () {
                            const expected = v.words[chosen.length];
                            if (w === expected) {
                                chosen.push(w);
                                b.disabled = true;
                                b.style.opacity = '0.35';
                                drawArrange();
                                if (chosen.length === v.words.length) {
                                    feedback.style.color = '#0f7653';
                                    feedback.textContent = 'أحسنت! تم ترتيب الآية الكريمة بدقة.';
                                }
                            } else {
                                feedback.style.color = '#c26d18';
                                feedback.textContent = 'حاول مرة أخرى — تأمّل الكلمة التالية في ترتيب الآية.';
                            }
                        });
                        controls.appendChild(b);
                    });
                    controls.appendChild(feedback);
                } else if (currentMode === 'neighbor') {
                    const idx = allSurahVerses.findIndex(function (x) { return x.id === v.id; });
                    const askNext = idx < allSurahVerses.length - 1;
                    const target = askNext ? allSurahVerses[idx + 1] : (idx > 0 ? allSurahVerses[idx - 1] : null);
                    stage.textContent = v.text;

                    if (target) {
                        const qLabel = document.createElement('div');
                        qLabel.style.cssText = 'width:100%;text-align:center;font-size:0.88rem;font-weight:700;color:var(--rq-emerald);';
                        qLabel.textContent = askNext ? 'اختر الآية التالية مباشرة:' : 'اختر الآية السابقة مباشرة:';
                        controls.appendChild(qLabel);

                        const others = shuffleArr(allSurahVerses.filter(function (x) {
                            return x.id !== v.id && x.id !== target.id;
                        })).slice(0, 2);
                        const opts = shuffleArr([target].concat(others));

                        opts.forEach(function (opt) {
                            const b = document.createElement('button');
                            b.type = 'button';
                            b.className = 'rq-option-btn quran-text';
                            b.style.width = '100%';
                            b.textContent = opt.text;
                            b.addEventListener('click', function () {
                                if (opt.id === target.id) {
                                    b.classList.add('correct');
                                } else {
                                    b.classList.add('wrong');
                                }
                            });
                            controls.appendChild(b);
                        });
                    }
                }

                card.appendChild(stage);
                if (controls.childNodes.length) card.appendChild(controls);
                attachStatusHandlers(card, v);
                container.appendChild(card);
            });
        }

        renderVerses();
    }

    /* ----------------------------------------------------------------------
       4. SMART SPACED-REPETITION REVISION
       ---------------------------------------------------------------------- */
    function initRevision() {
        const app = document.getElementById('rqRevisionApp');
        const queueEl = document.getElementById('rqRevQueueData');
        if (!app || !queueEl) return;

        const queue = JSON.parse(queueEl.textContent || '[]');
        if (!queue.length) return;

        const submitUrl = app.dataset.submitUrl;
        const metaEl = document.getElementById('rqRevMeta');
        const counterEl = document.getElementById('rqRevCounter');
        const verseBox = document.getElementById('rqRevVerseBox');
        const revealWrap = document.getElementById('rqRevRevealWrap');
        const gradeWrap = document.getElementById('rqRevGradeWrap');
        const feedbackEl = document.getElementById('rqRevFeedback');
        const dueCountEl = document.getElementById('rqRevDueCount');

        let idx = 0;

        function showCurrent() {
            if (idx >= queue.length) {
                app.innerHTML =
                    '<div style="text-align:center;padding:2rem 1rem;">' +
                    '<div style="font-size:2.4rem;color:var(--rq-gold);margin-bottom:0.6rem;"><i class="fas fa-check-circle"></i></div>' +
                    '<h3 style="margin:0 0 0.5rem;">بارك الله فيك — أتممت مراجعة اليوم!</h3>' +
                    '<p style="color:var(--rq-ink-muted);margin-bottom:1.1rem;">تم تحديث جدول المراجعة الذكية تلقائياً لكل آية حسب إتقانك لها.</p>' +
                    '<a href="/quran/" class="rq-btn rq-btn-primary">العودة إلى الرئيسية</a>' +
                    '</div>';
                return;
            }
            const item = queue[idx];
            metaEl.textContent = 'سورة ' + item.surah_name + ' — الآية ' + item.verse_number +
                (item.is_difficult ? ' • (تحتاج تركيزاً)' : '');
            counterEl.textContent = 'آية ' + (idx + 1) + ' من ' + queue.length;
            verseBox.innerHTML = '<span style="font-family:Cairo,sans-serif;font-size:1rem;color:var(--rq-ink-muted);">الآية مخفية — تذكّرها ثم اكشفها للتحقق</span>';
            revealWrap.style.display = 'flex';
            gradeWrap.style.display = 'none';
            feedbackEl.classList.remove('show');
        }

        const hintBtn = document.getElementById('rqRevHintBtn');
        const revealBtn = document.getElementById('rqRevRevealBtn');

        if (hintBtn) {
            hintBtn.addEventListener('click', function () {
                const item = queue[idx];
                if (item && item.words && item.words.length) {
                    verseBox.textContent = item.words[0] + ' ...';
                }
            });
        }

        if (revealBtn) {
            revealBtn.addEventListener('click', function () {
                const item = queue[idx];
                if (!item) return;
                verseBox.textContent = item.text;
                revealWrap.style.display = 'none';
                gradeWrap.style.display = 'block';
            });
        }

        gradeWrap.querySelectorAll('button[data-quality]').forEach(function (btn) {
            btn.addEventListener('click', async function () {
                const item = queue[idx];
                if (!item) return;
                const quality = btn.dataset.quality;
                const res = await postJSON(submitUrl, { verse_id: item.verse_id, quality: quality });
                if (res && res.ok) {
                    const msg = quality === 'good'
                        ? 'ممتاز! تم توسيع الفاصل الزمني للمراجعة القادمة إلى ' + res.interval_days + ' يوم.'
                        : (quality === 'hard'
                            ? 'جيد — سنعيد تذكيرك بهذه الآية قريباً لتثبيتها.'
                            : 'لا بأس أبداً — تمت جدولة الآية ضمن أولويات المراجعة لتثبيتها بإذن الله.');
                    feedbackEl.textContent = msg;
                    feedbackEl.classList.add('show');
                    idx += 1;
                    if (dueCountEl) dueCountEl.textContent = String(Math.max(0, queue.length - idx));
                    setTimeout(showCurrent, 900);
                }
            });
        });

        showCurrent();
    }

    /* ----------------------------------------------------------------------
       5. INTERACTIVE VERIFIED-TEXT QURAN CHALLENGES
       ---------------------------------------------------------------------- */
    function initChallenges() {
        const arena = document.getElementById('rqChalArena');
        const menu = document.getElementById('rqChalMenu');
        if (!arena || !menu) return;

        const genUrl = arena.dataset.generateUrl;
        const completeUrl = arena.dataset.completeUrl;
        const isAuth = arena.dataset.authenticated === '1';
        const scopeSelect = document.getElementById('rqChalSurahScope');

        const titleEl = document.getElementById('rqChalTitle');
        const refEl = document.getElementById('rqChalRef');
        const stepEl = document.getElementById('rqChalStep');
        const promptEl = document.getElementById('rqChalPrompt');
        const stemEl = document.getElementById('rqChalStem');
        const interEl = document.getElementById('rqChalInteractive');
        const fbEl = document.getElementById('rqChalFeedback');
        const nextBtn = document.getElementById('rqChalNextBtn');
        const backBtn = document.getElementById('rqChalBackBtn');

        let sessionQuestions = [];
        let sessionMeta = {};
        let qIndex = 0;
        let correctCount = 0;

        if (backBtn) {
            backBtn.addEventListener('click', function () {
                arena.style.display = 'none';
                menu.style.display = 'grid';
            });
        }

        document.querySelectorAll('.rq-start-chal-btn').forEach(function (btn) {
            btn.addEventListener('click', async function () {
                const cType = btn.dataset.type;
                const surah = scopeSelect ? scopeSelect.value : '';
                const url = genUrl + '?type=' + encodeURIComponent(cType) + (surah ? '&surah=' + encodeURIComponent(surah) : '');
                const res = await fetch(url);
                const data = await res.json();
                if (!data || !data.ok || !data.questions.length) return;

                sessionQuestions = data.questions;
                sessionMeta = data.meta || {};
                qIndex = 0;
                correctCount = 0;
                menu.style.display = 'none';
                arena.style.display = 'block';
                renderQuestion();
            });
        });

        function showFeedback(isCorrect, fullVerse) {
            fbEl.innerHTML =
                '<div style="font-weight:700;margin-bottom:0.45rem;color:' + (isCorrect ? '#0f7653' : '#b45309') + ';">' +
                (isCorrect ? 'أحسنت! إجابة صحيحة بفضل الله.' : 'محاولة طيبة — تأمّل الآية الكريمة بصيغتها الصحيحة:') +
                '</div>' +
                '<div class="quran-text" style="font-size:1.55rem;line-height:2;text-align:center;">' + escapeHtml(fullVerse) + '</div>';
            fbEl.classList.add('show');
            nextBtn.style.display = 'inline-flex';
            nextBtn.textContent = (qIndex + 1 >= sessionQuestions.length) ? 'إنهاء الجلسة' : 'السؤال التالي';
        }

        function renderQuestion() {
            if (qIndex >= sessionQuestions.length) {
                if (isAuth && completeUrl) {
                    postJSON(completeUrl, {}).catch(function () {});
                }
                titleEl.textContent = sessionMeta.title_ar || 'اكتملت الجلسة';
                refEl.textContent = '';
                stepEl.textContent = '';
                promptEl.textContent = '';
                stemEl.innerHTML =
                    '<div style="font-family:Cairo,sans-serif;font-size:1.15rem;line-height:1.9;">' +
                    '<div style="font-size:2rem;color:var(--rq-gold);margin-bottom:0.4rem;"><i class="fas fa-award"></i></div>' +
                    '<strong>أتممت جلسة التحدي بنجاح!</strong><br>' +
                    'الإجابات الصحيحة: <strong>' + correctCount + '</strong> من <strong>' + sessionQuestions.length + '</strong>' +
                    '</div>';
                interEl.innerHTML = '';
                fbEl.classList.remove('show');
                nextBtn.style.display = 'none';
                return;
            }

            const q = sessionQuestions[qIndex];
            titleEl.textContent = sessionMeta.title_ar || '';
            refEl.textContent = 'سورة ' + q.surah_name + ' — الآية ' + q.verse_number;
            stepEl.textContent = 'سؤال ' + (qIndex + 1) + ' من ' + sessionQuestions.length;
            promptEl.textContent = q.prompt_label || '';
            interEl.innerHTML = '';
            fbEl.classList.remove('show');
            nextBtn.style.display = 'none';

            let answered = false;

            if (q.type === 'missing_word') {
                stemEl.textContent = q.display_words.join(' ');
                const grid = document.createElement('div');
                grid.className = 'rq-options-grid';
                q.options.forEach(function (opt) {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'rq-option-btn quran-text';
                    b.textContent = opt;
                    b.addEventListener('click', function () {
                        if (answered) return;
                        answered = true;
                        const ok = (opt === q.answer);
                        if (ok) correctCount += 1;
                        b.classList.add(ok ? 'correct' : 'wrong');
                        showFeedback(ok, q.full_verse);
                    });
                    grid.appendChild(b);
                });
                interEl.appendChild(grid);
            } else if (q.type === 'arrange_words') {
                const chosen = [];
                function drawChosen() {
                    stemEl.innerHTML = chosen.length
                        ? chosen.map(function (w) { return '<span class="rq-word-chip">' + escapeHtml(w) + '</span>'; }).join(' ')
                        : '<span style="font-family:Cairo,sans-serif;font-size:0.98rem;color:var(--rq-ink-muted);">اضغط على الكلمات أدناه بالترتيب الصحيح</span>';
                }
                drawChosen();

                const wrap = document.createElement('div');
                wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:0.55rem;justify-content:center;margin-top:0.8rem;';
                q.shuffled_words.forEach(function (w) {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'rq-option-btn quran-text';
                    b.style.padding = '0.55rem 0.95rem';
                    b.textContent = w;
                    b.addEventListener('click', function () {
                        if (answered) return;
                        const expected = q.correct_order[chosen.length];
                        if (w === expected) {
                            chosen.push(w);
                            b.disabled = true;
                            b.style.opacity = '0.35';
                            drawChosen();
                            if (chosen.length === q.correct_order.length) {
                                answered = true;
                                correctCount += 1;
                                showFeedback(true, q.full_verse);
                            }
                        } else {
                            b.classList.add('wrong');
                            setTimeout(function () { b.classList.remove('wrong'); }, 500);
                        }
                    });
                    wrap.appendChild(b);
                });
                interEl.appendChild(wrap);
            } else if (q.type === 'spot_error') {
                stemEl.innerHTML = '<span style="font-family:Cairo,sans-serif;font-size:0.98rem;color:var(--rq-ink-muted);">اختر البطاقة التي تحمل الكلمة الدخيلة من سورة أخرى:</span>';
                const wrap = document.createElement('div');
                wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:0.55rem;justify-content:center;margin-top:0.8rem;';
                q.cards.forEach(function (word, idx) {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'rq-option-btn quran-text';
                    b.style.padding = '0.55rem 0.95rem';
                    b.textContent = word;
                    b.addEventListener('click', function () {
                        if (answered) return;
                        answered = true;
                        const ok = (idx === q.intruder_index);
                        if (ok) correctCount += 1;
                        b.classList.add(ok ? 'correct' : 'wrong');
                        showFeedback(ok, q.full_verse);
                    });
                    wrap.appendChild(b);
                });
                interEl.appendChild(wrap);
            } else {
                // continuation, next_verse, verse_opening
                stemEl.textContent = q.stem || '';
                const grid = document.createElement('div');
                grid.className = 'rq-options-grid';
                if (q.type === 'next_verse') grid.style.gridTemplateColumns = '1fr';
                q.options.forEach(function (opt) {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'rq-option-btn quran-text';
                    b.textContent = opt;
                    b.addEventListener('click', function () {
                        if (answered) return;
                        answered = true;
                        const ok = (opt === q.answer);
                        if (ok) correctCount += 1;
                        b.classList.add(ok ? 'correct' : 'wrong');
                        showFeedback(ok, q.full_verse);
                    });
                    grid.appendChild(b);
                });
                interEl.appendChild(grid);
            }
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', function () {
                qIndex += 1;
                renderQuestion();
            });
        }
    }

    /* ----------------------------------------------------------------------
       6. PROGRESS: Goal Settings & Shareable Achievement Card Download/Copy
       ---------------------------------------------------------------------- */
    function initProgress() {
        const goalForm = document.getElementById('rqGoalForm');
        if (goalForm) {
            goalForm.addEventListener('submit', async function (e) {
                e.preventDefault();
                const goalVal = parseInt(document.getElementById('rqDailyGoalInput').value || '5', 10);
                const remVal = document.getElementById('rqReminderInput').checked;
                const msgEl = document.getElementById('rqGoalSavedMsg');
                const res = await postJSON(goalForm.dataset.url, {
                    daily_goal_verses: goalVal,
                    reminder_enabled: remVal,
                });
                if (res && res.ok && msgEl) {
                    msgEl.textContent = 'تم حفظ إعداداتك بنجاح.';
                    setTimeout(function () { msgEl.textContent = ''; }, 3000);
                }
            });
        }

        const shareCard = document.getElementById('rqShareCard');
        const dlBtn = document.getElementById('rqDownloadCardBtn');
        const copyBtn = document.getElementById('rqCopySummaryBtn');

        if (shareCard && copyBtn) {
            copyBtn.addEventListener('click', function () {
                const txt =
                    'رِفْقَةُ القُرْآن • CoffeDZ\n' +
                    'رحلة ' + shareCard.dataset.username + ' مع جزء عمّ (رواية حفص عن عاصم):\n' +
                    '• ' + shareCard.dataset.memorized + ' آية محفوظة من ' + shareCard.dataset.total + ' (' + shareCard.dataset.percent + '%)\n' +
                    '• ' + shareCard.dataset.surahs + ' سورة مكتملة من 37 سورة';
                if (navigator.clipboard) {
                    navigator.clipboard.writeText(txt).then(function () {
                        copyBtn.innerHTML = '<i class="fas fa-check"></i> تم النسخ';
                        setTimeout(function () {
                            copyBtn.innerHTML = '<i class="fas fa-copy"></i> نسخ ملخص الإنجاز';
                        }, 2200);
                    });
                }
            });
        }

        if (shareCard && dlBtn) {
            dlBtn.addEventListener('click', function () {
                const canvas = document.createElement('canvas');
                canvas.width = 960;
                canvas.height = 540;
                const ctx = canvas.getContext('2d');

                const grad = ctx.createLinearGradient(0, 0, 960, 540);
                grad.addColorStop(0, '#062d22');
                grad.addColorStop(0.6, '#0b4635');
                grad.addColorStop(1, '#14634b');
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, 960, 540);

                ctx.strokeStyle = '#c89b3c';
                ctx.lineWidth = 6;
                ctx.strokeRect(24, 24, 912, 492);
                ctx.lineWidth = 2;
                ctx.strokeRect(38, 38, 884, 464);

                ctx.textAlign = 'center';
                ctx.direction = 'rtl';

                ctx.fillStyle = '#e7cb85';
                ctx.font = 'bold 26px Cairo, sans-serif';
                ctx.fillText('رِفْقَةُ القُرْآن • CoffeDZ', 480, 108);

                ctx.fillStyle = '#fbf6ea';
                ctx.font = 'bold 38px Cairo, sans-serif';
                ctx.fillText('رحلة ' + shareCard.dataset.username + ' مع جزء عمّ', 480, 185);

                ctx.fillStyle = '#e7cb85';
                ctx.font = 'bold 64px Cairo, sans-serif';
                ctx.fillText(shareCard.dataset.memorized + ' آية محفوظة', 480, 285);

                ctx.fillStyle = '#fbf6ea';
                ctx.font = '28px Cairo, sans-serif';
                ctx.fillText(
                    shareCard.dataset.surahs + ' سورة مكتملة من 37 • ' + shareCard.dataset.percent + '% من جزء عمّ',
                    480,
                    360
                );

                ctx.fillStyle = 'rgba(231, 203, 133, 0.85)';
                ctx.font = '22px Cairo, sans-serif';
                ctx.fillText('رحلة نحفظ فيها كلام الله، ونقترب منه آيةً بعد آية • رواية حفص عن عاصم', 480, 445);

                const link = document.createElement('a');
                link.download = 'rifqat-alquran-' + shareCard.dataset.username + '.png';
                link.href = canvas.toDataURL('image/png');
                link.click();
            });
        }
    }

    /* ----------------------------------------------------------------------
       7. RECITATION & TAJWEED AUDIO PLAYER (Unified with Site-Wide Global Audio!)
       ---------------------------------------------------------------------- */
    function initAudioPlayer() {
        const playerEl = document.getElementById('rqAudioPlayer');
        const catalogEl = document.getElementById('rqAudioCatalogData');
        if (!playerEl || !catalogEl || !window.CoffeDZQuranAudio) return;

        let catalog = null;
        try { catalog = JSON.parse(catalogEl.textContent || '{}'); } catch (_) { return; }
        if (!catalog || !catalog.has_audio || !catalog.reciters || !catalog.reciters.length) return;

        const G = window.CoffeDZQuranAudio;
        const recSelect = document.getElementById('rqReciterSelect');
        const modeToggle = document.getElementById('rqPlayModeToggle');
        const playBtn = document.getElementById('rqAudioPlayPause');
        const prevBtn = document.getElementById('rqAudioPrev');
        const nextBtn = document.getElementById('rqAudioNext');
        const stopBtn = document.getElementById('rqAudioStop');
        const seekEl = document.getElementById('rqAudioSeek');
        const curTimeEl = document.getElementById('rqAudioCurTime');
        const durTimeEl = document.getElementById('rqAudioDurTime');
        const repeatEl = document.getElementById('rqAudioRepeat');
        const speedEl = document.getElementById('rqAudioSpeed');
        const nowEl = document.getElementById('rqAudioNowPlaying');

        const savedSlug = localStorage.getItem('rq_reciter_slug') || '';
        recSelect.innerHTML = catalog.reciters.map(function (r) {
            const sel = r.slug === savedSlug ? ' selected' : '';
            return '<option value="' + escapeHtml(r.slug) + '"' + sel + '>' + escapeHtml(r.name_ar) + '</option>';
        }).join('');

        let currentReciter = catalog.reciters.find(function (r) { return r.slug === recSelect.value; }) || catalog.reciters[0];
        let playMode = currentReciter.has_verses ? 'verses' : 'full';
        let startedThisSurah = false;

        // Detect Surah Arabic name from page heading or fallback
        const surahHeading = document.querySelector('.rq-surah-banner h2, .rq-surah-info-head h2');
        const surahNameAr = surahHeading ? surahHeading.textContent.replace(/^.*سورة\s+/, '').trim() : String(catalog.surah_number);

        function fmtTime(sec) {
            if (!isFinite(sec) || sec < 0) return '0:00';
            const m = Math.floor(sec / 60);
            const s = Math.floor(sec % 60);
            return m + ':' + (s < 10 ? '0' : '') + s;
        }

        function refreshModeButtons() {
            if (playMode === 'verses' && !currentReciter.has_verses && currentReciter.has_full) playMode = 'full';
            if (playMode === 'full' && !currentReciter.has_full && currentReciter.has_verses) playMode = 'verses';
            if (modeToggle) {
                modeToggle.querySelectorAll('.rq-seg-opt').forEach(function (b) {
                    const m = b.dataset.playmode;
                    b.classList.toggle('active', m === playMode);
                    b.disabled = (m === 'verses' && !currentReciter.has_verses) || (m === 'full' && !currentReciter.has_full);
                });
            }
            if (prevBtn) prevBtn.style.display = playMode === 'verses' ? '' : 'none';
            if (nextBtn) nextBtn.style.display = playMode === 'verses' ? '' : 'none';
        }
        refreshModeButtons();

        function highlightVerse(vNum) {
            document.querySelectorAll('.rq-ayah-span.is-reciting, .rq-verse-card.is-reciting').forEach(function (el) {
                el.classList.remove('is-reciting');
            });
            if (!vNum) return;
            const span = document.querySelector(
                '.rq-ayah-span[data-surah-num="' + catalog.surah_number + '"][data-verse-num="' + vNum + '"]'
            );
            if (span) {
                span.classList.add('is-reciting');
                span.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
            const card = document.querySelector('.rq-verse-card[data-verse-num="' + vNum + '"]');
            if (card) {
                card.classList.add('is-reciting');
                card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }

        function startInGlobal(verseNum) {
            startedThisSurah = true;
            G.start({
                surahNumber: catalog.surah_number,
                surahName: surahNameAr,
                reciterSlug: currentReciter.slug,
                reciterName: currentReciter.name_ar,
                playMode: playMode,
                fullUrl: currentReciter.full_url,
                versesMap: currentReciter.verses || {},
                verseNumber: verseNum,
                speed: parseFloat(speedEl ? speedEl.value : '1') || 1,
                repeatTarget: parseInt(repeatEl ? repeatEl.value : '1', 10),
                autoPlay: true,
            });
        }

        // Sync in-page UI & verse highlighting with the unified site-wide engine
        function syncFromGlobal(snap) {
            if (!snap || Number(snap.surahNumber) !== Number(catalog.surah_number) || !snap.active) {
                highlightVerse(null);
                return;
            }
            startedThisSurah = true;
            if (playBtn) {
                playBtn.innerHTML = !snap.paused
                    ? '<i class="fas fa-pause"></i> <span>إيقاف مؤقت</span>'
                    : '<i class="fas fa-play"></i> <span>تشغيل</span>';
            }
            if (nowEl) {
                nowEl.textContent = snap.reciterName + (snap.playMode === 'verses' && snap.verseNumber ? ' • الآية ' + snap.verseNumber : ' • السورة كاملة');
            }
            if (curTimeEl) curTimeEl.textContent = fmtTime(snap.currentTime);
            if (durTimeEl) durTimeEl.textContent = fmtTime(snap.duration);
            if (seekEl && isFinite(snap.duration) && snap.duration > 0) {
                seekEl.value = String(Math.round((snap.currentTime / snap.duration) * 100));
            }
            highlightVerse(!snap.paused && snap.playMode === 'verses' ? snap.verseNumber : null);
        }

        G.subscribe(syncFromGlobal);
        syncFromGlobal(G.getState());

        // Expose helpers for Mushaf popover, Memorize & Tafsir per-verse play buttons
        window.rqHasVerseAudio = function (surahNo, verseNo) {
            return Number(surahNo) === Number(catalog.surah_number) &&
                Boolean(currentReciter && currentReciter.verses && currentReciter.verses[String(verseNo)]);
        };
        window.rqPlayVerseAudio = function (verseNo) {
            if (!currentReciter || !currentReciter.verses || !currentReciter.verses[String(verseNo)]) return;
            playMode = 'verses';
            refreshModeButtons();
            startInGlobal(Number(verseNo));
        };

        recSelect.addEventListener('change', function () {
            currentReciter = catalog.reciters.find(function (r) { return r.slug === recSelect.value; }) || catalog.reciters[0];
            localStorage.setItem('rq_reciter_slug', currentReciter.slug);
            refreshModeButtons();
            if (startedThisSurah && !G.getState().paused) startInGlobal(null);
        });

        if (modeToggle) {
            modeToggle.querySelectorAll('.rq-seg-opt').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    if (btn.disabled) return;
                    playMode = btn.dataset.playmode;
                    refreshModeButtons();
                    if (startedThisSurah && !G.getState().paused) startInGlobal(null);
                });
            });
        }

        playBtn?.addEventListener('click', function () {
            const st = G.getState();
            if (!st.active || Number(st.surahNumber) !== Number(catalog.surah_number) || st.reciterSlug !== currentReciter.slug || st.playMode !== playMode) {
                startInGlobal(null);
            } else {
                G.togglePlay();
            }
        });

        stopBtn?.addEventListener('click', function () { G.stop(); highlightVerse(null); });
        prevBtn?.addEventListener('click', function () { G.prev(); });
        nextBtn?.addEventListener('click', function () { G.next(); });
        speedEl?.addEventListener('change', function () { G.setSpeed(speedEl.value); });
        repeatEl?.addEventListener('change', function () { G.setRepeat(repeatEl.value); });
        seekEl?.addEventListener('input', function () { G.seekPct(parseFloat(seekEl.value)); });
    }

    /* ----------------------------------------------------------------------
       8. TAFSIR & VOCABULARY PAGE INTERACTIONS
       ---------------------------------------------------------------------- */
    function initTafsirPage() {
        const surahSel = document.getElementById('rqTafsirSurahSelect');
        if (surahSel) {
            surahSel.addEventListener('change', function () {
                window.location.href = '/quran/tafsir/' + surahSel.value + '/';
            });
        }

        const switcher = document.getElementById('rqTafsirSwitcher');
        if (switcher) {
            switcher.querySelectorAll('[data-tafsir-filter]').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    const slug = btn.dataset.tafsirFilter;
                    switcher.querySelectorAll('[data-tafsir-filter]').forEach(function (b) {
                        b.classList.toggle('active', b === btn);
                    });
                    document.querySelectorAll('.rq-tafsir-box').forEach(function (box) {
                        box.style.display = (slug === 'all' || box.dataset.tafsirSlug === slug) ? '' : 'none';
                    });
                });
            });
        }

        document.querySelectorAll('.rq-tafsir-play-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                if (window.rqPlayVerseAudio) {
                    window.rqPlayVerseAudio(parseInt(btn.dataset.playVerse || '1', 10));
                }
            });
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        initAudioPlayer();
        initDashboard();
        initMushaf();
        initMemorize();
        initTafsirPage();
        initRevision();
        initChallenges();
        initProgress();
    });
})();
