/**
 * CoffeDZ Dominoes 3D Café — Enhanced Studio & Comedic Web Audio SFX Engine
 */
export class DominoSFX {
    constructor() {
        this.ctx = null;
        this.muted = false;
    }

    _ensure() {
        if (this.muted) return null;
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            this.ctx = new AC();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }

    setMuted(m) {
        this.muted = Boolean(m);
        return this.muted;
    }

    playSlam(isDouble = false, isHeavy = false) {
        const ctx = this._ensure();
        if (!ctx) return;
        const now = ctx.currentTime;

        // 1. Crisp ivory-on-walnut transient click
        const dur = isDouble ? 0.095 : 0.065;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * (isDouble ? 0.014 : 0.008)));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(isDouble ? 2100 : 1650, now);
        filter.Q.setValueAtTime(2.2, now);

        const gNoise = ctx.createGain();
        gNoise.gain.setValueAtTime(isDouble || isHeavy ? 0.65 : 0.44, now);
        gNoise.gain.exponentialRampToValueAtTime(0.001, now + dur);

        noise.connect(filter);
        filter.connect(gNoise);
        gNoise.connect(ctx.destination);
        noise.start(now);

        // 2. Deep wooden café table resonance thud
        const osc = ctx.createOscillator();
        const gOsc = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isDouble ? 230 : 180, now);
        osc.frequency.exponentialRampToValueAtTime(62, now + (isDouble ? 0.14 : 0.09));
        gOsc.gain.setValueAtTime(isDouble ? 0.42 : 0.28, now);
        gOsc.gain.exponentialRampToValueAtTime(0.001, now + (isDouble ? 0.15 : 0.1));
        osc.connect(gOsc);
        gOsc.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.16);

        // 3. Double-tile celebratory harmonic ping
        if (isDouble) {
            const ping = ctx.createOscillator();
            const gPing = ctx.createGain();
            ping.type = 'sine';
            ping.frequency.setValueAtTime(880, now + 0.02);
            ping.frequency.exponentialRampToValueAtTime(1320, now + 0.14);
            gPing.gain.setValueAtTime(0.09, now + 0.02);
            gPing.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
            ping.connect(gPing);
            gPing.connect(ctx.destination);
            ping.start(now + 0.02);
            ping.stop(now + 0.2);
        }
    }

    playKnock() {
        const ctx = this._ensure();
        if (!ctx) return;
        // Double wood knock + comedic descending "boing"
        [0, 0.15].forEach((offset) => {
            const t = ctx.currentTime + offset;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(240, t);
            osc.frequency.exponentialRampToValueAtTime(98, t + 0.07);
            g.gain.setValueAtTime(0.24, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + 0.09);
        });

        const t2 = ctx.currentTime + 0.28;
        const wah = ctx.createOscillator();
        const gWah = ctx.createGain();
        wah.type = 'triangle';
        wah.frequency.setValueAtTime(340, t2);
        wah.frequency.exponentialRampToValueAtTime(180, t2 + 0.22);
        gWah.gain.setValueAtTime(0.11, t2);
        gWah.gain.exponentialRampToValueAtTime(0.001, t2 + 0.24);
        wah.connect(gWah);
        gWah.connect(ctx.destination);
        wah.start(t2);
        wah.stop(t2 + 0.25);
    }

    playDraw() {
        const ctx = this._ensure();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(690, now + 0.08);
        g.gain.setValueAtTime(0.09, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
    }

    playBoing() {
        const ctx = this._ensure();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(590, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(310, now + 0.26);
        g.gain.setValueAtTime(0.14, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.29);
    }

    playCupClink() {
        const ctx = this._ensure();
        if (!ctx) return;
        const now = ctx.currentTime;
        [1840, 2760].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.03);
            g.gain.setValueAtTime(0.08, now + idx * 0.03);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.25 + idx * 0.05);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(now + idx * 0.03);
            osc.stop(now + 0.32);
        });
    }

    playMeow() {
        const ctx = this._ensure();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(860, now + 0.14);
        osc.frequency.exponentialRampToValueAtTime(480, now + 0.38);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.14, now + 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.44);
    }

    playVictory() {
        const ctx = this._ensure();
        if (!ctx) return;
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((f, i) => {
            const t = ctx.currentTime + i * 0.095;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, t);
            g.gain.setValueAtTime(0.16, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + 0.44);
        });
    }

    playTurnCue(isHuman = false) {
        const ctx = this._ensure();
        if (!ctx) return;
        const notes = isHuman ? [587.33, 880] : [440];
        notes.forEach((f, i) => {
            const t = ctx.currentTime + i * 0.065;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, t);
            g.gain.setValueAtTime(isHuman ? 0.09 : 0.045, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + 0.18);
        });
    }

    playSuspense() {
        const ctx = this._ensure();
        if (!ctx) return;
        [110, 124, 146, 174].forEach((f, i) => {
            const t = ctx.currentTime + i * 0.18;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, t);
            g.gain.setValueAtTime(0.09, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + 0.22);
        });
    }
}
