// Reglas del juego. Sin Three.js ni DOM: se puede probar con `node --test`.
import { START } from './lab.js';
import { t } from './lang.js';
import { NOTES, LINES, STEPS, ACIDS, VIALS, VIAL_TARGET } from './content.js';
import { FLASKS, SUBSTANCES, VITRINA_CODE, countRight } from './analysis.js';

export const SAVE_KEY = 'escape-del-lab-v1';
export const PLAYER_RADIUS = 0.22;
export const REACH = 2.1; // distancia máxima para usar un objeto, en metros

export function freshState() {
  return { version: 1, flags: {}, inventory: [], notes: [], hints: {}, pos: [...START.pos], yaw: START.yaw };
}

/** Recupera una partida guardada; devuelve null si no existe o no es válida. */
export function loadSave(raw) {
  try {
    const s = JSON.parse(raw);
    if (!s || s.version !== 1 || !Array.isArray(s.notes) || !Array.isArray(s.inventory)) return null;
    const state = { ...freshState(), ...s, flags: { ...s.flags }, hints: { ...s.hints } };
    // Partidas anteriores: abrir la vitrina ya daba el galio
    if (state.flags.vitrinaAbierta && state.flags.galioTomado === undefined) state.flags.galioTomado = true;
    return state;
  } catch {
    return null;
  }
}

function addNote(s, id, added) {
  if (!NOTES[id]) throw new Error(`Nota desconocida: ${id}`);
  if (s.notes.includes(id)) return;
  s.notes.push(id);
  added.push(id);
}

/**
 * El jugador usa un objeto. Modifica el estado y devuelve qué debe mostrar la interfaz:
 *   { note }      abrir un documento
 *   { line }      mostrar una observación corta
 *   { panel }     abrir un experimento
 *   { newNotes }  entradas que acaban de añadirse al cuaderno
 */
export function interact(s, id) {
  const newNotes = [];
  const done = (result) => ({ ...result, newNotes });

  switch (id) {
    case 'puerta':
      if (s.flags.escapado) return done({ line: LINES.puertaAbierta });
      s.flags.puertaVista = true;
      addNote(s, 'puerta', newNotes);
      addNote(s, 'galio', newNotes);
      if (s.inventory.includes('galio')) return done({ panel: 'salida' });
      return done({ note: 'puerta' });

    case 'inventario':
      s.flags.inventarioVisto = true;
      addNote(s, 'inventario', newNotes);
      return done({ note: 'inventario' });

    case 'papel':
      if (s.flags.mision1 || s.inventory.includes('papel')) return done({});
      s.inventory.push('papel');
      return done({ line: LINES.papelRecogido, sound: 'paper' });

    case 'nota-limon':
      addNote(s, 'nota-limon', newNotes);
      return done({ note: 'nota-limon' });

    case 'placa':
      if (s.flags.mision1) return done({ line: LINES.placaHecha });
      if (!s.inventory.includes('papel')) return done({ line: LINES.placaSinPapel, sound: 'locked' });
      return done({ panel: 'placa' });

    case 'nota-ph':
      addNote(s, 'indicador', newNotes);
      return done({ note: 'indicador' });

    case 'muestras':
      if (s.flags.mision2) return done({ line: LINES.muestrasHechas });
      // Quien abra el experimento sin haber leído la nota la recibe igualmente.
      addNote(s, 'indicador', newNotes);
      if (!s.ph) s.ph = [...PH_START];
      return done({ panel: 'muestras' });

    case 'armario-acidos':
      if (!s.flags.mision2) return done({ line: LINES.armarioAcidos, sound: 'locked' });
      if (s.flags.acidos) return done({ line: LINES.armarioVacio });
      s.flags.acidos = true; // los ácidos pasan al mesón norte
      return done({ line: LINES.armarioAbierto, sound: 'cabinet' });

    case 'nota-sal':
      addNote(s, 'nota-sal', newNotes);
      return done({ note: 'nota-sal' });

    case 'cobre':
      if (s.flags.mision3) return done({ line: LINES.cobreHecho });
      if (!s.flags.mision2) return done({ line: LINES.cobre, sound: 'locked' });
      if (!s.flags.acidos) return done({ line: LINES.cobreSinAcidos, sound: 'locked' });
      addNote(s, 'nota-sal', newNotes);
      return done({ panel: 'cobre' });
    case 'frascos-ae':
      addNote(s, 'muestras-ae', newNotes);
      return done({ note: 'muestras-ae' });
    case 'terminal':
      if (s.flags.mision4) return done({ line: LINES.terminalHecho });
      if (!s.inventory.includes('sulfato-cobre')) return done({ line: LINES.terminal, sound: 'locked' });
      if (!s.notes.includes('tabla')) return done({ line: LINES.terminalSinTabla, sound: 'locked' });
      addNote(s, 'muestras-ae', newNotes);
      return done({ panel: 'terminal' });
    case 'vitrina':
      if (s.flags.galioTomado) return done({ line: LINES.vitrinaVacia });
      s.flags.vitrinaVista = true;
      return done({ panel: 'vitrina' });

    case 'tabla-periodica':
      return done({ panel: 'tabla-periodica' }); // solo para consultar: no cambia nada

    default:
      throw new Error(`Objeto desconocido: ${id}`);
  }
}

/** Misión 1: el papel terminó de calentarse y el mensaje es legible. */
export function finishHeating(s) {
  if (s.flags.mision1) return [];
  if (!s.inventory.includes('papel')) throw new Error('No hay papel que calentar');
  const newNotes = [];
  s.flags.mision1 = true;
  s.inventory = s.inventory.filter((item) => item !== 'papel');
  addNote(s, 'tabla', newNotes);
  return newNotes;
}

// ---------------------------------------------------------------------------
// Misión 2: cinco muestras con indicador universal.
// Modelo simplificado a propósito: el ácido y la base están muy diluidos y cada
// gota mueve el pH medio punto. (Con reactivos concentrados el pH saltaría de golpe.)

export const PH_START = [5, 11, 7, 3, 8.5];
export const PH_STEP = 0.5;
const PH_MIN = 1;
const PH_MAX = 13;

export function isNeutral(ph) {
  return ph >= 6.5 && ph <= 7.5;
}

// Colores del indicador universal: [pH, rojo, verde, azul]
const PH_COLORS = [
  [1, 200, 30, 35], [3, 222, 52, 40], [4, 236, 120, 40], [5, 240, 198, 44], [6, 232, 214, 48],
  [6.5, 150, 200, 60], [7, 67, 160, 71], [7.5, 46, 158, 122], [8, 43, 140, 190], [9, 47, 108, 208],
  [10, 86, 80, 196], [11, 106, 63, 176], [13, 88, 40, 150],
];

/** Color '#rrggbb' que toma el indicador a ese pH. */
export function phColor(ph) {
  const value = Math.max(PH_MIN, Math.min(PH_MAX, ph));
  let i = 1;
  while (i < PH_COLORS.length - 1 && PH_COLORS[i][0] < value) i++;
  const a = PH_COLORS[i - 1];
  const b = PH_COLORS[i];
  const t = (value - a[0]) / (b[0] - a[0]);
  const channel = (k) => Math.round(a[k] + (b[k] - a[k]) * t).toString(16).padStart(2, '0');
  return `#${channel(1)}${channel(2)}${channel(3)}`;
}

/** Nombre del color, para que no dependa solo de distinguirlo a la vista. */
export function phColorName(ph) {
  if (ph <= 3) return t('rojo', 'red');
  if (ph <= 4.5) return t('naranja', 'orange');
  if (ph < 6.5) return t('amarillo', 'yellow');
  if (ph <= 7.5) return t('verde', 'green');
  if (ph < 10) return t('azul', 'blue');
  return t('violeta', 'violet');
}

/** Añade una gota de 'acido' o de 'base' a la muestra i. Devuelve true si con ella se completa la misión. */
export function addDrop(s, i, kind) {
  if (s.flags.mision2) return false;
  if (kind !== 'acido' && kind !== 'base') throw new Error(`Reactivo desconocido: ${kind}`);
  const change = kind === 'base' ? PH_STEP : -PH_STEP;
  s.ph[i] = Math.max(PH_MIN, Math.min(PH_MAX, s.ph[i] + change));
  if (!s.ph.every(isNeutral)) return false;
  s.flags.mision2 = true;
  return true;
}

/** Devuelve una muestra a como estaba al principio. */
export function resetSample(s, i) {
  if (!s.flags.mision2) s.ph[i] = PH_START[i];
}

// ---------------------------------------------------------------------------
// Misión 3: la sal azul.

/**
 * Añade un ácido al hidróxido de cobre. Probar uno equivocado no cuesta nada:
 * se repite con otra porción. Devuelve { acid, correct, newNotes }.
 */
export function reactCopper(s, acidId) {
  const acid = ACIDS.find((a) => a.id === acidId);
  if (!acid) throw new Error(`Ácido desconocido: ${acidId}`);
  if (!s.flags.acidos) throw new Error('Los ácidos siguen en el armario');
  const newNotes = [];
  if (acid.correct && !s.flags.mision3) {
    s.flags.mision3 = true;
    s.inventory.push('sulfato-cobre');
    addNote(s, 'sulfato', newNotes);
  }
  return { acid, correct: Boolean(acid.correct), newNotes };
}

// ---------------------------------------------------------------------------
// Misión 4: los cinco frascos sin etiqueta. La química está en analysis.js.

/** «Realizar pruebas»: el terminal muestra los resultados y el cuaderno los guarda. */
export function runTests(s) {
  const newNotes = [];
  s.flags.pruebas = true;
  addNote(s, 'pruebas', newNotes);
  return newNotes;
}

/** El jugador dice qué sustancia cree que hay en un frasco (o null para dejarlo vacío). */
export function assignFlask(s, flask, substanceId) {
  if (!FLASKS.includes(flask)) throw new Error(`Frasco desconocido: ${flask}`);
  if (substanceId !== null && !SUBSTANCES.some((x) => x.id === substanceId)) throw new Error(`Sustancia desconocida: ${substanceId}`);
  if (s.flags.mision4) return;
  s.frascos = { ...s.frascos, [flask]: substanceId };
}

/**
 * Comprueba la identificación. Dice cuántos frascos están bien, no cuáles.
 * Equivocarse no cuesta nada: se corrige y se vuelve a comprobar.
 */
export function checkFlasks(s) {
  const newNotes = [];
  const right = countRight(s.frascos || {});
  const done = right === FLASKS.length;
  if (done && !s.flags.mision4) {
    s.flags.mision4 = true;
    addNote(s, 'codigo', newNotes);
  }
  return { right, total: FLASKS.length, done, newNotes };
}

// ---------------------------------------------------------------------------
// Misión 5: el último experimento.

/** Marca un código en la vitrina. Fallar no cuesta nada. Devuelve { ok }. */
export function tryCode(s, code) {
  if (s.flags.vitrinaAbierta || String(code) !== VITRINA_CODE) return { ok: false };
  s.flags.vitrinaAbierta = true;
  return { ok: true };
}

/**
 * Coge un frasco de la vitrina abierta. Solo el galio se queda en el inventario;
 * cualquier otro se devuelve sin consecuencias. Devuelve { ok, line, newNotes }.
 */
export function takeVial(s, symbol) {
  const newNotes = [];
  const vial = VIALS.find((v) => v.symbol === symbol);
  if (!s.flags.vitrinaAbierta || s.flags.galioTomado || !vial) return { ok: false, newNotes };
  if (symbol !== VIAL_TARGET) return { ok: false, line: vial.wrong, newNotes };
  s.flags.galioTomado = true;
  s.inventory.push('galio');
  addNote(s, 'ficha-galio', newNotes);
  return { ok: true, newNotes };
}

/** El galio ya hizo su trabajo: la cerradura se quiebra y la salida queda libre. */
export function breakLock(s) {
  if (s.flags.escapado) return;
  if (!s.inventory.includes('galio')) throw new Error('No hay galio');
  s.inventory = s.inventory.filter((item) => item !== 'galio');
  s.flags.mision5 = true;
  s.flags.escapado = true;
}

/** ¿Sigue este objeto en el mundo? (los recogidos desaparecen) */
export function isPresent(s, id) {
  if (id === 'papel') return !s.inventory.includes('papel') && !s.flags.mision1;
  return true;
}

export function currentStep(s) {
  return STEPS.find((step) => step.when(s));
}

/** Cuántas ayudas del paso actual se han pedido ya (como mínimo, la primera). */
export function hintLevel(s) {
  const step = currentStep(s);
  return Math.min(step.hints.length, Math.max(1, s.hints[STEPS.indexOf(step)] ?? 1));
}

/** Pide una ayuda más para el paso actual. No hay límite de uso ni penalización. */
export function moreHint(s) {
  s.hints[STEPS.indexOf(currentStep(s))] = Math.min(currentStep(s).hints.length, hintLevel(s) + 1);
  return hintLevel(s);
}

// ---------------------------------------------------------------------------
// Colisiones: el jugador es un círculo que se mueve entre cajas [x1, y1, x2, y2].

export function blocked(x, y, boxes, r = PLAYER_RADIUS) {
  return boxes.some((b) => {
    const a = b.box || b;
    const nearestX = Math.max(a[0], Math.min(x, a[2]));
    const nearestY = Math.max(a[1], Math.min(y, a[3]));
    return Math.hypot(x - nearestX, y - nearestY) < r;
  });
}

/** Mueve p = [x, y] en pasos cortos, deslizándose a lo largo de los obstáculos. */
export function moveCircle(p, dx, dy, boxes, r = PLAYER_RADIUS) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.075));
  for (let i = 0; i < steps; i++) {
    if (!blocked(p[0] + dx / steps, p[1], boxes, r)) p[0] += dx / steps;
    if (!blocked(p[0], p[1] + dy / steps, boxes, r)) p[1] += dy / steps;
  }
  return p;
}

/** ¿Hay línea despejada entre a y b? Se usa con las paredes para no interactuar a través de ellas. */
export function clearLine(a, b, boxes, r = 0.02) {
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const steps = Math.max(1, Math.ceil(dist / 0.1));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (blocked(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, boxes, r)) return false;
  }
  return true;
}

/** Vector hacia donde mira el jugador en el plano (yaw = 0 mira al norte). */
export function facing(yaw) {
  return [-Math.sin(yaw), Math.cos(yaw)];
}

/**
 * Elige el objeto que el jugador tiene delante: cerca, dentro de un cono de visión
 * y sin una pared en medio. No exige apuntar hacia arriba o abajo.
 */
export function pickTarget(pos, yaw, objects, walls) {
  const dir = facing(yaw);
  let best = null;
  let bestScore = -Infinity;
  for (const o of objects) {
    const dx = o.x - pos[0];
    const dy = o.y - pos[1];
    const dist = Math.hypot(dx, dy);
    if (dist > REACH) continue;
    const aim = dist < 0.01 ? 1 : (dx * dir[0] + dy * dir[1]) / dist;
    if (aim < 0.72) continue;
    // Los objetos colgados en una pared quedan dentro de su caja: se comprueba hasta casi llegar.
    const near = [pos[0] + dx * 0.85, pos[1] + dy * 0.85];
    if (!clearLine(pos, near, walls)) continue;
    const score = aim - dist * 0.18;
    if (score > bestScore) { best = o; bestScore = score; }
  }
  return best;
}
