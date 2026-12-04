// نظام الصوت: حزمة صوتيات OGG مضغوطة حقيقية + أصوات مولدة برمجياً
const Sound = {
  ac: null, master: null, on: true, volume: 0.7, noiseBuf: null, last: {}, amb: 0,
  ogg: {}, natureAudio: null, inCombat: false, combatTimer: 0,
  initOgg() {
    if (this.natureAudio) return;
    const src = name => (typeof AUDIO_DATA !== 'undefined' && AUDIO_DATA[name]) ? AUDIO_DATA[name] : 'audio/' + name + '.ogg';
    this.natureAudio = new Audio(src('nature'));
    this.natureAudio.loop = true;
    this.natureAudio.volume = this.on ? this.volume * 0.45 : 0;
    for (const k of ['battle', 'hit', 'victory']) {
      this.ogg[k] = new Audio(src(k));
    }
  },
  unlock() {
    this.initOgg();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      if (!this.ac) {
        this.ac = new AC();
        this.master = this.ac.createGain();
        this.master.gain.value = this.on ? this.volume : 0;
        this.master.connect(this.ac.destination);
        const n = this.ac.sampleRate * 0.5;
        this.noiseBuf = this.ac.createBuffer(1, n, this.ac.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ac.state === 'suspended') this.ac.resume();
    }
    this.syncNature();
  },
  syncNature() {
    if (!this.natureAudio) return;
    const playing = typeof UI !== 'undefined' && UI.screen === 'play' && this.on && !this.inCombat;
    this.natureAudio.volume = this.on ? this.volume * 0.42 : 0;
    if (playing) {
      if (this.natureAudio.paused) this.natureAudio.play().catch(() => {});
    } else {
      if (!this.natureAudio.paused) this.natureAudio.pause();
    }
  },
  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master && this.ac) this.master.gain.setTargetAtTime(this.on ? this.volume : 0, this.ac.currentTime, 0.02);
    this.syncNature();
  },
  setEnabled(on) {
    this.on = !!on;
    if (this.master && this.ac) this.master.gain.setTargetAtTime(this.on ? this.volume : 0, this.ac.currentTime, 0.02);
    this.syncNature();
  },
  playOgg(name, vol) {
    if (!this.on || !this.ogg[name]) return;
    try {
      const a = this.ogg[name].cloneNode();
      a.volume = Math.max(0, Math.min(1, this.volume * (vol || 0.8)));
      a.play().catch(() => {});
    } catch (e) {}
  },
  triggerCombat() {
    const was = this.inCombat;
    this.inCombat = true;
    this.combatTimer = 7;
    if (!was) {
      this.playOgg('battle', 0.75);
      this.syncNature();
    }
  },
  tone(f1, f2, dur, vol, type, delay) {
    if (!this.ac || this.ac.state !== 'running') return;
    const a = this.ac, t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master || a.destination); o.start(t); o.stop(t + dur);
  },
  noise(freq, dur, vol) {
    if (!this.ac || this.ac.state !== 'running') return;
    const a = this.ac, t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = this.noiseBuf; f.type = 'bandpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.master || a.destination); s.start(t); s.stop(t + dur);
  },
  play(name, at) {
    if (!this.on) return;
    let v = 1;
    if (at) v = 1 - Math.hypot(at.x - Player.x, at.y - Player.y) / 600;
    if (v <= 0.05) return;
    const now = performance.now() / 1000;
    if (name !== 'ui' && now - (this.last[name] || 0) < 0.065) return;
    this.last[name] = now;
    if (name === 'hit') { this.playOgg('hit', 0.65 * v); return; }
    if (name === 'victory') { this.playOgg('victory', 0.85); return; }
    if (name === 'battle') { this.playOgg('battle', 0.75); return; }
    if (!this.ac || this.ac.state !== 'running') return;
    if (name === 'swing') this.noise(950, 0.12, 0.12 * v);
    if (name === 'arrow') { this.noise(2400, 0.09, 0.1 * v); this.tone(520, 260, 0.06, 0.05 * v, 'triangle'); }
    if (name === 'chop') this.tone(220, 80, 0.1, 0.18 * v, 'triangle');
    if (name === 'build') { this.tone(300, 320, 0.07, 0.14, 'square'); this.tone(460, 480, 0.09, 0.14, 'square', 0.08); }
    if (name === 'die') this.tone(280, 55, 0.42, 0.16 * v, 'sawtooth');
    if (name === 'bird') { this.tone(2200, 3200, 0.1, 0.035, 'sine'); this.tone(2600, 1900, 0.12, 0.035, 'sine', 0.14); }
    if (name === 'cricket') for (let i = 0; i < 3; i++) this.tone(4200, 4100, 0.04, 0.02, 'sine', i * 0.08);
    if (name === 'heal') { this.tone(523, 659, 0.1, 0.12, 'sine'); this.tone(659, 784, 0.14, 0.12, 'sine', 0.09); }
    if (name === 'ui') this.tone(680, 820, 0.045, 0.07, 'sine');
    if (name === 'error') this.tone(180, 120, 0.14, 0.12, 'sawtooth');
    if (name === 'stun') { this.noise(200, 0.25, 0.35 * v); this.tone(120, 45, 0.25, 0.2 * v, 'sawtooth'); }
  },
  update(dt, night) {
    if (this.inCombat) {
      this.combatTimer -= dt;
      if (this.combatTimer <= 0) { this.inCombat = false; this.syncNature(); }
    } else {
      this.syncNature();
    }
    this.amb -= dt;
    if (this.amb <= 0) {
      this.amb = 3 + Math.random() * 4;
      if (night > 0.5) this.play('cricket');
    }
  }
};
addEventListener('pointerdown', () => Sound.unlock(), true);
addEventListener('keydown', () => Sound.unlock(), true);
