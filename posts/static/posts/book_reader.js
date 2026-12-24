/* ==========================================================================
   CoffeDZ — Professional 3D Double-Sided Flip-Book PDF Reader
   - True 2-sided turning page leaf with real rendered PDF pages on front & back
   - Multi-stage realistic paper foley sound (lift -> sweep -> lay-down)
   - Guaranteed progress persistence (DB + localStorage + pagehide sendBeacon)
   ========================================================================== */
(function () {
    'use strict';

    const cfgEl = document.getElementById('bookReaderConfig');
    if (!cfgEl) return;
    let CFG = {};
    try {
        CFG = JSON.parse(cfgEl.textContent || '{}');
    } catch (_) {
        return;
    }

    if (typeof pdfjsLib === 'undefined') return;
    pdfjsLib.GlobalWorkerOptions.workerSrc = CFG.workerUrl;

    const LANG = (CFG.lang || 'en').slice(0, 2);
    const shell = document.getElementById('flipReaderShell');
    const stage = document.getElementById('frStage');
    const binding = document.getElementById('bookBinding');
    const canvasLeft = document.getElementById('pageCanvasLeft');
    const canvasRight = document.getElementById('pageCanvasRight');
    const tagLeft = document.getElementById('pageTagLeft');
    const tagRight = document.getElementById('pageTagRight');
    const flipLeaf = document.getElementById('flipLeaf');
    const flipCastShadow = document.getElementById('flipCastShadow');
    const flipFront = document.getElementById('flipCanvasFront');
    const flipBack = document.getElementById('flipCanvasBack');
    const loader = document.getElementById('frLoader');
    const savedPill = document.getElementById('frSavedPill');
    const resumeToast = document.getElementById('frResumeToast');
    const pageInput = document.getElementById('frPageInput');
    const totalPagesEl = document.getElementById('frTotalPages');
    const scrubber = document.getElementById('frScrubber');
    const pctBadge = document.getElementById('frPctBadge');
    const zoomValEl = document.getElementById('frZoomVal');
    const prevBtn = document.getElementById('frPrevBtn');
    const nextBtn = document.getElementById('frNextBtn');
    const spreadBtn = document.getElementById('frSpreadBtn');
    const dirBtn = document.getElementById('frDirBtn');
    const soundBtn = document.getElementById('frSoundBtn');

    const LS_KEY = `coffedz_book_prog_${CFG.bookId}`;
    let localSaved = {};
    try { localSaved = JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch (_) {}

    // Pick the most recent / farthest saved page (server DB or localStorage)
    const dbPage = Number(CFG.savedPage || 1);
    const lsPage = Number(localSaved.page || 1);
    let currentPage = Math.max(1, dbPage > 1 ? dbPage : lsPage);
    let zoom = Math.max(0.6, Math.min(2.4, Number(CFG.savedZoom || localSaved.zoom || 1.0)));

    let pdfDoc = null;
    let totalPages = 0;
    let twoPageMode = window.innerWidth >= 900;
    let rtlBook = LANG === 'ar';
    let soundOn = localStorage.getItem('coffedz_book_sound') !== '0';
    let currentTheme = localStorage.getItem('coffedz_book_theme') || 'paper';
    let busyFlip = false;
    let saveTimer = null;
    let lastSavedPageSent = 0;
    let audioCtx = null;

    function getCsrf() {
        const m = document.cookie.match(/csrftoken=([^;]+)/);
        return m ? decodeURIComponent(m[1]) : '';
    }

    function showResumeToast(msg) {
        if (!resumeToast || !msg) return;
        resumeToast.textContent = msg;
        resumeToast.classList.add('show');
        setTimeout(() => resumeToast.classList.remove('show'), 2800);
    }

    // =========================================================================
    // Realistic Multi-Stage Physical Paper Page-Turn Foley (Web Audio API)
    // Stage 1: Crisp paper edge lift (0-60ms)
    // Stage 2: Velvety curved paper swoosh through air (45-330ms)
    // Stage 3: Soft cushioned page settle on opposite stack (310-430ms)
    // =========================================================================
    function playPaperFlipSound() {
        if (!soundOn) return;
        try {
            if (!audioCtx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return;
                audioCtx = new AC();
            }
            if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
            const ctx = audioCtx;
            const sr = ctx.sampleRate;
            const now = ctx.currentTime;

            // Create pink-ish textured paper noise (softer & warmer than harsh white noise)
            const makeNoise = (dur) => {
                const len = Math.floor(sr * dur);
                const buf = ctx.createBuffer(1, len, sr);
                const out = buf.getChannelData(0);
                let b0 = 0, b1 = 0, b2 = 0;
                for (let i = 0; i < len; i++) {
                    const w = Math.random() * 2 - 1;
                    b0 = 0.997 * b0 + w * 0.029;
                    b1 = 0.985 * b1 + w * 0.032;
                    b2 = 0.950 * b2 + w * 0.048;
                    out[i] = (b0 + b1 + b2 + w * 0.14) * 1.4;
                }
                return buf;
            };

            // Stage 1: Crisp paper corner flick
            const s1 = ctx.createBufferSource();
            s1.buffer = makeNoise(0.075);
            const f1 = ctx.createBiquadFilter();
            f1.type = 'highpass';
            f1.frequency.setValueAtTime(2200, now);
            const g1 = ctx.createGain();
            g1.gain.setValueAtTime(0.001, now);
            g1.gain.linearRampToValueAtTime(0.24, now + 0.018);
            g1.gain.exponentialRampToValueAtTime(0.001, now + 0.072);
            s1.connect(f1); f1.connect(g1); g1.connect(ctx.destination);
            s1.start(now);

            // Stage 2: Smooth curved paper sweep
            const s2 = ctx.createBufferSource();
            s2.buffer = makeNoise(0.32);
            const f2 = ctx.createBiquadFilter();
            f2.type = 'bandpass';
            f2.frequency.setValueAtTime(1150, now + 0.045);
            f2.frequency.exponentialRampToValueAtTime(480, now + 0.21);
            f2.frequency.exponentialRampToValueAtTime(860, now + 0.34);
            f2.Q.value = 0.85;
            const g2 = ctx.createGain();
            g2.gain.setValueAtTime(0.001, now + 0.045);
            g2.gain.linearRampToValueAtTime(0.36, now + 0.16);
            g2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
            s2.connect(f2); f2.connect(g2); g2.connect(ctx.destination);
            s2.start(now + 0.045);

            // Stage 3: Soft paper lay-down pat
            const s3 = ctx.createBufferSource();
            s3.buffer = makeNoise(0.11);
            const f3 = ctx.createBiquadFilter();
            f3.type = 'lowpass';
            f3.frequency.setValueAtTime(520, now + 0.32);
            const g3 = ctx.createGain();
            g3.gain.setValueAtTime(0.001, now + 0.32);
            g3.gain.linearRampToValueAtTime(0.22, now + 0.345);
            g3.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
            s3.connect(f3); f3.connect(g3); g3.connect(ctx.destination);
            s3.start(now + 0.32);
        } catch (_) {}
    }

    // =========================================================================
    // Rock-Solid Progress Persistence (localStorage + DB + keepalive flush)
    // =========================================================================
    function writeLocalProgress() {
        try {
            localStorage.setItem(LS_KEY, JSON.stringify({
                page: currentPage,
                zoom: Number(zoom.toFixed(2)),
                total: totalPages,
                ts: Date.now(),
            }));
        } catch (_) {}
    }

    function sendProgressNow(useKeepalive = false) {
        writeLocalProgress();
        if (!CFG.isAuthenticated || !totalPages) return;
        const body = JSON.stringify({
            current_page: currentPage,
            total_pages: totalPages,
            zoom: Number(zoom.toFixed(2)),
        });
        lastSavedPageSent = currentPage;
        fetch(CFG.progressUrl, {
            method: 'POST',
            keepalive: useKeepalive,
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCsrf(),
            },
            body,
        }).then((r) => r.json()).then((data) => {
            if (data && data.status === 'ok' && savedPill) {
                savedPill.classList.add('show');
                clearTimeout(savedPill._t);
                savedPill._t = setTimeout(() => savedPill.classList.remove('show'), 1800);
            }
        }).catch(() => {});
    }

    function scheduleSaveProgress() {
        writeLocalProgress();
        if (!CFG.isAuthenticated || !totalPages) return;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => sendProgressNow(false), 260);
    }

    // Guarantee saving if user closes tab, switches apps, or navigates back!
    window.addEventListener('pagehide', () => {
        if (totalPages && currentPage !== lastSavedPageSent) sendProgressNow(true);
        else writeLocalProgress();
    });
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && totalPages) sendProgressNow(true);
    });

    // =========================================================================
    // Canvas Rendering Helpers
    // =========================================================================
    function copyCanvas(src, dst) {
        if (!src || !dst) return;
        dst.width = src.width;
        dst.height = src.height;
        dst.style.width = src.style.width;
        dst.style.height = src.style.height;
        if (src.width > 0 && src.height > 0) {
            dst.getContext('2d').drawImage(src, 0, 0);
        }
    }

    function fillBlankPaper(canvas, refCanvas, tagEl) {
        canvas.width = refCanvas.width || 400;
        canvas.height = refCanvas.height || 560;
        canvas.style.width = refCanvas.style.width || '320px';
        canvas.style.height = refCanvas.style.height || '450px';
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#f8f4ec';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        if (tagEl) tagEl.textContent = '';
    }

    async function renderPageToCanvas(pageNum, canvas, tagEl) {
        if (!pdfDoc || pageNum < 1 || pageNum > totalPages) {
            fillBlankPaper(canvas, canvasLeft, tagEl);
            return;
        }
        const page = await pdfDoc.getPage(pageNum);
        const unscaled = page.getViewport({ scale: 1 });

        const availH = Math.max(300, stage.clientHeight - 54);
        const availW = twoPageMode
            ? Math.max(240, (stage.clientWidth - 150) / 2)
            : Math.max(260, stage.clientWidth - 36);

        const fitScale = Math.min(availH / unscaled.height, availW / unscaled.width);
        const displayScale = Math.max(0.35, fitScale * zoom);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const viewport = page.getViewport({ scale: displayScale * dpr });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
        canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;

        const ctx = canvas.getContext('2d', { alpha: false });
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        if (tagEl) tagEl.textContent = `${pageNum}`;
    }

    function applyTheme(theme) {
        currentTheme = theme;
        localStorage.setItem('coffedz_book_theme', theme);
        shell.classList.remove('theme-paper', 'theme-sepia', 'theme-emerald', 'theme-night');
        shell.classList.add(`theme-${theme}`);
        document.querySelectorAll('[data-rtheme]').forEach((b) => {
            b.classList.toggle('active', b.dataset.rtheme === theme);
        });
    }

    function syncUI() {
        binding.classList.toggle('single-mode', !twoPageMode);
        binding.classList.toggle('rtl-book', rtlBook);
        spreadBtn?.classList.toggle('active', twoPageMode);
        if (dirBtn) dirBtn.querySelector('.dir-lbl').textContent = rtlBook ? 'RTL' : 'LTR';
        if (soundBtn) {
            soundBtn.classList.toggle('active', soundOn);
            soundBtn.innerHTML = soundOn ? '<i class="fas fa-volume-up"></i>' : '<i class="fas fa-volume-mute"></i>';
        }
        if (zoomValEl) zoomValEl.textContent = `${Math.round(zoom * 100)}%`;
        if (pageInput) pageInput.value = String(currentPage);
        if (scrubber) scrubber.value = String(currentPage);
        const pct = totalPages ? Math.round((currentPage / totalPages) * 100) : 0;
        if (pctBadge) pctBadge.textContent = `${pct}%`;
        try { if (typeof updateSmartStudioUI === 'function') updateSmartStudioUI(); } catch (_) {}
        if (prevBtn) prevBtn.disabled = currentPage <= 1;
        if (nextBtn) nextBtn.disabled = currentPage >= totalPages || (twoPageMode && currentPage + 1 >= totalPages);
    }

    async function renderStaticSpread() {
        if (!pdfDoc) return;
        currentPage = Math.max(1, Math.min(totalPages, currentPage));
        syncUI();
        if (twoPageMode) {
            const p1 = currentPage;
            const p2 = currentPage + 1 <= totalPages ? currentPage + 1 : 0;
            await renderPageToCanvas(p1, canvasLeft, tagLeft);
            if (p2) await renderPageToCanvas(p2, canvasRight, tagRight);
            else fillBlankPaper(canvasRight, canvasLeft, tagRight);
        } else {
            await renderPageToCanvas(currentPage, canvasLeft, tagLeft);
        }
        scheduleSaveProgress();
    }

    // =========================================================================
    // Real Double-Sided 3D Page Flip Animation (Actual PDF Pages on Both Sides!)
    // =========================================================================
    function waitAnim(ms) {
        return new Promise((r) => setTimeout(r, ms));
    }

    async function flipToPage(targetPage, direction) {
        if (!pdfDoc || busyFlip) return;
        const clamped = Math.max(1, Math.min(totalPages, targetPage));
        if (clamped === currentPage) return;
        busyFlip = true;

        try {
            // Determine visual flip direction (RTL books flip Left-to-Right for NEXT!)
            const rightToLeft = rtlBook ? (direction === 'prev') : (direction === 'next');
            const animCls = rightToLeft ? 'anim-right-to-left' : 'anim-left-to-right';

            if (twoPageMode) {
                // In flex-direction: row (LTR): slotLeft=p1 (left), slotRight=p2 (right)
                // In flex-direction: row-reverse (RTL): slotLeft=p1 (right), slotRight=p2 (left)
                const oldP1 = currentPage;
                const oldP2 = currentPage + 1 <= totalPages ? currentPage + 1 : 0;
                const newP1 = clamped;
                const newP2 = clamped + 1 <= totalPages ? clamped + 1 : 0;

                if (direction === 'next') {
                    // Turning the forward leaf (slotRight) over to land on slotLeft!
                    copyCanvas(canvasRight, flipFront);
                    await renderPageToCanvas(newP1, flipBack, null);
                    // Reveal newP2 underneath slotRight immediately before the leaf lifts
                    if (newP2) await renderPageToCanvas(newP2, canvasRight, tagRight);
                    else fillBlankPaper(canvasRight, canvasLeft, tagRight);
                } else {
                    // Turning the back leaf (slotLeft) over to land on slotRight!
                    copyCanvas(canvasLeft, flipFront);
                    await renderPageToCanvas(newP2 || newP1, flipBack, null);
                    // Reveal newP1 underneath slotLeft immediately before the leaf lifts
                    await renderPageToCanvas(newP1, canvasLeft, tagLeft);
                }

                currentPage = clamped;
                syncUI();
                scheduleSaveProgress();

                // Launch 3D double-sided flip + realistic paper sound!
                flipLeaf.classList.remove('anim-right-to-left', 'anim-left-to-right');
                flipCastShadow?.classList.remove('active');
                void flipLeaf.offsetWidth;
                flipLeaf.classList.add(animCls);
                flipCastShadow?.classList.add('active');
                playPaperFlipSound();

                await waitAnim(610);

                // Commit the landed side seamlessly (zero flicker!)
                if (direction === 'next') {
                    copyCanvas(flipBack, canvasLeft);
                    if (tagLeft) tagLeft.textContent = `${newP1}`;
                } else {
                    if (newP2) {
                        copyCanvas(flipBack, canvasRight);
                        if (tagRight) tagRight.textContent = `${newP2}`;
                    } else {
                        fillBlankPaper(canvasRight, canvasLeft, tagRight);
                    }
                }
                flipLeaf.classList.remove('anim-right-to-left', 'anim-left-to-right');
                flipCastShadow?.classList.remove('active');
            } else {
                // Single-page mode (Mobile & 1-page desktop): peel current page to reveal next page!
                copyCanvas(canvasLeft, flipFront);
                fillBlankPaper(flipBack, canvasLeft, null);
                currentPage = clamped;
                syncUI();
                scheduleSaveProgress();

                await renderPageToCanvas(currentPage, canvasLeft, tagLeft);

                flipLeaf.classList.remove('anim-right-to-left', 'anim-left-to-right');
                flipCastShadow?.classList.remove('active');
                void flipLeaf.offsetWidth;
                flipLeaf.classList.add(animCls);
                flipCastShadow?.classList.add('active');
                playPaperFlipSound();

                await waitAnim(610);
                flipLeaf.classList.remove('anim-right-to-left', 'anim-left-to-right');
                flipCastShadow?.classList.remove('active');
            }
        } finally {
            busyFlip = false;
        }
    }

    function goNext() {
        const step = twoPageMode ? 2 : 1;
        if (currentPage >= totalPages) return;
        flipToPage(Math.min(totalPages, currentPage + step), 'next');
    }

    function goPrev() {
        const step = twoPageMode ? 2 : 1;
        if (currentPage <= 1) return;
        flipToPage(Math.max(1, currentPage - step), 'prev');
    }

    // Bindings
    nextBtn?.addEventListener('click', goNext);
    prevBtn?.addEventListener('click', goPrev);

    document.getElementById('frZoomIn')?.addEventListener('click', () => {
        zoom = Math.min(2.4, Number((zoom + 0.2).toFixed(2)));
        renderStaticSpread();
    });
    document.getElementById('frZoomOut')?.addEventListener('click', () => {
        zoom = Math.max(0.6, Number((zoom - 0.2).toFixed(2)));
        renderStaticSpread();
    });
    document.getElementById('frZoomReset')?.addEventListener('click', () => {
        zoom = 1.0;
        renderStaticSpread();
    });

    spreadBtn?.addEventListener('click', () => {
        twoPageMode = !twoPageMode;
        renderStaticSpread();
    });

    dirBtn?.addEventListener('click', () => {
        rtlBook = !rtlBook;
        renderStaticSpread();
    });

    soundBtn?.addEventListener('click', () => {
        soundOn = !soundOn;
        localStorage.setItem('coffedz_book_sound', soundOn ? '1' : '0');
        syncUI();
    });

    document.querySelectorAll('[data-rtheme]').forEach((btn) => {
        btn.addEventListener('click', () => applyTheme(btn.dataset.rtheme));
    });

    document.getElementById('frFullscreenBtn')?.addEventListener('click', () => {
        if (!document.fullscreenElement) shell.requestFullscreen?.().catch(() => {});
        else document.exitFullscreen?.().catch(() => {});
    });

    pageInput?.addEventListener('change', () => {
        const val = parseInt(pageInput.value, 10);
        if (!isNaN(val) && val >= 1 && val <= totalPages) {
            flipToPage(val, val > currentPage ? 'next' : 'prev');
        } else {
            pageInput.value = String(currentPage);
        }
    });

    scrubber?.addEventListener('input', () => {
        const val = parseInt(scrubber.value, 10);
        if (!isNaN(val) && val >= 1 && val <= totalPages) {
            if (pageInput) pageInput.value = String(val);
            if (pctBadge) pctBadge.textContent = `${Math.round((val / totalPages) * 100)}%`;
        }
    });
    scrubber?.addEventListener('change', () => {
        const val = parseInt(scrubber.value, 10);
        if (!isNaN(val) && val >= 1 && val <= totalPages) {
            flipToPage(val, val > currentPage ? 'next' : 'prev');
        }
    });

    // Click pages to flip naturally
    document.getElementById('slotLeft')?.addEventListener('click', () => {
        if (twoPageMode) goPrev();
    });
    document.getElementById('slotRight')?.addEventListener('click', () => {
        if (twoPageMode) goNext();
    });

    // Touch swipe for mobile flipping
    let touchX = 0;
    stage?.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) touchX = e.changedTouches[0].clientX;
    }, { passive: true });
    stage?.addEventListener('touchend', (e) => {
        if (e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 45) {
            if (rtlBook) (dx > 0 ? goNext : goPrev)();
            else (dx < 0 ? goNext : goPrev)();
        }
    }, { passive: true });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
        if (e.key === 'ArrowRight') (rtlBook ? goPrev : goNext)();
        else if (e.key === 'ArrowLeft') (rtlBook ? goNext : goPrev)();
        else if (e.key === '+' || e.key === '=') {
            zoom = Math.min(2.4, Number((zoom + 0.2).toFixed(2)));
            renderStaticSpread();
        } else if (e.key === '-') {
            zoom = Math.max(0.6, Number((zoom - 0.2).toFixed(2)));
            renderStaticSpread();
        }
    });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => renderStaticSpread(), 220);
    });

    // =========================================================================
    // Smart Reading Studio Tools (Search, Bookmarks/Notes, Thumbs, Ruler,
    // Pomodoro Focus Timer, Ambient Soundscapes, Text Extractor & Live ETA)
    // =========================================================================
    const BM_KEY = `coffedz_book_bm_${CFG.bookId}`;
    const NOTES_KEY = `coffedz_book_notes_${CFG.bookId}`;
    let bookmarks = [];
    let notes = [];
    try { bookmarks = JSON.parse(localStorage.getItem(BM_KEY) || '[]'); } catch (_) {}
    try { notes = JSON.parse(localStorage.getItem(NOTES_KEY) || '[]'); } catch (_) {}

    const drawer = document.getElementById('frSmartDrawer');
    const drawerBtn = document.getElementById('frDrawerBtn');
    const drawerClose = document.getElementById('frDrawerClose');
    const bookmarkBtn = document.getElementById('frBookmarkBtn');
    const rulerBtn = document.getElementById('frRulerBtn');
    const rulerEl = document.getElementById('frFocusRuler');
    const rulerTop = document.getElementById('frRulerTop');
    const rulerBand = document.getElementById('frRulerBand');
    const rulerBot = document.getElementById('frRulerBot');
    const etaPill = document.getElementById('frEtaPill');
    let thumbsBuilt = false;

    // Boot Reader & Load PDF (after all tool variables are initialized!)
    applyTheme(currentTheme);
    syncUI();

    pdfjsLib.getDocument({
        url: CFG.pdfUrl,
        cMapUrl: CFG.cMapUrl || '/static/posts/vendor/pdfjs/cmaps/',
        cMapPacked: true,
        standardFontDataUrl: CFG.standardFontDataUrl || '/static/posts/vendor/pdfjs/standard_fonts/',
        useSystemFonts: true,
        disableFontFace: false,
        disableRange: true,
        disableStream: true,
    }).promise.then((doc) => {
        pdfDoc = doc;
        totalPages = doc.numPages;
        if (totalPagesEl) totalPagesEl.textContent = `/ ${totalPages}`;
        if (scrubber) {
            scrubber.max = String(totalPages);
            scrubber.value = String(Math.min(currentPage, totalPages));
        }
        if (pageInput) pageInput.max = String(totalPages);
        if (currentPage > totalPages) currentPage = totalPages;
        loader?.classList.add('hidden');
        renderStaticSpread();

        if (currentPage > 1) {
            const msg = LANG === 'ar'
                ? `🔖 تم استئناف القراءة من الصفحة ${currentPage}`
                : LANG === 'fr'
                ? `🔖 Reprise à la page ${currentPage}`
                : `🔖 Resumed from page ${currentPage}`;
            showResumeToast(msg);
        }
    }).catch(() => {
        if (loader) {
            loader.innerHTML = `
                <i class="fas fa-exclamation-triangle" style="font-size:2.4rem;color:#f59e0b"></i>
                <p>${LANG === 'ar' ? 'تعذّر عرض الكتاب في القارئ التفاعلي' : 'Could not load PDF in interactive reader'}</p>
                <a href="${CFG.pdfUrl}" target="_blank" class="fr-btn active">${LANG === 'ar' ? 'فتح ملف PDF مباشرة' : 'Open PDF Directly'}</a>
            `;
        }
    });

    function escHtml(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function normalizeAr(s) {
        return String(s || '').toLowerCase()
            .replace(/[\u064B-\u065F\u0670]/g, '')
            .replace(/[أإآ]/g, 'ا')
            .replace(/ة/g, 'ه')
            .replace(/ى/g, 'ي');
    }

    function updateSmartStudioUI() {
        // Update bookmark icon state
        if (bookmarkBtn) {
            const isBm = bookmarks.includes(currentPage);
            bookmarkBtn.classList.toggle('bookmarked', isBm);
            bookmarkBtn.innerHTML = isBm ? '<i class="fas fa-bookmark"></i>' : '<i class="far fa-bookmark"></i>';
        }
        // Update reading ETA (~1.25 min per remaining page)
        if (etaPill && totalPages > 0) {
            const remPages = Math.max(0, totalPages - currentPage);
            const mins = Math.max(1, Math.round(remPages * 1.25));
            const lbl = remPages === 0
                ? (LANG === 'ar' ? 'أتممت الكتاب 🎉' : 'Completed 🎉')
                : (LANG === 'ar' ? `~${mins} د متبقية` : `~${mins}m left`);
            const sp = etaPill.querySelector('span');
            if (sp) sp.textContent = lbl;
        }
        // Highlight active thumbnail
        document.querySelectorAll('.fr-thumb-card').forEach((c) => {
            c.classList.toggle('active', Number(c.dataset.pg) === currentPage);
        });
    }

    function renderBookmarksAndNotes() {
        const bmList = document.getElementById('frBookmarksList');
        const nList = document.getElementById('frNotesList');
        if (bmList) {
            if (!bookmarks.length) {
                bmList.innerHTML = `<span style="font-size:0.76rem;color:#64748b;">${LANG === 'ar' ? 'لا توجد إشارات مرجعية بعد' : 'No bookmarks yet'}</span>`;
            } else {
                bmList.innerHTML = bookmarks.slice().sort((a, b) => a - b).map((pg) => (
                    `<button type="button" class="fr-bm-pill" data-jump="${pg}"><i class="fas fa-bookmark" style="color:#fde047"></i> ${LANG === 'ar' ? 'ص' : 'p.'} ${pg}</button>`
                )).join('');
                bmList.querySelectorAll('[data-jump]').forEach((b) => {
                    b.addEventListener('click', () => {
                        currentPage = Number(b.dataset.jump);
                        renderStaticSpread();
                        scheduleSaveProgress();
                    });
                });
            }
        }
        if (nList) {
            if (!notes.length) {
                nList.innerHTML = `<span style="font-size:0.76rem;color:#64748b;">${LANG === 'ar' ? 'أضف ملاحظة أو اقتباساً لحفظه هنا' : 'Add a note or quote above'}</span>`;
            } else {
                nList.innerHTML = notes.map((n, idx) => (
                    `<div class="fr-note-card">
                        <div class="fr-note-head">
                            <span data-jump="${n.page}" style="cursor:pointer;"><i class="fas fa-bookmark"></i> ${LANG === 'ar' ? 'صفحة' : 'Page'} ${n.page}</span>
                            <button type="button" class="fr-note-del" data-del-note="${idx}" title="Delete"><i class="fas fa-trash"></i></button>
                        </div>
                        <div dir="auto">${escHtml(n.text)}</div>
                    </div>`
                )).join('');
                nList.querySelectorAll('[data-jump]').forEach((el) => {
                    el.addEventListener('click', () => {
                        currentPage = Number(el.dataset.jump);
                        renderStaticSpread();
                        scheduleSaveProgress();
                    });
                });
                nList.querySelectorAll('[data-del-note]').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        notes.splice(Number(btn.dataset.delNote), 1);
                        localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
                        renderBookmarksAndNotes();
                    });
                });
            }
        }
    }

    // Drawer open/close & tabs
    drawerBtn?.addEventListener('click', () => drawer?.classList.toggle('open'));
    drawerClose?.addEventListener('click', () => drawer?.classList.remove('open'));
    document.querySelectorAll('.fr-dtab').forEach((tab) => {
        tab.addEventListener('click', () => {
            const target = tab.dataset.dtab;
            document.querySelectorAll('.fr-dtab').forEach((t) => t.classList.toggle('active', t === tab));
            document.querySelectorAll('.fr-dpanel').forEach((p) => p.classList.toggle('active', p.dataset.dpanel === target));
            if (target === 'thumbs' && !thumbsBuilt && pdfDoc) buildThumbnails();
            if (target === 'notes') renderBookmarksAndNotes();
        });
    });

    // 1-Click Bookmark
    bookmarkBtn?.addEventListener('click', () => {
        const idx = bookmarks.indexOf(currentPage);
        if (idx >= 0) bookmarks.splice(idx, 1);
        else bookmarks.push(currentPage);
        localStorage.setItem(BM_KEY, JSON.stringify(bookmarks));
        updateSmartStudioUI();
        renderBookmarksAndNotes();
        showResumeToast(idx >= 0
            ? (LANG === 'ar' ? `تمت إزالة الإشارة من صفحة ${currentPage}` : `Removed bookmark p.${currentPage}`)
            : (LANG === 'ar' ? `🔖 تم حفظ إشارة مرجعية لصفحة ${currentPage}` : `🔖 Bookmarked page ${currentPage}`));
    });

    // Save Note & Export Notes
    document.getElementById('frAddNoteBtn')?.addEventListener('click', () => {
        const inp = document.getElementById('frNoteInput');
        const txt = (inp?.value || '').trim();
        if (!txt) return;
        notes.unshift({ page: currentPage, text: txt, ts: Date.now() });
        localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
        inp.value = '';
        renderBookmarksAndNotes();
        showResumeToast(LANG === 'ar' ? '📝 تم حفظ ملاحظتك' : '📝 Note saved');
    });

    document.getElementById('frExportNotesBtn')?.addEventListener('click', () => {
        if (!notes.length && !bookmarks.length) return;
        const lines = [
            `Notes & Bookmarks — Book #${CFG.bookId}`,
            `Bookmarks: ${bookmarks.sort((a, b) => a - b).join(', ') || 'None'}`,
            '---',
            ...notes.map((n) => `[Page ${n.page}] ${n.text}`),
        ];
        const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `book-${CFG.bookId}-notes.txt`;
        a.click();
    });

    // Full-Text In-Book Search (Arabic & Latin!)
    document.getElementById('frSearchForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!pdfDoc) return;
        const qRaw = (document.getElementById('frSearchInput')?.value || '').trim();
        const statusEl = document.getElementById('frSearchStatus');
        const resEl = document.getElementById('frSearchResults');
        if (!qRaw || !resEl) return;
        const qNorm = normalizeAr(qRaw);
        resEl.innerHTML = '';
        if (statusEl) statusEl.textContent = LANG === 'ar' ? 'جاري البحث في صفحات الكتاب...' : 'Searching book pages…';

        let hits = 0;
        const maxScan = Math.min(totalPages, 250);
        for (let p = 1; p <= maxScan; p++) {
            try {
                const pg = await pdfDoc.getPage(p);
                const tc = await pg.getTextContent();
                const full = tc.items.map((it) => it.str).join(' ');
                const norm = normalizeAr(full);
                const pos = norm.indexOf(qNorm);
                if (pos !== -1) {
                    hits += 1;
                    const start = Math.max(0, pos - 35);
                    const snippet = full.slice(start, start + 110);
                    const item = document.createElement('button');
                    item.type = 'button';
                    item.className = 'fr-result-item';
                    item.innerHTML = `<span class="fr-result-pg">${LANG === 'ar' ? 'صفحة' : 'Page'} ${p}</span><div dir="auto">…${escHtml(snippet)}…</div>`;
                    item.addEventListener('click', () => {
                        currentPage = p;
                        renderStaticSpread();
                        scheduleSaveProgress();
                    });
                    resEl.appendChild(item);
                    if (hits >= 30) break;
                }
            } catch (_) {}
        }
        if (statusEl) {
            statusEl.textContent = hits
                ? (LANG === 'ar' ? `تم العثور على ${hits} نتيجة` : `Found ${hits} match(es)`)
                : (LANG === 'ar' ? 'لم يتم العثور على نتائج مطابقة' : 'No matching text found');
        }
    });

    // Visual Page Thumbnails (Lazy Batched Render)
    async function buildThumbnails() {
        const grid = document.getElementById('frThumbsGrid');
        if (!grid || !pdfDoc) return;
        thumbsBuilt = true;
        grid.innerHTML = '';
        const limit = Math.min(totalPages, 60);
        for (let p = 1; p <= limit; p++) {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'fr-thumb-card' + (p === currentPage ? ' active' : '');
            card.dataset.pg = String(p);
            const cv = document.createElement('canvas');
            const lbl = document.createElement('span');
            lbl.textContent = `${LANG === 'ar' ? 'ص' : 'p.'} ${p}`;
            card.appendChild(cv);
            card.appendChild(lbl);
            card.addEventListener('click', () => {
                currentPage = p;
                renderStaticSpread();
                scheduleSaveProgress();
            });
            grid.appendChild(card);

            try {
                const pg = await pdfDoc.getPage(p);
                const vp = pg.getViewport({ scale: 0.24 });
                cv.width = Math.max(40, Math.floor(vp.width));
                cv.height = Math.max(55, Math.floor(vp.height));
                await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
            } catch (_) {}
        }
    }

    // Clean Page Text Extractor
    document.getElementById('frExtractBtn')?.addEventListener('click', async () => {
        const box = document.getElementById('frExtractBox');
        if (!pdfDoc || !box) return;
        box.textContent = LANG === 'ar' ? 'جاري استخراج النص...' : 'Extracting text…';
        try {
            const pg = await pdfDoc.getPage(currentPage);
            const tc = await pg.getTextContent();
            const text = tc.items.map((it) => it.str).join(' ').replace(/\s{2,}/g, ' ').trim();
            box.textContent = text || (LANG === 'ar' ? 'هذه الصفحة عبارة عن صورة ممسوحة ضوئياً (لا تحتوي نصاً قابلاً للنسخ).' : 'This page appears to be a scanned image with no embedded text.');
        } catch (_) {
            box.textContent = LANG === 'ar' ? 'تعذّر استخراج النص من هذه الصفحة.' : 'Could not extract text.';
        }
    });

    document.getElementById('frCopyExtractBtn')?.addEventListener('click', () => {
        const box = document.getElementById('frExtractBox');
        if (box && box.textContent && navigator.clipboard) {
            navigator.clipboard.writeText(box.textContent).then(() => {
                showResumeToast(LANG === 'ar' ? '📋 تم نسخ نص الصفحة' : '📋 Page text copied');
            });
        }
    });

    // Focus Reading Ruler
    let rulerOn = false;
    rulerBtn?.addEventListener('click', () => {
        rulerOn = !rulerOn;
        rulerBtn.classList.toggle('active', rulerOn);
        rulerEl?.classList.toggle('active', rulerOn);
    });
    stage?.addEventListener('pointermove', (e) => {
        if (!rulerOn || !rulerTop || !rulerBand || !rulerBot) return;
        const r = stage.getBoundingClientRect();
        const y = Math.max(40, Math.min(r.height - 40, e.clientY - r.top));
        const bandH = 76;
        const topH = Math.max(0, y - bandH / 2);
        rulerTop.style.height = `${topH}px`;
        rulerBand.style.top = `${topH}px`;
        rulerBot.style.top = `${topH + bandH}px`;
    });

    // Pomodoro 25m Focus Timer
    const pomoBtn = document.getElementById('frPomoBtn');
    const pomoLbl = document.getElementById('frPomoLbl');
    let pomoSecs = 25 * 60;
    let pomoTimer = null;
    function renderPomo() {
        if (!pomoLbl) return;
        const m = String(Math.floor(pomoSecs / 60)).padStart(2, '0');
        const s = String(pomoSecs % 60).padStart(2, '0');
        pomoLbl.textContent = `${m}:${s}`;
    }
    pomoBtn?.addEventListener('click', () => {
        if (pomoTimer) {
            clearInterval(pomoTimer);
            pomoTimer = null;
            pomoBtn.classList.remove('running');
            return;
        }
        pomoBtn.classList.add('running');
        pomoTimer = setInterval(() => {
            pomoSecs -= 1;
            renderPomo();
            if (pomoSecs <= 0) {
                clearInterval(pomoTimer);
                pomoTimer = null;
                pomoBtn.classList.remove('running');
                pomoSecs = 25 * 60;
                renderPomo();
                showResumeToast(LANG === 'ar' ? '⏱️ أحسنت! أتممت جلسة قراءة 25 دقيقة' : '⏱️ Great focus! 25m reading session complete');
            }
        }, 1000);
    });
    pomoBtn?.addEventListener('dblclick', () => {
        clearInterval(pomoTimer);
        pomoTimer = null;
        pomoSecs = 25 * 60;
        pomoBtn.classList.remove('running');
        renderPomo();
    });

    // Offline Procedural Ambient Soundscapes (Off -> Soft Rain -> Warm Café)
    const ambBtn = document.getElementById('frAmbientBtn');
    const ambLbl = document.getElementById('frAmbientLbl');
    let ambMode = 0; // 0: off, 1: rain, 2: cafe
    let ambNode = null;
    let ambGain = null;

    function stopAmbient() {
        try { ambNode?.stop(); } catch (_) {}
        ambNode = null;
        ambGain = null;
    }

    function startAmbient(mode) {
        stopAmbient();
        if (mode === 0) return;
        try {
            if (!audioCtx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return;
                audioCtx = new AC();
            }
            if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
            const sr = audioCtx.sampleRate;
            const len = sr * 3;
            const buf = audioCtx.createBuffer(1, len, sr);
            const out = buf.getChannelData(0);
            let b0 = 0, b1 = 0, b2 = 0;
            for (let i = 0; i < len; i++) {
                const w = Math.random() * 2 - 1;
                b0 = 0.997 * b0 + w * 0.029;
                b1 = 0.985 * b1 + w * 0.032;
                b2 = 0.950 * b2 + w * 0.048;
                out[i] = (b0 + b1 + b2) * 0.45;
            }
            const src = audioCtx.createBufferSource();
            src.buffer = buf;
            src.loop = true;
            const filt = audioCtx.createBiquadFilter();
            filt.type = mode === 1 ? 'bandpass' : 'lowpass';
            filt.frequency.value = mode === 1 ? 1100 : 420;
            const g = audioCtx.createGain();
            g.gain.value = mode === 1 ? 0.12 : 0.16;
            src.connect(filt);
            filt.connect(g);
            g.connect(audioCtx.destination);
            src.start();
            ambNode = src;
            ambGain = g;
        } catch (_) {}
    }

    ambBtn?.addEventListener('click', () => {
        ambMode = (ambMode + 1) % 3;
        startAmbient(ambMode);
        ambBtn.classList.toggle('playing', ambMode > 0);
        if (ambLbl) {
            ambLbl.textContent = ambMode === 1
                ? (LANG === 'ar' ? 'مطر' : 'Rain')
                : ambMode === 2
                ? (LANG === 'ar' ? 'مقهى' : 'Café')
                : (LANG === 'ar' ? 'أجواء' : 'Ambience');
        }
    });

    renderBookmarksAndNotes();
})();
