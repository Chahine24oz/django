/* ==========================================================================
   CoffeDZ — Instant Likes, Inline Comments & 1-Click Share-to-Chat Controller
   ========================================================================== */
(function () {
    'use strict';

    const LANG = (document.documentElement.lang || 'en').slice(0, 2);
    const T = {
        ar: {
            noComments: 'لا توجد تعليقات بعد — كن أول من يعلّق!',
            commentPh: 'اكتب تعليقاً...',
            repostOn: 'تمت إعادة النشر في صفحتك 🔁',
            repostOff: 'تم إلغاء إعادة النشر',
            repostBtn: 'إعادة نشر في صفحتي',
            repostedBtn: 'تمت إعادة النشر ✓',
            linkCopied: 'تم نسخ رابط المنشور 🔗',
            send: 'إرسال',
            sent: 'تم الإرسال ✓',
            sentToast: 'تم إرسال المنشور إلى {name} في المحادثة 💬',
            noUsers: 'لم يتم العثور على أصدقاء أو مستخدمين',
            loading: 'جاري التحميل...',
        },
        fr: {
            noComments: 'Aucun commentaire — soyez le premier !',
            commentPh: 'Écrire un commentaire...',
            repostOn: 'Republié sur votre profil 🔁',
            repostOff: 'Republication retirée',
            repostBtn: 'Republier',
            repostedBtn: 'Republié ✓',
            linkCopied: 'Lien copié 🔗',
            send: 'Envoyer',
            sent: 'Envoyé ✓',
            sentToast: 'Post envoyé à {name} dans le chat 💬',
            noUsers: 'Aucun utilisateur trouvé',
            loading: 'Chargement...',
        },
        en: {
            noComments: 'No comments yet — be the first!',
            commentPh: 'Write a comment...',
            repostOn: 'Reposted to your feed 🔁',
            repostOff: 'Repost removed',
            repostBtn: 'Repost to Feed',
            repostedBtn: 'Reposted ✓',
            linkCopied: 'Post link copied 🔗',
            send: 'Send',
            sent: 'Sent ✓',
            sentToast: 'Sent post to {name} in chat 💬',
            noUsers: 'No friends or users found',
            loading: 'Loading...',
        },
    }[LANG] || {
        noComments: 'No comments yet',
        commentPh: 'Write a comment...',
        repostOn: 'Reposted 🔁',
        repostOff: 'Repost removed',
        repostBtn: 'Repost to Feed',
        repostedBtn: 'Reposted ✓',
        linkCopied: 'Link copied 🔗',
        send: 'Send',
        sent: 'Sent ✓',
        sentToast: 'Sent to {name} 💬',
        noUsers: 'No users found',
        loading: 'Loading...',
    };

    function getCsrf() {
        const m = document.cookie.match(/csrftoken=([^;]+)/);
        return m ? decodeURIComponent(m[1]) : '';
    }

    function esc(s) {
        return String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    let toastTimer = null;
    function showToast(msg) {
        let el = document.getElementById('engageToast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'engageToast';
            el.className = 'engage-toast';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
    }

    // =========================================================================
    // 1. Instant AJAX Likes
    // =========================================================================
    document.addEventListener('click', async (e) => {
        const btn = e.target.closest('.js-like-btn');
        if (!btn) return;
        e.preventDefault();
        const postId = btn.dataset.postId;
        if (!postId) return;

        try {
            const resp = await fetch(`/post/${postId}/like/`, {
                method: 'POST',
                headers: {
                    'X-CSRFToken': getCsrf(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            const data = await resp.json();
            btn.classList.toggle('liked', Boolean(data.liked));
            const icon = btn.querySelector('i');
            if (icon) {
                icon.classList.toggle('fas', Boolean(data.liked));
                icon.classList.toggle('far', !data.liked);
            }
            const countEl = btn.querySelector('.engage-count');
            if (countEl && data.likes_count !== undefined) {
                countEl.textContent = String(data.likes_count);
            }
        } catch (_) {}
    });

    // =========================================================================
    // 2. Inline Expandable Comments Drawer
    // =========================================================================
    function renderCommentItem(c, postId) {
        const av = c.author_avatar
            ? `<img src="${esc(c.author_avatar)}" alt="${esc(c.author)}">`
            : `<span>${esc(c.author_initial)}</span>`;
        const del = c.is_mine
            ? `<button type="button" class="ic-del-btn" data-comment-id="${c.id}" data-post-id="${postId}" title="Delete"><i class="fas fa-trash-alt"></i></button>`
            : '';
        return `
            <div class="ic-item" data-comment-row="${c.id}">
                <div class="ic-avatar">${av}</div>
                <div class="ic-bubble">
                    <div class="ic-head">
                        <a href="${esc(c.author_url)}">${esc(c.author)}</a>
                        <small>${esc(c.time_ago)}</small>
                        ${del}
                    </div>
                    <p class="ic-text">${esc(c.content)}</p>
                </div>
            </div>`;
    }

    async function loadInlineComments(postId, box) {
        const listEl = box.querySelector('.inline-comments-list');
        if (!listEl) return;
        listEl.innerHTML = `<div class="ic-empty">${esc(T.loading)}</div>`;
        try {
            const resp = await fetch(`/api/post/${postId}/comments/`);
            const data = await resp.json();
            if (data.status === 'ok') {
                if (!data.comments.length) {
                    listEl.innerHTML = `<div class="ic-empty">${esc(T.noComments)}</div>`;
                } else {
                    listEl.innerHTML = data.comments.map((c) => renderCommentItem(c, postId)).join('');
                    listEl.scrollTop = listEl.scrollHeight;
                }
                const counter = document.querySelector(`.js-comment-toggle[data-post-id="${postId}"] .engage-count`);
                if (counter) counter.textContent = String(data.comments_count);
            }
        } catch (_) {}
    }

    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.js-comment-toggle');
        if (!btn) return;
        e.preventDefault();
        const postId = btn.dataset.postId;
        const box = document.getElementById(`commentsBox-${postId}`);
        if (!box) return;
        const willOpen = !box.classList.contains('open');
        box.classList.toggle('open', willOpen);
        if (willOpen) {
            loadInlineComments(postId, box);
            box.querySelector('.ic-input')?.focus();
        }
    });

    document.addEventListener('submit', async (e) => {
        const form = e.target.closest('.ic-form');
        if (!form) return;
        e.preventDefault();
        const postId = form.dataset.postId;
        const input = form.querySelector('.ic-input');
        const content = (input?.value || '').trim();
        if (!content) return;
        input.value = '';

        try {
            const resp = await fetch(`/post/${postId}/comment/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCsrf(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({ content }),
            });
            const data = await resp.json();
            if (data.status === 'ok' && data.comment) {
                const box = document.getElementById(`commentsBox-${postId}`);
                const listEl = box?.querySelector('.inline-comments-list');
                if (listEl) {
                    listEl.querySelector('.ic-empty')?.remove();
                    listEl.insertAdjacentHTML('beforeend', renderCommentItem(data.comment, postId));
                    listEl.scrollTop = listEl.scrollHeight;
                }
                const counter = document.querySelector(`.js-comment-toggle[data-post-id="${postId}"] .engage-count`);
                if (counter) counter.textContent = String(data.comments_count);
            }
        } catch (_) {}
    });

    document.addEventListener('click', async (e) => {
        const delBtn = e.target.closest('.ic-del-btn');
        if (!delBtn) return;
        const commentId = delBtn.dataset.commentId;
        const postId = delBtn.dataset.postId;
        try {
            const resp = await fetch(`/comment/${commentId}/delete/`, {
                method: 'POST',
                headers: {
                    'X-CSRFToken': getCsrf(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            const data = await resp.json();
            if (data.status === 'ok') {
                delBtn.closest('.ic-item')?.remove();
                const counter = document.querySelector(`.js-comment-toggle[data-post-id="${postId}"] .engage-count`);
                if (counter) counter.textContent = String(data.comments_count);
            }
        } catch (_) {}
    });

    // =========================================================================
    // 3. Share & Repost Modal (Repost to Feed + Send to Friend in Chat)
    // =========================================================================
    const shareModal = document.getElementById('sharePostModal');
    const shareRepostBtn = document.getElementById('shareRepostFeedBtn');
    const shareCopyBtn = document.getElementById('shareCopyLinkBtn');
    const shareNoteInput = document.getElementById('shareNoteInput');
    const shareSearchInput = document.getElementById('shareFriendSearch');
    const shareListEl = document.getElementById('shareFriendsList');

    let activeSharePostId = null;
    let activeSharePostUrl = '';
    let activeShareBtn = null;
    let searchTimer = null;

    function syncRepostModalBtn(isReposted) {
        if (!shareRepostBtn) return;
        shareRepostBtn.classList.toggle('active', Boolean(isReposted));
        const lbl = shareRepostBtn.querySelector('span');
        if (lbl) lbl.textContent = isReposted ? T.repostedBtn : T.repostBtn;
    }

    async function loadShareUsers(query = '') {
        if (!shareListEl) return;
        shareListEl.innerHTML = `<div class="ic-empty">${esc(T.loading)}</div>`;
        try {
            const resp = await fetch(`/api/chat/users/?q=${encodeURIComponent(query)}`);
            const data = await resp.json();
            const users = data.users || [];
            if (!users.length) {
                shareListEl.innerHTML = `<div class="ic-empty">${esc(T.noUsers)}</div>`;
                return;
            }
            shareListEl.innerHTML = users.map((u) => {
                const av = u.avatar_url
                    ? `<img src="${esc(u.avatar_url)}" alt="${esc(u.username)}">`
                    : `<span>${esc(u.initial || u.username.charAt(0).toUpperCase())}</span>`;
                return `
                    <div class="share-friend-row">
                        <div class="share-friend-pic">
                            ${av}
                            <span class="share-friend-dot ${u.is_online ? 'online' : ''}"></span>
                        </div>
                        <div class="share-friend-meta">
                            <strong>${esc(u.username)}</strong>
                            <small>${esc(u.status_full || '')}</small>
                        </div>
                        <button type="button" class="share-send-pill" data-send-user="${esc(u.username)}">${esc(T.send)}</button>
                    </div>`;
            }).join('');
        } catch (_) {}
    }

    function openShareModal(postId, postUrl, triggerBtn) {
        if (!shareModal) return;
        activeSharePostId = postId;
        activeSharePostUrl = postUrl || `${window.location.origin}/post/${postId}/`;
        activeShareBtn = triggerBtn;
        if (shareNoteInput) shareNoteInput.value = '';
        if (shareSearchInput) shareSearchInput.value = '';
        syncRepostModalBtn(triggerBtn?.classList.contains('reposted'));
        shareModal.classList.add('open');
        loadShareUsers('');
    }

    function closeShareModal() {
        shareModal?.classList.remove('open');
    }

    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.js-share-btn');
        if (!btn) return;
        e.preventDefault();
        openShareModal(btn.dataset.postId, btn.dataset.postUrl, btn);
    });

    document.getElementById('shareModalClose')?.addEventListener('click', closeShareModal);
    shareModal?.addEventListener('click', (e) => {
        if (e.target === shareModal) closeShareModal();
    });

    shareSearchInput?.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => loadShareUsers(shareSearchInput.value.trim()), 180);
    });

    // Repost to Feed toggle inside modal
    shareRepostBtn?.addEventListener('click', async () => {
        if (!activeSharePostId) return;
        try {
            const resp = await fetch(`/post/${activeSharePostId}/repost/`, {
                method: 'POST',
                headers: {
                    'X-CSRFToken': getCsrf(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            const data = await resp.json();
            const isRep = Boolean(data.reposted);
            syncRepostModalBtn(isRep);
            document.querySelectorAll(`.js-share-btn[data-post-id="${activeSharePostId}"]`).forEach((b) => {
                b.classList.toggle('reposted', isRep);
                const cnt = b.querySelector('.engage-count');
                if (cnt && data.reposts_count !== undefined) cnt.textContent = String(data.reposts_count);
            });
            showToast(isRep ? T.repostOn : T.repostOff);
        } catch (_) {}
    });

    // Copy Link inside modal
    shareCopyBtn?.addEventListener('click', () => {
        if (navigator.clipboard && activeSharePostUrl) {
            navigator.clipboard.writeText(activeSharePostUrl).catch(() => {});
        }
        showToast(T.linkCopied);
    });

    // 1-Click Send Post to Friend in Chat!
    shareListEl?.addEventListener('click', async (e) => {
        const btn = e.target.closest('.share-send-pill');
        if (!btn || btn.classList.contains('sent') || !activeSharePostId) return;
        const username = btn.dataset.sendUser;
        btn.disabled = true;

        try {
            const resp = await fetch(`/api/post/${activeSharePostId}/share-chat/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCsrf(),
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({
                    username,
                    note: (shareNoteInput?.value || '').trim(),
                }),
            });
            const data = await resp.json();
            if (data.status === 'ok') {
                btn.classList.add('sent');
                btn.textContent = T.sent;
                showToast(T.sentToast.replace('{name}', username));
            } else {
                btn.disabled = false;
            }
        } catch (_) {
            btn.disabled = false;
        }
    });
})();
