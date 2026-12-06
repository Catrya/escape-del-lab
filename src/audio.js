// Música de fondo. No usa archivos: se genera en el momento con Web Audio.
// Es una pieza animada y luminosa, en do mayor: un arpegio constante, un bajo
// con algo de ritmo, un pulso suave y un colchón de acordes por debajo.

const PREF_KEY = 'escape-del-lab-musica';
const VOLUME = 0.55;
const BEAT = 0.6; // segundos por pulso (100 por minuto)
const EIGHTH = BEAT / 2;
const BAR = BEAT * 4;

// Notas en semitonos desde el do grave (130,8 Hz). Cada acorde dura dos compases.
const CHORDS = [
  { bass: -12, pad: [12, 16, 19], arp: [12, 16, 19, 26, 24, 19] }, // do mayor con novena
  { bass: -15, pad: [9, 12, 16], arp: [9, 12, 16, 19, 24, 16] }, // la menor con séptima
  { bass: -7, pad: [5, 9, 16], arp: [5, 12, 16, 21, 24, 16] }, // fa mayor con séptima
  { bass: -5, pad: [7, 11, 14], arp: [7, 14, 19, 23, 26, 19] }, // sol mayor
];
// Orden en que suena el arpegio en cada compás (posiciones dentro de "arp")
const PATTERNS = [[0, 1, 2, 3, 4, 3, 2, 1], [0, 2, 1, 3, 4, 5, 3, 2]];
const hz = (semitones) => 130.81 * 2 ** (semitones / 12);

export class Music {
  constructor() {
    this.ctx = null;
    this.started = false;
    this.enabled = true;
    try { this.enabled = localStorage.getItem(PREF_KEY) !== 'off'; } catch { /* sin almacenamiento: activada */ }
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
    tone.frequency.value = 5200;
    // El compresor evita que se sature cuando coinciden varias notas
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 6;
    this.master.connect(tone).connect(limiter).connect(ctx.destination);

    // Ruido para el pulso de fondo
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    // Eco corto, al ritmo de la música
    const delay = ctx.createDelay(1);
    delay.delayTime.value = EIGHTH * 1.5;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.3;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2600;
    delay.connect(damp).connect(feedback).connect(delay);
    this.echo = ctx.createGain();
    this.echo.gain.value = 0.35;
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
    // Colchón de fondo, solo al entrar el acorde
    if (bar % 2 === 0) {
      for (const note of chord.pad) {
        for (const detune of [-5, 5]) this.voice({ type: 'triangle', freq: hz(note), detune, at, attack: 0.8, hold: BAR * 2 - 2, release: 1.6, level: 0.035 });
      }
    }
    // Arpegio: una nota cada medio pulso, con el primer tiempo algo más fuerte
    const pattern = PATTERNS[bar % 2];
    pattern.forEach((index, i) => {
      // En los compases de respuesta, a veces la nota salta una octava arriba
      const lift = bar % 2 === 1 && i >= 4 && Math.random() < 0.3 ? 12 : 0;
      this.pluck(hz(chord.arp[index] + lift), at + i * EIGHTH, i % 4 === 0 ? 0.17 : 0.12);
    });
    // Bajo con un poco de síncopa
    for (const [beat, level] of [[0, 0.34], [1.5, 0.22], [2.5, 0.26]]) {
      this.voice({ type: 'triangle', freq: hz(chord.bass), at: at + beat * BEAT, attack: 0.015, hold: 0.12, release: 0.5, level });
    }
    // Pulso: golpe grave en los tiempos 1 y 3, y un roce en los contratiempos
    for (const beat of [0, 2]) this.thump(at + beat * BEAT);
    for (const beat of [0.5, 1.5, 2.5, 3.5]) this.shake(at + beat * BEAT, 0.05);
    this.shake(at + 3.75 * BEAT, 0.03);
  }

  /** Nota corta y redonda, parecida a una marimba. */
  pluck(freq, at, level) {
    this.voice({ type: 'triangle', freq, at, attack: 0.006, hold: 0.02, release: 0.55, level, echo: true });
    this.voice({ type: 'sine', freq: freq * 2, at, attack: 0.004, hold: 0, release: 0.18, level: level * 0.35 });
  }

  thump(at) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(110, at);
    osc.frequency.exponentialRampToValueAtTime(48, at + 0.14);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.34, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    osc.connect(gain).connect(this.master);
    osc.start(at);
    osc.stop(at + 0.22);
  }

  shake(at, level) {
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(at);
    source.stop(at + 0.09);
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
}
