/**
 * CoffeDZ Universal Game Opening Screen & Animated Tutorial Video Player
 * Displays an engaging opening curtain with a custom 60fps animated tutorial video
 * explaining how to play the selected game before entering gameplay.
 */
(function () {
    const gameType = window.GAME_INTRO_TYPE;
    if (!gameType) return;

    const lang = (
        document.querySelector('[data-lang]')?.dataset.lang ||
        document.documentElement.lang ||
        'ar'
    ).slice(0, 2);

    const GAMES_META = {
        poker: {
            accent: '#16a34a',
            title: { ar: 'بوكر السحب · Five-Card Draw', fr: 'Poker 5 Cartes', en: 'Five-Card Draw Poker' },
            steps: {
                ar: [
                    '1. يحصل كل لاعب على 5 أوراق مخفية (من 7 إلى A)',
                    '2. جولة المراهنة الأولى: فحص، متابعة، رفع أو انسحاب',
                    '3. مرحلة التبديل: اختر 0 إلى 3 أوراق لتغييرها بأخرى جديدة',
                    '4. المراهنة الأخيرة ثم كشف الأوراق — أقوى تشكيلة تفوز!',
                ],
                fr: [
                    '1. Chaque joueur reçoit 5 cartes cachées (7 à A)',
                    '2. 1er tour de mises : Parole, Suivre, Relancer ou Passer',
                    '3. Échange : sélectionnez 0 à 3 cartes à remplacer',
                    '4. Dernier tour et abattage — la meilleure main gagne !',
                ],
                en: [
                    '1. Each player gets 5 hidden cards (32-card deck: 7 to A)',
                    '2. 1st Betting Round: Check, Call, Raise, or Fold',
                    '3. Draw Phase: Pick 0 to 3 cards to swap for new ones',
                    '4. Final Bet & Showdown — strongest hand wins the pot!',
                ],
            },
        },
        domino: {
            accent: '#d97706',
            title: { ar: 'دومينو المقهى الجزائري', fr: 'Dominos du Café', en: 'Café Dominoes' },
            steps: {
                ar: [
                    '1. يبدأ كل لاعب بـ 7 أحجار وأكبر دبل يفتح الطاولة',
                    '2. طابق رقم أحد طرفي السلسلة (يساراً أو يميناً)',
                    '3. إذا لم تجد حجراً مناسباً اسحب من البنك أو دُقّ (Pass)',
                    '4. أول من ينهي أحجاره (أو أقل نقاط عند الغلق) يفوز!',
                ],
                fr: [
                    '1. Chaque joueur reçoit 7 dominos ; le plus grand double commence',
                    '2. Posez un domino correspondant à l’une des deux extrémités',
                    '3. Piochez si bloqué, ou passez votre tour si la pioche est vide',
                    '4. Le premier à vider sa main (ou moins de points si bloqué) gagne !',
                ],
                en: [
                    '1. Each player gets 7 tiles; highest double opens the board',
                    '2. Match either open end of the chain (left or right)',
                    '3. Draw from the boneyard when stuck, or Pass if empty',
                    '4. Empty your hand first (or hold fewest pips on lock) to win!',
                ],
            },
        },
        ludo: {
            accent: '#eab308',
            title: { ar: 'لودو الملكي · Royal Ludo', fr: 'Royal Ludo 3D', en: 'Royal Ludo' },
            steps: {
                ar: [
                    '1. ارمِ النرد واحصل على الرقم 6 لإخراج قطعة من القاعدة',
                    '2. كل رقم 6 يمنحك رمية إضافية وتحريكاً تكتيكياً',
                    '3. أرجع خصمك للقاعدة أو احتمِ بخانات الأسهم الآمنة',
                    '4. أوصل جميع قطعك الـ 4 إلى المثلث الذهبي في المركز!',
                ],
                fr: [
                    '1. Obtenez un 6 pour sortir un pion de votre base',
                    '2. Chaque 6 vous offre un lancer supplémentaire',
                    '3. Capturez les adversaires ou protégez-vous sur les flèches',
                    '4. Amenez vos 4 pions au centre pour remporter la victoire !',
                ],
                en: [
                    '1. Roll a 6 to release a pawn from your home base',
                    '2. Rolling a 6 grants an extra roll and tactical movement',
                    '3. Knock opponents back or stay safe on colored arrow tiles',
                    '4. Guide all 4 pawns to the center finish to win!',
                ],
            },
        },
        chess: {
            accent: '#f59e0b',
            title: { ar: 'الشطرنج الملكي · Royal Chess', fr: 'Échecs Royaux', en: 'Royal Chess' },
            steps: {
                ar: [
                    '1. الأبيض يبدأ أولاً — حرّك البيادق والقطع للسيطرة على الوسط',
                    '2. لكل قطعة حركتها الخاصة (الحصان يقفز بشكل L)',
                    '3. احمِ ملكك بالتبييت وراقب التهديدات المباشرة',
                    '4. حاصر ملك الخصم بكش مات (Checkmate) لتحسم الفوز!',
                ],
                fr: [
                    '1. Les Blancs commencent — contrôlez le centre du plateau',
                    '2. Chaque pièce a son mouvement (le Cavalier saute en L)',
                    '3. Protégez votre Roi avec le roque et anticipez les attaques',
                    '4. Mettez le Roi adverse en échec et mat pour gagner !',
                ],
                en: [
                    '1. White moves first — develop pieces to control the center',
                    '2. Every piece has unique movement (Knights leap in an L)',
                    '3. Protect your King with castling and watch for forks',
                    '4. Trap the enemy King in Checkmate to win the match!',
                ],
            },
        },
        billiards: {
            accent: '#10b981',
            title: { ar: 'البلياردو الملكي · 8-Ball', fr: 'Billard 8-Ball', en: 'Royal 8-Ball Billiards' },
            steps: {
                ar: [
                    '1. وجّه العصا بدقة واسحب للخلف لتحديد قوة الضربة',
                    '2. أدخل كرات مجموعتك (كاملة أو مخططة) دون إسقاط البيضاء',
                    '3. استخدم أداة الدوران (Spin) للتحكم في موضع الكرة التالية',
                    '4. بعد إنهاء مجموعتك، أدخل الكرة السوداء رقم 8 للفوز!',
                ],
                fr: [
                    '1. Visez avec la queue et tirez en arrière pour doser la puissance',
                    '2. Empochez votre groupe (pleines ou rayées) sans faute',
                    '3. Utilisez l’effet (Spin) pour préparer le coup suivant',
                    '4. Empochez la bille noire 8 en dernier pour gagner !',
                ],
                en: [
                    '1. Aim your cue stick and pull back to set shot power',
                    '2. Pocket your group (solids or stripes) cleanly',
                    '3. Use cue-ball Spin to position your next shot',
                    '4. Sink the black 8-ball last to claim victory!',
                ],
            },
        },
        pingpong: {
            accent: '#38bdf8',
            title: { ar: 'بينغ بونغ النيون · Ping Pong', fr: 'Neon Ping Pong', en: 'Neon Ping Pong' },
            steps: {
                ar: [
                    '1. حرّك مضربك بالماوس أو اللمس أو الأسهم لصد الكرة',
                    '2. اضرب الكرة أثناء الحركة لإضافة دوران سريع (Spin)',
                    '3. شحن الطاقة يطلق ضربة SMASH نارية لا تُصد!',
                    '4. أول من يصل إلى 11 نقطة يفوز بالمباراة!',
                ],
                fr: [
                    '1. Déplacez votre raquette à la souris ou au tactile',
                    '2. Frappez en mouvement pour donner de l’effet (Spin)',
                    '3. Chargez un SMASH enflammé ultra rapide !',
                    '4. Le premier à 11 points remporte le match !',
                ],
                en: [
                    '1. Move your paddle via mouse, touch, or keyboard',
                    '2. Slice while moving to curve the ball with real spin',
                    '3. Charge up to unleash a blazing SMASH shot!',
                    '4. First player to reach 11 points wins the match!',
                ],
            },
        },
        worms: {
            accent: '#ef4444',
            title: { ar: 'معركة الديدان · Worms Artillery', fr: 'CoffeDZ Worms', en: 'Worms Artillery' },
            steps: {
                ar: [
                    '1. حرّك دودتك واختر السلاح المناسب واتجاه الرياح',
                    '2. صوّب الزاوية واضغط باستمرار لتحديد قوة القذيفة',
                    '3. دمّر التضاريس حول الخصم وأوقعه في الماء',
                    '4. آخر فريق يصمد على الخريطة يفوز بالمعركة!',
                ],
                fr: [
                    '1. Déplacez votre ver, choisissez l’arme et lisez le vent',
                    '2. Ajustez l’angle et maintenez pour doser la puissance',
                    '3. Creusez le terrain ennemi et envoyez-les à l’eau',
                    '4. La dernière équipe survivante remporte la bataille !',
                ],
                en: [
                    '1. Move your worm, pick a weapon, and check wind speed',
                    '2. Aim your angle and hold fire to charge shot power',
                    '3. Blast craters in terrain and knock foes into water',
                    '4. Last surviving team wins the artillery battle!',
                ],
            },
        },
        puzzles: {
            accent: '#38bdf8',
            title: { ar: 'ميدان الكلمات والألغاز الذكية · Word & Mind', fr: 'Arène Mots & Énigmes', en: 'Word & Mind Arena' },
            steps: {
                ar: [
                    '1. تحدي الكلمة السرية: خمّن كلمة من 5 حروف مع تلميحات الألوان',
                    '2. عجلة الحروف: اسحب بين الحروف لتكوين الكلمات المتقاطعة والإضافية',
                    '3. الروابط الذكية 4×4: اجمع كل 4 كلمات مترابطة في فئة واحدة',
                    '4. مختبر المنطق: حل المتتاليات والشفرات واجمع نقاط الخبرة XP!',
                ],
                fr: [
                    '1. Mot Mystère : devinez le mot de 5 lettres avec les indices couleur',
                    '2. Roue de Lettres : reliez les lettres pour remplir la grille',
                    '3. Connexions 4×4 : regroupez les 16 cartes en 4 thèmes cachés',
                    '4. Labo Logique : résolvez suites et énigmes pour gagner des XP !',
                ],
                en: [
                    '1. Secret Word: deduce the 5-letter word from color clues',
                    '2. Letter Wheel: swipe across letters to uncover hidden words',
                    '3. Connections 4×4: group 16 cards into 4 hidden categories',
                    '4. Logic Lab: solve sequences & riddles to build your XP streak!',
                ],
            },
        },
    };

    const meta = GAMES_META[gameType] || GAMES_META.poker;
    const UI = {
        ar: { badge: '🎬 فيديو توضيحي قبل اللعب', play: 'ابدأ اللعب الآن', replay: 'إعادة الشرح', pause: 'إيقاف مؤقت', resume: 'تشغيل' },
        fr: { badge: '🎬 Vidéo explicative', play: 'Commencer à jouer', replay: 'Revoir', pause: 'Pause', resume: 'Lire' },
        en: { badge: '🎬 How to Play Video', play: 'Start Playing', replay: 'Replay', pause: 'Pause', resume: 'Play' },
    }[lang] || { badge: '🎬 How to Play Video', play: 'Start Playing', replay: 'Replay', pause: 'Pause', resume: 'Play' };

    const steps = meta.steps[lang] || meta.steps.ar;

    const overlay = document.createElement('div');
    overlay.id = 'gameIntroCurtain';
    overlay.dir = lang === 'ar' ? 'rtl' : 'ltr';
    overlay.style.cssText = [
        'position:fixed', 'inset:0', 'z-index:10050',
        'background:radial-gradient(circle at 50% 30%, rgba(30,41,59,0.97), rgba(6,10,20,0.99))',
        'backdrop-filter:blur(12px)',
        'display:flex', 'align-items:center', 'justify-content:center',
        'padding:18px', 'font-family:Cairo,Outfit,sans-serif',
        'transition:opacity 0.35s ease',
    ].join(';');

    overlay.innerHTML = `
        <div style="width:100%;max-width:640px;background:rgba(15,23,42,0.94);border:2px solid ${meta.accent};border-radius:24px;padding:20px 22px;box-shadow:0 28px 65px rgba(0,0,0,0.72);color:#f8fafc;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;flex-wrap:wrap;">
                <span style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);padding:4px 12px;border-radius:999px;font-size:0.78rem;font-weight:800;color:#fde047;">${UI.badge}</span>
                <button type="button" id="introSkipX" style="background:none;border:none;color:#94a3b8;font-size:1.25rem;cursor:pointer;">✕</button>
            </div>
            <h2 style="margin:0 0 12px;font-size:1.38rem;font-weight:900;color:#fff;">${meta.title[lang] || meta.title.ar}</h2>

            <div style="position:relative;border-radius:16px;overflow:hidden;border:1.5px solid rgba(255,255,255,0.16);background:#070b14;">
                <canvas id="introVideoCanvas" width="580" height="270" style="width:100%;height:auto;display:block;"></canvas>
                <div id="introSubtitle" style="position:absolute;bottom:10px;left:12px;right:12px;background:rgba(6,10,20,0.86);border:1px solid rgba(255,255,255,0.16);border-radius:12px;padding:8px 14px;text-align:center;font-weight:800;font-size:0.9rem;color:#fef08a;"></div>
            </div>

            <div style="margin-top:10px;display:flex;align-items:center;gap:10px;">
                <button type="button" id="introPlayPause" style="height:34px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:#1e293b;color:#fff;font-family:inherit;font-weight:800;font-size:0.78rem;cursor:pointer;">⏸ ${UI.pause}</button>
                <div id="introProgressTrack" style="flex:1;height:8px;border-radius:999px;background:rgba(255,255,255,0.12);overflow:hidden;cursor:pointer;">
                    <div id="introProgressFill" style="width:0%;height:100%;background:linear-gradient(90deg,#fbbf24,${meta.accent});border-radius:999px;"></div>
                </div>
                <button type="button" id="introReplay" style="height:34px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.2);background:#1e293b;color:#fff;font-family:inherit;font-weight:800;font-size:0.78rem;cursor:pointer;">↺ ${UI.replay}</button>
            </div>

            <div style="margin-top:16px;display:flex;justify-content:center;">
                <button type="button" id="introStartBtn" style="width:100%;height:48px;border-radius:14px;border:none;background:linear-gradient(135deg,#fbbf24,#d97706);color:#1c1306;font-family:inherit;font-weight:900;font-size:1.05rem;cursor:pointer;box-shadow:0 10px 24px rgba(217,119,6,0.4);">
                    ▶ ${UI.play}
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    const canvas = document.getElementById('introVideoCanvas');
    const ctx = canvas.getContext('2d');
    const subEl = document.getElementById('introSubtitle');
    const fillEl = document.getElementById('introProgressFill');
    const ppBtn = document.getElementById('introPlayPause');

    let playing = true;
    let closed = false;
    let elapsed = 0;
    const DURATION = 12.0; // 12-second 4-scene animated video loop

    function closeIntro() {
        if (closed) return;
        closed = true;
        overlay.style.opacity = '0';
        setTimeout(() => overlay.remove(), 350);
    }

    document.getElementById('introStartBtn').addEventListener('click', closeIntro);
    document.getElementById('introSkipX').addEventListener('click', closeIntro);
    document.getElementById('introReplay').addEventListener('click', () => { elapsed = 0; playing = true; ppBtn.textContent = `⏸ ${UI.pause}`; });
    ppBtn.addEventListener('click', () => {
        playing = !playing;
        ppBtn.textContent = playing ? `⏸ ${UI.pause}` : `▶ ${UI.resume}`;
    });
    document.getElementById('introProgressTrack').addEventListener('click', (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        elapsed = ratio * DURATION;
    });

    function drawMiniCard(x, y, w, h, rank, suit, color, lift = 0) {
        ctx.save();
        ctx.translate(x, y - lift);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = lift > 0 ? '#ef4444' : '#334155';
        ctx.lineWidth = lift > 0 ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(rank, 0, -10);
        ctx.font = '18px Arial';
        ctx.fillText(suit, 0, 12);
        ctx.restore();
    }

    function drawScene(t) {
        const W = canvas.width;
        const H = canvas.height;
        const sceneIdx = Math.min(3, Math.floor((t / DURATION) * 4));
        const localT = ((t / DURATION) * 4) % 1;

        subEl.textContent = steps[sceneIdx];
        fillEl.style.width = `${(t / DURATION) * 100}%`;

        // Felt / Arena background
        const bg = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W * 0.6);
        bg.addColorStop(0, '#14532d');
        bg.addColorStop(1, '#07131e');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        if (gameType === 'poker') {
            const demo = [
                { r: '10', s: '♥', c: '#dc2626' },
                { r: 'V', s: '♠', c: '#0f172a' },
                { r: 'D', s: '♦', c: '#dc2626' },
                { r: 'R', s: '♣', c: '#0f172a' },
                { r: 'A', s: '♠', c: '#0f172a' },
            ];
            demo.forEach((c, i) => {
                const lift = sceneIdx === 2 && i < 3 ? Math.sin(localT * Math.PI) * 18 : 0;
                const x = W / 2 + (i - 2) * 68;
                const y = H / 2 - 14;
                if (sceneIdx === 0 && localT < i * 0.16) return;
                drawMiniCard(x, y, 54, 78, c.r, c.s, c.c, lift);
            });
            if (sceneIdx === 1 || sceneIdx === 3) {
                ctx.fillStyle = '#fbbf24';
                ctx.beginPath();
                ctx.arc(W / 2, 42 + Math.sin(localT * 6) * 4, 15, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (gameType === 'domino') {
            const tiles = [[6, 6], [6, 3], [3, 5], [5, 2]];
            const count = Math.min(4, sceneIdx + 1);
            for (let i = 0; i < count; i++) {
                const tx = 140 + i * 96;
                const ty = H / 2 - 18;
                ctx.save();
                ctx.translate(tx, ty);
                ctx.fillStyle = '#fffef6';
                ctx.strokeStyle = '#1d140e';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.roundRect(-42, -21, 84, 42, 7);
                ctx.fill();
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(0, -16);
                ctx.lineTo(0, 16);
                ctx.stroke();
                ctx.fillStyle = '#1d140e';
                ctx.font = 'bold 18px Outfit';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(tiles[i][0], -21, 0);
                ctx.fillText(tiles[i][1], 21, 0);
                ctx.restore();
            }
        } else if (gameType === 'ludo') {
            const colors = ['#ef4444', '#22c55e', '#eab308', '#3b82f6'];
            for (let i = 0; i < 4; i++) {
                const x = 140 + i * 95 + (sceneIdx === i ? Math.sin(localT * Math.PI) * 24 : 0);
                const y = H / 2 - 15 - (sceneIdx === i ? Math.abs(Math.sin(localT * Math.PI)) * 26 : 0);
                ctx.fillStyle = colors[i];
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(x, y, 22, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
        } else if (gameType === 'chess') {
            const sq = 38;
            const sx = W / 2 - 4 * sq;
            const sy = 28;
            for (let r = 0; r < 4; r++) {
                for (let c = 0; c < 8; c++) {
                    ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#334155';
                    ctx.fillRect(sx + c * sq, sy + r * sq, sq, sq);
                }
            }
            ctx.font = '28px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#0f172a';
            ctx.fillText('♞', sx + (1.5 + localT * 2) * sq, sy + (2.5 - localT) * sq);
            ctx.fillStyle = '#f59e0b';
            ctx.fillText('♚', sx + 6.5 * sq, sy + 0.5 * sq);
        } else if (gameType === 'billiards') {
            const bx = 180 + localT * 140;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(bx, H / 2 - 15, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(360 + (localT > 0.5 ? (localT - 0.5) * 140 : 0), H / 2 - 15, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 13px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('8', 360 + (localT > 0.5 ? (localT - 0.5) * 140 : 0), H / 2 - 15);
        } else if (gameType === 'pingpong') {
            const ballX = 110 + Math.abs(Math.sin(t * 2.2)) * (W - 220);
            const ballY = H / 2 - 20 + Math.cos(t * 3.1) * 55;
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(85, ballY - 26, 12, 52);
            ctx.fillStyle = '#f472b6';
            ctx.fillRect(W - 97, ballY - 26, 12, 52);
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(ballX, ballY, 10, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Worms
            ctx.fillStyle = '#16a34a';
            ctx.beginPath();
            ctx.arc(W / 2, H + 40, 220, Math.PI, 0);
            ctx.fill();
            const rx = 140 + localT * 300;
            const ry = H / 2 + 20 - Math.sin(localT * Math.PI) * 110;
            ctx.font = '26px sans-serif';
            ctx.fillText('🐛', 120, H / 2 + 30);
            ctx.fillText('🚀', rx, ry);
            if (localT > 0.85) ctx.fillText('💥', 440, H / 2 + 20);
        }
    }

    let last = performance.now();
    function tick(now) {
        if (closed) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (playing) elapsed = (elapsed + dt) % DURATION;
        drawScene(elapsed);
        requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
})();
