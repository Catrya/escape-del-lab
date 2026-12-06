// Música de fondo. No usa archivos: se genera en el momento con Web Audio.
// Es una pieza lenta y algo misteriosa: un colchón de acordes, un bajo suave
// y unas notas sueltas con eco, que nunca se repiten exactamente igual.

const PREF_KEY = 'escape-del-lab-musica';
const VOLUME = 0.2;
const CHORD_SECONDS = 8;

// Notas en semitonos desde el la grave (110 Hz). Cuatro acordes en la menor.
const CHORDS = [
  { bass: 0, pad: [12, 15, 19, 26], melody: [24, 27, 31, 34, 36] }, // la menor con novena
  { bass: -4, pad: [8, 12, 15, 19], melody: [24, 27, 31, 32, 36] }, // fa mayor con séptima
  { bass: 5, pad: [12, 17, 20, 24], melody: [24, 29, 32, 36, 41] }, // re menor
  { bass: -5, pad: [7, 14, 17, 23], melody: [23, 26, 31, 35, 38] }, // mi menor: deja la frase en el aire
];
const hz = (semitones) => 110 * 2 ** (semitones / 12);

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
    tone.frequency.value = 2400;
    this.master.connect(tone).connect(ctx.destination);

    // Eco largo y apagado, que hace de sala
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.46;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.42;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 1500;
    delay.connect(damp).connect(feedback).connect(delay);
    this.echo = ctx.createGain();
    this.echo.gain.value = 0.5;
    this.echo.connect(delay);
    delay.connect(this.master);

    this.nextChordAt = ctx.currentTime + 0.3;
    this.timer = setInterval(() => this.schedule(), 400);
    this.schedule();
    this.applyVolume(3);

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

  /** Programa los acordes que empiezan en el próximo segundo y medio. */
  schedule() {
    const ctx = this.ctx;
    if (ctx.state !== 'running') { // en pausa: al volver se retoma desde ahora, sin amontonar notas
      this.nextChordAt = Math.max(this.nextChordAt, ctx.currentTime + 0.2);
      return;
    }
    while (this.nextChordAt < ctx.currentTime + 1.5) {
      this.playChord(CHORDS[this.chordIndex % CHORDS.length], this.nextChordAt);
      this.chordIndex += 1;
      this.nextChordAt += CHORD_SECONDS;
    }
  }

  playChord(chord, at) {
    // Colchón: cada nota entra y sale despacio, con dos osciladores algo desafinados
    for (const note of chord.pad) {
      for (const detune of [-6, 6]) this.voice({ type: 'triangle', freq: hz(note), detune, at, attack: 2.6, hold: CHORD_SECONDS - 3, release: 3.4, level: 0.045 });
    }
    this.voice({ type: 'sine', freq: hz(chord.bass - 12), at, attack: 1.2, hold: CHORD_SECONDS - 2.5, release: 2.5, level: 0.16 });

    // Notas sueltas: una por segundo como mucho, con silencios al azar
    let last = -1;
    for (let beat = 0; beat < CHORD_SECONDS; beat++) {
      if (Math.random() < (beat % 2 === 0 ? 0.3 : 0.55)) continue;
      let pick = Math.floor(Math.random() * chord.melody.length);
      if (pick === last) pick = (pick + 1) % chord.melody.length;
      last = pick;
      const when = at + beat + (Math.random() < 0.25 ? 0.5 : 0);
      this.pluck(hz(chord.melody[pick]), when, 0.05 + Math.random() * 0.035);
    }
  }

  /** Nota con ataque rápido y cola larga, parecida a una celesta. */
  pluck(freq, at, level) {
    this.voice({ type: 'sine', freq, at, attack: 0.012, hold: 0, release: 2.4, level, echo: true });
    this.voice({ type: 'sine', freq: freq * 2, at, attack: 0.008, hold: 0, release: 0.9, level: level * 0.3, echo: true });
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
