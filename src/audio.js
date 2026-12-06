// Música de fondo y efectos de sonido. No usan archivos: se generan en el momento con Web Audio.
// Es una pieza tranquila y cálida, en tono mayor y sin percusión: acordes largos que se
// funden unos con otros, un bajo suave y alguna nota suelta de vez en cuando, nunca a ritmo fijo.

const PREF_KEY = 'escape-del-lab-musica';
const SFX_PREF_KEY = 'escape-del-lab-efectos';
const VOLUME = 0.55;
const BEAT = 0.8; // segundos por pulso; no se marca, solo sirve para colocar las notas
const EIGHTH = BEAT / 2;
const BAR = BEAT * 4;

// Notas en semitonos desde el do grave (130,8 Hz). Cada acorde dura dos compases.
// Todos son mayores y abiertos, para que suene claro sin ponerse triste.
const CHORDS = [
  { bass: -12, pad: [7, 12, 16, 23], notes: [19, 24, 26, 28, 31] }, // do mayor con séptima mayor
  { bass: -7, pad: [9, 12, 16, 21], notes: [21, 24, 28, 31, 33] }, // fa mayor con séptima mayor
  { bass: -12, pad: [7, 14, 16, 21], notes: [19, 26, 28, 31, 33] }, // do con sexta y novena
  { bass: -5, pad: [7, 11, 14, 21], notes: [19, 23, 26, 28, 31] }, // sol con novena
];
const hz = (semitones) => 130.81 * 2 ** (semitones / 12);

export class Music {
  constructor() {
    this.ctx = null;
    this.started = false;
    this.enabled = true;
    this.sfxEnabled = true;
    try {
      this.enabled = localStorage.getItem(PREF_KEY) !== 'off';
      this.sfxEnabled = localStorage.getItem(SFX_PREF_KEY) !== 'off';
    } catch { /* sin almacenamiento: todo activado */ }
    this.chordIndex = 0;
    this.nextChordAt = 0;
  }

  /** Arranca la música. Hay que llamarlo desde un clic o toque: los navegadores lo exigen. */
  start() {
    if (this.started) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return; // navegador sin sonido: el juego sigue igual
    this.started = true;
    const ctx = new AudioContext();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 3400;
    // El compresor evita que se sature cuando coinciden varias notas
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 6;
    this.master.connect(tone).connect(limiter).connect(ctx.destination);
    // Los efectos van por su propia vía: cada uno tiene su botón
    this.sfx = ctx.createGain();
    this.sfx.gain.value = 0.8;
    this.sfx.connect(limiter);
    this.sustained = []; // sonidos largos que se cortan si se cierra el experimento

    // Ruido, para los efectos de sonido
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    // Eco corto, al ritmo de la música
    const delay = ctx.createDelay(1);
    delay.delayTime.value = EIGHTH * 1.5;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.38;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 1800;
    delay.connect(damp).connect(feedback).connect(delay);
    this.echo = ctx.createGain();
    this.echo.gain.value = 0.45;
    this.echo.connect(delay);
    delay.connect(this.master);

    this.nextChordAt = ctx.currentTime + 0.3;
    this.timer = setInterval(() => this.schedule(), 400);
    this.schedule();
    this.applyVolume(1.5);

    // Si el navegador dejó el sonido en pausa, se reanuda con el primer gesto
    const wake = () => { if (this.enabled && ctx.state === 'suspended' && !document.hidden) ctx.resume(); };
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ctx.suspend();
      else if (this.enabled) ctx.resume();
    });
  }

  /** Activa o silencia la música y recuerda la elección. */
  setEnabled(enabled) {
    this.enabled = enabled;
    try { localStorage.setItem(PREF_KEY, enabled ? 'on' : 'off'); } catch { /* no se recuerda */ }
    if (!this.ctx) return;
    if (enabled) this.ctx.resume();
    this.applyVolume(0.6);
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  applyVolume(seconds) {
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(this.enabled ? VOLUME : 0, now + seconds);
  }

  /** Programa los compases que empiezan en el próximo segundo y medio. */
  schedule() {
    const ctx = this.ctx;
    if (ctx.state !== 'running') { // en pausa: al volver se retoma desde ahora, sin amontonar notas
      this.nextChordAt = Math.max(this.nextChordAt, ctx.currentTime + 0.2);
      return;
    }
    while (this.nextChordAt < ctx.currentTime + 1.5) {
      const bar = this.chordIndex;
      this.playBar(CHORDS[Math.floor(bar / 2) % CHORDS.length], bar, this.nextChordAt);
      this.chordIndex += 1;
      this.nextChordAt += BAR;
    }
  }

  playBar(chord, bar, at) {
    if (bar % 2 === 0) {
      // Acorde largo: entra y sale despacio y se solapa con el siguiente, sin golpe de entrada
      for (const note of chord.pad) {
        for (const detune of [-4, 4]) this.voice({ type: 'sine', freq: hz(note), detune, at, attack: 2.2, hold: BAR * 2 - 2.6, release: 3.4, level: 0.06 });
        this.voice({ type: 'triangle', freq: hz(note), at, attack: 2.6, hold: BAR * 2 - 3, release: 3, level: 0.018 });
      }
      // Bajo: una sola nota larga y redonda
      this.voice({ type: 'sine', freq: hz(chord.bass), at, attack: 0.9, hold: BAR * 2 - 2, release: 2.6, level: 0.2 });
      this.voice({ type: 'sine', freq: hz(chord.bass + 12), at, attack: 1.2, hold: BAR * 2 - 2.4, release: 2.4, level: 0.07 });
    }
    // Alguna nota suelta: una o dos por compás como mucho, a veces ninguna, y nunca en el mismo sitio
    const count = Math.random() < 0.3 ? 0 : Math.random() < 0.65 ? 1 : 2;
    let slot = Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      let note = chord.notes[Math.floor(Math.random() * chord.notes.length)];
      if (note === this.lastNote) note = chord.notes[(chord.notes.indexOf(note) + 1) % chord.notes.length];
      this.lastNote = note;
      this.glow(hz(note), at + slot * EIGHTH + Math.random() * 0.08, 0.07 + Math.random() * 0.03);
      slot += 3 + Math.floor(Math.random() * 2);
    }
  }

  /** Nota suave, que aparece y se apaga despacio, sin ataque marcado. */
  glow(freq, at, level) {
    this.voice({ type: 'sine', freq, at, attack: 0.09, hold: 0.1, release: 2.2, level, echo: true });
    this.voice({ type: 'sine', freq: freq * 2, at, attack: 0.12, hold: 0, release: 0.9, level: level * 0.12 });
  }

  voice({ type, freq, detune = 0, at, attack, hold, release, level, echo = false }) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + attack);
    gain.gain.setValueAtTime(level, at + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + release);
    osc.connect(gain).connect(this.master);
    if (echo) gain.connect(this.echo);
    osc.start(at);
    osc.stop(at + attack + hold + release + 0.05);
  }

  // --- Efectos de sonido -------------------------------------------------------

  /** Suena un efecto por su nombre. Si el sonido aún no arrancó, no hace nada. */
  play(name) {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const effect = EFFECTS[name];
    if (effect) effect(this, this.ctx.currentTime + 0.01);
  }

  /** Activa o silencia los efectos y recuerda la elección. */
  toggleSfx() {
    this.sfxEnabled = !this.sfxEnabled;
    try { localStorage.setItem(SFX_PREF_KEY, this.sfxEnabled ? 'on' : 'off'); } catch { /* no se recuerda */ }
    if (!this.sfxEnabled) this.silence();
    return this.sfxEnabled;
  }

  /** Corta los sonidos largos (la placa calentando, la efervescencia). */
  silence() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const gain of this.sustained) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, 0.05);
    }
    this.sustained = [];
  }

  /** Tono simple. slide: frecuencia a la que llega al final. */
  beep(at, freq, dur, level, { type = 'sine', slide = 0, attack = 0.005, sustain = false } = {}) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, at + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(level, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain).connect(this.sfx);
    osc.start(at);
    osc.stop(at + dur + 0.05);
    if (sustain) this.sustained.push(gain);
  }

  /** Ruido filtrado: roces, chasquidos, efervescencia. sweep: frecuencia final del filtro. */
  hiss(at, dur, level, { type = 'bandpass', freq = 2000, q = 1, sweep = 0, attack = 0.005, sustain = false } = {}) {
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, at);
    if (sweep) filter.frequency.exponentialRampToValueAtTime(sweep, at + dur);
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(level, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    source.connect(filter).connect(gain).connect(this.sfx);
    source.start(at, Math.random());
    source.stop(at + dur + 0.05);
    if (sustain) this.sustained.push(gain);
  }
}

// Cada efecto recibe el motor (a) y el instante en que empieza (t).
const clink = (a, t) => { a.beep(t, 2600, 0.28, 0.16); a.beep(t + 0.015, 3450, 0.2, 0.1); };
const chime = (a, t, notes, gap = 0.09) => notes.forEach((n, i) => a.beep(t + i * gap, n, 0.5, 0.26, { type: 'triangle' }));
const denied = (a, t) => { a.beep(t, 196, 0.16, 0.3, { type: 'triangle', slide: 150 }); a.beep(t + 0.18, 165, 0.22, 0.3, { type: 'triangle', slide: 120 }); };

export const EFFECTS = {
  // Generales
  paper: (a, t) => a.hiss(t, 0.2, 0.3, { freq: 2400, sweep: 4800, q: 0.7, attack: 0.03 }),
  tick: (a, t) => a.beep(t, 1500, 0.035, 0.12),
  locked: (a, t) => { a.beep(t, 150, 0.14, 0.45, { slide: 80 }); a.hiss(t, 0.05, 0.25, { type: 'lowpass', freq: 900 }); },
  ok: (a, t) => { a.beep(t, 1318.5, 0.35, 0.24); a.beep(t + 0.07, 1975.5, 0.3, 0.14); },
  success: (a, t) => chime(a, t, [523.25, 659.25, 783.99, 1046.5]),
  error: denied,
  // Misión 1: la placa
  heat: (a, t) => {
    a.beep(t, 2000, 0.03, 0.2); // clic del interruptor
    a.beep(t, 70, 7, 0.3, { type: 'triangle', slide: 130, attack: 0.6, sustain: true });
    a.hiss(t, 7, 0.07, { type: 'highpass', freq: 3000, sweep: 6000, attack: 2, sustain: true });
  },
  // Misión 2: gotas
  drop: (a, t) => { a.beep(t, 1150, 0.09, 0.5, { slide: 430 }); a.beep(t + 0.07, 1700, 0.05, 0.14, { slide: 2300 }); },
  reset: (a, t) => a.hiss(t, 0.3, 0.25, { freq: 900, sweep: 300, q: 1.5, attack: 0.02 }),
  // Misión 3: armario y reacción
  cabinet: (a, t) => { a.beep(t, 170, 0.18, 0.5, { slide: 70 }); a.hiss(t, 0.06, 0.3, { type: 'lowpass', freq: 1200 }); clink(a, t + 0.25); clink(a, t + 0.4); },
  fizz: (a, t) => {
    a.hiss(t, 1.8, 0.3, { type: 'highpass', freq: 3500, attack: 0.08, sustain: true });
    for (let i = 0; i < 12; i++) a.beep(t + 0.05 + Math.random() * 1.2, 500 + Math.random() * 700, 0.06, 0.1, { slide: 1400 });
  },
  crystals: (a, t) => chime(a, t, [1568, 2093, 2637, 3136], 0.07),
  // Misión 4: terminal
  tests: (a, t) => [660, 880, 660, 990, 1320].forEach((f, i) => a.beep(t + i * 0.11, f, 0.07, 0.2, { type: 'square' })),
  // Misión 5: vitrina y cerradura
  key: (a, t) => a.beep(t, 880, 0.07, 0.22, { type: 'square' }),
  unlock: (a, t) => {
    a.beep(t, 660, 0.1, 0.22, { type: 'square' }); a.beep(t + 0.11, 990, 0.16, 0.22, { type: 'square' });
    a.beep(t + 0.3, 180, 0.1, 0.45, { slide: 90 }); // el cerrojo
    a.hiss(t + 0.42, 0.7, 0.22, { freq: 700, sweep: 2600, q: 2, attack: 0.1 }); // el cristal se desliza
  },
  clink,
  drip: (a, t) => { a.beep(t, 760, 0.14, 0.45, { slide: 260 }); a.beep(t + 0.16, 620, 0.12, 0.3, { slide: 230 }); },
  creak: (a, t) => { // el metal cede poco a poco
    for (const [delay, level] of [[0.6, 0.14], [1.9, 0.18], [3.1, 0.24], [4.2, 0.3]]) {
      a.hiss(t + delay, 0.05, level, { type: 'highpass', freq: 2500, sustain: true });
      a.beep(t + delay, 900 + delay * 120, 0.06, level * 0.5, { type: 'triangle', sustain: true });
    }
  },
  crack: (a, t) => {
    a.hiss(t, 0.09, 0.9, { type: 'highpass', freq: 1200 }); // el chasquido
    a.hiss(t + 0.05, 0.25, 0.4, { freq: 3200, q: 0.8 });
    a.beep(t, 130, 0.35, 0.7, { slide: 40 }); // el golpe
    a.beep(t + 0.02, 1900, 0.6, 0.16); a.beep(t + 0.02, 2750, 0.45, 0.1); // el metal queda sonando
    a.hiss(t + 0.3, 0.05, 0.3, { type: 'highpass', freq: 4000 }); // un trozo cae
    a.beep(t + 0.32, 2300, 0.2, 0.12);
  },
  door: (a, t) => {
    a.beep(t, 75, 0.9, 0.16, { type: 'sawtooth', slide: 120, attack: 0.1 });
    a.hiss(t + 0.1, 1.1, 0.28, { type: 'lowpass', freq: 300, sweep: 1400, attack: 0.3 });
  },
  ending: (a, t) => { chime(a, t + 0.9, [523.25, 659.25, 783.99, 1046.5, 1318.5], 0.11); chime(a, t + 1.5, [523.25, 783.99, 1318.5], 0); },
};
