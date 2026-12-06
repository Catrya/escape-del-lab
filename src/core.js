// Reglas del juego. Sin Three.js ni DOM: se puede probar con `node --test`.
import { START } from './lab.js';
import { NOTES, LINES, STEPS } from './content.js';

export const SAVE_KEY = 'escape-del-lab-v1';
export const PLAYER_RADIUS = 0.22;
export const REACH = 2.1; // distancia máxima para usar un objeto, en metros

export function freshState() {
  return { version: 1, flags: {}, inventory: [], notes: [], pos: [...START.pos], yaw: START.yaw };
}

/** Recupera una partida guardada; devuelve null si no existe o no es válida. */
export function loadSave(raw) {
  try {
    const s = JSON.parse(raw);
    if (!s || s.version !== 1 || !Array.isArray(s.notes) || !Array.isArray(s.inventory)) return null;
    return { ...freshState(), ...s, flags: { ...s.flags } };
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
      s.flags.puertaVista = true;
      addNote(s, 'puerta', newNotes);
      addNote(s, 'galio', newNotes);
      return done({ note: 'puerta' });

    case 'inventario':
      s.flags.inventarioVisto = true;
      addNote(s, 'inventario', newNotes);
      return done({ note: 'inventario' });

    case 'papel':
      if (s.flags.mision1 || s.inventory.includes('papel')) return done({});
      s.inventory.push('papel');
      return done({ line: LINES.papelRecogido });

    case 'nota-limon':
      addNote(s, 'nota-limon', newNotes);
      return done({ note: 'nota-limon' });

    case 'placa':
      if (s.flags.mision1) return done({ line: LINES.placaHecha });
      if (!s.inventory.includes('papel')) return done({ line: LINES.placaSinPapel });
      return done({ panel: 'placa' });

    case 'muestras':
      return done({ line: LINES.muestras });
    case 'armario-acidos':
      return done({ line: LINES.armarioAcidos });
    case 'cobre':
      return done({ line: LINES.cobre });
    case 'frascos-ae':
      return done({ line: LINES.frascosAE });
    case 'terminal':
      return done({ line: LINES.terminal });
    case 'vitrina':
      s.flags.vitrinaVista = true;
      return done({ line: LINES.vitrina });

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

/** ¿Sigue este objeto en el mundo? (los recogidos desaparecen) */
export function isPresent(s, id) {
  if (id === 'papel') return !s.inventory.includes('papel') && !s.flags.mision1;
  return true;
}

export function currentStep(s) {
  return STEPS.find((step) => step.when(s));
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
