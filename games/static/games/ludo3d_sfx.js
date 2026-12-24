/* ==========================================================================
   CoffeDZ LUDO 3D — Independent Pro Audio & Cartoon Foley Engine (Web Audio)
   100% offline, zero external files, master compressor + mute support.
   ========================================================================== */

export class Ludo3DAudioEngine {
    constructor() {
        this.ctx = null;
        this.master = null;
        this.muted = false;
        this._noiseBuf = null;
    }

    _ensureCtx() {
        if (this.muted) return null;
        try {
            if (!this.ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                this.ctx = new AC();
                const comp = this.ctx.createDynamicsCompressor();
                comp.threshold.setValueAtTime(-14, this.ctx.currentTime);
                comp.knee.setValueAtTime(18, this.ctx.currentTime);
                comp.ratio.setValueAtTime(6, this.ctx.currentTime);
                this.master = this.ctx.createGain();
                this.master.gain.setValueAtTime(0.85, this.ctx.currentTime);
                this.master.connect(comp);
                comp.connect(this.ctx.destination);
            }
            if (this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        } catch (_) {
            return null;
        }
    }

    _getNoiseBuffer(ctx) {
        if (this._noiseBuf && this._noiseBuf.sampleRate === ctx.sampleRate) return this._noiseBuf;
        const len = Math.floor(ctx.sampleRate * 1.2);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this._noiseBuf = buf;
        return buf;
    }

    _tone(type, fStart, fEnd, dur, gainPeak, delay = 0) {
        const ctx = this._ensureCtx();
        if (!ctx) return;
        const now = ctx.currentTime + delay;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(Math.max(20, fStart), now);
        if (fEnd !== fStart) {
            o.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), now + dur);
        }
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.015, dur * 0.25));
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        o.connect(g);
        g.connect(this.master);
        o.start(now);
        o.stop(now + dur + 0.02);
    }

    _noise(dur, gainPeak, filterType, freqStart, freqEnd, delay = 0, q = 1.4) {
        const ctx = this._ensureCtx();
        if (!ctx) return;
        const now = ctx.currentTime + delay;
        const src = ctx.createBufferSource();
        src.buffer = this._getNoiseBuffer(ctx);
        const flt = ctx.createBiquadFilter();
        flt.type = filterType;
        flt.Q.setValueAtTime(q, now);
        flt.frequency.setValueAtTime(freqStart, now);
        if (freqEnd !== freqStart) {
            flt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
        }
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.015, dur * 0.2));
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(flt);
        flt.connect(g);
        g.connect(this.master);
        src.start(now);
        src.stop(now + dur + 0.02);
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.master && this.ctx) {
            this.master.gain.setValueAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime);
        }
        return this.muted;
    }

    playUiClick() {
        this._tone('sine', 640, 880, 0.055, 0.08);
    }

    // --- Dice Foley Suite ---
    playDiceWindup() {
        this._tone('triangle', 150, 560, 0.15, 0.14);
        this._noise(0.09, 0.08, 'bandpass', 1800, 3200, 0.02, 2.2);
    }

    playDiceBounce(strength = 1.0) {
        const s = Math.max(0.25, Math.min(1.2, strength));
        this._tone('triangle', 260 + s * 190, 95, 0.085, 0.19 * s);
        this._noise(0.045, 0.14 * s, 'bandpass', 2400, 1100, 0, 1.8);
    }

    playDiceOutcome(val) {
        if (val === 6) {
            // Triumphant Royal 6 Fanfare + Shimmer!
            [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
                this._tone('triangle', f, f * 1.01, 0.24, 0.15, i * 0.06);
                this._tone('sine', f * 2, f * 2, 0.16, 0.05, i * 0.06 + 0.02);
            });
        } else if (val === 1) {
            // Classic Comedic Sad Trombone ("Wah-Wah-Waaah")!
            this._tone('sawtooth', 311, 293, 0.18, 0.075, 0);
            this._tone('sawtooth', 293, 277, 0.18, 0.075, 0.19);
            this._tone('sawtooth', 261, 215, 0.36, 0.08, 0.38);
        } else {
            const notes = { 2: 440, 3: 494, 4: 554, 5: 622 };
            const base = notes[val] || 480;
            this._tone('sine', base, base * 1.25, 0.11, 0.12);
        }
    }

    // --- Distinct Character Hop Foley & Boing ---
    playHop(archetype = 0, stepIdx = 0) {
        const pitch = 1 + (stepIdx % 5) * 0.06;
        if (archetype === 0) {
            // Sleepy chubby soft plop
            this._tone('sine', 190 * pitch, 290 * pitch, 0.09, 0.15);
        } else if (archetype === 1) {
            // Phone addict crisp digital blipp
            this._tone('triangle', 480 * pitch, 720 * pitch, 0.065, 0.11);
        } else if (archetype === 2) {
            // Cool boss crisp tap-pop
            this._tone('triangle', 320 * pitch, 460 * pitch, 0.07, 0.13);
            this._noise(0.03, 0.06, 'highpass', 2200, 2200);
        } else {
            // Gym bro energetic spring-pop
            this._tone('sine', 260 * pitch, 540 * pitch, 0.095, 0.14);
        }
    }

    playBoing(pitchMul = 1) {
        const ctx = this._ensureCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(190 * pitchMul, now);
        o.frequency.exponentialRampToValueAtTime(590 * pitchMul, now + 0.11);
        o.frequency.exponentialRampToValueAtTime(310 * pitchMul, now + 0.22);
        o.frequency.exponentialRampToValueAtTime(520 * pitchMul, now + 0.31);
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
        o.connect(g);
        g.connect(this.master);
        o.start(now);
        o.stop(now + 0.36);
    }

    // --- Boyka Martial Arts Cinematic Foley Suite ---
    playMartialWhoosh() {
        this._noise(0.32, 0.22, 'bandpass', 450, 2600, 0, 2.4);
        this._tone('sine', 240, 110, 0.22, 0.09, 0.04);
    }

    playBoykaImpact() {
        // 1. Sub-bass movie boom!
        this._tone('sine', 130, 38, 0.38, 0.36, 0);
        // 2. Heavy leather/bone punch crack!
        this._noise(0.16, 0.34, 'bandpass', 1900, 420, 0, 1.1);
        // 3. Comedic cartoon slap + retro snake-gulp accent!
        [185, 540, 145, 700].forEach((f, i) => {
            this._tone(i % 2 === 0 ? 'square' : 'sawtooth', f, f * 0.45, 0.06, 0.10, i * 0.045);
        });
    }

    playLaunchWhistle() {
        this._tone('sine', 1320, 195, 1.35, 0.12, 0.12);
    }

    playCrashThud() {
        this._tone('sine', 115, 36, 0.28, 0.30);
        this._noise(0.18, 0.22, 'lowpass', 720, 180);
        // Funny tiny dizzy birdie chirps!
        this._tone('sine', 1480, 1980, 0.08, 0.06, 0.22);
        this._tone('sine', 1680, 1320, 0.09, 0.06, 0.34);
    }

    playCartoonLaugh() {
        [0, 0.15, 0.30, 0.45, 0.62, 0.78].forEach((d, i) => {
            const f = i % 2 === 0 ? 520 : 650;
            this._tone('triangle', f, f * 0.72, 0.11, 0.13, d);
        });
    }

    playDustBrush() {
        [0, 0.18, 0.36, 0.54].forEach((d) => {
            this._noise(0.11, 0.14, 'highpass', 2600, 4800, d, 1.0);
        });
    }

    playRevengeSting() {
        // Dramatic boss revenge chord with ominous bass swell!
        this._tone('sawtooth', 110, 108, 0.78, 0.11, 0);
        [146.8, 174.6, 220, 277.2].forEach((f, idx) => {
            this._tone('sawtooth', f, f * 0.99, 0.68, 0.065, idx * 0.05);
        });
    }

    // --- Goal & Victory Suite ---
    playGoalFinish() {
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
            this._tone('sine', f, f, 0.28, 0.12, i * 0.055);
        });
    }

    playVictoryFanfare() {
        const melody = [
            [523.25, 0.00, 0.18],
            [659.25, 0.14, 0.18],
            [783.99, 0.28, 0.18],
            [1046.5, 0.44, 0.48],
            [783.99, 0.68, 0.16],
            [1046.5, 0.86, 0.65],
        ];
        melody.forEach(([f, d, dur]) => {
            this._tone('triangle', f, f, dur, 0.18, d);
            this._tone('sine', f * 0.5, f * 0.5, dur, 0.10, d);
        });
    }
}
