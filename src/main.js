// Arranque y bucle principal: une el mundo 3D, las reglas, la entrada y la interfaz.
import { World } from './world.js';
import { UI } from './ui.js';
import { Input } from './input.js';
import { Music } from './audio.js';
import { INTERACTABLES, START, buildColliders, roomAt } from './lab.js';
import { GAME_TITLE, LINES, ENDING } from './content.js';
import { SECRETS } from './eggs.js';
import { LANG, t, setLang } from './lang.js';
import {
  SAVE_KEY, freshState, loadSave, interact, finishHeating, isPresent, currentStep, hintLevel, moreHint,
  PH_START, phColor, addDrop, resetSample, reactCopper, runTests, assignFlask, checkFlasks, tryCode, takeVial, breakLock,
  blocked, moveCircle, pickTarget, clearLine,
} from './core.js';

const $ = (id) => document.getElementById(id);

const WALK_SPEED = 2.3; // metros por segundo
const RUN_FACTOR = 1.6;
const TURN_SPEED = 1.9; // giro con las flechas, radianes por segundo
const MAX_PITCH = 1.25;
const AUTOSAVE_SECONDS = 5;
const RESUME_KEY = 'escape-del-lab-reanudar'; // marca que se recargó para cambiar de idioma

const canvas = $('world');
const colliders = buildColliders();
const walls = colliders.filter((c) => c.wall);

let world;
let state = freshState();
let playing = false;
let pos = [...START.pos];
let yaw = START.yaw;
let pitch = 0;
let target = null;
let walkTime = 0;
let autosaveTimer = 0;
let lastFrame = performance.now();

const music = new Music();
const ui = new UI({
  onClose: () => { music.silence(); if (playing) input.lockPointer(); updateCaptureHint(); },
  play: (name) => music.play(name),
});
const input = new Input(canvas, {
  isActive: () => playing && !ui.isOpen && $('ending').hidden,
  onLockChange: updateCaptureHint,
});

// --- Guardado ----------------------------------------------------------------

function readSave() {
  try { return loadSave(localStorage.getItem(SAVE_KEY)); } catch { return null; }
}

function save() {
  state.pos = [...pos];
  state.yaw = yaw;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* sin almacenamiento: se juega igual */ }
}

// --- Partida -----------------------------------------------------------------

/** lock: false cuando no viene de un clic (al volver de cambiar el idioma) y no se puede capturar el ratón. */
function begin(saved, { lock = true } = {}) {
  state = saved || freshState();
  pos = [...state.pos];
  yaw = state.yaw;
  pitch = 0;
  // Si el plano cambió y la posición guardada quedó dentro de algo, se vuelve al inicio.
  if (blocked(pos[0], pos[1], colliders)) { pos = [...START.pos]; yaw = START.yaw; }
  playing = true;
  music.start(); // empieza con el clic de «Empezar» o «Continuar»
  $('title').hidden = true;
  $('hud').hidden = false;
  $('touch').hidden = !input.touch;
  refresh();
  if (lock) input.lockPointer();
  updateCaptureHint();
  if (!saved) ui.showLine(LINES.despertar);
}

/** Pone la interfaz y el mundo de acuerdo con el estado de la partida. */
function refresh() {
  ui.setObjective(currentStep(state));
  ui.setNoteCount(state.notes.length);
  for (const item of INTERACTABLES) world.setPresent(item.id, isPresent(state, item.id));
  world.setSampleColors((state.ph || PH_START).map(phColor));
  world.setAcidCabinetOpen(Boolean(state.flags.mision2));
  world.setGalliumTaken(Boolean(state.flags.galioTomado));
  world.setExitOpen(Boolean(state.flags.escapado));
  world.setCopperBench({ acids: Boolean(state.flags.acidos), crystals: Boolean(state.flags.mision3) });
}

function afterChange(newNotes) {
  refresh();
  if (newNotes.length) ui.setNoteCount(state.notes.length, true);
  save();
}

function openWindow(open) {
  input.release();
  input.unlockPointer();
  open();
  updateCaptureHint();
}

function use() {
  if (!playing || ui.isOpen || !target) return;
  const result = interact(state, target.id);
  if (result.sound) music.play(result.sound);
  else if (result.note) music.play('paper');
  else if (result.panel) music.play('tick');
  if (result.note) openWindow(() => ui.openDocument(result.note, result.newNotes));
  if (result.line) ui.showLine(result.line);
  if (result.panel === 'placa') {
    openWindow(() => ui.openHotplate({ onFinish: () => afterChange(finishHeating(state)) }));
  }
  if (result.panel === 'muestras') {
    openWindow(() => ui.openSamples({
      getPh: () => state.ph,
      onDrop: (i, kind) => { const finished = addDrop(state, i, kind); afterChange([]); return finished; },
      onReset: (i) => { resetSample(state, i); afterChange([]); },
    }));
  }
  if (result.panel === 'cobre') {
    openWindow(() => ui.openCopper({
      onReact: (acidId) => { const reaction = reactCopper(state, acidId); afterChange(reaction.newNotes); return reaction; },
    }));
  }
  if (result.panel === 'terminal') {
    openWindow(() => ui.openTerminal({
      getState: () => ({ tested: Boolean(state.flags.pruebas), assignment: state.frascos || {} }),
      onTest: () => afterChange(runTests(state)),
      onAssign: (flask, substanceId) => { assignFlask(state, flask, substanceId); save(); },
      onCheck: () => { const check = checkFlasks(state); afterChange(check.newNotes); return check; },
    }));
  }
  if (result.panel === 'tabla-periodica') openWindow(() => ui.openPeriodicTable());
  if (result.panel === 'vitrina') {
    openWindow(() => ui.openVitrina({
      isOpen: () => Boolean(state.flags.vitrinaAbierta),
      onCode: (code) => { const attempt = tryCode(state, code); afterChange([]); return attempt; },
      onPick: (symbol) => { const pick = takeVial(state, symbol); afterChange(pick.newNotes); return pick; },
    }));
  }
  if (result.panel === 'salida') {
    openWindow(() => ui.openExit({
      onBreak: () => { breakLock(state); afterChange([]); },
      onLeave: showEnding,
    }));
  }
  afterChange(result.newNotes);
}

function showEnding() {
  music.play('door');
  music.play('ending');
  input.release();
  input.unlockPointer();
  $('ending-text').innerHTML = ENDING;
  $('ending').hidden = false;
  updateCaptureHint();
}

/**
 * Secretos: un clic (o un toque) justo sobre uno de ellos muestra su texto.
 * No pasan por «usar» ni tienen aviso: quien no los busque no se entera de que existen.
 */
function clickSecret(x, y) {
  if (!playing || ui.isOpen || !$('ending').hidden) return;
  const secret = SECRETS.find((item) => item.id === world.pickSecret(x, y));
  if (!secret) return;
  // Nada de verlos a través de una pared
  const near = [pos[0] + (secret.x - pos[0]) * 0.85, pos[1] + (secret.y - pos[1]) * 0.85];
  if (!clearLine(pos, near, walls)) return;
  ui.showLine(secret.text);
}

function toggleMusic() {
  music.toggle();
  ui.refreshSettings();
}

function toggleSfx() {
  music.toggleSfx();
  music.play('ok'); // si se acaban de activar, se oye que funcionan
  ui.refreshSettings();
}

/** Pausa: guarda y vuelve a la pantalla de inicio; allí «Continuar» retoma la partida. */
function goHome() {
  if (!playing) return;
  save();
  location.reload();
}

/** Ajustes: sonido e idioma. Se abre con la tuerca, también desde la pantalla de inicio. */
function openSettings() {
  openWindow(() => ui.openSettings({
    getSound: () => ({ music: music.enabled, sfx: music.sfxEnabled }),
    onMusic: toggleMusic,
    onSfx: toggleSfx,
    onLanguage: (lang) => {
      // El juego se recarga en el otro idioma; si había partida en curso, se retoma donde estaba
      if (playing) { save(); try { sessionStorage.setItem(RESUME_KEY, '1'); } catch { /* se vuelve al inicio */ } }
      setLang(lang);
    },
  }));
}

/** Los textos fijos de index.html están en español; aquí se cambian por su versión en inglés. */
function applyLanguage() {
  if (LANG !== 'en') return;
  document.documentElement.lang = 'en';
  for (const element of document.querySelectorAll('[data-en]')) element.innerHTML = element.dataset.en;
  for (const element of document.querySelectorAll('[data-en-label]')) {
    element.setAttribute('aria-label', element.dataset.enLabel);
    if (element.title) element.title = element.dataset.enLabel;
  }
}

function openNotebook() {
  if (!playing) return;
  openWindow(() => ui.openNotebook(state));
}

function openHint() {
  if (!playing) return;
  openWindow(() => ui.openHint(currentStep(state), {
    getLevel: () => hintLevel(state),
    onMore: () => { moreHint(state); save(); },
  }));
}

/** En computadora, recuerda que hay que hacer clic para mirar con el ratón. */
function updateCaptureHint() {
  $('capture').hidden = !playing || input.touch || ui.isOpen || input.pointerLocked || !$('ending').hidden;
  $('touch').hidden = !input.touch;
}

// --- Bucle ---------------------------------------------------------------------

function step(dt) {
  const [lookX, lookY] = input.consumeLook();
  yaw -= lookX;
  pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch - lookY));
  if (input.keys.ArrowLeft) yaw += TURN_SPEED * dt;
  if (input.keys.ArrowRight) yaw -= TURN_SPEED * dt;

  let [forward, right] = input.moveVector();
  const amount = Math.hypot(forward, right);
  if (amount > 0.05) {
    if (amount > 1) { forward /= amount; right /= amount; }
    const running = input.keys.ShiftLeft || input.keys.ShiftRight;
    const speed = WALK_SPEED * (running ? RUN_FACTOR : 1);
    const dx = (-Math.sin(yaw) * forward + Math.cos(yaw) * right) * speed * dt;
    const dy = (Math.cos(yaw) * forward + Math.sin(yaw) * right) * speed * dt;
    moveCircle(pos, dx, dy, colliders);
    walkTime += dt * (running ? 13 : 9);
  }

  const present = INTERACTABLES.filter((item) => isPresent(state, item.id));
  const next = pickTarget(pos, yaw, present, walls);
  if (next?.id !== target?.id) {
    target = next;
    ui.setPrompt(target);
    world.setTarget(target?.id ?? null);
  }

  ui.setRoom(roomAt(pos[0], pos[1])?.name ?? '');

  autosaveTimer += dt;
  if (autosaveTimer > AUTOSAVE_SECONDS) { autosaveTimer = 0; save(); }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (playing) {
    if (!ui.isOpen && $('ending').hidden) step(dt);
    const bob = Math.sin(walkTime) * 0.018;
    world.setCamera(pos, yaw, pitch, bob);
    world.update(now / 1000);
    world.render();
  }
  requestAnimationFrame(frame);
}

// --- Arranque --------------------------------------------------------------------

async function setup() {
  applyLanguage();
  document.title = GAME_TITLE;
  $('game-title').textContent = GAME_TITLE;

  // La pizarra y las notas del mundo 3D se pintan una sola vez: antes hay que tener
  // cargada la letra manuscrita. Si tarda o falla, se sigue con la que haya.
  try {
    await Promise.race([
      Promise.all([document.fonts.load('30px "Comic Relief"'), document.fonts.load('bold 30px "Comic Relief"')]),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]);
  } catch { /* sin la letra: se usa la del sistema */ }

  try {
    world = new World(canvas);
  } catch (error) {
    $('fatal').hidden = false;
    $('fatal').textContent = t('No se pudo iniciar el 3D. Hace falta un navegador con WebGL activado.', 'Could not start the 3D view. A browser with WebGL enabled is required.');
    $('start').disabled = true;
    console.error(error);
    return;
  }

  const saved = readSave();
  if (saved) {
    $('continue').hidden = false;
    $('start').textContent = t('Nueva partida', 'New game');
    $('start').classList.remove('primary');
  }
  $('continue').addEventListener('click', () => begin(readSave()));
  $('start').addEventListener('click', () => begin(null));

  $('ending-explore').addEventListener('click', () => { $('ending').hidden = true; input.lockPointer(); updateCaptureHint(); });
  $('ending-restart').addEventListener('click', () => { $('ending').hidden = true; begin(null); save(); });

  $('btn-notebook').addEventListener('click', openNotebook);
  $('btn-hint').addEventListener('click', openHint);
  $('btn-settings').addEventListener('click', openSettings);
  $('btn-pause').addEventListener('click', goHome);
  $('title-settings').addEventListener('click', openSettings);
  $('use-btn').addEventListener('click', use);
  $('capture').addEventListener('click', () => input.lockPointer());

  // Clic sobre el mundo: con el ratón capturado cuenta el centro (la mira); si no, donde se pulsó.
  let pressed = null;
  canvas.addEventListener('pointerdown', (event) => { pressed = [event.clientX, event.clientY]; });
  canvas.addEventListener('click', (event) => {
    if (input.pointerLocked) { clickSecret(0, 0); return; }
    // Arrastrar para mirar no cuenta como clic
    if (pressed && Math.hypot(event.clientX - pressed[0], event.clientY - pressed[1]) > 10) return;
    clickSecret((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (!playing) { // en la pantalla de inicio solo puede estar abierta la ventana de ajustes
      if (event.code === 'Escape' && ui.isOpen) ui.closeModal();
      return;
    }
    if (event.code === 'KeyM') { toggleMusic(); return; }
    if (event.code === 'KeyN') { toggleSfx(); return; }
    if (!$('ending').hidden) return;
    if (ui.isOpen) {
      if (['Escape', 'KeyC', 'KeyP'].includes(event.code)) ui.closeModal();
      return;
    }
    if (event.code === 'KeyE' || event.code === 'Enter') use();
    else if (event.code === 'KeyC') openNotebook();
    else if (event.code === 'KeyP') openHint();
  });

  window.addEventListener('resize', () => world.resize());
  window.addEventListener('pagehide', () => { if (playing) save(); });

  // Con ?test=1 se exponen los controles para las pruebas automáticas.
  if (new URLSearchParams(location.search).has('test')) {
    window.__game = {
      world, ui, input, music, begin, clickSecret, openSettings, use, step, save, refresh,
      get state() { return state; },
      get target() { return target; },
      get pos() { return pos; },
      setPose(x, y, newYaw, newPitch = 0) { pos = [x, y]; yaw = newYaw; pitch = newPitch; step(0); },
    };
  }

  // Si se recargó para cambiar de idioma en mitad de una partida, se vuelve a ella directamente
  let resume = false;
  try { resume = sessionStorage.getItem(RESUME_KEY) === '1'; sessionStorage.removeItem(RESUME_KEY); } catch { /* sin marca */ }
  if (resume && saved) begin(saved, { lock: false });

  requestAnimationFrame(frame);
}

setup();
