/* ==========================================================================
   CoffeDZ Royal Ludo - 60fps Physics Motion, Luxury SVG, Humor & Live Chat
   ========================================================================== */
(function () {
    'use strict';

    const CFG = window.LUDO_CONFIG || {};
    const ROOM_ID = CFG.roomId;
    const ROOM_STATUS = CFG.roomStatus || 'waiting';
    const LANG = (CFG.lang || 'en').slice(0, 2);

    // =========================================================================
    // Localized UI Copy + Hilarious Comedy Banter Library
    // =========================================================================
    const I18N = {
        en: {
            yourTurnRoll: 'Your turn — roll the dice!',
            yourTurnPick: 'Pick a glowing pawn to move',
            botThinking: '{name} is plotting…',
            waitingFor: 'Waiting for {name}…',
            rolled: '{name} rolled a {dice}',
            moved: '{name} moved a pawn ({dice})',
            released: '{name} launched a pawn onto the board!',
            captured: '{name} sent {victim} flying back to base! Bonus roll!',
            homeBonus: '{name} reached Home! Bonus roll!',
            rollAgain: '{name} rolled a 6 — roll again!',
            noMoves: '{name} rolled {dice} — no valid moves',
            threeSixes: '{name} rolled three 6s — turn forfeited!',
            finished: '{name} won the match!',
            captureCallout: 'KO! BYE BYE! 💥',
            homeCallout: 'HOME SWEET HOME! 👑',
            safeCallout: 'SAFE ZONE ★',
            bonusCallout: 'BONUS ROLL! 🎲',
            threeSixesCallout: '3 SIXES! TOO GREEDY! 😱',
            noMovesCallout: 'STUCK! 😅',
            inviteCopied: 'Invite link copied!',
            matchStarted: 'Match started — let the friendly chaos begin!',
            rematchStarted: 'New round started — revenge time!',
            youTag: 'YOU',
            botTag: 'AI',
            capturesShort: 'KOs',
            sixesShort: 'Sixes',
            homeShort: 'Home',
            autoMoveOn: 'Auto-move single choice: ON',
            autoMoveOff: 'Auto-move single choice: OFF',
            soundOn: 'Sound effects: ON',
            soundOff: 'Sound effects: OFF',
            pressSpace: 'Tip: Space to roll · 1-4 to pick pawn',
            winnerTitle: '{name} Wins!',
            chatEmpty: 'Say hi or send a funny taunt to start the banter!',
        },
        ar: {
            yourTurnRoll: 'دورك الآن — ارمِ النرد!',
            yourTurnPick: 'اختر قطعة متوهجة لتحريكها',
            botThinking: '{name} يخطط لخطة جهنمية…',
            waitingFor: 'بانتظار دور {name}…',
            rolled: '{name} رمى النرد وحصل على {dice}',
            moved: '{name} حرّك قطعة ({dice} خطوات)',
            released: '{name} أخرج قطعة إلى المسار!',
            captured: '{name} طيّر قطعة {victim} للقاعدة! رمية إضافية!',
            homeBonus: '{name} أوصل قطعة للبيت! رمية إضافية!',
            rollAgain: '{name} حصل على 6 — رمية إضافية!',
            noMoves: '{name} حصل على {dice} — لا توجد حركة متاحة',
            threeSixes: '{name} حصل على ثلاث ستات متتالية — ضاع الدور!',
            finished: '{name} فاز بالمباراة!',
            captureCallout: 'طااار للقاعدة! 💥✈️',
            homeCallout: 'وصل للبيت! 👑🎉',
            safeCallout: 'في الأمان ★',
            bonusCallout: 'رمية إضافية! 🎲',
            threeSixesCallout: '3 ستات! العين صابته! 😱',
            noMovesCallout: 'محبوس! 😅',
            inviteCopied: 'تم نسخ رابط الدعوة!',
            matchStarted: 'بدأت المباراة — حظاً موفقاً وروحاً رياضية!',
            rematchStarted: 'بدأت جولة جديدة — وقت الانتقام!',
            youTag: 'أنت',
            botTag: 'ذكاء',
            capturesShort: 'أكل',
            sixesShort: 'ستات',
            homeShort: 'البيت',
            autoMoveOn: 'التحريك التلقائي للخيار الوحيد: مفعّل',
            autoMoveOff: 'التحريك التلقائي للخيار الوحيد: متوقف',
            soundOn: 'المؤثرات الصوتية: مفعّلة',
            soundOff: 'المؤثرات الصوتية: مكتومة',
            pressSpace: 'تلميح: مسافة للرمي · 1-4 لاختيار القطعة',
            winnerTitle: 'فاز {name}!',
            chatEmpty: 'ألقِ التحية أو أرسل مزحة لإشعال حماس المباراة!',
        },
        fr: {
            yourTurnRoll: 'À vous de jouer — lancez le dé !',
            yourTurnPick: 'Choisissez un pion brillant',
            botThinking: '{name} prépare un coup…',
            waitingFor: 'En attente de {name}…',
            rolled: '{name} a fait un {dice}',
            moved: '{name} a avancé un pion ({dice})',
            released: '{name} sort un pion sur la piste !',
            captured: '{name} renvoie {victim} à la case départ ! Rejouez !',
            homeBonus: '{name} est arrivé au centre ! Rejouez !',
            rollAgain: '{name} a fait un 6 — rejouez !',
            noMoves: '{name} a fait {dice} — aucun coup possible',
            threeSixes: '{name} a fait trois 6 — tour perdu !',
            finished: '{name} remporte la partie !',
            captureCallout: 'K.O. ! RETOUR BASE ! 💥',
            homeCallout: 'ARRIVÉE ROYALE ! 👑',
            safeCallout: 'ZONE SÛRE ★',
            bonusCallout: 'REJOUEZ ! 🎲',
            threeSixesCallout: '3 SIX ! TROP GOURMAND ! 😱',
            noMovesCallout: 'BLOQUÉ ! 😅',
            inviteCopied: 'Lien d’invitation copié !',
            matchStarted: 'La partie commence — place au spectacle !',
            rematchStarted: 'Nouvelle manche — l’heure de la revanche !',
            youTag: 'VOUS',
            botTag: 'IA',
            capturesShort: 'KOs',
            sixesShort: 'Six',
            homeShort: 'Centre',
            autoMoveOn: 'Déplacement auto (1 choix) : ACTIVÉ',
            autoMoveOff: 'Déplacement auto (1 choix) : DÉSACTIVÉ',
            soundOn: 'Sons : ACTIVÉS',
            soundOff: 'Sons : COUPÉS',
            pressSpace: 'Astuce : Espace pour lancer · 1-4 pour choisir',
            winnerTitle: '{name} gagne !',
            chatEmpty: 'Dites bonjour ou lancez une blague aux joueurs !',
        },
    };

    const HUMOR = {
        ar: {
            six: ['ستّة يا معلم! 🔥🎲', 'النرد يحبّني اليوم! 😎✨', 'أعطيني الـ 6 وخلّي الباقي عليا! 👑'],
            one: ['واحد؟! نرد ولا سلحفاة؟ 🐢😂', 'خطوة نملة… المهم نتحرك! 😅', 'النرد عامل عليا مؤامرة! 😭'],
            no_moves: ['مازالني محبوس في الدار! 😭🚪', 'افتحولي الباب يا جماعة! 😂', 'النرد ناسي أن الرقم 6 موجود! 😤'],
            three_sixes: ['ثلاث ستات؟! العين صابتني! 😱👁️', 'الطمع فسّد الطبع! 💀😂', 'من القمة إلى الصفر في ثانية! 😵‍💫'],
            capture_attacker: ['باي باي! ارجع لداركم! 😂✈️', 'أكلتك بالصحّة والراحة! 🍽️😈', 'تذكرة ذهاب بلا عودة للقاعدة! 🎫💥', 'آسف… لا مش آسف أبداً! 😜'],
            capture_victim: ['لااااا! كنت قريب للبيت! 😭💔', 'راح أنتقم منك، تذكّر كلامي! 😤🔥', 'خيانة عظمى! 🚨😵‍💫', 'يا ظالم! 💔😭'],
            safe: ['في الأمان! ما تقدرش تلمسني! 😎⭐', 'منطقة محمية، ممنوع الاقتراب! 🛡️✨'],
            home: ['واحد في الجيب! 👑🎉', 'وصل البطل والبقية في الطريق! 🚀✨'],
            release: ['هوبّا! خرجنا للملعب! 🚀😎', 'وأخيراً شفت الشمس! ☀️😂'],
        },
        fr: {
            six: ['Un 6 magistral ! 🔥🎲', 'Les dés m’adorent aujourd’hui ! 😎✨'],
            one: ['Un 1 ?! Même un escargot va plus vite ! 🐢😂', 'Petit pas… grande légende ! 😅'],
            no_moves: ['Toujours coincé à la maison ! 😭🚪', 'Ce dé a oublié le chiffre 6 ! 😤'],
            three_sixes: ['Trois 6 ?! Trop de chance tue la chance ! 😱😂', 'Du sommet à zéro en une seconde ! 💀'],
            capture_attacker: ['Bon voyage retour à la base ! ✈️😂', 'Désolé… enfin pas vraiment ! 😈💥'],
            capture_victim: ['Noooon ! J’étais si proche ! 😭💔', 'La vengeance sera terrible ! 😤🔥'],
            safe: ['Intouchable sur mon étoile ! 😎⭐', 'Zone protégée, passe ton chemin ! 🛡️'],
            home: ['Et un champion à la maison ! 👑🎉', 'Direct dans le château ! 🚀✨'],
            release: ['Enfin libre ! En route ! 🚀😎', 'Bonjour le soleil ! ☀️😂'],
        },
        en: {
            six: ['Six like a boss! 🔥🎲', 'The dice gods adore me today! 😎✨'],
            one: ['A 1?! Even a turtle is faster! 🐢😂', 'Baby steps to glory… 😅'],
            no_moves: ['Still locked inside the house! 😭🚪', 'Did this dice forget 6 exists?! 😤'],
            three_sixes: ['Three 6s?! Too lucky to be legal! 😱😂', 'From hero to zero in one roll! 💀'],
            capture_attacker: ['First-class ticket back to base! ✈️😂', 'Sorry… actually not sorry! 😈💥', 'Bon appétit! 🍽️🔥'],
            capture_victim: ['NOOOO! I was almost home! 😭💔', 'Revenge is officially scheduled! 😤🔥', 'Betrayal!! 🚨😵‍💫'],
            safe: ['Safe star! Can’t touch this! 😎⭐', 'VIP Lounge — no trespassers! 🛡️'],
            home: ['One in the bag! 👑🎉', 'Home sweet crown! 🚀✨'],
            release: ['Freedom at last! 🚀😎', 'Hello sunshine! ☀️😂'],
        },
    };

    // Big comic announcer lines shown above the board
    const ANNOUNCE = {
        ar: {
            six: ['🎲 ستّة! الجمهور يصفّق! 👏', '🔥 ستّة نارية يا {name}!', '🎉 ستّة! رمية إضافية والقلوب ترتجف!'],
            one: ['🐢 واحد... مثير جداً 😐', '🐌 خطوة نملة يا {name}!', '😴 واحد؟ النرد نعسان اليوم'],
            capture: ['💥 بوووم! {attacker} طيّر {victim} للدار!', '😈 {attacker} أكل {victim} بلا رحمة!', '✈️ {victim} حجز رحلة عودة مجانية!', '🍽️ {attacker}: بالصحة والراحة!'],
            home: ['👑 قطعة {name} وصلت للقصر!', '🏠 أهلاً بالبطل في البيت يا {name}!'],
            release: ['🚀 {name} أطلق قطعة جديدة!', '☀️ صباح الخير! قطعة {name} استيقظت!'],
            noMoves: ['😴 {name} محبوس... وقت القيلولة', '🚪 الباب مقفول يا {name}!'],
            threeSixes: ['🚨 ثلاث ستات! الطمع ضيّع {name}!', '👁️ العين صابت {name}! ضاع الدور'],
            win: ['🏆 {name} بطل المباراة! 🎉', '👑 تحية للملك {name}!'],
            yourTurn: ['🎯 دورك يا {name}! ارمِ النرد', '🎲 هيا يا {name}، أرِنا حظك!'],
            turnOf: ['🎲 دور {name}!', '👉 يلّا يا {name}!'],
        },
        fr: {
            six: ['🎲 SIX ! La foule est en délire ! 👏', '🔥 Un 6 brûlant, {name} !', '🎉 SIX ! Rejouez !'],
            one: ['🐢 Un 1... palpitant 😐', '🐌 Pas de fourmi, {name} !', '😴 Le dé fait la sieste'],
            capture: ['💥 BOUM ! {attacker} renvoie {victim} à la maison !', '😈 {attacker} croque {victim} !', '✈️ {victim} gagne un vol retour gratuit !'],
            home: ['👑 Le pion de {name} entre au palais !', '🏠 Bienvenue à la maison, {name} !'],
            release: ['🚀 {name} lance un nouveau pion !', '☀️ Debout ! Le pion de {name} se réveille !'],
            noMoves: ['😴 {name} est coincé... sieste', '🚪 Porte fermée, {name} !'],
            threeSixes: ['🚨 Trois 6 ! Trop gourmand, {name} !', '👁️ Mauvais œil pour {name} !'],
            win: ['🏆 {name} remporte la partie ! 🎉', '👑 Vive le roi {name} !'],
            yourTurn: ['🎯 À toi, {name} ! Lance le dé', '🎲 Montre ta chance, {name} !'],
            turnOf: ['🎲 Au tour de {name} !'],
        },
        en: {
            six: ['🎲 SIX! The crowd goes wild! 👏', '🔥 A blazing six, {name}!', '🎉 SIX! Roll again!'],
            one: ['🐢 A one... thrilling 😐', '🐌 Baby steps, {name}!', '😴 The dice is napping today'],
            capture: ['💥 KABOOM! {attacker} sent {victim} home!', '😈 {attacker} ate {victim} for lunch!', '✈️ {victim} won a free flight back to base!'],
            home: ['👑 {name}\'s pawn entered the palace!', '🏠 Welcome home, {name}!'],
            release: ['🚀 {name} launched a new pawn!', '☀️ Wakey wakey! {name}\'s pawn is up!'],
            noMoves: ['😴 {name} is stuck... nap time', '🚪 Door\'s locked, {name}!'],
            threeSixes: ['🚨 Three sixes! Too greedy, {name}!', '👁️ Jinxed! {name} loses the turn'],
            win: ['🏆 {name} wins the match! 🎉', '👑 All hail King {name}!'],
            yourTurn: ['🎯 Your turn, {name}! Roll it!', '🎲 Show us your luck, {name}!'],
            turnOf: ['🎲 {name}\'s turn!'],
        },
    };

    function pickAnnounce(category, vars = {}) {
        const bank = ANNOUNCE[LANG] || ANNOUNCE.en;
        const list = bank[category] || ANNOUNCE.en[category] || [];
        if (!list.length) return '';
        let s = list[Math.floor(Math.random() * list.length)];
        Object.entries(vars).forEach(([k, v]) => {
            s = s.replaceAll(`{${k}}`, v);
        });
        return s;
    }

    function pickHumor(category) {
        const bank = HUMOR[LANG] || HUMOR.en;
        const list = bank[category] || HUMOR.en[category] || [];
        return list.length ? list[Math.floor(Math.random() * list.length)] : '';
    }

    function t(key, vars = {}) {
        const dict = I18N[LANG] || I18N.en;
        let str = dict[key] || I18N.en[key] || key;
        Object.entries(vars).forEach(([k, v]) => {
            str = str.replaceAll(`{${k}}`, v);
        });
        return str;
    }

    function getCookie(name) {
        let value = null;
        document.cookie.split(';').forEach((part) => {
            const c = part.trim();
            if (c.startsWith(name + '=')) value = decodeURIComponent(c.substring(name.length + 1));
        });
        return value;
    }

    function sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    // =========================================================================
    // Mastered Cartoon & Retro Comedy Web Audio Synthesizer (100% Offline)
    // =========================================================================
    class SoundFX {
        constructor() {
            this.ctx = null;
            this.master = null;
            this.noiseBuf = null;
            this.muted = localStorage.getItem('coffedz_ludo_mute') === '1';
        }

        ensureCtx() {
            if (this.muted) return null;
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return null;
                this.ctx = new AudioCtx();
                // Master compressor + warm gain + procedural stereo room reverb
                const comp = this.ctx.createDynamicsCompressor();
                comp.threshold.value = -13;
                comp.knee.value = 18;
                comp.ratio.value = 6;
                comp.attack.value = 0.003;
                comp.release.value = 0.14;

                const dryGain = this.ctx.createGain();
                dryGain.gain.value = 1.24;

                // Studio Warmth EQ: soft low-end fullness + silky top-end rolloff (never harsh!)
                const warmth = this.ctx.createBiquadFilter();
                warmth.type = 'lowshelf';
                warmth.frequency.value = 180;
                warmth.gain.value = 3.0;

                const silky = this.ctx.createBiquadFilter();
                silky.type = 'lowpass';
                silky.frequency.value = 7600;
                silky.Q.value = 0.6;

                dryGain.connect(warmth);
                warmth.connect(silky);
                silky.connect(comp);

                // Procedural lightweight stereo room impulse response (0.55s, 100% offline)
                try {
                    const sr = this.ctx.sampleRate;
                    const irLen = Math.floor(sr * 0.55);
                    const ir = this.ctx.createBuffer(2, irLen, sr);
                    for (let ch = 0; ch < 2; ch++) {
                        const d = ir.getChannelData(ch);
                        for (let i = 0; i < irLen; i++) {
                            d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 3.2);
                        }
                    }
                    const conv = this.ctx.createConvolver();
                    conv.buffer = ir;
                    const wetGain = this.ctx.createGain();
                    wetGain.gain.value = 0.22;
                    dryGain.connect(conv);
                    conv.connect(wetGain);
                    wetGain.connect(comp);
                } catch (_) {}

                comp.connect(this.ctx.destination);
                this.master = dryGain;

                // Reusable 1s white noise buffer for dice clacks, bonks & fireworks
                const sr = this.ctx.sampleRate;
                const buf = this.ctx.createBuffer(1, sr, sr);
                const data = buf.getChannelData(0);
                for (let i = 0; i < sr; i++) data[i] = Math.random() * 2 - 1;
                this.noiseBuf = buf;
            }
            if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
            return this.ctx;
        }

        toggleMute() {
            this.muted = !this.muted;
            localStorage.setItem('coffedz_ludo_mute', this.muted ? '1' : '0');
            return !this.muted;
        }

        tone(freq, duration, type = 'sine', gainPeak = 0.22, delay = 0) {
            const ctx = this.ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime + delay;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
            osc.connect(gain);
            gain.connect(this.master);
            osc.start(now);
            osc.stop(now + duration + 0.02);
        }

        noiseBurst(duration = 0.05, filterFreq = 1800, q = 1.8, gainPeak = 0.22, delay = 0) {
            const ctx = this.ensureCtx();
            if (!ctx || !this.noiseBuf) return;
            const now = ctx.currentTime + delay;
            const src = ctx.createBufferSource();
            src.buffer = this.noiseBuf;
            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(filterFreq, now);
            filter.Q.setValueAtTime(q, now);
            const g = ctx.createGain();
            g.gain.setValueAtTime(gainPeak, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
            src.connect(filter);
            filter.connect(g);
            g.connect(this.master);
            src.start(now);
            src.stop(now + duration + 0.02);
        }

        diceRoll() {
            // Realistic physics wooden-cup shake -> decelerating table bounces!
            const bounces = [
                [0.00, 1150, 0.24],
                [0.055, 1480, 0.26],
                [0.12, 980, 0.25],
                [0.195, 1620, 0.22],
                [0.285, 1100, 0.19],
                [0.39, 860, 0.14],
            ];
            bounces.forEach(([del, pitch, vol], i) => {
                this.noiseBurst(0.032, pitch, 3.0, vol, del);
                this.tone(210 + ((i * 83) % 160), 0.03, 'triangle', vol * 0.65, del);
            });
        }

        hop(stepIdx = 0) {
            // Musical pentatonic marimba-pop climbing smoothly on each hop!
            const ctx = this.ensureCtx();
            if (!ctx) return;
            const scale = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
            const base = scale[Math.min(stepIdx, scale.length - 1)];
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(base * 0.78, now);
            osc.frequency.exponentialRampToValueAtTime(base * 1.15, now + 0.065);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.exponentialRampToValueAtTime(0.28, now + 0.008);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
            osc.connect(g);
            g.connect(this.master);
            osc.start(now);
            osc.stop(now + 0.13);
            this.tone(base * 2.0, 0.055, 'triangle', 0.1, 0.01);
        }

        springExit() {
            // Classic Looney Tunes vibrating BOING-OI-OING!!
            const ctx = this.ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(160, now);
            osc.frequency.exponentialRampToValueAtTime(640, now + 0.18);
            osc.frequency.exponentialRampToValueAtTime(420, now + 0.42);
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(22, now);
            lfoGain.gain.setValueAtTime(58, now);
            lfoGain.gain.exponentialRampToValueAtTime(6, now + 0.42);
            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.exponentialRampToValueAtTime(0.32, now + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);
            osc.connect(g);
            g.connect(this.master);
            osc.start(now);
            lfo.start(now);
            osc.stop(now + 0.46);
            lfo.stop(now + 0.46);
        }

        whoosh() {
            // Comic dive-bomb whistle + air whoosh
            const ctx = this.ensureCtx();
            if (!ctx) return;
            this.noiseBurst(0.18, 950, 1.2, 0.2, 0);
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(280, now);
            osc.frequency.exponentialRampToValueAtTime(1120, now + 0.16);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.exponentialRampToValueAtTime(0.16, now + 0.04);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
            osc.connect(g);
            g.connect(this.master);
            osc.start(now);
            osc.stop(now + 0.21);
        }

        six() {
            // Lush warm harp + marimba jackpot chord + sparkling bell chime!
            const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
            chord.forEach((f, i) => {
                this.tone(f, 0.26, 'triangle', 0.22, i * 0.042);
                this.tone(f * 2, 0.18, 'sine', 0.09, i * 0.042 + 0.01);
            });
            this.tone(1567.98, 0.34, 'sine', 0.16, 0.22);
        }

        safe() {
            // Crisp protective crystal shield chime
            this.tone(659.25, 0.14, 'sine', 0.2, 0);
            this.tone(987.77, 0.18, 'triangle', 0.22, 0.055);
            this.tone(1318.51, 0.24, 'sine', 0.16, 0.11);
        }

        capturePrompt() {
            // Hilarious dramatic cartoon "DUN-DUN-DUUUUN!!" brass sting
            const chord = (freqs, dur, del) => {
                freqs.forEach((f) => this.tone(f, dur, 'sawtooth', 0.12, del));
            };
            chord([196.0, 293.66, 392.0], 0.11, 0.0);
            chord([196.0, 293.66, 392.0], 0.11, 0.13);
            chord([155.56, 233.08, 311.13, 392.0], 0.42, 0.26);
        }

        mercySpare() {
            // Hilarious angelic harp glissando + heavenly DING!
            const harp = [523.25, 587.33, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98];
            harp.forEach((f, i) => {
                this.tone(f, 0.34, 'sine', 0.16, i * 0.042);
                this.tone(f * 2, 0.18, 'triangle', 0.06, i * 0.042);
            });
            this.tone(2093.0, 0.48, 'sine', 0.2, 0.36);
        }

        capture() {
            // Synced to the physical on-board Grab -> Shake -> Punch -> Yeet -> Crash -> Mock choreography!
            const ctx = this.ensureCtx();
            if (!ctx) return;

            // 1. Grab & Violent Shake rattle + panicked cartoon squeak (0.00s - 0.34s)
            [0.00, 0.08, 0.16, 0.24, 0.32].forEach((del, idx) => {
                this.noiseBurst(0.045, 760 + idx * 95, 2.4, 0.20, del);
                this.tone(360 + (idx % 2 === 0 ? 140 : -55), 0.05, 'triangle', 0.16, del);
            });
            // Victim panicked high squeak while being shaken!
            const sqNow = ctx.currentTime + 0.06;
            const sqOsc = ctx.createOscillator();
            const sqG = ctx.createGain();
            sqOsc.type = 'sine';
            sqOsc.frequency.setValueAtTime(720, sqNow);
            sqOsc.frequency.exponentialRampToValueAtTime(1280, sqNow + 0.12);
            sqOsc.frequency.exponentialRampToValueAtTime(860, sqNow + 0.26);
            sqG.gain.setValueAtTime(0.0001, sqNow);
            sqG.gain.exponentialRampToValueAtTime(0.16, sqNow + 0.02);
            sqG.gain.exponentialRampToValueAtTime(0.0001, sqNow + 0.28);
            sqOsc.connect(sqG);
            sqG.connect(this.master);
            sqOsc.start(sqNow);
            sqOsc.stop(sqNow + 0.30);

            // 2. HEAVY CARTOON PUNCH / SLAP + SUB-BASS K.O. IMPACT (0.44s)
            this.noiseBurst(0.12, 1350, 1.3, 0.42, 0.44);
            this.tone(115, 0.18, 'triangle', 0.42, 0.44);
            this.tone(68, 0.22, 'sine', 0.38, 0.44);

            // 3. Classic Old Mobile Nokia 3310 Snake Eat Chomp right on the K.O. hit (0.46s)
            const snakeChomp = [
                [880.00, 0.040, 0.46],  // A5
                [1174.66, 0.040, 0.505], // D6
                [1567.98, 0.046, 0.55], // G6
                [2093.00, 0.082, 0.598], // C7
                [1760.00, 0.036, 0.688], // quick second chomp!
                [2349.32, 0.090, 0.728], // D7
            ];
            snakeChomp.forEach(([f, dur, del]) => {
                const now = ctx.currentTime + del;
                const osc = ctx.createOscillator();
                const filter = ctx.createBiquadFilter();
                const g = ctx.createGain();
                osc.type = 'square';
                osc.frequency.setValueAtTime(f, now);
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(f * 1.15, now);
                filter.Q.setValueAtTime(1.4, now);
                g.gain.setValueAtTime(0.27, now);
                g.gain.setValueAtTime(0.27, now + dur * 0.82);
                g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
                osc.connect(filter);
                filter.connect(g);
                g.connect(this.master);
                osc.start(now);
                osc.stop(now + dur + 0.015);
            });

            // 4. Hilarious Looney Tunes wobbly slide-whistle as victim flies to base (0.64s - 1.18s)
            const now2 = ctx.currentTime + 0.64;
            const osc2 = ctx.createOscillator();
            const vib = ctx.createOscillator();
            const vibG = ctx.createGain();
            const g2 = ctx.createGain();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(1240, now2);
            osc2.frequency.exponentialRampToValueAtTime(140, now2 + 0.54);
            vib.frequency.setValueAtTime(19, now2);
            vibG.gain.setValueAtTime(30, now2);
            vib.connect(vibG);
            vibG.connect(osc2.frequency);
            g2.gain.setValueAtTime(0.24, now2);
            g2.gain.exponentialRampToValueAtTime(0.0001, now2 + 0.56);
            osc2.connect(g2);
            g2.connect(this.master);
            osc2.start(now2);
            vib.start(now2);
            osc2.stop(now2 + 0.58);
            vib.stop(now2 + 0.58);

            // 5. Cartoon crash splat + dizzy birdies when slamming into base (1.20s)
            this.noiseBurst(0.11, 580, 1.8, 0.34, 1.20);
            this.tone(95, 0.16, 'sine', 0.36, 1.20);
            this.tone(1568, 0.055, 'sine', 0.15, 1.28);
            this.tone(2093, 0.065, 'sine', 0.15, 1.34);
            this.tone(1760, 0.055, 'sine', 0.13, 1.40);

            // 6. Ultimate Provocative Mocking Taunt Melody ("نَـنَـنَـنَـنَـا! / NYA-NYA-NYA-NYA-NYAA!") (1.42s)
            const taunt = [
                [783.99, 0.11, 1.42],  // G5 (NYA)
                [783.99, 0.11, 1.55],  // G5 (NYA)
                [659.25, 0.12, 1.68],  // E5 (NYAA)
                [880.00, 0.13, 1.82],  // A5 (NYA)
                [783.99, 0.15, 1.97],  // G5 (NYA)
                [659.25, 0.30, 2.14],  // E5 (NYAAAA!)
            ];
            taunt.forEach(([f, dur, del]) => {
                const nowT = ctx.currentTime + del;
                const o = ctx.createOscillator();
                const filt = ctx.createBiquadFilter();
                const g = ctx.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(f, nowT);
                if (dur > 0.2) o.frequency.exponentialRampToValueAtTime(f * 0.94, nowT + dur);
                filt.type = 'bandpass';
                filt.frequency.setValueAtTime(f * 1.9, nowT);
                filt.Q.setValueAtTime(2.6, nowT);
                g.gain.setValueAtTime(0.0001, nowT);
                g.gain.exponentialRampToValueAtTime(0.24, nowT + 0.015);
                g.gain.exponentialRampToValueAtTime(0.0001, nowT + dur);
                o.connect(filt);
                filt.connect(g);
                g.connect(this.master);
                o.start(nowT);
                o.stop(nowT + dur + 0.02);
            });
        }

        sadTrombone() {
            // Classic hilarious cartoon muted-brass "WAH-WAH-WAAAAH" with wah filter + vibrato!
            const ctx = this.ensureCtx();
            if (!ctx) return;
            const notes = [
                [311.13, 0.20, 0.00, false],
                [293.66, 0.20, 0.22, false],
                [277.18, 0.20, 0.44, false],
                [261.63, 0.58, 0.66, true],
            ];
            notes.forEach(([f, dur, del, droop]) => {
                const now = ctx.currentTime + del;
                const osc = ctx.createOscillator();
                const filt = ctx.createBiquadFilter();
                const g = ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(f, now);
                if (droop) {
                    osc.frequency.exponentialRampToValueAtTime(f * 0.84, now + dur);
                }
                filt.type = 'lowpass';
                filt.frequency.setValueAtTime(360, now);
                filt.frequency.exponentialRampToValueAtTime(1450, now + 0.07);
                filt.frequency.exponentialRampToValueAtTime(420, now + dur);
                filt.Q.setValueAtTime(3.2, now);
                g.gain.setValueAtTime(0.0001, now);
                g.gain.exponentialRampToValueAtTime(0.24, now + 0.02);
                g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
                osc.connect(filt);
                filt.connect(g);
                g.connect(this.master);
                osc.start(now);
                osc.stop(now + dur + 0.03);
            });
        }

        noMoves() {
            this.sadTrombone();
        }

        home() {
            // Royal crystal chime + firework pop!
            [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
                this.tone(f, 0.32, 'triangle', 0.22, i * 0.055);
                this.tone(f * 2, 0.16, 'sine', 0.09, i * 0.055);
            });
            this.noiseBurst(0.09, 2600, 1.0, 0.22, 0.34);
        }

        chatPop() {
            this.tone(540, 0.07, 'sine', 0.16, 0);
            this.tone(820, 0.09, 'sine', 0.15, 0.045);
        }

        win() {
            // Full celebratory arcade victory fanfare + confetti pops
            const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5, 1567.98];
            const times = [0, 0.09, 0.18, 0.29, 0.42, 0.53, 0.66, 0.80];
            melody.forEach((f, i) => {
                this.tone(f, 0.42, 'triangle', 0.25, times[i]);
                this.tone(f * 0.5, 0.36, 'sine', 0.14, times[i]);
            });
            this.noiseBurst(0.11, 2400, 1.0, 0.26, 0.80);
            this.noiseBurst(0.11, 3000, 1.0, 0.24, 0.98);
        }
    }

    const sfx = new SoundFX();

    // =========================================================================
    // Toast & Invite Copy
    // =========================================================================
    let toastTimer = null;
    function showToast(text) {
        const el = document.getElementById('ludoToast');
        if (!el) return;
        el.textContent = text;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
    }

    function fallbackCopyText(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, text.length);
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (_) {}
        document.body.removeChild(ta);
        return ok;
    }

    window.copyInvite = function () {
        const urlText = document.getElementById('inviteUrl')?.textContent?.trim() || window.location.href;
        const onCopied = () => {
            showToast(t('inviteCopied'));
            const btn = document.getElementById('copyInviteBtn');
            if (btn) btn.innerHTML = '<i class="fas fa-check"></i> ✓';
            const drawer = document.getElementById('copyFriendsDrawer');
            if (drawer) {
                drawer.style.display = 'flex';
            }
        };
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(urlText).then(onCopied).catch(() => {
                fallbackCopyText(urlText);
                onCopied();
            });
        } else {
            fallbackCopyText(urlText);
            onCopied();
        }
    };

    // =========================================================================
    // Waiting Room Auto-Sync
    // =========================================================================
    if (ROOM_STATUS === 'waiting') {
        let lastSig = null;
        setInterval(async () => {
            try {
                const resp = await fetch(`/games/api/room/${ROOM_ID}/state/`);
                const res = await resp.json();
                if (res.status !== 'ok') return;
                if (res.room_status !== 'waiting') {
                    window.location.reload();
                    return;
                }
                const sig = JSON.stringify(res.waiting_players || []);
                if (lastSig !== null && sig !== lastSig) window.location.reload();
                lastSig = sig;
            } catch (_) {}
        }, 2200);
        return;
    }

    // =========================================================================
    // Exact 15x15 Board Geometry
    // =========================================================================
    const PALETTE = {
        red:    { main: '#ef3b4a', dark: '#991624', light: '#ff8e98', soft: '#fee2e2' },
        green:  { main: '#1ea96d', dark: '#0f6841', light: '#6ef2b8', soft: '#dcfce7' },
        yellow: { main: '#f7b801', dark: '#b37a00', light: '#ffe885', soft: '#fef9c3' },
        blue:   { main: '#2968f5', dark: '#153c9e', light: '#85b4ff', soft: '#dbeafe' },
    };
    const SEAT_COLORS = ['red', 'green', 'yellow', 'blue'];

    const MAIN_TRACK = [
        [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
        [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
        [0, 7], [0, 8],
        [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
        [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
        [7, 14], [8, 14],
        [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
        [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
        [14, 7], [14, 6],
        [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
        [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
        [7, 0], [6, 0],
    ];

    const HOME_STRETCH = {
        0: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
        1: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
        2: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
        3: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
    };

    const BASE_SLOTS = {
        0: [[1.95, 1.95], [1.95, 4.05], [4.05, 1.95], [4.05, 4.05]],
        1: [[1.95, 10.95], [1.95, 13.05], [4.05, 10.95], [4.05, 13.05]],
        2: [[10.95, 10.95], [10.95, 13.05], [13.05, 10.95], [13.05, 13.05]],
        3: [[10.95, 1.95], [10.95, 4.05], [13.05, 1.95], [13.05, 4.05]],
    };

    const FINISH_SLOTS = {
        0: [[7.12, 6.42], [7.88, 6.42], [7.35, 6.86], [7.65, 6.86]],
        1: [[6.42, 7.12], [6.42, 7.88], [6.86, 7.35], [6.86, 7.65]],
        2: [[7.12, 8.58], [7.88, 8.58], [7.35, 8.14], [7.65, 8.14]],
        3: [[8.58, 7.12], [8.58, 7.88], [8.14, 7.35], [8.14, 7.65]],
    };

    const CLUSTER_OFFSETS = {
        1: [[0, 0]],
        2: [[-1.35, -0.82], [1.35, 0.82]],
        3: [[0, -1.35], [-1.4, 1.05], [1.4, 1.05]],
        4: [[-1.35, -1.2], [1.35, -1.2], [-1.35, 1.2], [1.35, 1.2]],
    };

    function positionToPercent(seatIndex, tokenIndex, pos) {
        let r, c;
        if (pos === -1) {
            [r, c] = BASE_SLOTS[seatIndex][tokenIndex] || BASE_SLOTS[seatIndex][0];
        } else if (pos === 105) {
            [r, c] = FINISH_SLOTS[seatIndex][tokenIndex] || [7.5, 7.5];
        } else if (pos >= 100 && pos <= 104) {
            const cell = HOME_STRETCH[seatIndex][pos - 100];
            r = cell[0] + 0.5;
            c = cell[1] + 0.5;
        } else {
            const cell = MAIN_TRACK[pos % 52];
            r = cell[0] + 0.5;
            c = cell[1] + 0.5;
        }
        return { x: (c / 15) * 100, y: (r / 15) * 100 };
    }

    // =========================================================================
    // Luxury Royal 1500x1500 SVG Board Builder
    // =========================================================================
    function starPath(cx, cy, outerR, innerR, points = 5) {
        const pts = [];
        for (let i = 0; i < points * 2; i++) {
            const r = i % 2 === 0 ? outerR : innerR;
            const angle = (Math.PI / points) * i - Math.PI / 2;
            pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
        }
        return `M${pts.join(' L')} Z`;
    }

    function arrowPath(cx, cy, dir, size = 23) {
        if (dir === 'right') return `M${cx - size * 0.7},${cy - size * 0.72} L${cx + size * 0.9},${cy} L${cx - size * 0.7},${cy + size * 0.72} L${cx - size * 0.3},${cy} Z`;
        if (dir === 'left')  return `M${cx + size * 0.7},${cy - size * 0.72} L${cx - size * 0.9},${cy} L${cx + size * 0.7},${cy + size * 0.72} L${cx + size * 0.3},${cy} Z`;
        if (dir === 'down')  return `M${cx - size * 0.72},${cy - size * 0.7} L${cx},${cy + size * 0.9} L${cx + size * 0.72},${cy - size * 0.7} L${cx},${cy - size * 0.3} Z`;
        return `M${cx - size * 0.72},${cy + size * 0.7} L${cx},${cy - size * 0.9} L${cx + size * 0.72},${cy + size * 0.7} L${cx},${cy + size * 0.3} Z`;
    }

    function buildBoardSVG() {
        const svg = document.getElementById('ludoBoardSvg');
        if (!svg) return;

        const yards = [
            { seat: 0, color: 'red',    x: 0,   y: 0 },
            { seat: 1, color: 'green',  x: 900, y: 0 },
            { seat: 2, color: 'yellow', x: 900, y: 900 },
            { seat: 3, color: 'blue',   x: 0,   y: 900 },
        ];
        const startCells = {
            0:  { color: 'red',    dir: 'right' },
            13: { color: 'green',  dir: 'down' },
            26: { color: 'yellow', dir: 'left' },
            39: { color: 'blue',   dir: 'up' },
        };
        // No entry arrows on the white track — players enter their colored home lane from their own colored start square
        const entryArrows = {};
        // Safe zones are ONLY the 4 arrow/start squares next to each base (no star safe squares)
        const starSquares = {};

        let markup = `
        <defs>
            <linearGradient id="bgIvory" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#fffef9"/>
                <stop offset="55%" stop-color="#faf3e6"/>
                <stop offset="100%" stop-color="#efe3ce"/>
            </linearGradient>
            <linearGradient id="tileBevel" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
                <stop offset="50%" stop-color="#fffdf8" stop-opacity="0.2"/>
                <stop offset="100%" stop-color="#d4be9c" stop-opacity="0.32"/>
            </linearGradient>
            <linearGradient id="grad-red" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#ff5e6c"/>
                <stop offset="50%" stop-color="#ef3b4a"/>
                <stop offset="100%" stop-color="#a81825"/>
            </linearGradient>
            <linearGradient id="grad-green" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#35d48f"/>
                <stop offset="50%" stop-color="#1ea96d"/>
                <stop offset="100%" stop-color="#0e6941"/>
            </linearGradient>
            <linearGradient id="grad-yellow" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#ffe066"/>
                <stop offset="50%" stop-color="#f7b801"/>
                <stop offset="100%" stop-color="#ba7c00"/>
            </linearGradient>
            <linearGradient id="grad-blue" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#5a95ff"/>
                <stop offset="50%" stop-color="#2968f5"/>
                <stop offset="100%" stop-color="#143a9c"/>
            </linearGradient>
            <radialGradient id="goldMedal" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stop-color="#fffbe0"/>
                <stop offset="45%" stop-color="#f7c852"/>
                <stop offset="85%" stop-color="#c98512"/>
                <stop offset="100%" stop-color="#8c5404"/>
            </radialGradient>
            <radialGradient id="padRecess" cx="50%" cy="45%" r="55%">
                <stop offset="0%" stop-color="#ffffff"/>
                <stop offset="75%" stop-color="#f6efe2"/>
                <stop offset="100%" stop-color="#e3d4bc"/>
            </radialGradient>
            <filter id="dropSoft" x="-18%" y="-18%" width="136%" height="136%">
                <feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#1a0d05" flood-opacity="0.28"/>
            </filter>
            <filter id="glowGold" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="6" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
        </defs>
        <rect x="0" y="0" width="1500" height="1500" fill="url(#bgIvory)"/>
        `;

        // 1. 52 Track Cells with ceramic bevel sheen
        MAIN_TRACK.forEach(([r, c], idx) => {
            const x = c * 100;
            const y = r * 100;
            const startInfo = startCells[idx];
            const starColor = starSquares[idx];
            let fill = '#fffdf9';
            if (startInfo) fill = `url(#grad-${startInfo.color})`;
            else if (starColor) fill = PALETTE[starColor].soft;

            markup += `<rect x="${x}" y="${y}" width="100" height="100" fill="${fill}" stroke="#593f2b" stroke-width="2.5" stroke-opacity="0.34"/>`;
            if (!startInfo) {
                markup += `<rect x="${x + 3}" y="${y + 3}" width="94" height="94" rx="8" fill="url(#tileBevel)" pointer-events="none"/>`;
            }

            if (startInfo) {
                markup += `<rect x="${x + 7}" y="${y + 7}" width="86" height="86" rx="14" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2.5"/>`;
                markup += `<path d="${arrowPath(x + 50, y + 50, startInfo.dir, 24)}" fill="#ffffff" filter="url(#dropSoft)"/>`;
                markup += `<path d="${starPath(x + 80, y + 20, 10, 4.5)}" fill="#ffe885" fill-opacity="0.9"/>`;
            } else if (starColor) {
                markup += `<circle cx="${x + 50}" cy="${y + 50}" r="37" fill="#ffffff" fill-opacity="0.72" stroke="${PALETTE[starColor].main}" stroke-width="2.5" stroke-dasharray="6 4"/>`;
                markup += `<path d="${starPath(x + 50, y + 50, 29, 12.5)}" fill="url(#grad-${starColor})" stroke="#ffffff" stroke-width="2.5" filter="url(#dropSoft)"/>`;
            } else if (entryArrows[idx]) {
                const e = entryArrows[idx];
                markup += `<circle cx="${x + 50}" cy="${y + 50}" r="33" fill="${PALETTE[e.color].soft}" stroke="${PALETTE[e.color].main}" stroke-opacity="0.45" stroke-width="2"/>`;
                markup += `<path d="${arrowPath(x + 50, y + 50, e.dir, 22)}" fill="${PALETTE[e.color].main}"/>`;
            }
        });

        // 2. Colored Home Stretches with inner jeweled frames
        Object.entries(HOME_STRETCH).forEach(([seat, cells]) => {
            const color = SEAT_COLORS[Number(seat)];
            cells.forEach(([r, c], stepIdx) => {
                const x = c * 100;
                const y = r * 100;
                markup += `<rect x="${x}" y="${y}" width="100" height="100" fill="url(#grad-${color})" stroke="#472d1c" stroke-width="2.5" stroke-opacity="0.45"/>`;
                markup += `<rect x="${x + 8}" y="${y + 8}" width="84" height="84" rx="15" fill="#ffffff" fill-opacity="${0.1 + stepIdx * 0.035}" stroke="#ffffff" stroke-opacity="0.32" stroke-width="2"/>`;
            });
        });

        // 3. Ornate 6x6 Royal Home Yards
        yards.forEach(({ seat, color, x, y }) => {
            const pal = PALETTE[color];
            markup += `
            <g class="board-yard" data-seat="${seat}">
                <rect x="${x}" y="${y}" width="600" height="600" fill="url(#grad-${color})" stroke="#3b2212" stroke-width="4.5"/>
                <rect x="${x + 18}" y="${y + 18}" width="564" height="564" rx="34" fill="none" stroke="#fff7df" stroke-opacity="0.35" stroke-width="3"/>
                <rect class="yard-glow" id="yardGlow${seat}" x="${x + 10}" y="${y + 10}" width="580" height="580" rx="34" fill="none" stroke="#ffe58f" stroke-width="14" filter="url(#glowGold)"/>
                <!-- Inner white marble courtyard -->
                <rect x="${x + 78}" y="${y + 78}" width="444" height="444" rx="42" fill="#fffdf8" stroke="${pal.dark}" stroke-width="6" filter="url(#dropSoft)"/>
                <rect x="${x + 92}" y="${y + 92}" width="416" height="416" rx="32" fill="none" stroke="${pal.main}" stroke-opacity="0.22" stroke-width="2.5" stroke-dasharray="10 7"/>
                <!-- Decorative royal 8-point rosette watermark -->
                <path d="${starPath(x + 300, y + 300, 76, 36, 8)}" fill="${pal.main}" fill-opacity="0.09" stroke="${pal.main}" stroke-opacity="0.25" stroke-width="2"/>
                <path d="${starPath(x + 300, y + 300, 44, 18, 5)}" fill="${pal.main}" fill-opacity="0.18"/>
            `;

            BASE_SLOTS[seat].forEach(([sr, sc]) => {
                const cx = sc * 100;
                const cy = sr * 100;
                markup += `
                <circle cx="${cx}" cy="${cy}" r="70" fill="url(#grad-${color})" filter="url(#dropSoft)"/>
                <circle cx="${cx}" cy="${cy}" r="58" fill="url(#padRecess)" stroke="#ffffff" stroke-width="3.5"/>
                <circle cx="${cx}" cy="${cy}" r="45" fill="none" stroke="${pal.main}" stroke-opacity="0.28" stroke-width="2.5"/>
                <path d="${starPath(cx, cy, 22, 9.5)}" fill="${pal.main}" fill-opacity="0.24"/>
                `;
            });

            markup += `</g>`;
        });

        // 4. Center 3x3 Royal Crown Sanctuary
        markup += `
        <g class="board-center-house">
            <polygon points="600,600 750,750 600,900" fill="url(#grad-red)" stroke="#3b2212" stroke-width="3.5"/>
            <polygon points="600,600 900,600 750,750" fill="url(#grad-green)" stroke="#3b2212" stroke-width="3.5"/>
            <polygon points="900,600 900,900 750,750" fill="url(#grad-yellow)" stroke="#3b2212" stroke-width="3.5"/>
            <polygon points="600,900 900,900 750,750" fill="url(#grad-blue)" stroke="#3b2212" stroke-width="3.5"/>
            <!-- Subtle glass sheen over center -->
            <polygon points="600,600 900,600 750,750" fill="#ffffff" fill-opacity="0.12"/>
            <polygon points="600,600 750,750 600,900" fill="#ffffff" fill-opacity="0.06"/>
            <rect x="600" y="600" width="300" height="300" fill="none" stroke="#3b2212" stroke-width="6"/>
            <!-- Spinning golden aura rays -->
            <g class="center-rays" opacity="0.55">
                <path d="${starPath(750, 750, 74, 48, 12)}" fill="#ffe885"/>
            </g>
            <circle cx="750" cy="750" r="52" fill="url(#goldMedal)" stroke="#fffdf7" stroke-width="5.5" filter="url(#dropSoft)"/>
            <circle cx="750" cy="750" r="41" fill="none" stroke="#fff7d6" stroke-opacity="0.65" stroke-width="2"/>
            <path d="${starPath(750, 750, 27, 12)}" fill="#fffef5"/>
        </g>
        `;

        svg.innerHTML = markup;
    }

    // =========================================================================
    // Luxury 3D Ceramic & Gold-Collar SVG Pawns
    // =========================================================================
    // Living cartoon pawn: eyes, brows, mouths and mood props toggled by CSS [data-mood]
    function pawnSVG(color, tokenNum) {
        const pal = PALETTE[color] || PALETTE.red;
        const gid = `pg-${color}-${tokenNum}`;
        return `
        <svg class="pawn-svg" viewBox="0 0 68 86" aria-hidden="true">
            <defs>
                <radialGradient id="${gid}" cx="32%" cy="22%" r="72%">
                    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.75"/>
                    <stop offset="22%" stop-color="${pal.light}"/>
                    <stop offset="60%" stop-color="${pal.main}"/>
                    <stop offset="100%" stop-color="${pal.dark}"/>
                </radialGradient>
                <linearGradient id="${gid}-gold" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#c98916"/>
                    <stop offset="45%" stop-color="#fff1b8"/>
                    <stop offset="100%" stop-color="#a86d0a"/>
                </linearGradient>
            </defs>
            <ellipse cx="34" cy="76" rx="23" ry="8.5" fill="${pal.dark}" stroke="#fff" stroke-width="3"/>
            <ellipse cx="34" cy="73" rx="19" ry="6" fill="${pal.main}"/>
            <path d="M15,72 C16,54 22,44 25,38 L43,38 C46,44 52,54 53,72 Z" fill="url(#${gid})" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
            <ellipse cx="34" cy="39" rx="12.5" ry="4.6" fill="url(#${gid}-gold)" stroke="#fff" stroke-width="2"/>
            <text x="34" y="64" text-anchor="middle" font-size="13" font-weight="900" fill="#fff" style="font-family:Outfit,sans-serif">${tokenNum}</text>
            <circle cx="34" cy="21" r="17" fill="url(#${gid})" stroke="#fff" stroke-width="3"/>
            <ellipse cx="25" cy="9.5" rx="4.5" ry="2.4" fill="#fff" fill-opacity="0.6" transform="rotate(-28 25 9.5)"/>
            <g class="pf-cheeks">
                <ellipse cx="23.5" cy="27" rx="3.4" ry="2" fill="#ff8fab" fill-opacity="0.8"/>
                <ellipse cx="44.5" cy="27" rx="3.4" ry="2" fill="#ff8fab" fill-opacity="0.8"/>
            </g>
            <g class="pf-eyes">
                <ellipse class="pf-eye-white" cx="28" cy="19.5" rx="4.8" ry="5.6" fill="#fff"/>
                <ellipse class="pf-eye-white" cx="40" cy="19.5" rx="4.8" ry="5.6" fill="#fff"/>
                <g class="pupils">
                    <circle cx="28" cy="20" r="2.6" fill="#111827"/>
                    <circle cx="40" cy="20" r="2.6" fill="#111827"/>
                    <circle cx="29" cy="18.8" r="0.9" fill="#fff"/>
                    <circle cx="41" cy="18.8" r="0.9" fill="#fff"/>
                </g>
                <g fill="${pal.main}">
                    <ellipse class="pf-lid" cx="28" cy="19.5" rx="5.3" ry="6.1"/>
                    <ellipse class="pf-lid" cx="40" cy="19.5" rx="5.3" ry="6.1"/>
                </g>
            </g>
            <g class="pf-bruise">
                <ellipse cx="28" cy="20" rx="6.4" ry="5.6" fill="#581c87" fill-opacity="0.62"/>
                <g class="pf-bruise-bump">
                    <ellipse cx="44" cy="6.5" rx="6.5" ry="5.2" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.6"/>
                    <ellipse cx="42.5" cy="4.8" rx="2.2" ry="1.3" fill="#fecaca" fill-opacity="0.85"/>
                    <rect x="40.5" y="4.8" width="7" height="2.4" rx="1" fill="#fef3c7" stroke="#b45309" stroke-width="0.6" transform="rotate(-24 44 6)"/>
                    <rect x="40.5" y="4.8" width="7" height="2.4" rx="1" fill="#fef3c7" stroke="#b45309" stroke-width="0.6" transform="rotate(66 44 6)"/>
                </g>
            </g>
            <g class="pf-xeyes" stroke="#111827" stroke-width="2.3" stroke-linecap="round">
                <path d="M25,17 L31,23 M31,17 L25,23"/>
                <path d="M37,17 L43,23 M43,17 L37,23"/>
            </g>
            <g class="pf-shades">
                <rect x="21.5" y="15.5" width="11.5" height="8" rx="3" fill="#0f172a"/>
                <rect x="35" y="15.5" width="11.5" height="8" rx="3" fill="#0f172a"/>
                <path d="M33,18 L35,18" stroke="#0f172a" stroke-width="2"/>
                <path d="M23.5,17.5 L27,17.5 M37,17.5 L40.5,17.5" stroke="#fff" stroke-opacity="0.65" stroke-width="1.3" stroke-linecap="round"/>
            </g>
            <g class="pf-brows pf-brows-evil" stroke="#1f2937" stroke-width="2.3" stroke-linecap="round">
                <path d="M23,11.5 L31,15"/><path d="M45,11.5 L37,15"/>
            </g>
            <g class="pf-brows pf-brows-worry" stroke="#1f2937" stroke-width="2" stroke-linecap="round">
                <path d="M24,14 L31,11"/><path d="M44,14 L37,11"/>
            </g>
            <g class="pf-brows pf-brows-up" stroke="#1f2937" stroke-width="2" stroke-linecap="round" fill="none">
                <path d="M24,12 Q28,8.5 32,12"/><path d="M36,12 Q40,8.5 44,12"/>
            </g>
            <path class="pf-mouth m-smile" d="M28.5,27.5 Q34,32.5 39.5,27.5" fill="none" stroke="#1f2937" stroke-width="2.2" stroke-linecap="round"/>
            <path class="pf-mouth m-grin" d="M27.5,27 Q34,35.5 40.5,27 Z" fill="#7f1d1d" stroke="#1f2937" stroke-width="1.8" stroke-linejoin="round"/>
            <ellipse class="pf-mouth m-o" cx="34" cy="29.5" rx="2.6" ry="3.2" fill="#7f1d1d" stroke="#1f2937" stroke-width="1.6"/>
            <path class="pf-mouth m-sad" d="M29,31 Q34,26.5 39,31" fill="none" stroke="#1f2937" stroke-width="2.2" stroke-linecap="round"/>
            <path class="pf-mouth m-wavy" d="M28,29.5 Q30.5,27.5 33,29.5 T38,29.5 T40.5,29" fill="none" stroke="#1f2937" stroke-width="1.9" stroke-linecap="round"/>
            <path class="pf-mouth m-smirk" d="M29,28.5 Q35,31.5 40,26.5" fill="none" stroke="#1f2937" stroke-width="2.2" stroke-linecap="round"/>
            <path class="pf-sweat" d="M52,8 Q55.5,13 52,15.5 Q48.5,13 52,8 Z" fill="#7dd3fc" stroke="#fff" stroke-width="1"/>
            <g class="pf-zzz" fill="#e0f2fe" stroke="#0f172a" stroke-width="0.6" font-weight="900" style="font-family:Outfit,sans-serif">
                <text class="z1" x="48" y="6" font-size="9">z</text>
                <text class="z2" x="54" y="-1" font-size="11">Z</text>
            </g>
            <g class="pf-stars">
                <text x="10" y="8" font-size="9">⭐</text>
                <text x="50" y="6" font-size="8">✨</text>
            </g>
        </svg>`;
    }

    // =========================================================================
    // 3D Dice Tray Controller
    // =========================================================================
    const DICE_ROTATIONS = {
        1: { x: 0, y: 0 },
        2: { x: -90, y: 0 },
        3: { x: 0, y: -90 },
        4: { x: 0, y: 90 },
        5: { x: 90, y: 0 },
        6: { x: 0, y: 180 },
    };
    let diceSpinCount = 0;

    function buildDiceFaces() {
        const pipLayouts = {
            1: [5],
            2: [1, 9],
            3: [1, 5, 9],
            4: [1, 3, 7, 9],
            5: [1, 3, 5, 7, 9],
            6: [1, 3, 4, 6, 7, 9],
        };
        document.querySelectorAll('.dice-face').forEach((face) => {
            const val = Number(face.dataset.face);
            const active = pipLayouts[val] || [];
            let html = '';
            for (let i = 1; i <= 9; i++) {
                html += active.includes(i) ? '<span class="pip"></span>' : '<span></span>';
            }
            face.innerHTML = html;
        });
    }

    function setDiceVisual(value, animate = true) {
        const cube = document.getElementById('diceCube');
        const tray = document.getElementById('diceTray');
        if (!cube) return;
        cube.classList.remove('rolling');
        tray?.classList.remove('rolling');
        cube.classList.toggle('six-glow', value === 6);

        const target = DICE_ROTATIONS[value] || DICE_ROTATIONS[1];
        if (animate) diceSpinCount += 1;
        const spin = diceSpinCount * 360;
        cube.style.transform = `rotateX(${target.x + spin}deg) rotateY(${target.y + spin}deg)`;
    }

    function startDiceSpin() {
        const cube = document.getElementById('diceCube');
        const tray = document.getElementById('diceTray');
        if (!cube) return;
        cube.classList.remove('six-glow');
        cube.classList.add('rolling');
        tray?.classList.add('rolling');
        sfx.diceRoll();
    }

    // =========================================================================
    // Game State, Humor & Chat State
    // =========================================================================
    const state = {
        mode: CFG.gameMode || 'online',
        players: [],
        pieces: {},
        validMoves: [],
        validMoveTargets: {},
        diceValue: 0,
        currentTurn: 0,
        myIndex: null,
        winner: null,
        rankings: [],
        isBotTurn: false,
        lastEventId: 0,
        seenReactions: new Set(),
        chatMessages: [],
        lastChatId: 0,
        unreadChat: 0,
        activeTab: 'chat',
        playerMoods: {},
        roomStatus: ROOM_STATUS,
    };

    let busy = false;
    let animating = false;
    let botTimer = null;
    let autoMoveTimer = null;
    let winnerShown = false;
    let autoMoveEnabled = localStorage.getItem('coffedz_ludo_automove') !== '0';

    const pawnElements = new Map(); // key "p-t" -> button
    const pawnRenderCoords = new Map(); // key -> { xPct, yPct, scale }
    const tempMoods = new Map(); // key -> { mood, until }
    const pupilCache = new Map();
    const DEFAULT_SAFE = [0, 13, 26, 39];
    const HOME_ENTRY_IDX = { 0: 0, 1: 13, 2: 26, 3: 39 };
    let lastHudSig = '';
    let lastTurnPlayer = null;

    function getPlayerByIndex(idx) {
        return state.players.find((p) => p.player_index === idx);
    }

    function isMyTurn() {
        if (state.winner !== null && state.winner !== undefined) return false;
        if (state.isBotTurn) return false;
        if (state.mode === 'local') return true;
        return state.myIndex === state.currentTurn;
    }

    function getBoardPixelSize() {
        const stage = document.getElementById('boardStage');
        return stage ? stage.clientWidth : 600;
    }

    // Apply GPU-composited transform (60fps, zero layout reflow!)
    function setPawnTransform(btn, xPct, yPct, scale = 1, jumpPx = 0, scaleX = 1, scaleY = 1, rotDeg = 0) {
        const size = getBoardPixelSize();
        const xPx = (xPct / 100) * size;
        const yPx = (yPct / 100) * size;
        btn.style.transform = `translate3d(${xPx.toFixed(2)}px, ${yPx.toFixed(2)}px, 0) scale(${scale})`;

        const inner = btn.querySelector('.ludo-pawn-inner');
        const shadow = btn.querySelector('.pawn-shadow');
        if (inner) {
            if (jumpPx !== 0 || scaleX !== 1 || scaleY !== 1 || rotDeg !== 0) {
                inner.style.transform = `translate3d(0, ${(-jumpPx).toFixed(2)}px, 0) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)}) rotate(${rotDeg.toFixed(1)}deg)`;
            } else {
                inner.style.transform = '';
            }
        }
        if (shadow) {
            const liftNorm = Math.min(1, jumpPx / 48);
            const s = 1 - liftNorm * 0.48;
            shadow.style.transform = `translateX(-50%) scale(${s.toFixed(2)})`;
            shadow.style.opacity = (1 - liftNorm * 0.6).toFixed(2);
        }
    }

    // =========================================================================
    // 60fps Parabolic Physics Animator (requestAnimationFrame)
    // =========================================================================
    function animatePawnArc(btn, from, to, opts = {}) {
        const {
            duration = 165,
            arcHeight = 28,
            scaleFrom = 1,
            scaleTo = 1,
            spinDeg = 0,
            dustColor = null,
        } = opts;

        return new Promise((resolve) => {
            const start = performance.now();
            btn.classList.add('animating');

            function frame(now) {
                const raw = Math.min(1, (now - start) / duration);
                // Smooth ease-in-out horizontal glide
                const ease = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
                const x = from.x + (to.x - from.x) * ease;
                const y = from.y + (to.y - from.y) * ease;
                const sc = scaleFrom + (scaleTo - scaleFrom) * ease;

                // Crisp parabolic altitude
                const jump = Math.sin(raw * Math.PI) * arcHeight;

                // Juicy squash-and-stretch
                let sx = 1;
                let sy = 1;
                if (raw < 0.16) {
                    const k = raw / 0.16;
                    sx = 1 + 0.14 * Math.sin(k * Math.PI);
                    sy = 1 - 0.14 * Math.sin(k * Math.PI);
                } else if (raw < 0.78) {
                    const k = Math.sin(((raw - 0.16) / 0.62) * Math.PI);
                    sx = 1 - 0.08 * k;
                    sy = 1 + 0.13 * k;
                } else {
                    const k = (raw - 0.78) / 0.22;
                    const bounce = Math.sin(k * Math.PI);
                    sx = 1 + 0.14 * bounce;
                    sy = 1 - 0.14 * bounce;
                }

                const rot = spinDeg * raw;
                setPawnTransform(btn, x, y, sc, jump, sx, sy, rot);

                // Silky stardust trail on 60fps canvas during hops & knockout flights
                if (dustColor && Math.random() < 0.45) {
                    boardFx.emitTrailDot(x, y - (jump / Math.max(300, getBoardPixelSize())) * 80, dustColor, spinDeg > 0 ? 4.5 : 3);
                }

                if (raw < 1) {
                    requestAnimationFrame(frame);
                } else {
                    setPawnTransform(btn, to.x, to.y, scaleTo, 0, 1, 1, 0);
                    btn.classList.remove('animating');
                    if (dustColor) spawnDust(to.x, to.y, dustColor, 4);
                    resolve();
                }
            }

            requestAnimationFrame(frame);
        });
    }

    // =========================================================================
    // 60fps Hardware-Accelerated BoardFXCanvas (Zero-DOM-Bloat Particles & Fireworks)
    // =========================================================================
    class BoardFXCanvas {
        constructor() {
            this.particles = [];
            this.rings = [];
            this.flashes = [];
            this.running = false;
            this.lastTs = 0;
        }
        getCanvas() {
            const c = document.getElementById('boardFxCanvas');
            if (!c) return null;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = Math.max(100, c.clientWidth);
            const h = Math.max(100, c.clientHeight);
            if (c.width !== Math.floor(w * dpr) || c.height !== Math.floor(h * dpr)) {
                c.width = Math.floor(w * dpr);
                c.height = Math.floor(h * dpr);
            }
            return { c, ctx: c.getContext('2d'), w, h, dpr };
        }
        toCanvasXY(xPct, yPct, w, h) {
            // Canvas extends -12%..112% around boardStage (total 124%)
            return {
                x: ((xPct + 12) / 124) * w,
                y: ((yPct + 12) / 124) * h,
            };
        }
        wake() {
            if (this.running) return;
            this.running = true;
            this.lastTs = performance.now();
            requestAnimationFrame((ts) => this.tick(ts));
        }
        emitTrailDot(xPct, yPct, color = '#ffe58f', radius = 3.2) {
            const info = this.getCanvas();
            if (!info) return;
            const pt = this.toCanvasXY(xPct, yPct, info.w, info.h);
            this.particles.push({
                x: pt.x + (Math.random() - 0.5) * 6,
                y: pt.y + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 28,
                vy: (Math.random() - 0.5) * 28 - 10,
                r: radius,
                color,
                shape: 'dot',
                gravity: 25,
                life: 1,
                decay: 2.3,
            });
            this.wake();
        }
        emitSparks(xPct, yPct, colors, count = 24, speed = 220, gravity = 280) {
            const info = this.getCanvas();
            if (!info) return;
            const pt = this.toCanvasXY(xPct, yPct, info.w, info.h);
            const palette = Array.isArray(colors) ? colors : [colors];
            for (let i = 0; i < count; i++) {
                const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
                const spd = speed * (0.4 + Math.random() * 0.85);
                this.particles.push({
                    x: pt.x,
                    y: pt.y,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd - 35,
                    r: 3.5 + Math.random() * 4.5,
                    color: palette[i % palette.length],
                    shape: i % 3 === 0 ? 'star' : 'dot',
                    gravity,
                    life: 1,
                    decay: 1.15 + Math.random() * 0.85,
                });
            }
            this.wake();
        }
        emitShockwave(xPct, yPct, color = '#fde047', maxR = 95, lineW = 5) {
            const info = this.getCanvas();
            if (!info) return;
            const pt = this.toCanvasXY(xPct, yPct, info.w, info.h);
            this.rings.push({ x: pt.x, y: pt.y, r: 8, maxR, color, lineW, life: 1 });
            this.wake();
        }
        emitFlash(xPct, yPct, color = '#ffffff', radius = 80) {
            const info = this.getCanvas();
            if (!info) return;
            const pt = this.toCanvasXY(xPct, yPct, info.w, info.h);
            this.flashes.push({ x: pt.x, y: pt.y, r: radius, color, life: 1 });
            this.wake();
        }
        fireworks(xPct, yPct) {
            const colors = ['#fde047', '#ef4444', '#38bdf8', '#22c55e', '#f472b6', '#ffffff'];
            this.emitFlash(xPct, yPct, '#fde047', 110);
            this.emitShockwave(xPct, yPct, '#fde047', 120, 5);
            this.emitSparks(xPct, yPct, colors, 44, 290, 260);
            setTimeout(() => {
                this.emitShockwave(xPct, yPct, '#38bdf8', 140, 4);
                this.emitSparks(xPct + (Math.random() - 0.5) * 14, yPct + (Math.random() - 0.5) * 14, colors, 32, 240, 240);
            }, 190);
        }
        drawStar(ctx, x, y, r) {
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const rad = i % 2 === 0 ? r * 1.45 : r * 0.48;
                const a = (i * Math.PI) / 4;
                const px = x + Math.cos(a) * rad;
                const py = y + Math.sin(a) * rad;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
        }
        tick(ts) {
            const info = this.getCanvas();
            if (!info) { this.running = false; return; }
            const { ctx, w, h, dpr } = info;
            const dt = Math.min(0.033, (ts - this.lastTs) / 1000);
            this.lastTs = ts;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);

            // Radial impact flashes (softened & eye-friendly!)
            for (let i = this.flashes.length - 1; i >= 0; i--) {
                const fl = this.flashes[i];
                fl.life -= dt * 4.2;
                if (fl.life <= 0) { this.flashes.splice(i, 1); continue; }
                const grad = ctx.createRadialGradient(fl.x, fl.y, 2, fl.x, fl.y, fl.r * (1.15 - fl.life * 0.15));
                grad.addColorStop(0, fl.color);
                grad.addColorStop(0.55, fl.color + '66');
                grad.addColorStop(1, 'transparent');
                ctx.save();
                ctx.globalAlpha = Math.max(0, fl.life * 0.42);
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(fl.x, fl.y, fl.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Shockwave rings
            for (let i = this.rings.length - 1; i >= 0; i--) {
                const rg = this.rings[i];
                rg.r += (rg.maxR - rg.r) * Math.min(1, dt * 9);
                rg.life -= dt * 1.85;
                if (rg.life <= 0) { this.rings.splice(i, 1); continue; }
                ctx.save();
                ctx.globalAlpha = Math.max(0, rg.life);
                ctx.strokeStyle = rg.color;
                ctx.shadowColor = rg.color;
                ctx.shadowBlur = 14;
                ctx.lineWidth = rg.lineW * rg.life;
                ctx.beginPath();
                ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            // Sparks & stars
            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.vy += p.gravity * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vx *= 0.96;
                p.vy *= 0.96;
                p.life -= p.decay * dt;
                if (p.life <= 0) { this.particles.splice(i, 1); continue; }
                ctx.save();
                ctx.globalAlpha = Math.max(0, p.life);
                ctx.fillStyle = p.color;
                ctx.shadowColor = p.color;
                ctx.shadowBlur = 10;
                const rad = Math.max(0.8, p.r * p.life);
                if (p.shape === 'star') this.drawStar(ctx, p.x, p.y, rad);
                else {
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }

            if (this.particles.length || this.rings.length || this.flashes.length) {
                requestAnimationFrame((t) => this.tick(t));
            } else {
                ctx.clearRect(0, 0, w, h);
                this.running = false;
            }
        }
    }
    const boardFx = new BoardFXCanvas();

    function pulseFrameAura(cls) {
        const frame = document.getElementById('boardOuterFrame');
        if (!frame) return;
        frame.classList.remove('aura-six', 'aura-capture');
        void frame.offsetWidth;
        frame.classList.add(cls);
    }

    // ---------- Vivid 60fps Board Visual FX ----------
    function spawnDust(xPct, yPct, color, count = 12) {
        boardFx.emitShockwave(xPct, yPct, color, 34, 3);
        boardFx.emitSparks(xPct, yPct, [color, '#ffffff', '#ffe58f'], Math.max(10, count), 150, 210);
    }

    function spawnBurst(xPct, yPct, kind = 'capture') {
        if (kind === 'capture') {
            pulseFrameAura('aura-capture');
            boardFx.emitFlash(xPct, yPct, '#ef4444', 110);
            boardFx.emitShockwave(xPct, yPct, '#ef4444', 115, 6);
            setTimeout(() => boardFx.emitShockwave(xPct, yPct, '#fde047', 145, 4), 90);
            boardFx.emitSparks(xPct, yPct, ['#ef4444', '#fde047', '#ffffff', '#fb923c'], 52, 310, 300);
        } else if (kind === 'home') {
            boardFx.fireworks(xPct, yPct);
        } else {
            boardFx.emitFlash(xPct, yPct, '#38bdf8', 65);
            boardFx.emitShockwave(xPct, yPct, '#38bdf8', 78, 4);
            boardFx.emitSparks(xPct, yPct, ['#38bdf8', '#fde047', '#ffffff'], 20, 175, 160);
        }
    }

    function spawnImpactIcon(xPct, yPct, emoji, kind = '') {
        const layer = document.getElementById('fxLayer');
        if (!layer) return;
        const el = document.createElement('div');
        el.className = `fx-impact-pop ${kind}`;
        el.textContent = emoji;
        el.style.left = `${xPct}%`;
        el.style.top = `${yPct}%`;
        layer.appendChild(el);
        setTimeout(() => el.remove(), 1150);
    }

    function spawnCallout() {
        // Silenced to keep the board clean and distraction-free
    }

    function shakeBoard() {
        const frame = document.getElementById('boardOuterFrame');
        if (!frame) return;
        frame.classList.remove('shake');
        void frame.offsetWidth;
        frame.classList.add('shake');
    }

    // ---------- Silenced Distracting Bubbles (Keep Gameplay Clean) ----------
    function showComicBubble() {
        // Intentionally disabled so commentary does not distract from gameplay
    }

    function setPlayerMood(playerIndex, emoji) {
        state.playerMoods[playerIndex] = emoji;
        const card = document.querySelector(`.player-card[data-index="${playerIndex}"] .player-avatar`);
        if (!card) return;
        let badge = card.querySelector('.mood-badge');
        if (!emoji) {
            if (badge) badge.remove();
            return;
        }
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'mood-badge';
            card.appendChild(badge);
        }
        badge.textContent = emoji;
    }

    // ---------- Hover Path Preview ----------
    function clearPathPreview() {
        const layer = document.getElementById('pathPreviewLayer');
        if (layer) layer.innerHTML = '';
    }

    function showPathPreview(playerIndex, tokenIndex) {
        clearPathPreview();
        const info = state.validMoveTargets[String(tokenIndex)];
        const player = getPlayerByIndex(playerIndex);
        if (!info || !player || !info.path || !info.path.length) return;

        const layer = document.getElementById('pathPreviewLayer');
        if (!layer) return;

        const seat = player.seat_index;
        info.path.forEach((pos, idx) => {
            const { x, y } = positionToPercent(seat, tokenIndex, pos);
            const isLast = idx === info.path.length - 1;
            const el = document.createElement('div');
            if (isLast) {
                el.className = 'preview-target' + (info.will_capture ? ' capture' : info.will_finish ? ' finish' : '');
                el.textContent = info.will_capture ? '💥' : info.will_finish ? '👑' : '';
            } else {
                el.className = 'preview-dot';
                el.style.animationDelay = `${idx * 30}ms`;
            }
            el.style.left = `${x}%`;
            el.style.top = `${y}%`;
            layer.appendChild(el);
        });
    }

    // ---------- Pawns Creation & Cluster Layout ----------
    function ensurePawnElements() {
        const layer = document.getElementById('pawnsLayer');
        if (!layer) return;

        state.players.forEach((player) => {
            player.tokens.forEach((tok) => {
                const key = `${player.player_index}-${tok.token_index}`;
                if (!pawnElements.has(key)) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = `ludo-pawn pawn-${player.color}`;
                    btn.dataset.player = player.player_index;
                    btn.dataset.token = tok.token_index;
                    btn.setAttribute('aria-label', `${player.name} pawn ${tok.token_index + 1}`);
                    btn.innerHTML = `
                        <span class="pawn-shadow"></span>
                        <span class="pawn-halo"></span>
                        <span class="pawn-stand">
                            <span class="ludo-pawn-inner">
                                ${pawnSVG(player.color, tok.token_index + 1)}
                            </span>
                        </span>
                    `;
                    btn.dataset.mood = 'happy';
                    btn.style.setProperty('--blink-dur', `${(3.6 + Math.random() * 3.4).toFixed(2)}s`);
                    btn.style.setProperty('--blink-delay', `${(Math.random() * 4).toFixed(2)}s`);
                    btn.addEventListener('mouseenter', () => {
                        if (btn.classList.contains('movable')) showPathPreview(player.player_index, tok.token_index);
                    });
                    btn.addEventListener('mouseleave', clearPathPreview);
                    btn.addEventListener('click', () => {
                        if (btn.classList.contains('movable')) {
                            clearPathPreview();
                            movePiece(player.player_index, tok.token_index);
                        }
                    });
                    layer.appendChild(btn);
                    pawnElements.set(key, btn);
                }
            });
        });
    }

    function computePawnTargets(overridePositions = null) {
        const tileGroups = new Map();
        const items = [];

        state.players.forEach((player) => {
            player.tokens.forEach((tok) => {
                const key = `${player.player_index}-${tok.token_index}`;
                const pos = overridePositions && key in overridePositions ? overridePositions[key] : tok.position;
                let groupKey = null;
                if (pos >= 0 && pos < 100) groupKey = `track-${pos}`;
                else if (pos >= 100 && pos < 105) groupKey = `stretch-${player.seat_index}-${pos}`;
                if (groupKey) {
                    if (!tileGroups.has(groupKey)) tileGroups.set(groupKey, []);
                    tileGroups.get(groupKey).push(key);
                }
                items.push({ player, tok, key, pos, groupKey });
            });
        });

        const coords = {};
        items.forEach(({ player, tok, key, pos, groupKey }) => {
            let { x, y } = positionToPercent(player.seat_index, tok.token_index, pos);
            let scale = pos === 105 ? 0.66 : 1;
            if (groupKey) {
                const group = tileGroups.get(groupKey);
                if (group.length > 1) {
                    const idxInGroup = group.indexOf(key);
                    const pattern = CLUSTER_OFFSETS[Math.min(4, group.length)];
                    const offset = pattern[idxInGroup % pattern.length];
                    x += offset[0];
                    y += offset[1];
                    scale = group.length === 2 ? 0.84 : 0.74;
                }
            }
            coords[key] = { x, y, scale, pos, player, tok };
        });
        return coords;
    }

    function layoutAllPawns(overridePositions = null, skipKey = null) {
        ensurePawnElements();
        const targets = computePawnTargets(overridePositions);
        const canInteract = isMyTurn() && !busy && !animating && state.diceValue > 0;

        Object.entries(targets).forEach(([key, info]) => {
            const btn = pawnElements.get(key);
            if (!btn) return;
            if (key !== skipKey) {
                setPawnTransform(btn, info.x, info.y, info.scale);
                pawnRenderCoords.set(key, { x: info.x, y: info.y, scale: info.scale });
            }
            const isMovable =
                canInteract &&
                info.player.player_index === state.currentTurn &&
                state.validMoves.includes(info.tok.token_index);

            btn.classList.toggle('movable', isMovable);
            btn.classList.toggle('finished-pawn', info.pos === 105);
            btn.disabled = !isMovable;
        });

        refreshMoods(overridePositions);
    }

    // =========================================================================
    // Pawn Personalities: moods, eye tracking, temporary reactions
    // =========================================================================
    function setTempMood(key, mood, ms) {
        tempMoods.set(key, { mood, until: Date.now() + ms });
    }

    function setPlayerTempMood(playerIndex, mood, ms) {
        const p = getPlayerByIndex(playerIndex);
        if (!p) return;
        p.tokens.forEach((tk) => setTempMood(`${playerIndex}-${tk.token_index}`, mood, ms));
        refreshMoods();
    }

    function stepsTaken(seat, pos) {
        return (pos - (HOME_ENTRY_IDX[seat] || 0) + 52) % 52;
    }

    function isThreatened(a, all, safe) {
        if (a.pos < 0 || a.pos >= 52 || safe.includes(a.pos)) return false;
        const ownStack = all.filter((o) => o.pi === a.pi && o.pos === a.pos).length >= 2;
        if (ownStack) return false;
        return all.some((e) => {
            if (e.pi === a.pi || e.pos < 0 || e.pos >= 52) return false;
            const d = (a.pos - e.pos + 52) % 52;
            return d >= 1 && d <= 6 && stepsTaken(e.seat, e.pos) + d <= 50;
        });
    }

    function canHunt(a, all, safe) {
        if (a.pos < 0 || a.pos >= 52) return false;
        const mine = stepsTaken(a.seat, a.pos);
        return all.some((e) => {
            if (e.pi === a.pi || e.pos < 0 || e.pos >= 52 || safe.includes(e.pos)) return false;
            const d = (e.pos - a.pos + 52) % 52;
            return d >= 1 && d <= 6 && mine + d <= 50;
        });
    }

    function refreshMoods(overridePositions = null) {
        const now = Date.now();
        const safe = state.safePositions || DEFAULT_SAFE;
        const all = [];
        state.players.forEach((p) => {
            p.tokens.forEach((tk) => {
                const key = `${p.player_index}-${tk.token_index}`;
                const pos = overridePositions && key in overridePositions ? overridePositions[key] : tk.position;
                all.push({ key, pi: p.player_index, seat: p.seat_index, pos });
            });
        });

        all.forEach((a) => {
            const btn = pawnElements.get(a.key);
            if (!btn) return;
            const movable = btn.classList.contains('movable');
            let mood = 'happy';
            const temp = tempMoods.get(a.key);
            if (temp && temp.until > now) {
                mood = temp.mood;
            } else {
                if (temp) tempMoods.delete(a.key);
                if (a.pos === 105) mood = 'cool';
                else if (a.pos === -1) mood = movable ? 'excited' : 'sleepy';
                else if (movable) mood = 'excited';
                else if (a.pos >= 100) mood = 'smug';
                else if (isThreatened(a, all, safe)) mood = 'scared';
                else if (canHunt(a, all, safe)) mood = 'evil';
                else if (safe.includes(a.pos)) mood = 'smug';
            }
            if (btn.dataset.mood !== mood) btn.dataset.mood = mood;
        });
    }

    function getPupils(btn) {
        let g = pupilCache.get(btn);
        if (!g) {
            g = btn.querySelector('.pupils');
            if (g) pupilCache.set(btn, g);
        }
        return g;
    }

    function lookAt(btn, dx, dy) {
        const g = getPupils(btn);
        if (!g) return;
        const len = Math.hypot(dx, dy) || 1;
        const mag = Math.min(1.9, len / 30);
        g.style.transform = `translate(${((dx / len) * mag).toFixed(2)}px, ${((dy / len) * mag * 0.8).toFixed(2)}px)`;
    }

    function initEyeTracking() {
        let pointer = null;
        let lastMove = 0;
        let lastRun = 0;
        let raf = 0;
        const update = (ts) => {
            raf = 0;
            if (!pointer || animating || document.hidden) return;
            if (ts - lastRun < 90) return;
            lastRun = ts;
            pawnElements.forEach((btn) => {
                if (btn.classList.contains('animating')) return;
                const r = btn.getBoundingClientRect();
                lookAt(btn, pointer.x - (r.left + r.width / 2), pointer.y - (r.top + r.height / 2));
            });
        };
        window.addEventListener('pointermove', (e) => {
            pointer = { x: e.clientX, y: e.clientY };
            lastMove = Date.now();
            if (!raf) raf = requestAnimationFrame(update);
        }, { passive: true });
        // Idle glances when the mouse is still
        setInterval(() => {
            if (document.hidden || animating || Date.now() - lastMove < 3500) return;
            pawnElements.forEach((btn) => {
                if (btn.classList.contains('animating') || Math.random() > 0.28) return;
                const a = Math.random() * Math.PI * 2;
                lookAt(btn, Math.cos(a) * 40, Math.sin(a) * 40);
            });
        }, 2600);
    }

    function announce() {
        // Silenced to keep gameplay clean and uncluttered
    }

    function triggerVictimCardRage(victim) {
        if (!victim) return;
        const vicCard = document.querySelector(`.player-card[data-index="${victim.player_index}"]`);
        if (vicCard) {
            vicCard.classList.remove('revenge-rage');
            void vicCard.offsetWidth;
            vicCard.classList.add('revenge-rage');
            setTimeout(() => vicCard.classList.remove('revenge-rage'), 4500);
        }
    }

    function animateCrashBounce(btn, pos) {
        return new Promise((resolve) => {
            const start = performance.now();
            const dur = 240;
            btn.classList.add('animating');
            function frame(now) {
                const t = Math.min(1, (now - start) / dur);
                let sx = 1;
                let sy = 1;
                let jump = 0;
                if (t < 0.35) {
                    const k = Math.sin((t / 0.35) * Math.PI);
                    sx = 1 + 0.44 * k;
                    sy = 1 - 0.44 * k;
                } else {
                    const k = (t - 0.35) / 0.65;
                    const env = Math.sin(k * Math.PI);
                    jump = env * 14;
                    sx = 1 - 0.14 * env;
                    sy = 1 + 0.16 * env;
                }
                setPawnTransform(btn, pos.x, pos.y, 1, jump, sx, sy, 0);
                if (t < 1) {
                    requestAnimationFrame(frame);
                } else {
                    setPawnTransform(btn, pos.x, pos.y, 1, 0, 1, 1, 0);
                    btn.classList.remove('animating');
                    resolve();
                }
            }
            requestAnimationFrame(frame);
        });
    }

    // Pure On-Board Physical Knockout Choreography:
    // Attacker grabs & violently shakes the victim -> winds up -> heavy punch/slam with hitstop ->
    // yeets victim spinning 1080° back to base with a crash splat & throbbing cartoon bruise!
    async function animatePhysicalKnockout(mover, moverKey, finalXY, capturedList, tempPos) {
        const attPawn = pawnElements.get(moverKey);
        const victims = capturedList.map((cap) => {
            const capKey = `${cap.player_index}-${cap.token_index}`;
            const capEl = pawnElements.get(capKey);
            const capEnd = positionToPercent(cap.seat_index, cap.token_index, -1);
            return { cap, capKey, capEl, capEnd };
        });
        const primary = victims[0];
        // Direction from tile toward victim's base so the punch visually aims straight toward their base!
        const dxToBase = primary ? primary.capEnd.x - finalXY.x : 1;
        const knockDir = dxToBase >= 0 ? 1 : -1;

        sfx.capture();

        setPlayerMood(mover.player_index, '😈');
        setTempMood(moverKey, 'evil', 4200);
        victims.forEach((v) => {
            setTempMood(v.capKey, 'scared', 2000);
            setPlayerMood(v.cap.player_index, '😱');
        });
        refreshMoods(tempPos);

        if (attPawn) attPawn.classList.add('animating');
        victims.forEach((v) => v.capEl?.classList.add('animating'));

        // --- STAGE 1: GRAB & VIOLENT SHAKE ON THE TILE (360ms) ---
        await new Promise((resolve) => {
            const dur = 360;
            const start = performance.now();
            let lastSpark = 0;
            function frame(now) {
                const t = Math.min(1, (now - start) / dur);
                const osc = Math.sin(t * Math.PI * 10);
                const oscY = Math.cos(t * Math.PI * 8);

                if (attPawn) {
                    const ax = finalXY.x - knockDir * 1.15 + osc * 0.85;
                    const ay = finalXY.y + oscY * 0.45;
                    setPawnTransform(attPawn, ax, ay, 1.06, 6 + Math.abs(osc) * 5, 1.06, 0.95, knockDir * (10 + osc * 16));
                }
                victims.forEach((v) => {
                    if (!v.capEl) return;
                    const vx = finalXY.x + knockDir * 1.25 + osc * 2.15;
                    const vy = finalXY.y + oscY * 1.35;
                    const vJump = 12 + Math.abs(oscY) * 14;
                    setPawnTransform(v.capEl, vx, vy, 0.96, vJump, 0.9 + Math.abs(osc) * 0.16, 1.08 - Math.abs(osc) * 0.14, osc * 34);
                });

                if (now - lastSpark > 65) {
                    lastSpark = now;
                    boardFx.emitSparks(finalXY.x, finalXY.y, ['#fde047', '#ffffff', '#fb923c'], 7, 130, 120);
                }

                if (t < 1) requestAnimationFrame(frame);
                else resolve();
            }
            requestAnimationFrame(frame);
        });

        // --- STAGE 2: WIND-UP & HEAVY PUNCH / SLAM (140ms) ---
        await new Promise((resolve) => {
            const dur = 140;
            const start = performance.now();
            function frame(now) {
                const t = Math.min(1, (now - start) / dur);
                if (t < 0.58) {
                    // Attacker rears back for a massive punch!
                    const k = t / 0.58;
                    if (attPawn) {
                        setPawnTransform(
                            attPawn,
                            finalXY.x - knockDir * (1.2 + k * 2.4),
                            finalXY.y,
                            1.08,
                            8 + k * 6,
                            1 + 0.14 * k,
                            1 - 0.12 * k,
                            -knockDir * (26 * k)
                        );
                    }
                    victims.forEach((v) => {
                        if (!v.capEl) return;
                        setPawnTransform(v.capEl, finalXY.x + knockDir * 1.1, finalXY.y, 0.95, 16, 0.92, 1.1, -knockDir * 12);
                    });
                } else {
                    // SNAP FORWARD PUNCH!
                    const k = (t - 0.58) / 0.42;
                    if (attPawn) {
                        setPawnTransform(
                            attPawn,
                            finalXY.x - knockDir * 3.6 + knockDir * 4.5 * k,
                            finalXY.y,
                            1.14,
                            14 - k * 8,
                            1 + 0.28 * k,
                            1 - 0.20 * k,
                            knockDir * (-26 + 58 * k)
                        );
                    }
                    victims.forEach((v) => {
                        if (!v.capEl) return;
                        setPawnTransform(
                            v.capEl,
                            finalXY.x + knockDir * (1.1 + 1.4 * k),
                            finalXY.y,
                            0.95,
                            14,
                            1 + 0.52 * k,
                            1 - 0.48 * k,
                            knockDir * (30 * k)
                        );
                    });
                }
                if (t < 1) requestAnimationFrame(frame);
                else resolve();
            }
            requestAnimationFrame(frame);
        });

        // --- IMPACT FREEZE-FRAME (HITSTOP 95ms) + BRUISE + SHOCKWAVE ---
        shakeBoard();
        zoomPunch();
        spawnBurst(finalXY.x, finalXY.y, 'capture');
        spawnImpactIcon(finalXY.x, finalXY.y, '👊💥', 'capture');

        victims.forEach((v) => {
            setTempMood(v.capKey, 'dizzy', 5600);
            setPlayerMood(v.cap.player_index, '🤬');
            triggerVictimCardRage(v.cap);
        });
        refreshMoods(tempPos);

        await sleep(95);

        // --- STAGE 3: YEET VICTIM(S) SPINNING 1080° HIGH ACROSS THE BOARD TO BASE ---
        // Smoothly settle attacker back onto the center of the tile
        if (attPawn) {
            setPawnTransform(attPawn, finalXY.x, finalXY.y, 1, 0, 1, 1, 0);
            attPawn.classList.remove('animating');
            pawnRenderCoords.set(moverKey, { x: finalXY.x, y: finalXY.y, scale: 1 });
        }

        const flights = victims.map((v) => {
            tempPos[v.capKey] = -1;
            const startXY = { x: finalXY.x + knockDir * 2.2, y: finalXY.y };
            if (!v.capEl) return Promise.resolve();
            return animatePawnArc(v.capEl, startXY, v.capEnd, {
                duration: 620,
                arcHeight: 108,
                scaleFrom: 0.94,
                scaleTo: 1,
                spinDeg: knockDir * 1080,
                dustColor: '#ef4444',
            }).then(() => {
                // --- STAGE 4: BASE CRASH SPLAT + THROBBING CARTOON BRUISE ---
                boardFx.emitShockwave(v.capEnd.x, v.capEnd.y, '#ef4444', 60, 4.5);
                boardFx.emitSparks(v.capEnd.x, v.capEnd.y, ['#ef4444', '#fde047', '#ffffff'], 22, 185, 240);
                spawnImpactIcon(v.capEnd.x, v.capEnd.y, '💫🤕', '');
                pawnRenderCoords.set(v.capKey, { x: v.capEnd.x, y: v.capEnd.y, scale: 1 });
                return animateCrashBounce(v.capEl, v.capEnd);
            });
        });

        // Attacker smug victory bounce on the tile while mocking melody plays!
        if (attPawn) {
            setTimeout(() => {
                attPawn.classList.add('dance');
                setTimeout(() => attPawn.classList.remove('dance'), 1350);
            }, 340);
        }

        await Promise.all(flights);
    }

    function zoomPunch() {
        const sc = document.getElementById('boardScene');
        if (!sc) return;
        sc.classList.remove('punch');
        void sc.offsetWidth;
        sc.classList.add('punch');
    }

    // ---------- 60fps Event Animation + Comedy Triggers ----------
    async function animateEvent(ev, prevPositionsSnapshot) {
        if (!ev) return;

        if (ev.type === 'roll' || ev.type === 'no_moves' || ev.type === 'three_sixes') {
            setDiceVisual(ev.dice_value || 1, true);
            await sleep(430);
            const rName = ev.player_name || '';

            if (ev.type === 'three_sixes') {
                sfx.sadTrombone();
                shakeBoard();
                announce(pickAnnounce('threeSixes', { name: rName }), 'danger');
                setPlayerTempMood(ev.player_index, 'dizzy', 2600);
                setPlayerMood(ev.player_index, '😱');
                showComicBubble(ev.player_index, pickHumor('three_sixes'));
                await sleep(650);
            } else if (ev.type === 'no_moves') {
                sfx.noMoves();
                announce(pickAnnounce('noMoves', { name: rName }), 'danger');
                setPlayerTempMood(ev.player_index, 'sad', 2000);
                setPlayerMood(ev.player_index, '😭');
                if (Math.random() < 0.72) showComicBubble(ev.player_index, pickHumor('no_moves'));
                await sleep(480);
            } else if (ev.dice_value === 6) {
                sfx.six();
                const tray = document.getElementById('diceTray');
                if (tray) {
                    tray.classList.remove('six-burst');
                    void tray.offsetWidth;
                    tray.classList.add('six-burst');
                }
                // Gentle eye-friendly golden sparkles at the active player's corner (no blinding center flash!)
                const roller = getPlayerByIndex(ev.player_index);
                const cornerCoords = { 0: [20, 20], 1: [80, 20], 2: [80, 80], 3: [20, 80] };
                const [cx, cy] = roller ? (cornerCoords[roller.seat_index] || [20, 20]) : [20, 20];
                const pCol = roller ? (PALETTE[roller.color]?.light || '#fde047') : '#fde047';
                boardFx.emitShockwave(cx, cy, pCol, 72, 3.5);
                boardFx.emitSparks(cx, cy, ['#fde047', pCol, '#ffffff'], 22, 180, 140);
                setPlayerTempMood(ev.player_index, 'excited', 1800);
                setPlayerMood(ev.player_index, '🔥');
            } else if (ev.dice_value === 1) {
                if (Math.random() < 0.7) announce(pickAnnounce('one', { name: rName }), 'turn');
                setPlayerTempMood(ev.player_index, 'sad', 1300);
                setPlayerMood(ev.player_index, '🐢');
                if (Math.random() < 0.7) showComicBubble(ev.player_index, pickHumor('one'));
            }
            return;
        }

        if (ev.type === 'capture_resolved') {
            const mover = getPlayerByIndex(ev.player_index);
            if (!mover) return;
            const moverKey = `${ev.player_index}-${ev.token_index}`;
            const finalXY = positionToPercent(mover.seat_index, ev.token_index, ev.to_pos);
            const tempPos = { ...prevPositionsSnapshot };

            if (ev.do_capture && Array.isArray(ev.captured) && ev.captured.length > 0) {
                await animatePhysicalKnockout(mover, moverKey, finalXY, ev.captured, tempPos);
            } else {
                sfx.mercySpare();
                spawnBurst(finalXY.x, finalXY.y, 'safe');
                spawnDust(finalXY.x, finalXY.y, '#34d399', 12);
                spawnImpactIcon(finalXY.x, finalXY.y, '🕊️✨', 'safe');
                setPlayerMood(ev.player_index, '🕊️');
                await sleep(260);
            }
            return;
        }

        if ((ev.type === 'move' || ev.type === 'win' || ev.type === 'capture_choice') && Array.isArray(ev.path) && ev.path.length > 0) {
            const mover = getPlayerByIndex(ev.player_index);
            if (!mover) return;
            const pal = PALETTE[mover.color] || PALETTE.red;

            const tempPos = { ...prevPositionsSnapshot };
            const moverKey = `${ev.player_index}-${ev.token_index}`;
            const pawnEl = pawnElements.get(moverKey);
            const hasCapture = Array.isArray(ev.captured) && ev.captured.length > 0;
            if (hasCapture) {
                // Victims panic before the hit lands, attacker grins
                setTempMood(moverKey, 'evil', 4000);
                ev.captured.forEach((cap) => setTempMood(`${cap.player_index}-${cap.token_index}`, 'scared', 4000));
            } else if (ev.released) {
                setTempMood(moverKey, 'excited', 1800);
            }

            // Ensure starting snapshot layout
            tempPos[moverKey] = ev.from_pos;
            layoutAllPawns(tempPos);

            let currentCoord = pawnRenderCoords.get(moverKey) || {
                ...positionToPercent(mover.seat_index, ev.token_index, ev.from_pos),
                scale: 1,
            };

            for (let stepIdx = 0; stepIdx < ev.path.length; stepIdx++) {
                const nextPos = ev.path[stepIdx];
                tempPos[moverKey] = nextPos;

                const nextTargets = computePawnTargets(tempPos);
                const nextCoord = nextTargets[moverKey];
                const isBaseExit = stepIdx === 0 && ev.from_pos === -1;
                const isFinalSlam = stepIdx === ev.path.length - 1 && ev.captured && ev.captured.length > 0;

                // Layout other pawns smoothly out of the way for cluster adjustment
                layoutAllPawns(tempPos, moverKey);

                if (pawnEl && nextCoord) {
                    lookAt(pawnEl, (nextCoord.x - currentCoord.x) * 10, (nextCoord.y - currentCoord.y) * 10);
                }
                if (isFinalSlam) {
                    // Dramatic hang-time before the knockout
                    sfx.whoosh();
                    await sleep(170);
                }
                if (isBaseExit) sfx.springExit();
                else sfx.hop(stepIdx);

                if (pawnEl && nextCoord) {
                    await animatePawnArc(pawnEl, currentCoord, nextCoord, {
                        duration: isBaseExit ? 260 : isFinalSlam ? 210 : 148,
                        arcHeight: isBaseExit ? 44 : isFinalSlam ? 42 : 26,
                        scaleFrom: currentCoord.scale,
                        scaleTo: nextCoord.scale,
                        dustColor: ev.dice_value === 6 || nextPos >= 100 ? '#ffe58f' : pal.light,
                    });
                    currentCoord = nextCoord;
                    pawnRenderCoords.set(moverKey, nextCoord);
                }
            }

            const finalXY = positionToPercent(mover.seat_index, ev.token_index, ev.to_pos);

            // On-board Physical Knockout Choreography (for AI bot captures too!)
            if (Array.isArray(ev.captured) && ev.captured.length > 0) {
                await animatePhysicalKnockout(mover, moverKey, finalXY, ev.captured, tempPos);
            } else if (ev.reached_home) {
                sfx.home();
                spawnBurst(finalXY.x, finalXY.y, 'home');
                spawnDust(finalXY.x, finalXY.y, '#ffe58f', 16);
                spawnImpactIcon(finalXY.x, finalXY.y, '👑✨', 'home');
                setPlayerMood(ev.player_index, '👑');
                setTempMood(moverKey, 'excited', 1600);
                await sleep(340);
            } else if (ev.released) {
                spawnBurst(finalXY.x, finalXY.y, 'safe');
                spawnDust(finalXY.x, finalXY.y, pal.light, 10);
                spawnImpactIcon(finalXY.x, finalXY.y, '🚀', 'safe');
            } else if (ev.is_safe) {
                sfx.safe();
                spawnBurst(finalXY.x, finalXY.y, 'safe');
                spawnImpactIcon(finalXY.x, finalXY.y, '🛡️', 'safe');
                setPlayerMood(ev.player_index, '😎');
            }

            if (ev.extra_turn && !hasCapture && !ev.reached_home) {
                spawnCallout(finalXY.x, Math.max(14, finalXY.y - 7), t('bonusCallout'));
            }

            if (ev.type === 'capture_choice') {
                sfx.capturePrompt();
                setTempMood(moverKey, 'evil', 4500);
                if (Array.isArray(ev.victims)) {
                    ev.victims.forEach((v) => setTempMood(`${v.player_index}-${v.token_index}`, 'scared', 4500));
                }
                refreshMoods(tempPos);
                return;
            }

            if (ev.type === 'win') {
                boardFx.fireworks(50, 50);
                setTimeout(() => boardFx.fireworks(25, 30), 260);
                setTimeout(() => boardFx.fireworks(75, 30), 520);
                mover.tokens.forEach((tk) => {
                    pawnElements.get(`${ev.player_index}-${tk.token_index}`)?.classList.add('dance');
                });
            }
        }
    }

    function updateLudoSpectatorUI(spec, joinedName) {
        const badge = document.getElementById('ludoSpectatorBadge');
        const cntEl = document.getElementById('ludoSpectatorCount');
        if (!badge || !cntEl || !spec) return;
        const c = Number(spec.count || 0);
        const names = Array.isArray(spec.names) ? spec.names : [];
        if (c > 0) {
            badge.style.display = 'inline-flex';
            cntEl.textContent = (LANG || '').startsWith('ar')
                ? `${c} يشاهدونك`
                : `${c} watching`;
            badge.title = names.join(', ');
        } else {
            badge.style.display = 'none';
        }
        if (joinedName && !CFG.isSpectator) {
            showToast((LANG || '').startsWith('ar')
                ? `👁 ${joinedName} يشاهد مباراتك الآن!`
                : `👁 ${joinedName} is now watching your match!`);
        }
    }

    // =========================================================================
    // Real-Time Pro Match Statistics Renderer
    // =========================================================================
    let lastStatsSig = '';
    function renderLiveStats() {
        const container = document.getElementById('ludoLiveStats');
        const an = state.analytics;
        if (!container || !an || !Array.isArray(an.players)) return;

        const sig = JSON.stringify([an.total_rolls, an.total_captures, an.total_steps, an.players.map((p) => [p.progress_pct, p.win_prob_pct, p.captures, p.captured_count, p.roll_counts])]);
        if (sig === lastStatsSig) return;
        lastStatsSig = sig;

        const isAr = (LANG || '').startsWith('ar');
        const diceFaces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
        const dist = an.dice_distribution || [0, 0, 0, 0, 0, 0];
        const maxFace = Math.max(1, ...dist);

        const probSegs = an.players.map((p) => {
            const col = (PALETTE[p.color] || PALETTE.red).main;
            return `<div class="ls-prob-seg" style="width:${Math.max(2, p.win_prob_pct)}%;background:${col}" title="${escapeHtml(p.name)}: ${p.win_prob_pct}%"></div>`;
        }).join('');

        const probLegend = an.players.map((p) => {
            const col = (PALETTE[p.color] || PALETTE.red).main;
            const crown = p.player_index === an.leader_index ? ' 👑' : '';
            return `
                <div class="ls-prob-row">
                    <span style="display:flex;align-items:center;gap:6px;min-width:0;">
                        <span class="ls-dot" style="background:${col}"></span>
                        <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(p.name)}${crown}</strong>
                    </span>
                    <span style="font-weight:800;color:#fde68a;">${p.win_prob_pct}% <small style="color:rgba(255,255,255,0.55);font-weight:600;">(${p.progress_pct}%)</small></span>
                </div>
            `;
        }).join('');

        const diceBars = dist.map((cnt, i) => {
            const pctH = Math.round((cnt / maxFace) * 100);
            return `
                <div class="ls-dice-col">
                    <span class="ls-dice-cnt">${cnt}</span>
                    <div class="ls-dice-bar-wrap"><div class="ls-dice-bar" style="height:${Math.max(4, pctH)}%"></div></div>
                    <span class="ls-dice-face">${diceFaces[i]}</span>
                </div>
            `;
        }).join('');

        const leader = an.players.find((p) => p.player_index === an.leader_index);
        const hunter = an.players.find((p) => p.player_index === an.most_aggressive_index);
        const lucky = an.players.find((p) => p.player_index === an.luckiest_index);

        const awards = [];
        if (leader) awards.push(`<span class="ls-award-chip">👑 ${isAr ? 'المتصدر' : 'Leader'}: ${escapeHtml(leader.name)}</span>`);
        if (hunter) awards.push(`<span class="ls-award-chip">⚔️ ${isAr ? 'الأكثر إقصاءً' : 'Hunter'}: ${escapeHtml(hunter.name)} (${hunter.captures})</span>`);
        if (lucky) awards.push(`<span class="ls-award-chip">🍀 ${isAr ? 'الأكثر حظاً' : 'Luckiest'}: ${escapeHtml(lucky.name)} (${lucky.avg_roll})</span>`);

        const playerCards = an.players.map((p) => {
            const col = (PALETTE[p.color] || PALETTE.red).main;
            const rc = Array.isArray(p.roll_counts) && p.roll_counts.length === 6 ? p.roll_counts : [0, 0, 0, 0, 0, 0];
            // Display 6 down to 1 clearly for each player!
            const perPlayerDiceHtml = [5, 4, 3, 2, 1, 0].map((idx) => {
                const faceNum = idx + 1;
                const cnt = rc[idx] || 0;
                const hi = faceNum === 6 && cnt > 0 ? ' is-six' : '';
                return `<div class="ls-pd-cell${hi}"><span class="ls-pd-face">${diceFaces[idx]} ${faceNum}</span><strong>${cnt}</strong></div>`;
            }).join('');

            return `
                <div class="ls-p-card" style="--pcol:${col}">
                    <div class="ls-p-head">
                        <span>${escapeHtml(p.name)}</span>
                        <span style="color:${col}">${p.progress_pct}% · 🏆${p.finished}/4</span>
                    </div>
                    <div class="ls-p-metrics">
                        <div><strong>${p.avg_roll}</strong>${isAr ? 'المعدّل' : 'Avg'}</div>
                        <div><strong>${p.captures} ⚔️</strong>${isAr ? 'قتل خصماً' : 'Kills'}</div>
                        <div><strong>${p.captured_count} 💀</strong>${isAr ? 'مات' : 'Deaths'}</div>
                        <div><strong>${p.total_rolls}</strong>${isAr ? 'رميات' : 'Rolls'}</div>
                        <div><strong>${p.total_steps}</strong>${isAr ? 'خطوة' : 'Steps'}</div>
                        <div><strong>${p.spared_count} 🕊️</strong>${isAr ? 'رحمة' : 'Spared'}</div>
                    </div>
                    <div class="ls-pd-title">${isAr ? 'تفصيل أرقام النرد للاعب (6 → 1):' : 'Player Dice Breakdown (6 → 1):'}</div>
                    <div class="ls-pd-grid">${perPlayerDiceHtml}</div>
                </div>
            `;
        }).join('');

        container.innerHTML = `
            <div class="ls-kpi-grid">
                <div class="ls-kpi-card"><strong>${an.total_rolls}</strong><span>🎲 ${isAr ? 'إجمالي الرميات' : 'Total Rolls'}</span></div>
                <div class="ls-kpi-card"><strong>${an.avg_dice}</strong><span>📊 ${isAr ? 'متوسط النرد' : 'Avg Dice'}</span></div>
                <div class="ls-kpi-card"><strong>${an.total_sixes}</strong><span>🔥 ${isAr ? 'إجمالي رقم 6' : 'Total 6s'}</span></div>
                <div class="ls-kpi-card"><strong>${an.total_captures}</strong><span>⚔️ ${isAr ? 'إجمالي الإقصاءات' : 'Captures'}</span></div>
            </div>

            <div class="ls-block">
                <div class="ls-block-title">
                    <span>⚡ ${isAr ? 'احتمال الفوز والتقدّم الحي' : 'Live Win Probability'}</span>
                    <span class="ls-live-pill">LIVE</span>
                </div>
                <div class="ls-prob-bar">${probSegs}</div>
                <div class="ls-prob-legend">${probLegend}</div>
            </div>

            <div class="ls-block">
                <div class="ls-block-title">
                    <span>🎲 ${isAr ? 'توزيع رميات النرد (1 – 6)' : 'Dice Distribution (1–6)'}</span>
                    <span style="font-size:0.7rem;color:rgba(255,255,255,0.6);">${an.total_steps} ${isAr ? 'خطوة' : 'steps'}</span>
                </div>
                <div class="ls-dice-chart">${diceBars}</div>
            </div>

            ${awards.length ? `<div class="ls-awards-row">${awards.join('')}</div>` : ''}

            <div class="ls-players-stack">${playerCards}</div>
        `;
    }

    // =========================================================================
    // Players HUD & Ambient Lighting
    // =========================================================================
    function renderPlayersHUD() {
        const list = document.getElementById('playerList');
        if (!list) return;

        // Preserve any active speech bubbles across re-render
        const existingBubbles = {};
        list.querySelectorAll('.player-card').forEach((c) => {
            const b = c.querySelector('.comic-bubble');
            if (b) existingBubbles[c.dataset.index] = b;
        });

        // Only rebuild cards when something visible changed (prevents flicker on polling)
        const hudSig = JSON.stringify([
            state.currentTurn, state.winner, state.myIndex, state.mode, state.playerMoods,
            state.players.map((p) => [p.name, p.color, p.is_bot, p.captures, p.progress_pct, p.tokens.map((tk) => tk.state)]),
        ]);
        const needRebuild = hudSig !== lastHudSig;
        lastHudSig = hudSig;

        if (needRebuild) {
        list.innerHTML = '';
        state.players.forEach((p) => {
            const pal = PALETTE[p.color] || PALETTE.red;
            const isActive = p.player_index === state.currentTurn && state.winner === null;
            const isMe = state.mode !== 'local' && p.player_index === state.myIndex;
            const finishedCount = p.tokens.filter((tk) => tk.state === 'Finished').length;

            const card = document.createElement('div');
            card.className = `player-card${isActive ? ' active' : ''}${finishedCount === 4 ? ' finished' : ''}`;
            card.dataset.index = p.player_index;
            card.style.setProperty('--player-color', pal.main);

            const pipsHtml = p.tokens
                .map((tk) => {
                    const cls = tk.state === 'Finished' ? 'home' : tk.state !== 'InBase' ? 'active' : '';
                    return `<span class="piece-pip ${cls}"></span>`;
                })
                .join('');

            const pct = typeof p.progress_pct === 'number' ? p.progress_pct : Math.round((finishedCount / 4) * 100);
            const mood = state.playerMoods[p.player_index];
            const initial = (p.name || 'P').charAt(0).toUpperCase();
            card.innerHTML = `
                <div class="player-avatar">
                    ${initial}
                    ${mood ? `<span class="mood-badge">${mood}</span>` : ''}
                    ${p.is_bot ? '<span class="bot-badge" title="AI"><i class="fas fa-robot"></i></span>' : ''}
                </div>
                <div class="player-info">
                    <div class="player-name-row">
                        <strong>${escapeHtml(p.name)}</strong>
                        ${isMe ? `<span class="you-tag">${t('youTag')}</span>` : ''}
                        ${p.is_bot ? `<span class="you-tag">${t('botTag')}</span>` : ''}
                        <span class="player-progress-pct">${pct}%</span>
                    </div>
                    <div class="player-progress-track" title="${pct}%">
                        <div class="player-progress-fill" style="width:${pct}%"></div>
                    </div>
                    <div class="piece-pips">${pipsHtml}</div>
                    <div class="player-stats-mini">${t('homeShort')}: ${finishedCount}/4 · ${t('capturesShort')}: ${p.captures || 0}</div>
                </div>
                <div class="player-turn-dot"></div>
            `;
            if (existingBubbles[String(p.player_index)]) {
                card.appendChild(existingBubbles[String(p.player_index)]);
            }
            list.appendChild(card);
        });
        }

        // Yard glow & ambient room lighting
        for (let s = 0; s < 4; s++) {
            document.getElementById(`yardGlow${s}`)?.classList.remove('active');
        }
        const curPlayer = getPlayerByIndex(state.currentTurn);
        const shell = document.getElementById('ludoShell');
        if (curPlayer) {
            const pal = PALETTE[curPlayer.color] || PALETTE.red;
            if (shell) shell.dataset.turnColor = curPlayer.color;
            if (state.winner === null) {
                document.getElementById(`yardGlow${curPlayer.seat_index}`)?.classList.add('active');
            }

            const turnName = document.getElementById('turnName');
            const turnAccent = document.getElementById('turnAccent');
            const turnOrb = document.getElementById('turnOrb');
            const turnSub = document.getElementById('turnSubstatus');

            if (turnName) turnName.textContent = curPlayer.name;
            if (turnAccent) turnAccent.style.background = pal.main;
            if (turnOrb) {
                turnOrb.style.background = pal.main;
                turnOrb.textContent = (curPlayer.name || 'P').charAt(0).toUpperCase();
            }

            if (turnSub) {
                if (state.winner !== null) {
                    const winP = getPlayerByIndex(state.winner);
                    turnSub.textContent = t('winnerTitle', { name: winP ? winP.name : '' });
                } else if (curPlayer.is_bot) {
                    turnSub.textContent = t('botThinking', { name: curPlayer.name });
                } else if (isMyTurn()) {
                    turnSub.textContent = state.diceValue > 0 ? t('yourTurnPick') : t('yourTurnRoll');
                } else {
                    turnSub.textContent = t('waitingFor', { name: curPlayer.name });
                }
            }
        }

        // Roll button & Hint
        const rollBtn = document.getElementById('rollButton');
        const hint = document.getElementById('actionHint');
        const canRoll = isMyTurn() && !busy && !animating && state.diceValue === 0 && state.winner === null;

        if (rollBtn) {
            rollBtn.disabled = !canRoll;
            rollBtn.classList.toggle('pulse-ready', canRoll);
        }

        if (hint) {
            if (state.winner !== null) {
                const winP = getPlayerByIndex(state.winner);
                hint.innerHTML = `<strong>${escapeHtml(t('winnerTitle', { name: winP ? winP.name : '' }))}</strong>`;
            } else if (canRoll) {
                hint.innerHTML = `<strong>${t('yourTurnRoll')}</strong><br><small>${t('pressSpace')}</small>`;
            } else if (isMyTurn() && state.diceValue > 0) {
                hint.innerHTML = `<strong>${t('yourTurnPick')}</strong>`;
            } else if (curPlayer && curPlayer.is_bot) {
                hint.textContent = t('botThinking', { name: curPlayer.name });
            } else if (curPlayer) {
                hint.textContent = t('waitingFor', { name: curPlayer.name });
            }
        }
    }

    // =========================================================================
    // Live Player Chat Engine
    // =========================================================================
    function renderChatMessages(messages, isInitial = false) {
        if (!Array.isArray(messages)) return;
        const container = document.getElementById('chatMessages');
        if (!container) return;

        const newMsgs = messages.filter((m) => m.id > state.lastChatId);
        if (messages.length === 0) {
            if (container.children.length === 0) {
                container.innerHTML = `<div class="chat-empty"><span>💬</span>${escapeHtml(t('chatEmpty'))}</div>`;
            }
            return;
        }

        if (newMsgs.length === 0 && container.children.length > 0) return;

        // Clear empty placeholder if present
        container.querySelector('.chat-empty')?.remove();

        const listToRender = state.lastChatId === 0 ? messages : newMsgs;
        listToRender.forEach((m) => {
            if (m.id > state.lastChatId) state.lastChatId = m.id;
            const isMine = state.mode !== 'local' ? m.player_index === state.myIndex && !m.is_bot : !m.is_bot;
            const pal = PALETTE[m.color] || PALETTE.red;

            const el = document.createElement('div');
            el.className = `chat-msg${isMine ? ' mine' : ''}${m.is_bot ? ' bot' : ''}`;
            el.innerHTML = `
                <div class="chat-msg-head">
                    <span class="chat-color-dot" style="background:${pal.main}"></span>
                    <strong>${escapeHtml(m.name)}</strong>
                    ${m.is_bot ? '<i class="fas fa-robot"></i>' : ''}
                    <span>${escapeHtml(m.time || '')}</span>
                </div>
                <div class="chat-bubble">${escapeHtml(m.text)}</div>
            `;
            container.appendChild(el);

            if (!isInitial) {
                // Also pop a live speech bubble on the sender's player card!
                showComicBubble(m.player_index, m.text);
                if (!isMine) {
                    sfx.chatPop();
                    if (state.activeTab !== 'chat') {
                        state.unreadChat += 1;
                        updateUnreadBadge();
                    }
                }
            }
        });

        container.scrollTop = container.scrollHeight;
    }

    function updateUnreadBadge() {
        const badge = document.getElementById('chatUnreadBadge');
        if (!badge) return;
        badge.textContent = state.unreadChat > 9 ? '9+' : String(state.unreadChat);
        badge.classList.toggle('show', state.unreadChat > 0 && state.activeTab !== 'chat');
    }

    async function sendChatMessage(rawText) {
        const text = String(rawText || '').trim();
        if (!text) return;

        const input = document.getElementById('chatInput');
        if (input && input.value.trim() === text) input.value = '';

        try {
            const resp = await fetch(`/games/api/room/${ROOM_ID}/chat/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken') || CFG.csrfToken,
                },
                body: JSON.stringify({ text }),
            });
            const res = await resp.json();
            if (res.status === 'ok' && Array.isArray(res.chat_messages)) {
                // If bot replied, show user message immediately and delay bot reply slightly for natural comic timing!
                if (res.bot_reply) {
                    const withoutBot = res.chat_messages.filter((m) => m.id !== res.bot_reply.id);
                    renderChatMessages(withoutBot, false);
                    setTimeout(() => renderChatMessages(res.chat_messages, false), 650);
                } else {
                    renderChatMessages(res.chat_messages, false);
                }
            }
        } catch (_) {}
    }

    // ---------- Game Log ----------
    function formatEventLog(ev) {
        if (!ev) return null;
        const name = ev.player_name || `Player ${(ev.player_index || 0) + 1}`;
        switch (ev.message_key) {
            case 'rolled':
                return { text: t('rolled', { name, dice: ev.dice_value }), cls: ev.dice_value === 6 ? 'six' : '' };
            case 'captured': {
                const victim = (ev.captured && ev.captured[0] && ev.captured[0].name) || 'opponent';
                return { text: t('captured', { name, victim }), cls: 'capture' };
            }
            case 'home_bonus':
                return { text: t('homeBonus', { name }), cls: 'home' };
            case 'roll_again':
                return { text: ev.released ? t('released', { name }) : t('rollAgain', { name }), cls: 'six' };
            case 'no_valid_moves':
                return { text: t('noMoves', { name, dice: ev.dice_value }), cls: '' };
            case 'three_consecutive_sixes':
                return { text: t('threeSixes', { name }), cls: 'capture' };
            case 'finished':
                return { text: t('finished', { name }), cls: 'home' };
            case 'moved':
                return {
                    text: ev.released ? t('released', { name }) : t('moved', { name, dice: ev.dice_value }),
                    cls: '',
                };
            default:
                return null;
        }
    }

    function addLogEntry(text, cls = '') {
        const box = document.getElementById('gameLog');
        if (!box || !text) return;
        const el = document.createElement('div');
        el.className = `log-entry ${cls}`;
        el.textContent = text;
        box.prepend(el);
        while (box.children.length > 35) box.lastChild.remove();
    }

    function hydrateHistoryLog(history) {
        const box = document.getElementById('gameLog');
        if (!box || !Array.isArray(history) || box.children.length > 0) return;
        if (history.length === 0) {
            addLogEntry(t('matchStarted'));
            return;
        }
        history.forEach((ev) => {
            const entry = formatEventLog(ev);
            if (entry) addLogEntry(entry.text, entry.cls);
        });
    }

    // ---------- Floating Emoji Reactions ----------
    function processReactions(reactions) {
        if (!Array.isArray(reactions)) return;
        reactions.forEach((r) => {
            if (state.seenReactions.has(r.id)) return;
            state.seenReactions.add(r.id);
            const card = document.querySelector(`.player-card[data-index="${r.player_index}"]`);
            if (!card) return;
            const badge = document.createElement('div');
            badge.className = 'floating-emote';
            badge.textContent = r.emoji;
            card.appendChild(badge);
            setTimeout(() => badge.remove(), 1850);
        });
    }

    // ---------- Confetti Winner Celebration ----------
    function launchConfetti() {
        const canvas = document.getElementById('confettiCanvas');
        if (!canvas) return;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        const ctx = canvas.getContext('2d');
        const colors = ['#ef3b4a', '#1ea96d', '#f7b801', '#2968f5', '#ffffff', '#ffe58f'];
        const particles = Array.from({ length: 150 }, () => ({
            x: Math.random() * canvas.width,
            y: Math.random() * -canvas.height,
            w: 6 + Math.random() * 8,
            h: 8 + Math.random() * 10,
            vx: (Math.random() - 0.5) * 4,
            vy: 2.6 + Math.random() * 4.8,
            rot: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 0.22,
            color: colors[Math.floor(Math.random() * colors.length)],
        }));

        let frames = 0;
        function tick() {
            if (!document.getElementById('winnerModal').classList.contains('show') || frames > 320) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                return;
            }
            frames++;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach((p) => {
                p.x += p.vx;
                p.y += p.vy;
                p.rot += p.vr;
                if (p.y > canvas.height + 20) {
                    p.y = -20;
                    p.x = Math.random() * canvas.width;
                }
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.fillStyle = p.color;
                ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                ctx.restore();
            });
            requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }

    function showWinnerModal() {
        if (winnerShown) return;
        winnerShown = true;
        sfx.win();

        const winP = getPlayerByIndex(state.winner);
        const titleEl = document.getElementById('winnerName');
        if (titleEl) titleEl.textContent = t('winnerTitle', { name: winP ? winP.name : 'Winner' });

        const podium = document.getElementById('podiumList');
        if (podium) {
            const medals = ['🥇', '🥈', '🥉', '4️⃣'];
            const orderedIds = state.rankings && state.rankings.length
                ? state.rankings
                : state.players.map((p) => p.player_index);
            podium.innerHTML = orderedIds
                .map((pid, idx) => {
                    const p = getPlayerByIndex(pid);
                    if (!p) return '';
                    const pal = PALETTE[p.color] || PALETTE.red;
                    return `
                        <div class="podium-row${idx === 0 ? ' first' : ''}">
                            <div class="podium-left">
                                <span>${medals[idx] || `#${idx + 1}`}</span>
                                <span class="podium-dot" style="background:${pal.main}"></span>
                                <strong>${escapeHtml(p.name)}</strong>
                            </div>
                            <span>${t('capturesShort')}: ${p.captures || 0} · ${t('sixesShort')}: ${p.sixes || 0}</span>
                        </div>
                    `;
                })
                .join('');
        }

        document.getElementById('winnerModal')?.classList.add('show');
        launchConfetti();
    }

    // ---------- Snapshot Current Positions ----------
    function snapshotPositions() {
        const snap = {};
        state.players.forEach((p) => {
            p.tokens.forEach((tk) => {
                snap[`${p.player_index}-${tk.token_index}`] = tk.position;
            });
        });
        return snap;
    }

    // ---------- Apply API Response ----------
    async function applyResponse(res, isInitial = false) {
        if (!res || res.status !== 'ok' || !res.data) return;

        const prevSnap = snapshotPositions();
        const prevEventId = state.lastEventId;

        state.mode = res.mode || res.data.mode || state.mode;
        state.roomStatus = res.room_status || state.roomStatus;
        state.myIndex = res.your_player_index ?? state.myIndex;
        state.currentTurn = res.current_turn ?? res.data.current_player ?? 0;
        state.diceValue = res.data.dice_value || 0;
        state.players = res.data.players || [];
        state.pieces = res.data.pieces || {};
        state.validMoves = res.valid_moves ?? res.data.valid_moves ?? [];
        state.validMoveTargets = res.data.valid_move_targets || {};
        state.winner = res.winner ?? res.data.winner ?? null;
        state.rankings = res.rankings || res.data.rankings || [];
        state.isBotTurn = Boolean(res.data.is_bot_turn);
        state.safePositions = res.data.safe_positions || state.safePositions || DEFAULT_SAFE;
        state.pendingCapture = res.data.pending_capture || null;
        state.analytics = res.data.analytics || null;
        if (res.spectators) updateLudoSpectatorUI(res.spectators);
        renderLiveStats();

        const newEvent = res.event || res.data.last_event || null;
        const newEventId = res.data.event_id || (newEvent ? newEvent.event_id : 0);

        if (isInitial) {
            state.lastEventId = newEventId;
            if (Array.isArray(res.data.reactions)) {
                res.data.reactions.forEach((r) => state.seenReactions.add(r.id));
            }
            hydrateHistoryLog(res.data.history || []);
            ensurePawnElements();
            const pLayer = document.getElementById('pawnsLayer');
            pLayer?.classList.add('no-trans');
            layoutAllPawns();
            requestAnimationFrame(() => requestAnimationFrame(() => pLayer?.classList.remove('no-trans')));
            lastTurnPlayer = state.currentTurn;
            if (state.diceValue > 0) setDiceVisual(state.diceValue, false);
            renderPlayersHUD();
            renderChatMessages(res.data.chat_messages || [], true);
        } else {
            processReactions(res.data.reactions);
            const hasNewEvent = newEvent && newEventId > prevEventId;
            state.lastEventId = Math.max(state.lastEventId, newEventId);

            if (hasNewEvent) {
                animating = true;
                clearPathPreview();
                renderPlayersHUD();
                const logItem = formatEventLog(newEvent);
                if (logItem) addLogEntry(logItem.text, logItem.cls);
                await animateEvent(newEvent, prevSnap);
                animating = false;
            }

            layoutAllPawns();
            renderPlayersHUD();
            renderChatMessages(res.data.chat_messages || [], false);
        }

        if (state.winner !== null && state.winner !== undefined) {
            hideCaptureChoiceModal();
            showWinnerModal();
            return;
        }

        if (state.pendingCapture && isMyTurn()) {
            showCaptureChoiceModal(state.pendingCapture);
            return;
        } else {
            hideCaptureChoiceModal();
        }

        if (state.currentTurn !== lastTurnPlayer) {
            lastTurnPlayer = state.currentTurn;
        }

        scheduleAutoMoveIfApplicable();
        scheduleBotStepIfNeeded();
    }

    function showCaptureChoiceModal(pending) {
        const modal = document.getElementById('captureChoiceModal');
        if (!modal) return;
        const victim = (pending.victims && pending.victims[0]) || {};
        const sub = document.getElementById('captureChoiceSub');
        if (sub) {
            const vName = victim.name || '';
            sub.textContent = LANG === 'ar'
                ? `وصلت إلى خانة ${vName} — هل تريد ابتلاعه وإرجاعه إلى منطقته أم تتركه؟`
                : LANG === 'fr'
                ? `Vous êtes sur la case de ${vName} — le renvoyer à la base ou l'épargner ?`
                : `You landed on ${vName}'s square — send them back to base or spare them?`;
        }
        modal.classList.add('show');
    }

    function hideCaptureChoiceModal() {
        document.getElementById('captureChoiceModal')?.classList.remove('show');
    }

    function resolveCaptureChoice(doCapture) {
        if (busy || animating || !state.pendingCapture) return;
        hideCaptureChoiceModal();
        sendMove('resolve_capture', { do_capture: Boolean(doCapture) });
    }

    function scheduleAutoMoveIfApplicable() {
        clearTimeout(autoMoveTimer);
        if (!autoMoveEnabled || !isMyTurn() || busy || animating || state.diceValue === 0) return;
        if (!state.validMoves || state.validMoves.length === 0) return;

        const curPlayer = getPlayerByIndex(state.currentTurn);
        if (!curPlayer) return;

        const allInBase = state.validMoves.every((idx) => {
            const tk = curPlayer.tokens.find((x) => x.token_index === idx);
            return tk && tk.state === 'InBase';
        });

        if (state.validMoves.length === 1 || allInBase) {
            const chosen = state.validMoves[0];
            autoMoveTimer = setTimeout(() => {
                if (isMyTurn() && !busy && !animating && state.diceValue > 0 && state.validMoves.includes(chosen)) {
                    movePiece(state.currentTurn, chosen);
                }
            }, 340);
        }
    }

    function scheduleBotStepIfNeeded() {
        clearTimeout(botTimer);
        if (!state.isBotTurn || state.winner !== null || busy || animating) return;

        const delay = state.diceValue === 0 ? 520 : 620;
        botTimer = setTimeout(async () => {
            if (!state.isBotTurn || state.winner !== null || busy || animating) return;
            busy = true;
            if (state.diceValue === 0) {
                startDiceSpin();
                await sleep(300);
            }
            try {
                const resp = await fetch(`/games/api/room/${ROOM_ID}/ai-step/`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRFToken': getCookie('csrftoken') || CFG.csrfToken,
                    },
                    body: '{}',
                });
                const res = await resp.json();
                busy = false;
                if (res.status === 'ok') await applyResponse(res, false);
                else await fetchState();
            } catch (_) {
                busy = false;
            }
        }, delay);
    }

    // ---------- Human Actions ----------
    async function sendMove(moveType, data = {}) {
        if (busy || animating) return;
        busy = true;
        clearTimeout(autoMoveTimer);
        renderPlayersHUD();

        if (moveType === 'roll') {
            startDiceSpin();
            await sleep(300);
        }

        try {
            const resp = await fetch(`/games/api/room/${ROOM_ID}/move/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken') || CFG.csrfToken,
                },
                body: JSON.stringify({ move_type: moveType, data }),
            });
            const res = await resp.json();
            busy = false;
            if (res.status !== 'ok') {
                setDiceVisual(state.diceValue || 1, false);
                addLogEntry(res.message || 'Action failed', 'error');
                await fetchState();
                return;
            }
            await applyResponse(res, false);
        } catch (_) {
            busy = false;
            setDiceVisual(state.diceValue || 1, false);
            renderPlayersHUD();
        }
    }

    function rollDice() {
        if (!isMyTurn() || busy || animating || state.diceValue > 0 || state.winner !== null) return;
        sendMove('roll', {});
    }

    function movePiece(playerIndex, tokenIndex) {
        if (!isMyTurn() || busy || animating) return;
        if (playerIndex !== state.currentTurn || !state.validMoves.includes(tokenIndex)) return;
        sendMove('move_piece', { piece_index: tokenIndex });
    }

    async function fetchState(isInitial = false) {
        if (busy || animating) return;
        try {
            const resp = await fetch(`/games/api/room/${ROOM_ID}/state/`);
            const res = await resp.json();
            if (res.status === 'ok') await applyResponse(res, isInitial);
        } catch (_) {}
    }

    async function requestRematch() {
        if (busy) return;
        busy = true;
        try {
            const resp = await fetch(`/games/api/room/${ROOM_ID}/rematch/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken') || CFG.csrfToken,
                },
                body: '{}',
            });
            const res = await resp.json();
            busy = false;
            if (res.status === 'ok') {
                winnerShown = false;
                state.playerMoods = {};
                tempMoods.clear();
                lastHudSig = '';
                document.querySelectorAll('.ludo-pawn.dance').forEach((b) => b.classList.remove('dance'));
                state.lastChatId = 0;
                document.getElementById('winnerModal')?.classList.remove('show');
                const logBox = document.getElementById('gameLog');
                if (logBox) logBox.innerHTML = '';
                const chatBox = document.getElementById('chatMessages');
                if (chatBox) chatBox.innerHTML = '';
                addLogEntry(t('rematchStarted'), 'home');
                state.lastEventId = 0;
                await applyResponse(res, true);
            }
        } catch (_) {
            busy = false;
        }
    }

    async function sendReaction(emoji) {
        try {
            await fetch(`/games/api/room/${ROOM_ID}/react/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken') || CFG.csrfToken,
                },
                body: JSON.stringify({ emoji }),
            });
            fetchState(false);
        } catch (_) {}
    }

    // ---------- Topbar, Social Tabs, Chat Events & Resize ----------
    function syncTopbarButtons() {
        const soundBtn = document.getElementById('soundToggleBtn');
        if (soundBtn) {
            soundBtn.classList.toggle('active', !sfx.muted);
            soundBtn.innerHTML = sfx.muted
                ? '<i class="fas fa-volume-mute"></i>'
                : '<i class="fas fa-volume-up"></i>';
        }
        const autoBtn = document.getElementById('autoMoveBtn');
        if (autoBtn) autoBtn.classList.toggle('active', autoMoveEnabled);
    }

    document.addEventListener('DOMContentLoaded', () => {
        buildBoardSVG();
        buildDiceFaces();
        syncTopbarButtons();

        // 3D tilted table view toggle
        const sceneEl = document.getElementById('boardScene');
        let view3d = localStorage.getItem('coffedz_ludo_3d') !== '0';
        const sync3d = () => {
            sceneEl?.classList.toggle('flat', !view3d);
            document.getElementById('view3dBtn')?.classList.toggle('active', view3d);
        };
        sync3d();
        document.getElementById('view3dBtn')?.addEventListener('click', () => {
            view3d = !view3d;
            localStorage.setItem('coffedz_ludo_3d', view3d ? '1' : '0');
            sync3d();
            const on = LANG === 'ar' ? 'العرض ثلاثي الأبعاد: مفعّل' : LANG === 'fr' ? 'Vue 3D : activée' : '3D table view: ON';
            const off = LANG === 'ar' ? 'العرض ثلاثي الأبعاد: متوقف' : LANG === 'fr' ? 'Vue 3D : désactivée' : '3D table view: OFF';
            showToast(view3d ? on : off);
        });

        initEyeTracking();
        setInterval(() => {
            if (!animating && !document.hidden) refreshMoods();
        }, 1200);

        document.getElementById('rollButton')?.addEventListener('click', rollDice);
        document.getElementById('diceTray')?.addEventListener('click', rollDice);
        document.getElementById('rematchBtn')?.addEventListener('click', requestRematch);
        document.getElementById('captureEatBtn')?.addEventListener('click', () => resolveCaptureChoice(true));
        document.getElementById('captureSpareBtn')?.addEventListener('click', () => resolveCaptureChoice(false));

        document.getElementById('soundToggleBtn')?.addEventListener('click', () => {
            const on = sfx.toggleMute();
            syncTopbarButtons();
            showToast(on ? t('soundOn') : t('soundOff'));
            if (on) sfx.safe();
        });

        document.getElementById('autoMoveBtn')?.addEventListener('click', () => {
            autoMoveEnabled = !autoMoveEnabled;
            localStorage.setItem('coffedz_ludo_automove', autoMoveEnabled ? '1' : '0');
            syncTopbarButtons();
            showToast(autoMoveEnabled ? t('autoMoveOn') : t('autoMoveOff'));
        });

        // Emotes
        document.querySelectorAll('.emote-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (btn.dataset.emoji) sendReaction(btn.dataset.emoji);
            });
        });

        // Quick Stats button in topbar -> opens live analytics tab
        document.getElementById('quickStatsBtn')?.addEventListener('click', () => {
            const statsTab = document.querySelector('.social-tab[data-tab="stats"]');
            if (statsTab) {
                statsTab.click();
                statsTab.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        });

        // Social tabs (Chat vs Stats vs Log)
        document.querySelectorAll('.social-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                const target = tab.dataset.tab;
                state.activeTab = target;
                document.querySelectorAll('.social-tab').forEach((b) => b.classList.toggle('active', b === tab));
                document.querySelectorAll('.social-pane').forEach((p) => p.classList.toggle('active', p.dataset.pane === target));
                if (target === 'chat') {
                    state.unreadChat = 0;
                    updateUnreadBadge();
                    const box = document.getElementById('chatMessages');
                    if (box) box.scrollTop = box.scrollHeight;
                }
            });
        });

        // Chat form & quick funny taunt chips
        document.getElementById('chatForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const input = document.getElementById('chatInput');
            if (input && input.value.trim()) sendChatMessage(input.value);
        });

        document.querySelectorAll('.taunt-chip').forEach((chip) => {
            chip.addEventListener('click', () => {
                const msg = chip.dataset.msg || chip.textContent;
                if (msg) sendChatMessage(msg);
            });
        });

        // Re-align GPU pawn coordinates seamlessly when board resizes
        const snapLayout = () => {
            if (animating) return;
            const layer = document.getElementById('pawnsLayer');
            layer?.classList.add('no-trans');
            layoutAllPawns();
            requestAnimationFrame(() => layer?.classList.remove('no-trans'));
        };
        const stage = document.getElementById('boardStage');
        if (stage && window.ResizeObserver) {
            new ResizeObserver(snapLayout).observe(stage);
        }
        window.addEventListener('resize', snapLayout);

        // Keyboard shortcuts (ignored while typing in chat!)
        document.addEventListener('keydown', (e) => {
            if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
            if (e.code === 'Space') {
                if (isMyTurn() && state.diceValue === 0 && !busy && !animating) {
                    e.preventDefault();
                    rollDice();
                }
            } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
                const idx = Number(e.code.replace('Digit', '')) - 1;
                if (isMyTurn() && state.diceValue > 0 && state.validMoves.includes(idx)) {
                    e.preventDefault();
                    movePiece(state.currentTurn, idx);
                }
            }
        });

        // Initial load + Real-Time WebSocket Sync (with Automatic HTTP Fallback)
        fetchState(true);
        let ludoWs = null;
        let ludoWsConnected = false;
        let ludoReconnectMs = 1500;
        function connectLudoWS() {
            if (!('WebSocket' in window)) return;
            try {
                const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
                ludoWs = new WebSocket(`${proto}://${window.location.host}/ws/ludo/${ROOM_ID}/`);
                ludoWs.onopen = () => {
                    ludoWsConnected = true;
                    ludoReconnectMs = 1500;
                };
                ludoWs.onmessage = (ev) => {
                    try {
                        const msg = JSON.parse(ev.data);
                        if (msg.type === 'connected' && msg.spectators) {
                            updateLudoSpectatorUI(msg.spectators);
                        } else if (msg.type === 'spectator_update' && msg.spectators) {
                            updateLudoSpectatorUI(msg.spectators, msg.joined_username);
                        } else if (msg.type === 'spectator_cheer') {
                            showToast(`${msg.emoji || '🔥'} ${msg.username}`);
                        } else if (msg.type === 'ludo_update' && !busy && !animating) {
                            fetchState(false);
                        }
                    } catch (_) {}
                };
                ludoWs.onclose = () => {
                    ludoWsConnected = false;
                    setTimeout(() => {
                        ludoReconnectMs = Math.min(12000, ludoReconnectMs * 1.5);
                        if (!document.hidden && state.winner === null) connectLudoWS();
                    }, ludoReconnectMs);
                };
                ludoWs.onerror = () => { ludoWsConnected = false; };
            } catch (_) { ludoWsConnected = false; }
        }
        connectLudoWS();

        // Spectator live cheer buttons
        document.querySelectorAll('.ludo-cheer-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (ludoWsConnected && ludoWs && ludoWs.readyState === WebSocket.OPEN) {
                    ludoWs.send(JSON.stringify({ type: 'cheer', emoji: btn.dataset.cheer || '🔥' }));
                }
            });
        });

        setInterval(() => {
            if (!document.hidden && !ludoWsConnected && !state.isBotTurn && (state.mode === 'online' || CFG.isSpectator) && state.winner === null) {
                fetchState(false);
            }
        }, 2200);
    });
})();
