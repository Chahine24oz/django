/* ==========================================================================
   CoffeDZ Post Studio - Rich Text, Backgrounds, Live Preview & Canvas Editor
   ========================================================================== */
(function () {
    'use strict';

    const BACKGROUNDS = {
        none: '',
        sunset: 'linear-gradient(135deg, #ff512f 0%, #dd2476 100%)',
        ocean: 'linear-gradient(135deg, #0072ff 0%, #00c6ff 100%)',
        emerald: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
        royal: 'linear-gradient(135deg, #654ea3 0%, #eaafc8 100%)',
        coffee: 'linear-gradient(135deg, #4b2c20 0%, #8d5524 55%, #c68642 100%)',
        midnight: 'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)',
        rose: 'linear-gradient(135deg, #eb3349 0%, #f45c43 100%)',
        gold: 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)',
        aurora: 'linear-gradient(135deg, #7f00ff 0%, #e100ff 50%, #00d4ff 100%)',
        peach: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
        forest: 'linear-gradient(135deg, #134e5e 0%, #71b280 100%)',
    };

    const PHOTO_FILTERS = {
        none: '',
        coffee: 'sepia(0.35) contrast(1.08) saturate(1.18)',
        vivid: 'saturate(1.55) contrast(1.12)',
        bw: 'grayscale(1) contrast(1.18)',
        vintage: 'sepia(0.55) contrast(0.95) brightness(1.05)',
        cool: 'hue-rotate(190deg) saturate(1.15)',
        cinematic: 'contrast(1.22) saturate(0.88) brightness(0.95)',
        glow: 'brightness(1.14) saturate(1.22) contrast(1.04)',
    };

    const CFG = window.POST_STUDIO_CONFIG || {};
    const initialStyle = CFG.initialStyle || {};

    const styleState = {
        background: initialStyle.background || 'none',
        custom_bg: initialStyle.custom_bg || '#6f4e37',
        text_color: initialStyle.text_color || '',
        font_family: initialStyle.font_family || 'cairo',
        font_size: initialStyle.font_size || 'md',
        text_align: initialStyle.text_align || 'start',
        is_bold: Boolean(initialStyle.is_bold),
        is_italic: Boolean(initialStyle.is_italic),
        is_underline: Boolean(initialStyle.is_underline),
    };

    // Uploaded media queue
    let mediaItems = [];
    let nextMediaId = 1;

    // DOM refs
    const titleInput = document.getElementById('postTitle');
    const contentInput = document.getElementById('postContent');
    const textareaWrap = document.getElementById('textareaWrap');
    const styleDataInput = document.getElementById('styleDataInput');
    const mediaGroup = document.getElementById('mediaGroup');
    const mediaInput = document.getElementById('mediaInput');
    const mediaCardsGrid = document.getElementById('mediaCardsGrid');
    const uploadDropzone = document.getElementById('uploadDropzone');
    const postForm = document.getElementById('postForm');

    // Preview refs
    const previewMediaBox = document.getElementById('previewMediaBox');
    const previewContentBox = document.getElementById('previewContentBox');

    function esc(s) {
        return String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function getActiveBgCss() {
        if (styleState.background === 'none') return '';
        if (styleState.background === 'custom') return styleState.custom_bg || '#6f4e37';
        return BACKGROUNDS[styleState.background] || '';
    }

    // =========================================================================
    // Sync Text Style & Live Preview
    // =========================================================================
    function syncStyleUI() {
        if (styleDataInput) {
            styleDataInput.value = JSON.stringify(styleState);
        }

        // Toolbar button active states
        document.getElementById('btnBold')?.classList.toggle('active', styleState.is_bold);
        document.getElementById('btnItalic')?.classList.toggle('active', styleState.is_italic);
        document.getElementById('btnUnderline')?.classList.toggle('active', styleState.is_underline);

        document.querySelectorAll('[data-align]').forEach((b) => {
            b.classList.toggle('active', b.dataset.align === styleState.text_align);
        });

        const fontSel = document.getElementById('fontFamilySelect');
        if (fontSel) fontSel.value = styleState.font_family;

        const sizeSel = document.getElementById('fontSizeSelect');
        if (sizeSel) sizeSel.value = styleState.font_size;

        document.querySelectorAll('.bg-swatch[data-bg]').forEach((sw) => {
            sw.classList.toggle('active', sw.dataset.bg === styleState.background);
        });

        document.querySelectorAll('.color-dot-btn[data-color]').forEach((dot) => {
            dot.classList.toggle('active', dot.dataset.color === styleState.text_color);
        });

        // Apply live styling directly to editor textarea
        const bgCss = getActiveBgCss();
        if (textareaWrap) {
            textareaWrap.style.background = bgCss || '';
        }
        if (contentInput) {
            contentInput.className = 'studio-textarea';
            if (bgCss) contentInput.classList.add('has-bg');
            contentInput.classList.add(`ps-font-${styleState.font_family}`);
            contentInput.classList.add(`ps-size-${styleState.font_size}`);
            contentInput.classList.add(`ps-align-${styleState.text_align}`);
            if (styleState.is_bold) contentInput.classList.add('ps-bold');
            if (styleState.is_italic) contentInput.classList.add('ps-italic');
            if (styleState.is_underline) contentInput.classList.add('ps-underline');
            contentInput.style.color = styleState.text_color || (bgCss ? '#ffffff' : '');
        }

        renderLivePreview();
    }

    function renderLivePreview() {
        if (!previewContentBox || !previewMediaBox) return;

        // Media preview
        if (mediaItems.length > 0) {
            if (mediaItems.length === 1) {
                const it = mediaItems[0];
                previewMediaBox.innerHTML = it.isVideo
                    ? `<video src="${it.previewUrl}" controls></video>`
                    : `<img src="${it.previewUrl}" alt="Preview">`;
            } else {
                previewMediaBox.innerHTML = `<div class="preview-media-grid">${mediaItems
                    .slice(0, 4)
                    .map((it) =>
                        it.isVideo
                            ? `<video src="${it.previewUrl}"></video>`
                            : `<img src="${it.previewUrl}" alt="Preview">`
                    )
                    .join('')}</div>`;
            }
        } else {
            previewMediaBox.innerHTML = '';
        }

        const title = (titleInput?.value || '').trim();
        const text = (contentInput?.value || '').trim();
        const bgCss = getActiveBgCss();
        const placeholder = CFG.previewPlaceholder || 'Your post preview will appear here…';

        const classes = [
            `ps-font-${styleState.font_family}`,
            `ps-size-${styleState.font_size}`,
            `ps-align-${styleState.text_align}`,
            styleState.is_bold ? 'ps-bold' : '',
            styleState.is_italic ? 'ps-italic' : '',
            styleState.is_underline ? 'ps-underline' : '',
        ]
            .filter(Boolean)
            .join(' ');

        const colorStyle = styleState.text_color ? `color:${styleState.text_color};` : '';

        if (bgCss && mediaItems.length === 0) {
            previewContentBox.innerHTML = `
                <div class="styled-post-banner ${classes}" style="background:${bgCss};${colorStyle}">
                    ${title ? `<h3 class="post-title" style="margin:0 0 8px;">${esc(title)}</h3>` : ''}
                    <div class="post-text" style="white-space:pre-line;">${esc(text || placeholder)}</div>
                </div>
            `;
        } else {
            previewContentBox.innerHTML = `
                <div style="padding:10px 15px 14px;${colorStyle}" class="${classes}">
                    ${title ? `<h3 style="margin:0 0 6px;font-size:1.12rem;">${esc(title)}</h3>` : ''}
                    <div style="white-space:pre-line;opacity:${text ? 1 : 0.5};">${esc(text || placeholder)}</div>
                </div>
            `;
        }
    }

    // =========================================================================
    // Media Upload Queue & Thumbnails
    // =========================================================================
    function addFiles(fileList) {
        const files = Array.from(fileList || []);
        files.forEach((file) => {
            const isVideo = file.type.startsWith('video/');
            const isImage = file.type.startsWith('image/');
            if (!isImage && !isVideo) return;

            const url = URL.createObjectURL(file);
            mediaItems.push({
                id: nextMediaId++,
                file,
                originalUrl: url,
                previewUrl: url,
                isVideo,
                edited: false,
                overlays: [],
                filter: 'none',
                brightness: 100,
                contrast: 100,
            });
        });

        // Automatically switch post_type radio to match uploaded media
        if (mediaItems.length > 0) {
            const hasVideo = mediaItems.some((m) => m.isVideo);
            const targetType = hasVideo ? 'video' : mediaItems.length > 1 ? 'images' : 'image';
            const radio = document.querySelector(`input[name="post_type"][value="${targetType}"]`);
            if (radio) radio.checked = true;
            if (mediaGroup) mediaGroup.style.display = 'block';
        }

        renderMediaCards();
        renderLivePreview();
    }

    function renderMediaCards() {
        if (!mediaCardsGrid) return;
        const editLbl = CFG.editPhotoLabel || 'Edit & Emojis';
        const editedLbl = CFG.editedBadgeLabel || 'Edited';

        mediaCardsGrid.innerHTML = mediaItems
            .map(
                (item) => `
            <div class="media-card" data-mid="${item.id}">
                ${
                    item.isVideo
                        ? `<video src="${item.previewUrl}" muted></video>`
                        : `<img src="${item.previewUrl}" alt="Photo">`
                }
                ${item.edited ? `<span class="edited-badge"><i class="fas fa-sparkles"></i> ${esc(editedLbl)}</span>` : ''}
                <button type="button" class="remove-media-btn" data-remove="${item.id}" title="Remove">
                    <i class="fas fa-times"></i>
                </button>
                ${
                    !item.isVideo
                        ? `<div class="media-card-actions">
                            <button type="button" class="edit-photo-btn" data-edit="${item.id}">
                                <i class="fas fa-magic"></i> ${esc(editLbl)}
                            </button>
                           </div>`
                        : ''
                }
            </div>
        `
            )
            .join('');

        mediaCardsGrid.querySelectorAll('[data-remove]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = Number(btn.dataset.remove);
                mediaItems = mediaItems.filter((m) => m.id !== id);
                renderMediaCards();
                renderLivePreview();
            });
        });

        mediaCardsGrid.querySelectorAll('[data-edit]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = Number(btn.dataset.edit);
                const item = mediaItems.find((m) => m.id === id);
                if (item) openPhotoEditor(item);
            });
        });
    }

    // =========================================================================
    // Interactive HTML5 Canvas Photo Editor (Emojis, Text, Filters, Drag!)
    // =========================================================================
    const peModal = document.getElementById('photoEditorModal');
    const peCanvas = document.getElementById('photoEditorCanvas');
    const peCtx = peCanvas ? peCanvas.getContext('2d') : null;

    let editingItem = null;
    let baseImage = null;
    let overlays = [];
    let selectedOverlayId = null;
    let nextOverlayId = 1;
    let curFilter = 'none';
    let curBrightness = 100;
    let curContrast = 100;

    let draggingId = null;
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    function openPhotoEditor(item) {
        if (!peModal || !peCanvas || !peCtx) return;
        editingItem = item;
        overlays = item.overlays.map((o) => ({ ...o }));
        selectedOverlayId = overlays.length ? overlays[overlays.length - 1].id : null;
        curFilter = item.filter || 'none';
        curBrightness = item.brightness || 100;
        curContrast = item.contrast || 100;

        // Sync filter UI
        document.querySelectorAll('.pe-filter-btn').forEach((b) => {
            b.classList.toggle('active', b.dataset.filter === curFilter);
        });
        const brSlider = document.getElementById('peBrightness');
        const ctSlider = document.getElementById('peContrast');
        if (brSlider) brSlider.value = curBrightness;
        if (ctSlider) ctSlider.value = curContrast;

        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            baseImage = img;
            const maxDim = 1100;
            let w = img.naturalWidth || 800;
            let h = img.naturalHeight || 800;
            if (w > maxDim || h > maxDim) {
                const ratio = Math.min(maxDim / w, maxDim / h);
                w = Math.round(w * ratio);
                h = Math.round(h * ratio);
            }
            peCanvas.width = w;
            peCanvas.height = h;
            peModal.classList.add('open');
            syncSelectedOverlayControls();
            drawCanvas(true);
        };
        img.src = item.originalUrl;
    }

    function closePhotoEditor() {
        peModal?.classList.remove('open');
        editingItem = null;
    }

    function buildFilterString() {
        const parts = [];
        if (PHOTO_FILTERS[curFilter]) parts.push(PHOTO_FILTERS[curFilter]);
        if (curBrightness !== 100) parts.push(`brightness(${curBrightness}%)`);
        if (curContrast !== 100) parts.push(`contrast(${curContrast}%)`);
        return parts.length ? parts.join(' ') : 'none';
    }

    function drawCanvas(showSelection = true) {
        if (!peCtx || !baseImage) return;
        const w = peCanvas.width;
        const h = peCanvas.height;

        peCtx.clearRect(0, 0, w, h);

        // Draw filtered photo
        peCtx.save();
        peCtx.filter = buildFilterString();
        peCtx.drawImage(baseImage, 0, 0, w, h);
        peCtx.restore();

        // Draw stickers & text overlays
        overlays.forEach((o) => {
            peCtx.save();
            peCtx.translate(o.x, o.y);
            peCtx.rotate((o.rotation * Math.PI) / 180);

            if (o.type === 'emoji') {
                peCtx.font = `${o.size}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
                peCtx.textAlign = 'center';
                peCtx.textBaseline = 'middle';
                peCtx.shadowColor = 'rgba(0,0,0,0.32)';
                peCtx.shadowBlur = 10;
                peCtx.fillText(o.text, 0, 0);

                if (showSelection && o.id === selectedOverlayId) {
                    const box = o.size * 1.15;
                    peCtx.shadowBlur = 0;
                    peCtx.strokeStyle = '#ffe066';
                    peCtx.lineWidth = Math.max(3, w * 0.004);
                    peCtx.setLineDash([8, 6]);
                    peCtx.strokeRect(-box / 2, -box / 2, box, box);
                }
            } else if (o.type === 'text') {
                peCtx.font = `700 ${o.size}px Cairo, Outfit, sans-serif`;
                peCtx.textAlign = 'center';
                peCtx.textBaseline = 'middle';
                const metrics = peCtx.measureText(o.text);
                const padX = o.size * 0.45;
                const padY = o.size * 0.28;
                const bw = metrics.width + padX * 2;
                const bh = o.size + padY * 2;

                if (o.pillBg) {
                    peCtx.fillStyle = 'rgba(15, 23, 42, 0.72)';
                    roundRect(peCtx, -bw / 2, -bh / 2, bw, bh, o.size * 0.35);
                    peCtx.fill();
                }

                peCtx.fillStyle = o.color || '#ffffff';
                peCtx.shadowColor = 'rgba(0,0,0,0.55)';
                peCtx.shadowBlur = 8;
                peCtx.fillText(o.text, 0, 2);

                if (showSelection && o.id === selectedOverlayId) {
                    peCtx.shadowBlur = 0;
                    peCtx.strokeStyle = '#ffe066';
                    peCtx.lineWidth = Math.max(3, w * 0.004);
                    peCtx.setLineDash([8, 6]);
                    peCtx.strokeRect(-bw / 2 - 6, -bh / 2 - 6, bw + 12, bh + 12);
                }
            }

            peCtx.restore();
        });
    }

    function roundRect(ctx, x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    function getSelectedOverlay() {
        return overlays.find((o) => o.id === selectedOverlayId) || null;
    }

    function syncSelectedOverlayControls() {
        const box = document.getElementById('peSelectedControls');
        const sel = getSelectedOverlay();
        if (!box) return;
        box.style.display = sel ? 'flex' : 'none';
        if (sel) {
            const sizeEl = document.getElementById('peOverlaySize');
            const rotEl = document.getElementById('peOverlayRotation');
            if (sizeEl) sizeEl.value = sel.size;
            if (rotEl) rotEl.value = sel.rotation;
        }
    }

    function addEmojiOverlay(emoji) {
        if (!peCanvas) return;
        const baseSize = Math.round(Math.min(peCanvas.width, peCanvas.height) * 0.16);
        const jitter = (overlays.length % 5) * 22 - 44;
        const item = {
            id: nextOverlayId++,
            type: 'emoji',
            text: emoji,
            x: peCanvas.width / 2 + jitter,
            y: peCanvas.height / 2 + jitter,
            size: Math.max(48, Math.min(220, baseSize)),
            rotation: 0,
        };
        overlays.push(item);
        selectedOverlayId = item.id;
        syncSelectedOverlayControls();
        drawCanvas(true);
    }

    function addTextOverlay() {
        const inp = document.getElementById('peTextInput');
        const text = (inp?.value || '').trim();
        if (!text || !peCanvas) return;
        const color = document.getElementById('peTextColor')?.value || '#ffffff';
        const pillBg = Boolean(document.getElementById('peTextPill')?.checked);
        const baseSize = Math.round(Math.min(peCanvas.width, peCanvas.height) * 0.08);
        const item = {
            id: nextOverlayId++,
            type: 'text',
            text,
            color,
            pillBg,
            x: peCanvas.width / 2,
            y: peCanvas.height * 0.78,
            size: Math.max(30, Math.min(140, baseSize)),
            rotation: 0,
        };
        overlays.push(item);
        selectedOverlayId = item.id;
        if (inp) inp.value = '';
        syncSelectedOverlayControls();
        drawCanvas(true);
    }

    function canvasPointFromEvent(e) {
        const rect = peCanvas.getBoundingClientRect();
        const scaleX = peCanvas.width / rect.width;
        const scaleY = peCanvas.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY,
        };
    }

    function hitTestOverlay(px, py) {
        for (let i = overlays.length - 1; i >= 0; i--) {
            const o = overlays[i];
            const hitR = o.type === 'emoji' ? o.size * 0.65 : Math.max(o.size * 1.6, o.text.length * o.size * 0.35);
            const hitH = o.size * 0.75;
            if (Math.abs(px - o.x) <= hitR && Math.abs(py - o.y) <= hitH) {
                return o;
            }
        }
        return null;
    }

    if (peCanvas) {
        peCanvas.addEventListener('pointerdown', (e) => {
            const pt = canvasPointFromEvent(e);
            const hit = hitTestOverlay(pt.x, pt.y);
            if (hit) {
                selectedOverlayId = hit.id;
                draggingId = hit.id;
                dragOffsetX = pt.x - hit.x;
                dragOffsetY = pt.y - hit.y;
                peCanvas.setPointerCapture(e.pointerId);
            } else {
                selectedOverlayId = null;
                draggingId = null;
            }
            syncSelectedOverlayControls();
            drawCanvas(true);
        });

        peCanvas.addEventListener('pointermove', (e) => {
            if (!draggingId) return;
            const sel = overlays.find((o) => o.id === draggingId);
            if (!sel) return;
            const pt = canvasPointFromEvent(e);
            sel.x = pt.x - dragOffsetX;
            sel.y = pt.y - dragOffsetY;
            drawCanvas(true);
        });

        peCanvas.addEventListener('pointerup', () => {
            draggingId = null;
        });
    }

    function applyPhotoEdits() {
        if (!editingItem || !peCanvas) return;
        drawCanvas(false); // Render clean without selection dashed box!
        peCanvas.toBlob(
            (blob) => {
                if (!blob) return;
                const cleanName = (editingItem.file.name || 'photo.jpg').replace(/\.[^.]+$/, '') + '_edited.jpg';
                const newFile = new File([blob], cleanName, { type: 'image/jpeg' });
                editingItem.file = newFile;
                editingItem.previewUrl = URL.createObjectURL(blob);
                editingItem.edited = true;
                editingItem.overlays = overlays.map((o) => ({ ...o }));
                editingItem.filter = curFilter;
                editingItem.brightness = curBrightness;
                editingItem.contrast = curContrast;
                renderMediaCards();
                renderLivePreview();
                closePhotoEditor();
            },
            'image/jpeg',
            0.92
        );
    }

    // =========================================================================
    // Event Wiring
    // =========================================================================
    document.addEventListener('DOMContentLoaded', () => {
        // Post type radio toggles
        document.querySelectorAll('input[name="post_type"]').forEach((radio) => {
            radio.addEventListener('change', () => {
                if (mediaGroup) {
                    mediaGroup.style.display = radio.value === 'text' ? 'none' : 'block';
                }
            });
        });

        // Formatting buttons
        document.getElementById('btnBold')?.addEventListener('click', () => {
            styleState.is_bold = !styleState.is_bold;
            syncStyleUI();
        });
        document.getElementById('btnItalic')?.addEventListener('click', () => {
            styleState.is_italic = !styleState.is_italic;
            syncStyleUI();
        });
        document.getElementById('btnUnderline')?.addEventListener('click', () => {
            styleState.is_underline = !styleState.is_underline;
            syncStyleUI();
        });

        document.querySelectorAll('[data-align]').forEach((btn) => {
            btn.addEventListener('click', () => {
                styleState.text_align = btn.dataset.align;
                syncStyleUI();
            });
        });

        document.getElementById('fontFamilySelect')?.addEventListener('change', (e) => {
            styleState.font_family = e.target.value;
            syncStyleUI();
        });

        document.getElementById('fontSizeSelect')?.addEventListener('change', (e) => {
            styleState.font_size = e.target.value;
            syncStyleUI();
        });

        // Text color dots + native picker
        document.querySelectorAll('.color-dot-btn[data-color]').forEach((dot) => {
            dot.addEventListener('click', () => {
                styleState.text_color = dot.dataset.color;
                syncStyleUI();
            });
        });

        document.getElementById('customTextColor')?.addEventListener('input', (e) => {
            styleState.text_color = e.target.value;
            syncStyleUI();
        });

        // Post background swatches + custom background picker
        document.querySelectorAll('.bg-swatch[data-bg]').forEach((sw) => {
            sw.addEventListener('click', () => {
                const bg = sw.dataset.bg;
                styleState.background = bg;
                if (bg !== 'none') {
                    // Auto-optimize typography for colorful card posts
                    if (!styleState.text_color) styleState.text_color = bg === 'gold' || bg === 'peach' ? '#1e293b' : '#ffffff';
                    if (styleState.font_size === 'md') styleState.font_size = 'lg';
                    styleState.text_align = 'center';
                    styleState.is_bold = true;
                } else {
                    styleState.text_color = '';
                    if (styleState.font_size === 'lg') styleState.font_size = 'md';
                    styleState.text_align = 'start';
                }
                syncStyleUI();
            });
        });

        document.getElementById('customBgColor')?.addEventListener('input', (e) => {
            styleState.background = 'custom';
            styleState.custom_bg = e.target.value;
            if (!styleState.text_color) styleState.text_color = '#ffffff';
            styleState.text_align = 'center';
            syncStyleUI();
        });

        // Insert emoji into text at cursor
        document.querySelectorAll('.text-emoji-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (!contentInput) return;
                const em = btn.dataset.emoji || btn.textContent;
                const start = contentInput.selectionStart ?? contentInput.value.length;
                const end = contentInput.selectionEnd ?? contentInput.value.length;
                contentInput.value =
                    contentInput.value.slice(0, start) + em + contentInput.value.slice(end);
                contentInput.selectionStart = contentInput.selectionEnd = start + em.length;
                contentInput.focus();
                renderLivePreview();
            });
        });

        // Live preview on typing
        titleInput?.addEventListener('input', renderLivePreview);
        contentInput?.addEventListener('input', renderLivePreview);

        // Media file input & drag-and-drop
        mediaInput?.addEventListener('change', (e) => {
            addFiles(e.target.files);
            mediaInput.value = '';
        });

        if (uploadDropzone) {
            ['dragenter', 'dragover'].forEach((ev) => {
                uploadDropzone.addEventListener(ev, (e) => {
                    e.preventDefault();
                    uploadDropzone.classList.add('dragover');
                });
            });
            ['dragleave', 'drop'].forEach((ev) => {
                uploadDropzone.addEventListener(ev, (e) => {
                    e.preventDefault();
                    uploadDropzone.classList.remove('dragover');
                });
            });
            uploadDropzone.addEventListener('drop', (e) => {
                addFiles(e.dataTransfer?.files);
            });
        }

        // Photo Editor Tabs & Controls
        document.querySelectorAll('.pe-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                const target = tab.dataset.petab;
                document.querySelectorAll('.pe-tab').forEach((t) => t.classList.toggle('active', t === tab));
                document.querySelectorAll('.pe-pane').forEach((p) => p.classList.toggle('active', p.dataset.pepane === target));
            });
        });

        document.querySelectorAll('.pe-sticker-btn').forEach((btn) => {
            btn.addEventListener('click', () => addEmojiOverlay(btn.dataset.emoji || btn.textContent));
        });

        document.getElementById('peAddTextBtn')?.addEventListener('click', addTextOverlay);
        document.getElementById('peTextInput')?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addTextOverlay();
            }
        });

        document.getElementById('peOverlaySize')?.addEventListener('input', (e) => {
            const sel = getSelectedOverlay();
            if (sel) {
                sel.size = Number(e.target.value);
                drawCanvas(true);
            }
        });

        document.getElementById('peOverlayRotation')?.addEventListener('input', (e) => {
            const sel = getSelectedOverlay();
            if (sel) {
                sel.rotation = Number(e.target.value);
                drawCanvas(true);
            }
        });

        document.getElementById('peDeleteOverlayBtn')?.addEventListener('click', () => {
            if (!selectedOverlayId) return;
            overlays = overlays.filter((o) => o.id !== selectedOverlayId);
            selectedOverlayId = overlays.length ? overlays[overlays.length - 1].id : null;
            syncSelectedOverlayControls();
            drawCanvas(true);
        });

        document.getElementById('peUndoBtn')?.addEventListener('click', () => {
            overlays.pop();
            selectedOverlayId = overlays.length ? overlays[overlays.length - 1].id : null;
            syncSelectedOverlayControls();
            drawCanvas(true);
        });

        document.getElementById('peClearAllBtn')?.addEventListener('click', () => {
            overlays = [];
            selectedOverlayId = null;
            curFilter = 'none';
            curBrightness = 100;
            curContrast = 100;
            document.querySelectorAll('.pe-filter-btn').forEach((b) => {
                b.classList.toggle('active', b.dataset.filter === 'none');
            });
            const br = document.getElementById('peBrightness');
            const ct = document.getElementById('peContrast');
            if (br) br.value = 100;
            if (ct) ct.value = 100;
            syncSelectedOverlayControls();
            drawCanvas(true);
        });

        document.querySelectorAll('.pe-filter-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                curFilter = btn.dataset.filter || 'none';
                document.querySelectorAll('.pe-filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
                drawCanvas(true);
            });
        });

        document.getElementById('peBrightness')?.addEventListener('input', (e) => {
            curBrightness = Number(e.target.value);
            drawCanvas(true);
        });

        document.getElementById('peContrast')?.addEventListener('input', (e) => {
            curContrast = Number(e.target.value);
            drawCanvas(true);
        });

        document.getElementById('peCloseBtn')?.addEventListener('click', closePhotoEditor);
        document.getElementById('peCancelBtn')?.addEventListener('click', closePhotoEditor);
        document.getElementById('peApplyBtn')?.addEventListener('click', applyPhotoEdits);

        // Submit form via FormData so baked edited photo Blobs are uploaded seamlessly!
        postForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            syncStyleUI();

            const submitBtn = document.getElementById('publishBtn');
            if (submitBtn) submitBtn.disabled = true;

            const fd = new FormData(postForm);
            fd.delete('media');
            mediaItems.forEach((item) => {
                fd.append('media', item.file, item.file.name || 'upload.jpg');
            });

            try {
                const resp = await fetch(postForm.action || window.location.href, {
                    method: 'POST',
                    headers: { 'X-Requested-With': 'XMLHttpRequest' },
                    body: fd,
                });
                const data = await resp.json();
                if (data.status === 'ok' && data.redirect_url) {
                    window.location.href = data.redirect_url;
                } else {
                    alert(data.message || 'Could not publish post.');
                    if (submitBtn) submitBtn.disabled = false;
                }
            } catch (_) {
                // Fallback standard submit if non-JSON
                postForm.submit();
            }
        });

        // Initial render
        syncStyleUI();
    });
})();
