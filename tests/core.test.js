// Pruebas de las reglas del juego: `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { INTERACTABLES, FURNITURE, START, buildColliders, roomAt } from '../src/lab.js';
import { NOTES, STEPS, MIX_SIGNALS } from '../src/content.js';
import {
  freshState, loadSave, interact, finishHeating, isPresent, currentStep,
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
  const onTop = { papel: 'escritorio', 'nota-limon': 'escritorio', placa: 'meson-norte', muestras: 'meson-central', cobre: 'meson-norte', 'frascos-ae': 'meson-analisis', terminal: 'mesa-terminal' };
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
  assert.match(currentStep(s).mission, /primera parte/);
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
