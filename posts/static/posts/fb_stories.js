/* ==========================================================================
   CoffeDZ — Facebook-Style Stories Controller
   Handles Stories Tray, 9:16 Fullscreen Viewer (auto-progress, pause, swipe,
   reactions, DM replies, viewers sheet) and Photo/Text Story Creator Studio.
   ========================================================================== */
(function () {
    'use strict';

    const cfgEl = document.getElementById('fbStoriesConfig');
    if (!cfgEl) return;

    let CFG = {};
    try {
        CFG = JSON.parse(cfgEl.textContent || '{}');
    } catch (_) {
        return;
    }

    const LANG = (CFG.lang || 'en').slice(0, 2);
    const IS_AUTH = Boolean(CFG.isAuthenticated);
    const MY_AVATAR = CFG.myAvatar || '';
    const MY_INITIAL = CFG.myInitial || 'U';
    const BACKGROUNDS = CFG.backgrounds || {
        ocean: 'linear-gradient(135deg, #1877f2 0%, #00c6ff 100%)',
        sunset: 'linear-gradient(135deg, #ff512f 0%, #dd2476 100%)',
    };
    const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '😡', '🔥'];
    const STICKERS = ['🔥', '❤️', '😂', '😍', '🎉', '✨', '☕', '👑', '💯', '😎'];
    const STORY_DURATION_MS = 6000;

    const I18N = {
        ar: {
            createStory: 'إنشاء قصة',
            yourStory: 'قصتك',
            stories: 'القصص',
            addStory: 'إضافة قصة جديدة',
            photoStory: 'قصة صورة',
            textStory: 'قصة نصية',
            pickImage: 'اضغط لاختيار صورة أو اسحبها هنا',
            captionLabel: 'تعليق اختياري على الصورة',
            captionPh: 'أضف تعليقاً قصيراً...',
            textLabel: 'اكتب نص القصة',
            textPh: 'بماذا تفكر؟',
            bgLabel: 'اختر خلفية القصة',
            fontLabel: 'نمط الخط',
            stickerLabel: 'ملصقات سريعة (اضغط للإضافة، واضغط على الملصق للحذف)',
            share: 'مشاركة القصة',
            sharing: 'جاري النشر...',
            cancel: 'إلغاء',
            replyPh: 'رد على القصة...',
            replySent: 'تم إرسال الرد إلى المحادثة 💬',
            reactSent: 'تم إرسال تفاعلك',
            storyCreated: 'تم نشر قصتك بنجاح 🎉',
            storyDeleted: 'تم حذف القصة',
            deleteConfirm: 'هل تريد حذف هذه القصة؟',
            viewers: 'المشاهدون',
            noViewers: 'لا توجد مشاهدات بعد',
            views: 'مشاهدة',
            storyCount: 'قصص',
            previewHint: 'معاينة حية 9:16 — اضغط على أي ملصق لإزالته',
            loginNeeded: 'سجّل الدخول للتفاعل مع القصص',
            emptyText: 'اكتب نصاً لقصتك أولاً',
            emptyImage: 'اختر صورة لقصتك أولاً',
            fonts: { classic: 'كلاسيكي', modern: 'عصري', bold: 'عريض', typewriter: 'آلة كاتبة' },
        },
        fr: {
            createStory: 'Créer une story',
            yourStory: 'Votre story',
            stories: 'Stories',
            addStory: 'Ajouter une story',
            photoStory: 'Story photo',
            textStory: 'Story texte',
            pickImage: 'Cliquez ou déposez une photo ici',
            captionLabel: 'Légende (optionnel)',
            captionPh: 'Ajouter une légende...',
            textLabel: 'Texte de la story',
            textPh: 'Exprimez-vous...',
            bgLabel: 'Arrière-plan',
            fontLabel: 'Style de police',
            stickerLabel: 'Stickers rapides (cliquez pour ajouter)',
            share: 'Partager la story',
            sharing: 'Publication...',
            cancel: 'Annuler',
            replyPh: 'Répondre à la story...',
            replySent: 'Réponse envoyée dans le chat 💬',
            reactSent: 'Réaction envoyée',
            storyCreated: 'Story publiée 🎉',
            storyDeleted: 'Story supprimée',
            deleteConfirm: 'Supprimer cette story ?',
            viewers: 'Vues',
            noViewers: 'Aucune vue pour le moment',
            views: 'vues',
            storyCount: 'stories',
            previewHint: 'Aperçu 9:16 — cliquez sur un sticker pour le retirer',
            loginNeeded: 'Connectez-vous pour interagir',
            emptyText: 'Écrivez un texte d’abord',
            emptyImage: 'Sélectionnez une image d’abord',
            fonts: { classic: 'Classique', modern: 'Moderne', bold: 'Gras', typewriter: 'Machine' },
        },
        en: {
            createStory: 'Create Story',
            yourStory: 'Your Story',
            stories: 'Stories',
            addStory: 'Add to Story',
            photoStory: 'Photo Story',
            textStory: 'Text Story',
            pickImage: 'Click to choose a photo or drop it here',
            captionLabel: 'Optional caption',
            captionPh: 'Add a caption...',
            textLabel: 'Write your story',
            textPh: 'Start typing...',
            bgLabel: 'Background',
            fontLabel: 'Font style',
            stickerLabel: 'Quick stickers (click to add, click on preview to remove)',
            share: 'Share to Story',
            sharing: 'Sharing...',
            cancel: 'Cancel',
            replyPh: 'Reply to story...',
            replySent: 'Reply sent to chat 💬',
            reactSent: 'Reaction sent',
            storyCreated: 'Shared to your story 🎉',
            storyDeleted: 'Story deleted',
            deleteConfirm: 'Delete this story?',
            viewers: 'Viewers',
            noViewers: 'No viewers yet',
            views: 'views',
            storyCount: 'stories',
            previewHint: 'Live 9:16 preview — click any sticker to remove',
            loginNeeded: 'Log in to interact with stories',
            emptyText: 'Please write some text first',
            emptyImage: 'Please select an image first',
            fonts: { classic: 'Classic', modern: 'Modern', bold: 'Bold', typewriter: 'Typewriter' },
        },
    };
    const T = I18N[LANG] || I18N.en;

    let groups = Array.isArray(CFG.groups) ? CFG.groups : [];
    let viewerOpen = false;
    let activeGroupIdx = 0;
    let activeStoryIdx = 0;
    let paused = false;
    let progressStart = 0;
    let progressElapsed = 0;
    let progressRaf = null;
    let viewersOpen = false;

    // Creator state
    let creatorMode = 'image';
    let creatorFile = null;
    let creatorPreviewUrl = '';
    let creatorBg = 'ocean';
    let creatorFont = 'classic';
    let creatorStickers = [];

    function getCsrfToken() {
        const m = document.cookie.match(/csrftoken=([^;]+)/);
        return m ? decodeURIComponent(m[1]) : '';
    }

    function esc(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    let toastTimer = null;
    function showToast(msg) {
        let el = document.getElementById('fbStoryToast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'fbStoryToast';
            el.className = 'fb-story-toast';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
    }

    // =========================================================================
    // 1. Render Home Stories Tray (Facebook Vertical Cards)
    // =========================================================================
    const trackEl = document.getElementById('fbStoriesTrack');
    const prevTrayBtn = document.getElementById('fbTrayPrev');
    const nextTrayBtn = document.getElementById('fbTrayNext');

    function updateTrayArrows() {
        if (!trackEl || !prevTrayBtn || !nextTrayBtn) return;
        const maxScroll = trackEl.scrollWidth - trackEl.clientWidth;
        if (maxScroll <= 6) {
            prevTrayBtn.classList.add('hidden');
            nextTrayBtn.classList.add('hidden');
            return;
        }
        const pos = Math.abs(trackEl.scrollLeft);
        prevTrayBtn.classList.toggle('hidden', pos <= 8);
        nextTrayBtn.classList.toggle('hidden', pos >= maxScroll - 8);
    }

    function renderTray() {
        if (!trackEl) return;
        let html = '';

        if (IS_AUTH) {
            html += `
            <button type="button" class="fb-story-card create-card" id="fbOpenCreatorCard">
                <div class="fb-create-top">
                    ${MY_AVATAR
                        ? `<img src="${esc(MY_AVATAR)}" alt="${esc(T.createStory)}">`
                        : `<span class="fb-create-initial">${esc(MY_INITIAL)}</span>`}
                </div>
                <div class="fb-create-bottom">
                    <span class="fb-create-plus"><i class="fas fa-plus"></i></span>
                    <span class="fb-create-label">${esc(T.createStory)}</span>
                </div>
            </button>`;
        }

        groups.forEach((g, idx) => {
            const p = g.latest_preview || g.stories[0];
            if (!p) return;
            const bgHtml = p.story_type === 'text'
                ? `<div class="fb-story-bg" style="background:${esc(p.background_css)}">
                       <div class="fb-story-text-thumb">${esc((p.text_content || '').slice(0, 72))}</div>
                   </div>`
                : `<div class="fb-story-bg"><img src="${esc(p.image)}" alt="${esc(g.username)}" loading="lazy"></div>`;

            const avatarHtml = g.avatar
                ? `<img src="${esc(g.avatar)}" alt="${esc(g.username)}">`
                : `<span>${esc(g.initial)}</span>`;

            const countHtml = g.stories.length > 1
                ? `<span class="fb-story-count-pill">${g.stories.length}</span>`
                : '';

            html += `
            <button type="button" class="fb-story-card user-card" data-group-idx="${idx}">
                ${bgHtml}
                <div class="fb-story-scrim"></div>
                <div class="fb-story-avatar-ring ${g.has_unseen ? 'unseen' : 'seen'}">
                    <div class="fb-story-avatar-inner">${avatarHtml}</div>
                </div>
                ${countHtml}
                <span class="fb-story-user-name">${esc(g.is_me ? T.yourStory : g.username)}</span>
            </button>`;
        });

        trackEl.innerHTML = html;

        document.getElementById('fbOpenCreatorCard')?.addEventListener('click', () => openCreator('image'));
        trackEl.querySelectorAll('.fb-story-card.user-card').forEach((card) => {
            card.addEventListener('click', () => {
                const idx = Number(card.dataset.groupIdx);
                openViewer(idx);
            });
        });

        requestAnimationFrame(updateTrayArrows);
    }

    if (trackEl) {
        trackEl.addEventListener('scroll', updateTrayArrows, { passive: true });
        window.addEventListener('resize', updateTrayArrows);
        const dirSign = document.documentElement.dir === 'rtl' ? -1 : 1;
        prevTrayBtn?.addEventListener('click', () => trackEl.scrollBy({ left: -260 * dirSign, behavior: 'smooth' }));
        nextTrayBtn?.addEventListener('click', () => trackEl.scrollBy({ left: 260 * dirSign, behavior: 'smooth' }));
    }

    // =========================================================================
    // 2. Fullscreen Facebook Story Viewer
    // =========================================================================
    const viewerEl = document.getElementById('fbStoryViewer');
    const railListEl = document.getElementById('fbViewerRailList');
    const progressRowEl = document.getElementById('fbProgressRow');
    const authorLinkEl = document.getElementById('fbAuthorLink');
    const authorPicEl = document.getElementById('fbAuthorPic');
    const authorNameEl = document.getElementById('fbAuthorName');
    const authorTimeEl = document.getElementById('fbAuthorTime');
    const pauseBtnEl = document.getElementById('fbPauseBtn');
    const deleteBtnEl = document.getElementById('fbDeleteBtn');
    const canvasEl = document.getElementById('fbStoryCanvas');
    const bottomEl = document.getElementById('fbStoryBottom');
    const viewersSheetEl = document.getElementById('fbViewersSheet');
    const viewersTitleEl = document.getElementById('fbViewersTitle');
    const viewersListEl = document.getElementById('fbViewersList');
    const prevStageBtn = document.getElementById('fbStagePrev');
    const nextStageBtn = document.getElementById('fbStageNext');

    function currentGroup() {
        return groups[activeGroupIdx] || null;
    }

    function currentStory() {
        const g = currentGroup();
        return g ? (g.stories[activeStoryIdx] || null) : null;
    }

    function openViewer(groupIdx) {
        if (!groups[groupIdx] || !groups[groupIdx].stories.length) return;
        activeGroupIdx = groupIdx;
        // Start at first unseen story for this user (just like Facebook!)
        const firstUnseen = groups[groupIdx].stories.findIndex((s) => !s.is_seen);
        activeStoryIdx = firstUnseen >= 0 ? firstUnseen : 0;
        viewerOpen = true;
        paused = false;
        viewersOpen = false;
        viewersSheetEl?.classList.remove('open');
        viewerEl?.classList.add('open');
        document.body.style.overflow = 'hidden';
        renderViewer();
    }

    function closeViewer() {
        viewerOpen = false;
        stopProgress();
        viewersSheetEl?.classList.remove('open');
        viewerEl?.classList.remove('open');
        document.body.style.overflow = '';
        renderTray();
    }

    function renderRail() {
        if (!railListEl) return;
        railListEl.innerHTML = groups.map((g, idx) => {
            const avatar = g.avatar
                ? `<img src="${esc(g.avatar)}" alt="${esc(g.username)}">`
                : `<span>${esc(g.initial)}</span>`;
            return `
            <button type="button" class="fb-rail-item ${idx === activeGroupIdx ? 'active' : ''}" data-rail-idx="${idx}">
                <div class="fb-rail-avatar ${g.has_unseen ? 'unseen' : 'seen'}">
                    <div class="fb-rail-avatar-in">${avatar}</div>
                </div>
                <div class="fb-rail-meta">
                    <strong>${esc(g.is_me ? T.yourStory : g.username)}</strong>
                    <small>${g.stories.length} ${esc(T.storyCount)} · ${esc(g.latest_time_ago)}</small>
                </div>
            </button>`;
        }).join('');

        railListEl.querySelectorAll('.fb-rail-item').forEach((btn) => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.dataset.railIdx);
                activeGroupIdx = idx;
                const firstUnseen = groups[idx].stories.findIndex((s) => !s.is_seen);
                activeStoryIdx = firstUnseen >= 0 ? firstUnseen : 0;
                paused = false;
                viewersOpen = false;
                viewersSheetEl?.classList.remove('open');
                renderViewer();
            });
        });
    }

    function renderViewer() {
        const g = currentGroup();
        const s = currentStory();
        if (!g || !s) {
            closeViewer();
            return;
        }

        renderRail();

        // Progress segments
        progressRowEl.innerHTML = g.stories.map((_, i) => {
            const w = i < activeStoryIdx ? '100%' : '0%';
            return `<div class="fb-progress-seg"><div class="fb-progress-fill" data-seg="${i}" style="width:${w}"></div></div>`;
        }).join('');

        // Header
        authorLinkEl.href = g.profile_url || '#';
        authorPicEl.innerHTML = g.avatar
            ? `<img src="${esc(g.avatar)}" alt="${esc(g.username)}">`
            : `<span>${esc(g.initial)}</span>`;
        authorNameEl.textContent = g.is_me ? `${g.username} (${T.yourStory})` : g.username;
        authorTimeEl.textContent = s.time_ago;
        deleteBtnEl.style.display = g.is_me ? 'grid' : 'none';
        syncPauseIcon();

        // Stage nav buttons
        const atFirst = activeGroupIdx === 0 && activeStoryIdx === 0;
        const atLast = activeGroupIdx === groups.length - 1 && activeStoryIdx === g.stories.length - 1;
        prevStageBtn?.classList.toggle('disabled', atFirst);
        nextStageBtn?.classList.toggle('disabled', atLast);

        // Story Canvas
        const stickers = (s.style_data && Array.isArray(s.style_data.stickers)) ? s.style_data.stickers : [];
        const stickersHtml = stickers.map((st) =>
            `<span class="fb-sticker-item" style="left:${Number(st.x || 50)}%;top:${Number(st.y || 50)}%">${esc(st.emoji)}</span>`
        ).join('');

        let contentHtml = '';
        if (s.story_type === 'text') {
            const fontCls = `fb-font-${(s.style_data && s.style_data.font) || 'classic'}`;
            contentHtml = `
                <div class="fb-story-text-stage" style="background:${esc(s.background_css)}">
                    <div class="fb-story-text-body ${esc(fontCls)}">${esc(s.text_content)}</div>
                </div>
                ${stickersHtml}`;
        } else {
            const captionHtml = s.caption
                ? `<div class="fb-story-caption-bar">${esc(s.caption)}</div>`
                : '';
            contentHtml = `
                <div class="fb-story-backdrop-blur" style="background-image:url('${esc(s.image)}')"></div>
                <img class="fb-story-media-img" src="${esc(s.image)}" alt="${esc(g.username)}">
                ${stickersHtml}
                ${captionHtml}`;
        }

        canvasEl.innerHTML = `
            ${contentHtml}
            <div class="fb-tap-zone prev" id="fbTapPrev"></div>
            <div class="fb-tap-zone next" id="fbTapNext"></div>`;

        document.getElementById('fbTapPrev')?.addEventListener('click', prevStory);
        document.getElementById('fbTapNext')?.addEventListener('click', nextStory);

        // Bottom Bar
        if (g.is_me) {
            bottomEl.innerHTML = `
            <div class="fb-owner-bar">
                <button type="button" class="fb-viewers-btn" id="fbOpenViewersBtn">
                    <i class="fas fa-eye"></i>
                    <span>${s.view_count} ${esc(T.views)}</span>
                </button>
                <button type="button" class="fb-viewers-btn" id="fbAddMoreBtn">
                    <i class="fas fa-plus"></i>
                    <span>${esc(T.addStory)}</span>
                </button>
            </div>`;
            document.getElementById('fbOpenViewersBtn')?.addEventListener('click', () => openViewersSheet(s));
            document.getElementById('fbAddMoreBtn')?.addEventListener('click', () => {
                closeViewer();
                openCreator('image');
            });
        } else if (IS_AUTH) {
            const reactBtns = REACTIONS.map((em) =>
                `<button type="button" class="fb-react-btn ${s.my_reaction === em ? 'active' : ''}" data-emoji="${em}">${em}</button>`
            ).join('');
            bottomEl.innerHTML = `
            <div class="fb-reactions-dock">${reactBtns}</div>
            <form class="fb-reply-form" id="fbReplyForm">
                <input type="text" class="fb-reply-input" id="fbReplyInput" placeholder="${esc(T.replyPh)}" maxlength="500" autocomplete="off">
                <button type="submit" class="fb-reply-send" aria-label="Send"><i class="fas fa-paper-plane"></i></button>
            </form>`;

            bottomEl.querySelectorAll('.fb-react-btn').forEach((btn) => {
                btn.addEventListener('click', () => reactToStory(s, btn.dataset.emoji, btn));
            });

            const replyInput = document.getElementById('fbReplyInput');
            replyInput?.addEventListener('focus', () => setPaused(true));
            replyInput?.addEventListener('blur', () => {
                if (!viewersOpen) setPaused(false);
            });
            document.getElementById('fbReplyForm')?.addEventListener('submit', (e) => {
                e.preventDefault();
                sendStoryReply(s, replyInput);
            });
        } else {
            bottomEl.innerHTML = `<div style="text-align:center;font-size:0.84rem;color:rgba(255,255,255,0.75)">${esc(T.loginNeeded)}</div>`;
        }

        // Mark seen on server
        markStoryViewed(g, s);

        // Start 6s auto-progress timer
        progressElapsed = 0;
        startProgress();
    }

    function syncPauseIcon() {
        if (!pauseBtnEl) return;
        pauseBtnEl.innerHTML = paused ? '<i class="fas fa-play"></i>' : '<i class="fas fa-pause"></i>';
    }

    function setPaused(val) {
        if (paused === val) return;
        paused = val;
        syncPauseIcon();
        if (paused) {
            stopProgress();
        } else if (viewerOpen) {
            startProgress();
        }
    }

    function stopProgress() {
        if (progressRaf) {
            cancelAnimationFrame(progressRaf);
            progressRaf = null;
        }
    }

    function startProgress() {
        stopProgress();
        if (paused || !viewerOpen) return;
        progressStart = performance.now() - progressElapsed;
        const fill = progressRowEl?.querySelector(`.fb-progress-fill[data-seg="${activeStoryIdx}"]`);

        function tick(now) {
            if (!viewerOpen || paused) return;
            progressElapsed = now - progressStart;
            const pct = Math.min(100, (progressElapsed / STORY_DURATION_MS) * 100);
            if (fill) fill.style.width = `${pct.toFixed(2)}%`;
            if (progressElapsed >= STORY_DURATION_MS) {
                nextStory();
                return;
            }
            progressRaf = requestAnimationFrame(tick);
        }
        progressRaf = requestAnimationFrame(tick);
    }

    function nextStory() {
        const g = currentGroup();
        if (!g) return closeViewer();
        if (activeStoryIdx < g.stories.length - 1) {
            activeStoryIdx += 1;
            paused = false;
            renderViewer();
        } else if (activeGroupIdx < groups.length - 1) {
            activeGroupIdx += 1;
            activeStoryIdx = 0;
            paused = false;
            renderViewer();
        } else {
            closeViewer();
        }
    }

    function prevStory() {
        if (activeStoryIdx > 0) {
            activeStoryIdx -= 1;
            paused = false;
            renderViewer();
        } else if (activeGroupIdx > 0) {
            activeGroupIdx -= 1;
            activeStoryIdx = Math.max(0, groups[activeGroupIdx].stories.length - 1);
            paused = false;
            renderViewer();
        }
    }

    async function markStoryViewed(g, s) {
        if (!IS_AUTH || g.is_me || s.is_seen) return;
        s.is_seen = true;
        g.has_unseen = g.stories.some((item) => !item.is_seen);
        try {
            await fetch(`/api/stories/${s.id}/view/`, {
                method: 'POST',
                headers: { 'X-CSRFToken': getCsrfToken() },
            });
        } catch (_) {}
    }

    function burstFloatingEmoji(emoji) {
        if (!canvasEl) return;
        for (let i = 0; i < 4; i++) {
            const el = document.createElement('span');
            el.className = 'fb-float-emoji';
            el.textContent = emoji;
            el.style.left = `${22 + Math.random() * 56}%`;
            el.style.animationDelay = `${i * 90}ms`;
            canvasEl.appendChild(el);
            setTimeout(() => el.remove(), 1600);
        }
    }

    async function reactToStory(story, emoji, btnEl) {
        story.my_reaction = emoji;
        bottomEl.querySelectorAll('.fb-react-btn').forEach((b) => b.classList.toggle('active', b === btnEl));
        burstFloatingEmoji(emoji);
        try {
            const resp = await fetch(`/api/stories/${story.id}/react/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCsrfToken(),
                },
                body: JSON.stringify({ emoji }),
            });
            const data = await resp.json();
            if (data.status === 'ok') {
                story.reaction_counts = data.reaction_counts;
                story.total_reactions = data.total_reactions;
                showToast(`${T.reactSent} ${emoji}`);
            }
        } catch (_) {}
    }

    async function sendStoryReply(story, inputEl) {
        const text = (inputEl?.value || '').trim();
        if (!text) return;
        inputEl.value = '';
        inputEl.blur();
        try {
            const resp = await fetch(`/api/stories/${story.id}/reply/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCsrfToken(),
                },
                body: JSON.stringify({ text }),
            });
            const data = await resp.json();
            if (data.status === 'ok') {
                showToast(T.replySent);
            }
        } catch (_) {}
    }

    function openViewersSheet(story) {
        viewersOpen = true;
        setPaused(true);
        viewersTitleEl.textContent = `${T.viewers} (${story.view_count})`;
        if (!story.viewers || !story.viewers.length) {
            viewersListEl.innerHTML = `<div style="text-align:center;color:#9ea2aa;padding:24px 0;font-size:0.88rem">${esc(T.noViewers)}</div>`;
        } else {
            viewersListEl.innerHTML = story.viewers.map((v) => `
            <div class="fb-viewer-row">
                <div class="fb-viewer-row-pic">
                    ${v.avatar ? `<img src="${esc(v.avatar)}" alt="${esc(v.username)}">` : `<span>${esc(v.initial)}</span>`}
                </div>
                <div class="fb-viewer-row-info">
                    <strong>${esc(v.username)}</strong>
                    <small>${esc(v.time_ago)}</small>
                </div>
                <span class="fb-viewer-row-react">${esc(v.reaction || '')}</span>
            </div>`).join('');
        }
        viewersSheetEl?.classList.add('open');
    }

    function closeViewersSheet() {
        viewersOpen = false;
        viewersSheetEl?.classList.remove('open');
        setPaused(false);
    }

    async function deleteCurrentStory() {
        const s = currentStory();
        if (!s || !confirm(T.deleteConfirm)) return;
        setPaused(true);
        try {
            const resp = await fetch(`/story/delete/${s.id}/`, {
                method: 'POST',
                headers: {
                    'X-CSRFToken': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                    'Accept': 'application/json',
                },
            });
            const data = await resp.json();
            if (data.status === 'ok') {
                groups = data.groups || [];
                showToast(T.storyDeleted);
                if (!groups.length) {
                    closeViewer();
                } else {
                    activeGroupIdx = Math.min(activeGroupIdx, groups.length - 1);
                    activeStoryIdx = Math.min(activeStoryIdx, Math.max(0, groups[activeGroupIdx].stories.length - 1));
                    paused = false;
                    renderViewer();
                    renderTray();
                }
            }
        } catch (_) {
            setPaused(false);
        }
    }

    // Viewer button bindings
    document.getElementById('fbViewerClose')?.addEventListener('click', closeViewer);
    document.getElementById('fbRailClose')?.addEventListener('click', closeViewer);
    document.getElementById('fbRailCreateBtn')?.addEventListener('click', () => {
        closeViewer();
        openCreator('image');
    });
    document.getElementById('fbViewersClose')?.addEventListener('click', closeViewersSheet);
    pauseBtnEl?.addEventListener('click', () => setPaused(!paused));
    deleteBtnEl?.addEventListener('click', deleteCurrentStory);
    prevStageBtn?.addEventListener('click', prevStory);
    nextStageBtn?.addEventListener('click', nextStory);

    // Touch swipe in viewer
    let touchStartX = 0;
    canvasEl?.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    canvasEl?.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 48) {
            const isRtl = document.documentElement.dir === 'rtl';
            if ((dx < 0 && !isRtl) || (dx > 0 && isRtl)) nextStory();
            else prevStory();
        }
    }, { passive: true });

    // Keyboard shortcuts for viewer
    document.addEventListener('keydown', (e) => {
        if (!viewerOpen) return;
        if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
        if (e.key === 'Escape') closeViewer();
        else if (e.key === 'ArrowRight') (document.documentElement.dir === 'rtl' ? prevStory : nextStory)();
        else if (e.key === 'ArrowLeft') (document.documentElement.dir === 'rtl' ? nextStory : prevStory)();
        else if (e.code === 'Space') {
            e.preventDefault();
            setPaused(!paused);
        }
    });

    // =========================================================================
    // 3. Facebook Story Creator Studio (Photo + Text Stories)
    // =========================================================================
    const creatorEl = document.getElementById('fbStoryCreator');
    const photoFieldsEl = document.getElementById('fbPhotoFields');
    const textFieldsEl = document.getElementById('fbTextFields');
    const fileInputEl = document.getElementById('fbStoryFileInput');
    const dropzoneEl = document.getElementById('fbStoryDropzone');
    const captionInputEl = document.getElementById('fbStoryCaptionInput');
    const textInputEl = document.getElementById('fbStoryTextInput');
    const swatchesEl = document.getElementById('fbBgSwatches');
    const fontPillsEl = document.getElementById('fbFontPills');
    const stickerPickerEl = document.getElementById('fbStickerPicker');
    const previewFrameEl = document.getElementById('fbCreatorPreview');
    const shareBtnEl = document.getElementById('fbShareStoryBtn');

    function initCreatorControls() {
        if (!swatchesEl || !fontPillsEl || !stickerPickerEl) return;

        swatchesEl.innerHTML = Object.entries(BACKGROUNDS).map(([key, css]) =>
            `<button type="button" class="fb-swatch ${key === creatorBg ? 'active' : ''}" data-bg="${key}" style="background:${css}" title="${key}"></button>`
        ).join('');
        swatchesEl.querySelectorAll('.fb-swatch').forEach((btn) => {
            btn.addEventListener('click', () => {
                creatorBg = btn.dataset.bg;
                swatchesEl.querySelectorAll('.fb-swatch').forEach((b) => b.classList.toggle('active', b === btn));
                updateCreatorPreview();
            });
        });

        fontPillsEl.innerHTML = Object.entries(T.fonts).map(([key, label]) =>
            `<button type="button" class="fb-font-pill ${key === creatorFont ? 'active' : ''}" data-font="${key}">${esc(label)}</button>`
        ).join('');
        fontPillsEl.querySelectorAll('.fb-font-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                creatorFont = btn.dataset.font;
                fontPillsEl.querySelectorAll('.fb-font-pill').forEach((b) => b.classList.toggle('active', b === btn));
                updateCreatorPreview();
            });
        });

        stickerPickerEl.innerHTML = STICKERS.map((em) =>
            `<button type="button" class="fb-sticker-pick" data-emoji="${em}">${em}</button>`
        ).join('');
        stickerPickerEl.querySelectorAll('.fb-sticker-pick').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (creatorStickers.length >= 6) return;
                creatorStickers.push({
                    emoji: btn.dataset.emoji,
                    x: Math.round(24 + Math.random() * 52),
                    y: Math.round(20 + Math.random() * 52),
                });
                updateCreatorPreview();
            });
        });
    }

    function setCreatorMode(mode) {
        creatorMode = mode;
        creatorEl?.querySelectorAll('.fb-mode-tab').forEach((tab) => {
            tab.classList.toggle('active', tab.dataset.mode === mode);
        });
        if (photoFieldsEl) photoFieldsEl.style.display = mode === 'image' ? 'block' : 'none';
        if (textFieldsEl) textFieldsEl.style.display = mode === 'text' ? 'block' : 'none';
        updateCreatorPreview();
    }

    function openCreator(mode = 'image') {
        if (!IS_AUTH) {
            showToast(T.loginNeeded);
            return;
        }
        creatorFile = null;
        if (creatorPreviewUrl) URL.revokeObjectURL(creatorPreviewUrl);
        creatorPreviewUrl = '';
        creatorStickers = [];
        if (fileInputEl) fileInputEl.value = '';
        if (captionInputEl) captionInputEl.value = '';
        if (textInputEl) textInputEl.value = '';
        setCreatorMode(mode);
        creatorEl?.classList.add('open');
        document.body.style.overflow = 'hidden';
    }

    function closeCreator() {
        creatorEl?.classList.remove('open');
        document.body.style.overflow = '';
    }

    function updateCreatorPreview() {
        if (!previewFrameEl) return;
        const stickersHtml = creatorStickers.map((st, idx) =>
            `<span class="fb-preview-sticker" data-st-idx="${idx}" style="left:${st.x}%;top:${st.y}%">${esc(st.emoji)}</span>`
        ).join('');

        if (creatorMode === 'text') {
            const bgCss = BACKGROUNDS[creatorBg] || BACKGROUNDS.ocean;
            const txt = (textInputEl?.value || '').trim() || T.textPh;
            previewFrameEl.style.background = bgCss;
            previewFrameEl.innerHTML = `
                <div class="fb-story-text-stage" style="padding:36px 18px">
                    <div class="fb-story-text-body fb-font-${esc(creatorFont)}" style="font-size:1.15rem">${esc(txt)}</div>
                </div>
                ${stickersHtml}`;
        } else {
            previewFrameEl.style.background = '#18191a';
            const cap = (captionInputEl?.value || '').trim();
            if (creatorPreviewUrl) {
                previewFrameEl.innerHTML = `
                    <div class="fb-story-backdrop-blur" style="background-image:url('${creatorPreviewUrl}')"></div>
                    <img class="fb-story-media-img" src="${creatorPreviewUrl}" alt="Preview">
                    ${cap ? `<div class="fb-story-caption-bar" style="bottom:16px;font-size:0.78rem">${esc(cap)}</div>` : ''}
                    ${stickersHtml}`;
            } else {
                previewFrameEl.innerHTML = `
                    <div style="text-align:center;color:#9ea2aa;padding:20px;font-size:0.84rem">
                        <i class="fas fa-image" style="font-size:2.2rem;margin-bottom:8px;display:block;color:#1877f2"></i>
                        ${esc(T.pickImage)}
                    </div>
                    ${stickersHtml}`;
            }
        }

        previewFrameEl.querySelectorAll('.fb-preview-sticker').forEach((el) => {
            el.addEventListener('click', () => {
                const idx = Number(el.dataset.stIdx);
                creatorStickers.splice(idx, 1);
                updateCreatorPreview();
            });
        });
    }

    function handleSelectedFile(file) {
        if (!file || !file.type.startsWith('image/')) return;
        creatorFile = file;
        if (creatorPreviewUrl) URL.revokeObjectURL(creatorPreviewUrl);
        creatorPreviewUrl = URL.createObjectURL(file);
        updateCreatorPreview();
    }

    dropzoneEl?.addEventListener('click', () => fileInputEl?.click());
    dropzoneEl?.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzoneEl.style.borderColor = '#1877f2';
    });
    dropzoneEl?.addEventListener('drop', (e) => {
        e.preventDefault();
        if (e.dataTransfer?.files?.[0]) handleSelectedFile(e.dataTransfer.files[0]);
    });
    fileInputEl?.addEventListener('change', () => {
        if (fileInputEl.files?.[0]) handleSelectedFile(fileInputEl.files[0]);
    });
    captionInputEl?.addEventListener('input', updateCreatorPreview);
    textInputEl?.addEventListener('input', updateCreatorPreview);

    creatorEl?.querySelectorAll('.fb-mode-tab').forEach((tab) => {
        tab.addEventListener('click', () => setCreatorMode(tab.dataset.mode));
    });
    document.getElementById('fbCreatorClose')?.addEventListener('click', closeCreator);
    document.getElementById('fbCreatorCancel')?.addEventListener('click', closeCreator);
    creatorEl?.addEventListener('click', (e) => {
        if (e.target === creatorEl) closeCreator();
    });

    shareBtnEl?.addEventListener('click', async () => {
        if (creatorMode === 'text' && !(textInputEl?.value || '').trim()) {
            showToast(T.emptyText);
            return;
        }
        if (creatorMode === 'image' && !creatorFile) {
            showToast(T.emptyImage);
            return;
        }

        const fd = new FormData();
        fd.append('story_type', creatorMode);
        if (creatorMode === 'image') {
            fd.append('image', creatorFile);
            fd.append('caption', (captionInputEl?.value || '').trim());
        } else {
            fd.append('text_content', (textInputEl?.value || '').trim());
            fd.append('background', creatorBg);
        }
        fd.append('style_data', JSON.stringify({
            font: creatorFont,
            stickers: creatorStickers,
        }));

        shareBtnEl.disabled = true;
        const origHtml = shareBtnEl.innerHTML;
        shareBtnEl.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${esc(T.sharing)}`;

        try {
            const resp = await fetch('/story/create/', {
                method: 'POST',
                headers: {
                    'X-CSRFToken': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest',
                    'Accept': 'application/json',
                },
                body: fd,
            });
            const data = await resp.json();
            if (data.status === 'ok') {
                groups = data.groups || groups;
                closeCreator();
                renderTray();
                showToast(T.storyCreated);
            } else {
                showToast(data.message || 'Error');
            }
        } catch (_) {
            showToast('Network error');
        } finally {
            shareBtnEl.disabled = false;
            shareBtnEl.innerHTML = origHtml;
        }
    });

    // Boot
    initCreatorControls();
    renderTray();
})();
