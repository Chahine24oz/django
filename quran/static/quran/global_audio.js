/* ==========================================================================
   CoffeDZ — Site-Wide Persistent Quran Audio Engine (window.CoffeDZQuranAudio)
   Lets users listen to Quran recitations seamlessly while browsing any page
   in CoffeDZ (Home, Chat, Library, Games, Profile, Quran).
   ========================================================================== */
(function () {
    'use strict';

    const STORAGE_KEY = 'cdz_global_quran_audio_v1';
    const dock = document.getElementById('cdzQuranDock');
    const audio = document.getElementById('cdzGlobalQuranAudio');
    if (!dock || !audio) return;

    const titleEl = document.getElementById('cdzQdTitle');
    const subEl = document.getElementById('cdzQdSub');
    const playBtn = document.getElementById('cdzQdPlay');
    const prevBtn = document.getElementById('cdzQdPrev');
    const nextBtn = document.getElementById('cdzQdNext');
    const minBtn = document.getElementById('cdzQdMin');
    const closeBtn = document.getElementById('cdzQdClose');
    const mushafLink = document.getElementById('cdzQdMushafLink');
    const seekEl = document.getElementById('cdzQdSeek');
    const curEl = document.getElementById('cdzQdCur');
    const durEl = document.getElementById('cdzQdDur');

    const listeners = new Set();
    let state = {
        active: false,
        minimized: false,
        surahNumber: 114,
        surahName: 'الناس',
        reciterSlug: '',
        reciterName: '',
        playMode: 'verses', // 'verses' | 'full'
        verseNumbers: [],
        verseIdx: 0,
        fullUrl: null,
        versesMap: {},
        repeatTarget: 1,
        repeatDone: 0,
        speed: 1,
        currentTime: 0,
        paused: true,
    };

    function fmtTime(sec) {
        if (!isFinite(sec) || sec < 0) return '0:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return m + ':' + (s < 10 ? '0' : '') + s;
    }

    function saveState() {
        try {
            state.currentTime = isFinite(audio.currentTime) ? audio.currentTime : 0;
            state.paused = audio.paused;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (_) {}
    }

    function notify() {
        const snap = getSnapshot();
        listeners.forEach(function (fn) {
            try { fn(snap); } catch (_) {}
        });
    }

    function getCurrentVerseNum() {
        if (state.playMode !== 'verses' || !state.verseNumbers.length) return null;
        const idx = Math.max(0, Math.min(state.verseNumbers.length - 1, state.verseIdx));
        return state.verseNumbers[idx];
    }

    function getSnapshot() {
        return {
            active: state.active,
            surahNumber: state.surahNumber,
            surahName: state.surahName,
            reciterSlug: state.reciterSlug,
            reciterName: state.reciterName,
            playMode: state.playMode,
            verseNumber: getCurrentVerseNum(),
            paused: audio.paused,
            currentTime: audio.currentTime || 0,
            duration: audio.duration || 0,
            speed: state.speed,
            repeatTarget: state.repeatTarget,
        };
    }

    function renderDock() {
        dock.classList.toggle('open', Boolean(state.active));
        dock.classList.toggle('minimized', Boolean(state.minimized));
        if (!state.active) return;

        const vNum = getCurrentVerseNum();
        if (titleEl) {
            titleEl.textContent = 'سورة ' + (state.surahName || state.surahNumber) +
                (state.playMode === 'verses' && vNum ? ' • الآية ' + vNum : ' • السورة كاملة');
        }
        if (subEl) subEl.textContent = state.reciterName || 'تلاوة قرآنية';
        if (mushafLink) mushafLink.href = '/quran/mushaf/' + state.surahNumber + '/';
        if (prevBtn) prevBtn.style.display = state.playMode === 'verses' ? '' : 'none';
        if (nextBtn) nextBtn.style.display = state.playMode === 'verses' ? '' : 'none';
        if (playBtn) {
            playBtn.innerHTML = audio.paused ? '<i class="fas fa-play"></i>' : '<i class="fas fa-pause"></i>';
        }
        if (minBtn) {
            minBtn.innerHTML = state.minimized ? '<i class="fas fa-expand-alt"></i>' : '<i class="fas fa-compress-alt"></i>';
        }
    }

    function currentTrackUrl() {
        if (state.playMode === 'full' && state.fullUrl) return state.fullUrl;
        const vNum = getCurrentVerseNum();
        if (vNum != null && state.versesMap && state.versesMap[String(vNum)]) {
            return state.versesMap[String(vNum)];
        }
        return state.fullUrl || null;
    }

    function loadTrack(autoPlay, seekSec) {
        const url = currentTrackUrl();
        if (!url) return;
        if (audio.getAttribute('src') !== url) {
            audio.src = url;
        }
        audio.playbackRate = state.speed || 1;
        if (typeof seekSec === 'number' && seekSec > 0.2) {
            const applySeek = function () {
                try {
                    if (isFinite(audio.duration) && seekSec < audio.duration - 0.5) {
                        audio.currentTime = seekSec;
                    }
                } catch (_) {}
            };
            if (audio.readyState >= 1) applySeek();
            else audio.addEventListener('loadedmetadata', applySeek, { once: true });
        }
        renderDock();
        if (autoPlay) {
            audio.play().then(function () {
                playBtn?.classList.remove('pulse-resume');
                renderDock();
                saveState();
                notify();
            }).catch(function () {
                // Browser autoplay policy paused resume; highlight Play button for 1-tap continue
                playBtn?.classList.add('pulse-resume');
                renderDock();
                notify();
            });
        } else {
            renderDock();
            saveState();
            notify();
        }
    }

    // Dock Controls
    playBtn?.addEventListener('click', function () {
        playBtn.classList.remove('pulse-resume');
        if (!audio.getAttribute('src')) {
            loadTrack(true, 0);
            return;
        }
        if (audio.paused) {
            audio.playbackRate = state.speed || 1;
            audio.play().then(function () {
                renderDock();
                saveState();
                notify();
            }).catch(function () {});
        } else {
            audio.pause();
            renderDock();
            saveState();
            notify();
        }
    });

    prevBtn?.addEventListener('click', function () {
        if (state.playMode !== 'verses' || !state.verseNumbers.length) return;
        state.verseIdx = Math.max(0, state.verseIdx - 1);
        state.repeatDone = 0;
        loadTrack(true, 0);
    });

    nextBtn?.addEventListener('click', function () {
        if (state.playMode !== 'verses' || !state.verseNumbers.length) return;
        state.verseIdx = Math.min(state.verseNumbers.length - 1, state.verseIdx + 1);
        state.repeatDone = 0;
        loadTrack(true, 0);
    });

    minBtn?.addEventListener('click', function () {
        state.minimized = !state.minimized;
        renderDock();
        saveState();
    });

    closeBtn?.addEventListener('click', function () {
        audio.pause();
        audio.removeAttribute('src');
        state.active = false;
        state.paused = true;
        try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
        renderDock();
        notify();
    });

    seekEl?.addEventListener('input', function () {
        if (isFinite(audio.duration) && audio.duration > 0) {
            audio.currentTime = (parseFloat(seekEl.value) / 100) * audio.duration;
        }
    });

    let lastSaveTick = 0;
    audio.addEventListener('timeupdate', function () {
        if (curEl) curEl.textContent = fmtTime(audio.currentTime);
        if (durEl) durEl.textContent = fmtTime(audio.duration);
        if (seekEl && isFinite(audio.duration) && audio.duration > 0) {
            seekEl.value = String(Math.round((audio.currentTime / audio.duration) * 100));
        }
        const now = Date.now();
        if (now - lastSaveTick > 600) {
            lastSaveTick = now;
            saveState();
        }
        notify();
    });

    audio.addEventListener('ended', function () {
        state.repeatDone += 1;
        if (state.repeatTarget === 0 || state.repeatDone < state.repeatTarget) {
            audio.currentTime = 0;
            audio.play().catch(function () {});
            return;
        }
        state.repeatDone = 0;
        if (state.playMode === 'verses' && state.verseIdx + 1 < state.verseNumbers.length) {
            state.verseIdx += 1;
            loadTrack(true, 0);
        } else {
            renderDock();
            saveState();
            notify();
        }
    });

    window.addEventListener('pagehide', saveState);
    window.addEventListener('beforeunload', saveState);

    // Public Unified API for Quran pages & any page in CoffeDZ
    window.CoffeDZQuranAudio = {
        start: function (opts) {
            state.active = true;
            state.minimized = false;
            state.surahNumber = opts.surahNumber || state.surahNumber;
            state.surahName = opts.surahName || state.surahName;
            state.reciterSlug = opts.reciterSlug || state.reciterSlug;
            state.reciterName = opts.reciterName || state.reciterName;
            state.playMode = opts.playMode || 'verses';
            state.fullUrl = opts.fullUrl || null;
            state.versesMap = opts.versesMap || {};
            state.verseNumbers = Object.keys(state.versesMap)
                .map(function (k) { return parseInt(k, 10); })
                .filter(function (n) { return !isNaN(n); })
                .sort(function (a, b) { return a - b; });
            if (opts.verseNumber != null) {
                const idx = state.verseNumbers.indexOf(Number(opts.verseNumber));
                state.verseIdx = idx >= 0 ? idx : 0;
            } else if (typeof opts.verseIdx === 'number') {
                state.verseIdx = opts.verseIdx;
            } else {
                state.verseIdx = 0;
            }
            if (typeof opts.speed === 'number') state.speed = opts.speed;
            if (typeof opts.repeatTarget === 'number') state.repeatTarget = opts.repeatTarget;
            state.repeatDone = 0;
            loadTrack(opts.autoPlay !== false, 0);
        },
        togglePlay: function () {
            playBtn?.click();
        },
        stop: function () {
            audio.pause();
            audio.currentTime = 0;
            state.repeatDone = 0;
            renderDock();
            saveState();
            notify();
        },
        prev: function () { prevBtn?.click(); },
        next: function () { nextBtn?.click(); },
        seekPct: function (pct) {
            if (isFinite(audio.duration) && audio.duration > 0) {
                audio.currentTime = (pct / 100) * audio.duration;
            }
        },
        setSpeed: function (spd) {
            state.speed = parseFloat(spd) || 1;
            audio.playbackRate = state.speed;
            saveState();
        },
        setRepeat: function (rep) {
            state.repeatTarget = parseInt(rep, 10);
            state.repeatDone = 0;
            saveState();
        },
        getState: getSnapshot,
        subscribe: function (fn) {
            listeners.add(fn);
            return function () { listeners.delete(fn); };
        },
    };

    // Restore persistent playback seamlessly when navigating across CoffeDZ pages!
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const saved = JSON.parse(raw);
            if (saved && saved.active && (saved.fullUrl || (saved.verseNumbers && saved.verseNumbers.length))) {
                state = Object.assign(state, saved);
                loadTrack(!saved.paused, saved.currentTime || 0);
            }
        }
    } catch (_) {}
})();
