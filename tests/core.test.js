// Pruebas de las reglas del juego: `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { INTERACTABLES, FURNITURE, START, buildColliders, roomAt } from '../src/lab.js';
import { NOTES, STEPS, MIX_SIGNALS, ACIDS } from '../src/content.js';
import {
  freshState, loadSave, interact, finishHeating, isPresent, currentStep,
  PH_START, PH_STEP, isNeutral, phColor, phColorName, addDrop, resetSample, reactCopper,
  blocked, moveCircle, pickTarget, REACH, PLAYER_RADIUS,
} from '../src/core.js';

const colliders = buildColliders();
const walls = colliders.filter((c) => c.wall);

/** Celdas a las que se puede llegar caminando desde el inicio (rejilla de 10 cm). */
function reachableCells() {
  const cell = 0.1;
  const key = (i, j) => `${i},${j}`;
  const start = [Math.round(START.pos[0] / cell), Math.round(START.pos[1] / cell)];
  const seen = new Set([key(...start)]);
  const queue = [start];
  const cells = [];
  while (queue.length) {
    const [i, j] = queue.pop();
    cells.push([i * cell, j * cell]);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = [i + di, j + dj];
      if (seen.has(key(...next)) || blocked(next[0] * cell, next[1] * cell, colliders)) continue;
      seen.add(key(...next));
      queue.push(next);
    }
  }
  return cells;
}

test('el jugador empieza en un lugar libre del laboratorio', () => {
  assert.equal(blocked(...START.pos, colliders), false);
  assert.equal(roomAt(...START.pos).id, 'lab');
});

test('las paredes y los muebles detienen al jugador', () => {
  const p = [...START.pos];
  moveCircle(p, -5, 0, colliders); // contra la pared oeste
  assert.ok(p[0] >= PLAYER_RADIUS + 0.1 - 0.08 && p[0] < 0.5, `x = ${p[0]}`);
  const q = [5, 2.5];
  moveCircle(q, 0, 3, colliders); // contra el mesón central
  assert.ok(q[1] < 3.4, `y = ${q[1]}`);
});

test('la puerta de salida está cerrada y no hay forma de salir del plano', () => {
  for (const [x, y] of reachableCells()) {
    assert.ok(x > 0 && x < 14 && y > 0 && y < 8, `celda fuera del laboratorio: ${x}, ${y}`);
  }
});

test('las tres salas se pueden recorrer desde el inicio', () => {
  const rooms = new Set(reachableCells().map(([x, y]) => roomAt(x, y)?.id));
  assert.deepEqual([...rooms].sort(), ['almacen', 'analisis', 'lab']);
});

test('todos los objetos se pueden señalar desde algún punto alcanzable', () => {
  const cells = reachableCells();
  for (const item of INTERACTABLES) {
    const ok = cells.some(([x, y]) => {
      if (Math.hypot(item.x - x, item.y - y) > REACH) return false;
      const yaw = Math.atan2(-(item.x - x), item.y - y);
      return pickTarget([x, y], yaw, INTERACTABLES, walls)?.id === item.id;
    });
    assert.ok(ok, `no se puede usar: ${item.id}`);
  }
});

test('no se puede usar un objeto a través de una pared', () => {
  // Desde el almacén, mirando al norte hacia la sala de análisis
  const terminal = INTERACTABLES.filter((i) => i.id === 'terminal');
  assert.equal(pickTarget([13.5, 3.2], 0, terminal, walls), null);
});

test('los objetos están sobre su mueble y los identificadores no se repiten', () => {
  const ids = INTERACTABLES.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
  const onTop = { papel: 'escritorio', 'nota-limon': 'escritorio', placa: 'meson-norte', muestras: 'meson-central', 'nota-ph': 'meson-central', 'nota-sal': 'meson-norte', cobre: 'meson-norte', 'frascos-ae': 'meson-analisis', terminal: 'mesa-terminal' };
  for (const [id, furnitureId] of Object.entries(onTop)) {
    const item = INTERACTABLES.find((i) => i.id === id);
    const f = FURNITURE.find((x) => x.id === furnitureId);
    assert.ok(item.x > f.rect[0] && item.x < f.rect[2] && item.y > f.rect[1] && item.y < f.rect[3], `${id} fuera de ${furnitureId}`);
    assert.ok(Math.abs(item.z - f.height) < 0.02, `${id} no está a la altura de ${furnitureId}`);
  }
});

test('cada objeto responde algo y no rompe el estado', () => {
  const s = freshState();
  for (const item of INTERACTABLES) {
    const result = interact(s, item.id);
    assert.ok(result.note || result.line || result.panel || item.id === 'papel', item.id);
    if (result.note) assert.ok(NOTES[result.note]);
  }
});

test('escena inicial: la puerta da el dato y el cuaderno guarda la ficha del galio', () => {
  const s = freshState();
  assert.match(currentStep(s).objective, /puerta/);
  const result = interact(s, 'puerta');
  assert.equal(result.note, 'puerta');
  assert.deepEqual(result.newNotes, ['puerta', 'galio']);
  assert.match(NOTES.puerta.html, /aluminio/);
  assert.doesNotMatch(NOTES.puerta.html.split('<p class="thought">')[0], /galio/i, 'la pantalla no dice cómo salir');
  assert.deepEqual(interact(s, 'puerta').newNotes, [], 'no se duplica');
  assert.match(currentStep(s).objective, /registro/);
  interact(s, 'inventario');
  assert.match(currentStep(s).mission, /Misión 1/);
});

test('misión 1 completa: papel, nota, placa y tabla en el cuaderno', () => {
  const s = freshState();
  interact(s, 'puerta');
  interact(s, 'inventario');
  assert.equal(interact(s, 'placa').line.includes('nada que calentar'), true);
  assert.equal(isPresent(s, 'papel'), true);
  interact(s, 'papel');
  assert.deepEqual(s.inventory, ['papel']);
  assert.equal(isPresent(s, 'papel'), false);
  assert.match(currentStep(s).objective, /nota/);
  interact(s, 'nota-limon');
  assert.match(currentStep(s).objective, /Calienta/);
  assert.equal(interact(s, 'placa').panel, 'placa');
  assert.deepEqual(finishHeating(s), ['tabla']);
  assert.equal(s.flags.mision1, true);
  assert.deepEqual(s.inventory, []);
  assert.ok(s.notes.includes('tabla'));
  assert.deepEqual(finishHeating(s), [], 'no se repite');
  assert.equal(interact(s, 'placa').panel, undefined);
  assert.equal(isPresent(s, 'papel'), false);
  assert.match(currentStep(s).mission, /Misión 2/);
});

test('la misión 1 se puede hacer sin haber leído antes la puerta ni la nota', () => {
  const s = freshState();
  interact(s, 'papel');
  assert.equal(interact(s, 'placa').panel, 'placa');
  finishHeating(s);
  assert.match(currentStep(s).objective, /puerta/, 'sigue pendiente lo que no se ha visto');
});

test('siempre hay un objetivo y una pista completa', () => {
  for (const step of STEPS) {
    assert.ok(step.mission && step.objective.length > 15 && step.hint.length > 40);
  }
  assert.ok(currentStep(freshState()));
});

test('la tabla oculta usa «amarillo pollito» y trae datos de sobra', () => {
  const lead = MIX_SIGNALS.find(([mix]) => mix.includes('Pb²⁺') && mix.includes('I⁻'));
  assert.equal(lead[1], 'sólido amarillo pollito');
  assert.ok(MIX_SIGNALS.length >= 12);
  assert.doesNotMatch(JSON.stringify(MIX_SIGNALS), /amarillo intenso/);
});

test('la partida guardada se recupera y una dañada se descarta', () => {
  const s = freshState();
  interact(s, 'puerta');
  s.pos = [3, 3];
  const loaded = loadSave(JSON.stringify(s));
  assert.deepEqual(loaded.notes, ['puerta', 'galio']);
  assert.deepEqual(loaded.pos, [3, 3]);
  assert.equal(loadSave('{mal'), null);
  assert.equal(loadSave(null), null);
  assert.equal(loadSave('{"version":99}'), null);
});

// --- Misión 2 -------------------------------------------------------------------

/** Juega como alguien que solo mira el color: ácido → base, básico → ácido. */
function neutralizeByColor(s) {
  let drops = 0;
  for (let i = 0; i < s.ph.length; i++) {
    while (phColorName(s.ph[i]) !== 'verde') {
      const acidic = ['rojo', 'naranja', 'amarillo'].includes(phColorName(s.ph[i]));
      addDrop(s, i, acidic ? 'base' : 'acido');
      assert.ok(++drops < 100, 'no termina');
    }
  }
  return drops;
}

test('misión 2: hay muestras ácidas, una neutra y básicas, y los colores lo dicen', () => {
  assert.equal(PH_START.length, 5);
  assert.equal(PH_START.filter(isNeutral).length, 1, 'una ya está verde');
  assert.ok(PH_START.some((ph) => ph < 6.5) && PH_START.some((ph) => ph > 7.5));
  const names = PH_START.map(phColorName);
  assert.equal(new Set(names).size, 5, `cada muestra empieza de un color distinto: ${names}`);
  for (const ph of PH_START) assert.ok(Number.isInteger((7 - ph) / PH_STEP), 'se puede llegar a 7 con gotas enteras');
  // Correspondencia color ↔ acidez de la nota del indicador
  for (let ph = 1; ph <= 13; ph += 0.5) {
    const name = phColorName(ph);
    if (ph < 6.5) assert.ok(['rojo', 'naranja', 'amarillo'].includes(name), `${ph} ${name}`);
    else if (ph <= 7.5) assert.equal(name, 'verde');
    else assert.ok(['azul', 'violeta'].includes(name), `${ph} ${name}`);
    assert.match(phColor(ph), /^#[0-9a-f]{6}$/);
  }
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(phColor(7).slice(k, k + 2), 16));
  assert.ok(g > r && g > b, 'pH 7 se ve verde');
});

test('misión 2 completa guiándose solo por el color; abre el armario de ácidos', () => {
  const s = freshState();
  assert.match(interact(s, 'armario-acidos').line, /cerrado/);
  const first = interact(s, 'muestras');
  assert.equal(first.panel, 'muestras');
  assert.deepEqual(first.newNotes, ['indicador'], 'la explicación llega aunque no se lea la nota');
  assert.deepEqual(s.ph, PH_START);
  const drops = neutralizeByColor(s);
  assert.ok(drops >= 10 && drops <= 40, `gotas: ${drops}`);
  assert.equal(s.flags.mision2, true);
  assert.ok(s.ph.every(isNeutral));
  assert.match(interact(s, 'armario-acidos').line, /se abre/);
  assert.equal(interact(s, 'muestras').panel, undefined, 'ya no se pueden estropear');
  const before = [...s.ph];
  addDrop(s, 0, 'acido');
  resetSample(s, 0);
  assert.deepEqual(s.ph, before);
});

test('misión 2: pasarse se corrige con el reactivo contrario o reiniciando la muestra', () => {
  const s = freshState();
  interact(s, 'muestras');
  for (let n = 0; n < 8; n++) addDrop(s, 0, 'base'); // de ácida a demasiado básica
  assert.equal(phColorName(s.ph[0]), 'azul');
  assert.equal(s.flags.mision2, undefined);
  for (let n = 0; n < 4; n++) addDrop(s, 0, 'acido');
  assert.equal(isNeutral(s.ph[0]), true);
  for (let n = 0; n < 40; n++) addDrop(s, 1, 'base');
  assert.ok(s.ph[1] <= 13, 'el pH no se sale de la escala');
  resetSample(s, 1);
  assert.equal(s.ph[1], PH_START[1]);
  assert.deepEqual([s.ph[2], s.ph[3], s.ph[4]], [PH_START[2], PH_START[3], PH_START[4]], 'las demás no cambian');
  assert.throws(() => addDrop(s, 0, 'agua'));
});

test('misión 2: el progreso a medias se guarda', () => {
  const s = freshState();
  interact(s, 'muestras');
  addDrop(s, 3, 'base');
  assert.deepEqual(loadSave(JSON.stringify(s)).ph, s.ph);
});

// --- Misión 3 -------------------------------------------------------------------

/** Partida con las misiones 1 y 2 hechas. */
function afterMission2() {
  const s = freshState();
  interact(s, 'puerta');
  interact(s, 'inventario');
  interact(s, 'papel');
  finishHeating(s);
  interact(s, 'muestras');
  neutralizeByColor(s);
  return s;
}

test('misión 3: los ácidos son los cuatro acordados y solo el sulfúrico da la sal buscada', () => {
  assert.deepEqual(ACIDS.map((a) => a.id).sort(), ['H2SO4', 'H3PO4', 'HCl', 'HNO3']);
  assert.deepEqual(ACIDS.filter((a) => a.correct).map((a) => a.id), ['H2SO4']);
  const byId = Object.fromEntries(ACIDS.map((a) => [a.id, a]));
  // Química real: todos reaccionan; cada ácido da su sal
  assert.match(byId.HCl.result, /cloruro de cobre\(II\), CuCl₂/);
  assert.match(byId.HNO3.result, /nitrato de cobre\(II\), Cu\(NO₃\)₂/);
  assert.match(byId.H3PO4.result, /fosfato de cobre\(II\), Cu₃\(PO₄\)₂/);
  assert.match(byId.H2SO4.result, /sulfato de cobre\(II\), CuSO₄/);
  assert.equal(byId.H3PO4.outcome, 'solido', 'el fosfato de cobre no se disuelve');
  for (const id of ['HCl', 'HNO3', 'H2SO4']) assert.equal(byId[id].outcome, 'disuelve');
  for (const a of ACIDS) assert.doesNotMatch(a.result, /no pasa nada|no reacciona/i);
  assert.match(NOTES['nota-sal'].html, /Cu\(OH\)₂ \+ H₂SO₄ → CuSO₄ \+ 2H₂O/);
  assert.match(NOTES.sulfato.html, /agua sobrante/);
});

test('misión 3: no se puede empezar sin los ácidos, y el armario los entrega tras la misión 2', () => {
  const locked = freshState();
  assert.match(interact(locked, 'cobre').line, /sigue cerrado/);
  assert.match(interact(locked, 'armario-acidos').line, /cerrado/);
  assert.throws(() => reactCopper(locked, 'H2SO4'));

  const s = afterMission2();
  assert.match(currentStep(s).objective, /armario/);
  assert.match(interact(s, 'cobre').line, /primero voy por los ácidos/);
  assert.match(interact(s, 'armario-acidos').line, /se abre/);
  assert.equal(s.flags.acidos, true);
  assert.match(interact(s, 'armario-acidos').line, /vacío/);
  assert.match(currentStep(s).objective, /nota/);
  const open = interact(s, 'cobre');
  assert.equal(open.panel, 'cobre');
  assert.deepEqual(open.newNotes, ['nota-sal'], 'la explicación llega aunque no se lea la nota');
  assert.match(currentStep(s).objective, /ácido correcto/);
  assert.match(currentStep(s).hint, /sulfúrico, H₂SO₄/);
});

test('misión 3 completa: equivocarse no cuesta nada y el sulfúrico da los cristales', () => {
  const s = afterMission2();
  interact(s, 'armario-acidos');
  interact(s, 'cobre');
  for (const wrong of ['HCl', 'HNO3', 'H3PO4']) {
    const r = reactCopper(s, wrong);
    assert.equal(r.correct, false);
    assert.equal(s.flags.mision3, undefined);
    assert.equal(interact(s, 'cobre').panel, 'cobre', 'se puede repetir');
  }
  assert.throws(() => reactCopper(s, 'H2O'));
  assert.match(interact(s, 'terminal').line, /No tengo sulfato/);
  const r = reactCopper(s, 'H2SO4');
  assert.equal(r.correct, true);
  assert.deepEqual(r.newNotes, ['sulfato']);
  assert.equal(s.flags.mision3, true);
  assert.deepEqual(s.inventory, ['sulfato-cobre']);
  assert.deepEqual(reactCopper(s, 'H2SO4').newNotes, [], 'no se duplica');
  assert.deepEqual(s.inventory, ['sulfato-cobre']);
  assert.match(interact(s, 'cobre').line, /cristales azules/);
  assert.match(interact(s, 'terminal').line, /Ya lo tengo/, 'el sulfato sirve en la sala de análisis');
  assert.match(currentStep(s).objective, /sulfato de cobre/);
  assert.deepEqual(loadSave(JSON.stringify(s)).inventory, ['sulfato-cobre']);
});
