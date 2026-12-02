class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicGain = null;
    this.droneNodes = [];
    this.currentBiome = null;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      // Master compressor keeps dense boss fights crisp without clipping
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, this.ctx.currentTime);
      comp.knee.setValueAtTime(18, this.ctx.currentTime);
      comp.ratio.setValueAtTime(6, this.ctx.currentTime);
      comp.attack.setValueAtTime(0.004, this.ctx.currentTime);
      comp.release.setValueAtTime(0.14, this.ctx.currentTime);

      const masterGain = this.ctx.createGain();
      masterGain.gain.setValueAtTime(0.9, this.ctx.currentTime);
      comp.connect(masterGain);
      masterGain.connect(this.ctx.destination);
      this.master = comp;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopAmbient();
    } else if (this.currentBiome) {
      this.startAmbient(this.currentBiome);
    }
    return this.muted;
  }

  playTone({
    freq = 220,
    endFreq = null,
    type = 'triangle',
    duration = 0.14,
    gain = 0.14,
    delay = 0,
    attack = 0.008,
    detune = 0,
    filterFreq = null,
    filterType = 'lowpass',
  }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (detune) osc.detune.setValueAtTime(detune, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    if (filterFreq) {
      const f = ctx.createBiquadFilter();
      f.type = filterType;
      f.frequency.setValueAtTime(filterFreq, now);
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }

    g.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  playNoise({
    duration = 0.12,
    gain = 0.12,
    filterFreq = 1200,
    endFilterFreq = null,
    filterType = 'bandpass',
    q = 1.4,
    delay = 0,
  }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 0.7);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(filterFreq, now);
    if (endFilterFreq !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFilterFreq), now + duration);
    }

    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
  }

  // Steel blade slash with subtle singing metal shimmer
  playSlash(heavy = false) {
    this.playNoise({
      duration: heavy ? 0.22 : 0.14,
      gain: heavy ? 0.22 : 0.14,
      filterFreq: heavy ? 1100 : 2400,
      endFilterFreq: heavy ? 280 : 620,
      q: 1.8,
    });
    this.playTone({
      freq: heavy ? 210 : 380,
      endFreq: heavy ? 68 : 140,
      type: 'sawtooth',
      duration: heavy ? 0.18 : 0.11,
      gain: 0.08,
      filterFreq: 1400,
    });
    // Metallic blade ring harmonic
    this.playTone({
      freq: heavy ? 1180 : 1840,
      endFreq: heavy ? 980 : 1520,
      type: 'sine',
      duration: heavy ? 0.24 : 0.14,
      gain: 0.045,
    });
  }

  // Heavy Dwarven Battle-Axe cleave
  playAxe() {
    this.playNoise({ duration: 0.24, gain: 0.24, filterFreq: 680, endFilterFreq: 160, filterType: 'lowpass' });
    this.playTone({ freq: 145, endFreq: 42, type: 'sawtooth', duration: 0.22, gain: 0.14, filterFreq: 620 });
    this.playTone({ freq: 860, endFreq: 520, type: 'triangle', duration: 0.16, gain: 0.05 });
  }

  // Taut Elven bowstring release + arrow whistle
  playBow() {
    // Twang body
    this.playTone({ freq: 240, endFreq: 115, type: 'triangle', duration: 0.12, gain: 0.14 });
    this.playTone({ freq: 485, endFreq: 210, type: 'sine', duration: 0.08, gain: 0.09 });
    // High-pitched arrow zip
    this.playNoise({ duration: 0.11, gain: 0.11, filterFreq: 3800, endFilterFreq: 1600, q: 3.2, delay: 0.01 });
  }

  // Arcane Wand / Staff / Starlight cast
  playMagic(starlight = false) {
    const base = starlight ? 660 : 420;
    this.playTone({ freq: base, endFreq: base * 1.85, type: 'sine', duration: 0.22, gain: 0.11 });
    this.playTone({ freq: base * 1.5, endFreq: base * 2.25, type: 'triangle', duration: 0.2, gain: 0.07, delay: 0.025 });
    this.playNoise({ duration: 0.16, gain: 0.07, filterFreq: starlight ? 4200 : 2200, q: 2.5 });
  }

  // Shield clang + metallic bash
  playShieldBash() {
    this.playTone({ freq: 410, endFreq: 380, type: 'square', duration: 0.22, gain: 0.08, filterFreq: 1600 });
    this.playTone({ freq: 622, endFreq: 590, type: 'triangle', duration: 0.28, gain: 0.09 });
    this.playNoise({ duration: 0.14, gain: 0.2, filterFreq: 900, filterType: 'lowpass' });
  }

  // Punchy Hades-style hit impact & crit chime
  playHit(crit = false) {
    this.playNoise({
      duration: crit ? 0.15 : 0.08,
      gain: crit ? 0.24 : 0.14,
      filterFreq: crit ? 2400 : 1200,
      endFilterFreq: 320,
    });
    this.playTone({
      freq: crit ? 290 : 165,
      endFreq: 48,
      type: 'triangle',
      duration: crit ? 0.16 : 0.09,
      gain: crit ? 0.18 : 0.12,
    });
    if (crit) {
      // Crisp crystalline crit accent
      this.playTone({ freq: 987.77, endFreq: 1480, type: 'sine', duration: 0.18, gain: 0.1 });
      this.playTone({ freq: 1480, endFreq: 1975, type: 'triangle', duration: 0.16, gain: 0.06, delay: 0.03 });
    }
  }

  playDash() {
    this.playNoise({ duration: 0.15, gain: 0.13, filterFreq: 2400, endFilterFreq: 700, filterType: 'bandpass', q: 1.2 });
    this.playTone({ freq: 310, endFreq: 130, type: 'sine', duration: 0.11, gain: 0.07 });
  }

  playPlayerHurt() {
    this.playTone({ freq: 160, endFreq: 48, type: 'sawtooth', duration: 0.24, gain: 0.18, filterFreq: 700 });
    this.playNoise({ duration: 0.16, gain: 0.18, filterFreq: 520, filterType: 'lowpass' });
  }

  // Bone-chilling Nazgûl shriek (layered dissonant wails + sub rumble)
  playBossScreech() {
    this.playTone({ freq: 740, endFreq: 1760, type: 'sawtooth', duration: 0.36, gain: 0.09, filterFreq: 2600 });
    this.playTone({ freq: 785, endFreq: 1640, type: 'sawtooth', duration: 0.44, gain: 0.08, detune: 18, filterFreq: 2400, delay: 0.04 });
    this.playTone({ freq: 520, endFreq: 210, type: 'sawtooth', duration: 0.62, gain: 0.09, filterFreq: 1600, delay: 0.16 });
    this.playNoise({ duration: 0.55, gain: 0.14, filterFreq: 2400, endFilterFreq: 900, q: 2.2 });
    this.playTone({ freq: 88, endFreq: 38, type: 'sine', duration: 0.5, gain: 0.18 });
  }

  // Eerie Nazgûl Shadow Shift / Illusion split whisper
  playShadowShift() {
    this.playNoise({ duration: 0.38, gain: 0.16, filterFreq: 3200, endFilterFreq: 420, filterType: 'bandpass', q: 2.6 });
    this.playTone({ freq: 440, endFreq: 196, type: 'sine', duration: 0.35, gain: 0.1 });
    this.playTone({ freq: 466, endFreq: 207, type: 'triangle', duration: 0.35, gain: 0.08, delay: 0.05 });
  }

  // Colossal Boss Slam / Sauron Mace / Gimli Seismic Slam
  playBossSlam() {
    this.playTone({ freq: 118, endFreq: 28, type: 'sine', duration: 0.48, gain: 0.28 });
    this.playTone({ freq: 165, endFreq: 45, type: 'sawtooth', duration: 0.32, gain: 0.12, filterFreq: 420 });
    this.playNoise({ duration: 0.38, gain: 0.24, filterFreq: 440, endFilterFreq: 90, filterType: 'lowpass' });
  }

  // Harmonic Elven Harp / Valar Boon arpeggio
  playBoon() {
    const notes = [392, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, type: 'sine', duration: 0.42, gain: 0.085, delay: idx * 0.065 });
      this.playTone({ freq: n * 2, type: 'triangle', duration: 0.25, gain: 0.025, delay: idx * 0.065 });
    });
  }

  // Deep Whispering One Ring Wraith-World transition
  playOneRing(active = true) {
    if (active) {
      this.playTone({ freq: 82.41, endFreq: 55, type: 'sine', duration: 0.85, gain: 0.22 });
      this.playTone({ freq: 622.25, endFreq: 415.3, type: 'sine', duration: 0.7, gain: 0.08 });
      this.playTone({ freq: 659.25, endFreq: 440, type: 'triangle', duration: 0.7, gain: 0.06, delay: 0.04 });
      this.playNoise({ duration: 0.65, gain: 0.14, filterFreq: 1400, endFilterFreq: 380, q: 3.0 });
    } else {
      this.playTone({ freq: 220, endFreq: 440, type: 'sine', duration: 0.3, gain: 0.11 });
      this.playNoise({ duration: 0.22, gain: 0.08, filterFreq: 1800 });
    }
  }

  playRoomClear() {
    // Crisp, uplifting Elven chime signaling chamber cleared!
    const notes = [329.63, 440, 554.37, 659.25];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, type: 'triangle', duration: 0.45, gain: 0.085, delay: idx * 0.075, filterFreq: 2800 });
      this.playTone({ freq: n * 2, type: 'sine', duration: 0.3, gain: 0.025, delay: idx * 0.075 });
    });
  }

  playBossAchievement() {
    // Joyful, triumphant Fellowship-style fanfare (soaring major brass + golden harp shimmer!)
    const melody = [
      { f: 293.66, d: 0.0, dur: 0.32 },
      { f: 369.99, d: 0.14, dur: 0.32 },
      { f: 440.0, d: 0.28, dur: 0.36 },
      { f: 587.33, d: 0.44, dur: 0.55 },
      { f: 554.37, d: 0.68, dur: 0.24 },
      { f: 587.33, d: 0.84, dur: 0.38 },
      { f: 739.99, d: 1.05, dur: 0.72 },
      { f: 880.0, d: 1.3, dur: 1.1 },
    ];
    for (const m of melody) {
      this.playTone({ freq: m.f, type: 'triangle', duration: m.dur, gain: 0.11, delay: m.d, filterFreq: 2600 });
      this.playTone({ freq: m.f * 0.5, type: 'sawtooth', duration: m.dur, gain: 0.045, delay: m.d, filterFreq: 950 });
      this.playTone({ freq: m.f * 2, type: 'sine', duration: m.dur * 0.7, gain: 0.03, delay: m.d + 0.03 });
    }
    // Warm final resonant golden chord shimmer
    [293.66, 440, 587.33, 739.99, 1174.66].forEach((freq, idx) => {
      this.playTone({ freq, type: 'sine', duration: 1.25, gain: 0.055, delay: 1.35 + idx * 0.04 });
    });
  }

  playVictory() {
    const notes = [293.66, 369.99, 440, 587.33, 739.99, 880];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, type: 'triangle', duration: 0.65, gain: 0.1, delay: idx * 0.1, filterFreq: 2400 });
      this.playTone({ freq: n * 0.5, type: 'sine', duration: 0.65, gain: 0.07, delay: idx * 0.1 });
    });
  }

  // Resonant brass Horn of Gondor (detuned sawtooth fifths)
  playHorn() {
    this.playTone({ freq: 196, endFreq: 198, type: 'sawtooth', duration: 0.85, gain: 0.12, attack: 0.06, filterFreq: 1100 });
    this.playTone({ freq: 196, endFreq: 197, type: 'sawtooth', duration: 0.85, gain: 0.08, attack: 0.07, detune: 12, filterFreq: 1100 });
    this.playTone({ freq: 293.66, endFreq: 296, type: 'sawtooth', duration: 0.8, gain: 0.09, attack: 0.08, delay: 0.04, filterFreq: 1350 });
  }

  startAmbient(biomeId) {
    this.currentBiome = biomeId;
    this.stopAmbient();
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const rootMap = {
      hub: [146.83, 220, 293.66],
      amon_hen: [130.81, 196, 155.56],
      weathertop: [110, 164.81, 130.81],
      isengard: [98, 146.83, 116.54],
      mordor: [73.42, 110, 77.78],
    };
    const freqs = rootMap[biomeId] || rootMap.hub;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.028, ctx.currentTime + 1.2);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, ctx.currentTime);
    filter.connect(master);
    master.connect(this.master);

    const nodes = [];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      const g = ctx.createGain();
      g.gain.setValueAtTime(idx === 0 ? 0.58 : 0.24, ctx.currentTime);
      osc.connect(g);
      g.connect(filter);
      osc.start();
      nodes.push(osc);
    });

    this.musicGain = master;
    this.droneNodes = nodes;
  }

  stopAmbient() {
    if (this.musicGain && this.ctx) {
      try {
        this.musicGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.2);
      } catch {}
    }
    this.droneNodes.forEach((n) => {
      try {
        n.stop();
        n.disconnect();
      } catch {}
    });
    this.droneNodes = [];
    this.musicGain = null;
  }
}

export const sound = new SoundEngine();
