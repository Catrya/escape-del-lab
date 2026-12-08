// Pruebas de las reglas del juego: `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { INTERACTABLES, FURNITURE, START, buildColliders, roomAt } from '../src/lab.js';
import {
  NOTES, STEPS, MIX_SIGNALS, ION_COLORS, TABLE_HTML, IONS_EXPLAINED, ACIDS, VITRINA_TEXT, EXIT_STEPS, MISSION_5_DONE, VIALS,
} from '../src/content.js';
import {
  FLASKS, SUBSTANCES, ANSWER, VITRINA_CODE, OBSERVATIONS, TESTS, REAGENT, observe, testResults, countRight, consistentAssignments,
} from '../src/analysis.js';
import {
  freshState, loadSave, interact, finishHeating, isPresent, currentStep, hintLevel, moreHint,
  PH_START, PH_STEP, isNeutral, phColor, phColorName, addDrop, resetSample, reactCopper,
  runTests, assignFlask, checkFlasks, tryCode, takeVial, breakLock,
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

test('la tabla oculta nombra la sustancia, usa «amarillo pollito», trae datos de sobra y un circulito de color', () => {
  const lead = MIX_SIGNALS.find(([formula]) => formula === 'PbI₂');
  assert.deepEqual(lead.slice(0, 3), ['PbI₂', 'yoduro de plomo', 'sólido amarillo pollito']);
  assert.match(TABLE_HTML, /<b>PbI₂<\/b> \(yoduro de plomo\)/);
  assert.doesNotMatch(TABLE_HTML, /amarillo intenso|Pb²⁺|\+ yoduro/, 'sin iones sueltos en las mezclas');
  assert.ok(MIX_SIGNALS.length >= 9, 'más datos de los que se usan');
  for (const row of [...ION_COLORS, ...MIX_SIGNALS]) assert.match(row[3], /^(#[0-9a-f]{6}|transparent)$/, `color de ${row[0]}`);
  assert.equal((TABLE_HTML.match(/class="chip"/g) || []).length, ION_COLORS.length + MIX_SIGNALS.length);
  assert.equal(MIX_SIGNALS.find(([formula]) => formula === 'PbI₂')[3], OBSERVATIONS.amarillo.color);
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
  assert.equal(interact(s, 'terminal').panel, 'terminal', 'el sulfato sirve en la sala de análisis');
  assert.match(currentStep(s).mission, /Misión 4/);
  assert.deepEqual(loadSave(JSON.stringify(s)).inventory, ['sulfato-cobre']);
});

// --- Misión 4 -------------------------------------------------------------------

function afterMission3() {
  const s = afterMission2();
  interact(s, 'armario-acidos');
  reactCopper(s, 'H2SO4');
  return s;
}

test('misión 4: las sustancias son las cinco acordadas y la química es la real', () => {
  assert.deepEqual(SUBSTANCES.map((x) => x.id).sort(), ['HCl', 'KI', 'Na2CO3', 'NaOH', 'Pb']);
  assert.deepEqual(Object.keys(ANSWER), FLASKS);
  assert.deepEqual(Object.values(ANSWER).sort(), SUBSTANCES.map((x) => x.id).sort(), 'una sustancia distinta por frasco');
  assert.equal(VITRINA_CODE, '2976');
  // Reacciones acordadas
  assert.equal(observe('KI', 'Pb'), 'amarillo');
  assert.equal(OBSERVATIONS.amarillo.text, 'sólido amarillo pollito');
  assert.equal(observe('KI', 'CuSO4'), 'marron');
  assert.equal(observe('NaOH', 'CuSO4'), 'azul-palido');
  assert.equal(observe('Na2CO3', 'CuSO4'), 'azul-verdoso');
  assert.equal(observe('Na2CO3', 'HCl'), 'burbujas');
  assert.equal(observe('HCl', 'CuSO4'), 'nada');
  for (const other of ['NaOH', 'Na2CO3', 'HCl', 'CuSO4']) assert.equal(observe('Pb', other), 'blanco');
  // Parejas que de verdad no dan nada a la vista
  for (const [a, b] of [['KI', 'NaOH'], ['KI', 'Na2CO3'], ['KI', 'HCl'], ['NaOH', 'Na2CO3']]) assert.equal(observe(a, b), 'nada');
  assert.equal(observe('NaOH', 'HCl'), 'tibio');
  assert.equal(observe('HCl', 'NaOH'), observe('NaOH', 'HCl'), 'el orden no importa');
});

test('misión 4: pocas pruebas (máximo 10) y aun así una sola identificación posible', () => {
  assert.ok(TESTS.length <= 10, `${TESTS.length} pruebas`);
  assert.equal(TESTS.filter(([, b]) => b === REAGENT).length, 5, 'cada frasco una vez con el sulfato de cobre');
  const results = testResults();
  assert.equal(results.length, TESTS.length);
  assert.deepEqual(consistentAssignments(), [ANSWER], 'sin ambigüedad entre los 120 repartos posibles');
  // Fácil de leer: con el sulfato de cobre cada frasco da algo distinto
  const withReagent = results.filter((t) => t.b === REAGENT).map((t) => t.result);
  assert.equal(new Set(withReagent).size, 5);
  assert.ok(results.some((t) => t.result === 'amarillo'), 'aparece el amarillo pollito');
  assert.ok(results.some((t) => t.result === 'burbujas'));
});

test('misión 4: cada señal que aparece está en la tabla de referencia, con el mismo texto', () => {
  const looks = MIX_SIGNALS.map((row) => row[2]);
  for (const { result } of testResults()) {
    if (result === 'nada') continue;
    const text = OBSERVATIONS[result].text;
    assert.ok(looks.some((look) => look.startsWith(text)), `la tabla no explica «${text}»`);
  }
  for (const x of SUBSTANCES) assert.ok(NOTES['muestras-ae'].html.includes(`${x.name}, ${x.formula}`));
});

test('misión 4: se explica qué son los iones y se da un ejemplo que no destripa la solución', () => {
  assert.match(IONS_EXPLAINED, /iones/);
  assert.match(IONS_EXPLAINED, /libres/);
  assert.match(IONS_EXPLAINED, /Ejemplo/);
  assert.match(IONS_EXPLAINED, /cloruro de plata \(AgCl\)/);
  assert.match(IONS_EXPLAINED, /nitrato de plata \(AgNO₃\) y el cloruro de sodio \(NaCl\)/, 'cada sustancia con su fórmula');
  assert.match(IONS_EXPLAINED, /AgNO₃ \+ NaCl → AgCl \+ NaNO₃/, 'y la reacción escrita');
  assert.doesNotMatch(IONS_EXPLAINED, /plomo|yoduro|cobre/);
  assert.ok(NOTES['muestras-ae'].html.includes(IONS_EXPLAINED));
});

test('misión 4: el terminal pide primero el sulfato de cobre y la tabla', () => {
  const s = freshState();
  assert.match(interact(s, 'terminal').line, /No tengo sulfato de cobre/);
  assert.equal(interact(s, 'frascos-ae').note, 'muestras-ae');
  // Sin la tabla de la misión 1 no se puede interpretar nada
  const noTable = freshState();
  interact(noTable, 'muestras'); neutralizeByColor(noTable);
  interact(noTable, 'armario-acidos'); reactCopper(noTable, 'H2SO4');
  assert.match(interact(noTable, 'terminal').line, /papel en blanco del escritorio/);
});

test('misión 4 completa: pruebas, intentos sin castigo y código de la vitrina', () => {
  const s = afterMission3();
  assert.match(currentStep(s).objective, /realiza las pruebas/);
  assert.equal(interact(s, 'vitrina').panel, 'vitrina');
  assert.equal(interact(s, 'terminal').panel, 'terminal');
  assert.equal(checkFlasks(s).right, 0, 'sin asignar nada');
  assert.deepEqual(runTests(s), ['pruebas']);
  assert.deepEqual(runTests(s), []);
  assert.match(currentStep(s).objective, /qué hay en cada frasco/);
  // Un intento con dos frascos cambiados
  const wrong = { ...ANSWER, A: ANSWER.E, E: ANSWER.A };
  for (const flask of FLASKS) assignFlask(s, flask, wrong[flask]);
  let check = checkFlasks(s);
  assert.deepEqual([check.right, check.total, check.done], [3, 5, false]);
  assert.equal(s.flags.mision4, undefined);
  assert.equal(s.notes.includes('codigo'), false);
  assert.throws(() => assignFlask(s, 'Z', 'KI'));
  assert.throws(() => assignFlask(s, 'A', 'agua'));
  assert.deepEqual(loadSave(JSON.stringify(s)).frascos, s.frascos, 'la asignación a medias se guarda');
  // Corregir
  assignFlask(s, 'A', ANSWER.A);
  assignFlask(s, 'E', ANSWER.E);
  check = checkFlasks(s);
  assert.equal(check.done, true);
  assert.deepEqual(check.newNotes, ['codigo']);
  assert.equal(s.flags.mision4, true);
  assert.match(NOTES.codigo.html, /2976/);
  assert.match(interact(s, 'terminal').line, /2976/);
  assert.match(currentStep(s).mission, /Misión 5/);
  assert.match(currentStep(s).hint, /2976/);
  assert.equal(countRight(s.frascos), 5);
  assignFlask(s, 'A', 'KI');
  assert.equal(s.frascos.A, ANSWER.A, 'ya no se puede deshacer');
});

test('la pista de la misión 4 da la solución correcta', () => {
  const hint = STEPS.find((x) => /qué hay en cada frasco/.test(x.objective)).hint;
  const words = { Na2CO3: 'carbonato de sodio', KI: 'yoduro de potasio', HCl: 'ácido clorhídrico', Pb: 'nitrato de plomo', NaOH: 'hidróxido de sodio' };
  for (const flask of FLASKS) assert.ok(hint.includes(`${flask} = ${words[ANSWER[flask]]}`), `frasco ${flask}`);
});

// --- Misión 5 -------------------------------------------------------------------

function afterMission4() {
  const s = afterMission3();
  interact(s, 'terminal');
  runTests(s);
  for (const flask of FLASKS) assignFlask(s, flask, ANSWER[flask]);
  checkFlasks(s);
  return s;
}

test('misión 5: la vitrina dice dónde conseguir el código y solo se abre con 2976', () => {
  assert.match(VITRINA_TEXT, /terminal de la sala de análisis/);
  assert.doesNotMatch(VITRINA_TEXT, /Ga|galio/i, 'la vitrina no dice cuál es el frasco');
  const s = afterMission4();
  assert.match(currentStep(s).objective, /almacén/);
  assert.equal(interact(s, 'vitrina').panel, 'vitrina');
  assert.equal(takeVial(s, 'Ga').ok, false, 'cerrada no se coge nada');
  for (const wrong of ['0000', '2977', '297', '', '29760']) {
    assert.equal(tryCode(s, wrong).ok, false, wrong);
    assert.equal(s.flags.vitrinaAbierta, undefined);
  }
  assert.equal(tryCode(s, '2976').ok, true);
  assert.equal(tryCode(s, '2976').ok, false, 'no se repite');
  assert.equal(s.inventory.includes('galio'), false, 'abrir no da el galio: hay que elegirlo');
  assert.equal(s.notes.includes('ficha-galio'), false);
  assert.match(currentStep(s).objective, /Coge el frasco de galio/);
  assert.equal(interact(s, 'vitrina').panel, 'vitrina', 'se puede cerrar y volver');
});

test('misión 5: seis frascos con solo el símbolo; hay que coger el Ga', () => {
  assert.deepEqual(VIALS.map((v) => v.symbol).sort(), ['Br', 'Ga', 'Hg', 'I', 'Na', 'S']);
  assert.notEqual(VIALS[0].symbol, 'Ga');
  const names = { Na: 'sodio', Br: 'bromo', Hg: 'mercurio', Ga: 'galio', S: 'azufre', I: 'yodo' };
  for (const vial of VIALS) assert.equal(vial.name, names[vial.symbol]);

  const s = afterMission4();
  tryCode(s, '2976');
  for (const vial of VIALS.filter((v) => v.symbol !== 'Ga')) {
    const pick = takeVial(s, vial.symbol);
    assert.equal(pick.ok, false);
    // La frase dice qué es, con su símbolo al lado, y no deja nada en el inventario
    assert.match(pick.line, new RegExp(`${vial.name} \\(${vial.symbol}\\)`));
    assert.equal(s.inventory.includes('galio'), false);
    assert.equal(s.flags.galioTomado, undefined);
  }
  assert.equal(takeVial(s, 'Xx').ok, false);
  const pick = takeVial(s, 'Ga');
  assert.equal(pick.ok, true);
  assert.deepEqual(pick.newNotes, ['ficha-galio']);
  assert.ok(s.inventory.includes('galio'));
  assert.equal(takeVial(s, 'Ga').ok, false, 'no se coge dos veces');
  assert.equal(s.inventory.filter((x) => x === 'galio').length, 1);
  assert.match(interact(s, 'vitrina').line, /ya lo tengo/);
  assert.match(currentStep(s).objective, /puerta de salida/);
});

test('una partida guardada con la vitrina ya abierta conserva el galio', () => {
  const old = afterMission4();
  old.flags.vitrinaAbierta = true;
  old.inventory.push('galio');
  const s = loadSave(JSON.stringify(old));
  assert.equal(s.flags.galioTomado, true);
  assert.match(currentStep(s).objective, /puerta de salida/);
});

test('misión 5: la ficha del galio tiene los datos reales', () => {
  const ficha = NOTES['ficha-galio'].html;
  assert.match(ficha, /<b>Ga<\/b>/);
  assert.match(ficha, /Número atómico<\/td><td>31/);
  assert.match(ficha, /metal plateado/);
  assert.match(ficha, /29,76 °C/);
  assert.match(ficha, /quebradizo el aluminio \(Al\)/);
  assert.match(ficha, /No lo disuelve/);
});

test('misión 5: sin galio la puerta solo informa; con galio se usa, se espera y se escapa', () => {
  const before = afterMission4();
  assert.equal(interact(before, 'puerta').note, 'puerta');
  assert.throws(() => breakLock(before));

  const s = afterMission4();
  tryCode(s, '2976');
  takeVial(s, 'Ga');
  assert.equal(interact(s, 'puerta').panel, 'salida');
  // La narración: fundir a 29,76 °C, aplicar, esperar y quebrarse (no disolverse)
  const story = EXIT_STEPS.map((x) => x.text).join(' ');
  assert.match(story, /29,76 °C/);
  assert.match(story, /se funde/);
  assert.equal(EXIT_STEPS.filter((x) => x.wait).length, 1);
  assert.match(EXIT_STEPS.find((x) => x.wait).text, /Ahora, a esperar un momento/);
  assert.match(story, /quebradizo/);
  assert.match(story, /se quiebra/);
  assert.match(story, /cerradura/);
  assert.deepEqual(EXIT_STEPS.map((x) => x.stage), ['fundido', 'aplicado', 'agrietando', 'roto'], 'la vista de cerca sigue la narración');
  assert.doesNotMatch(JSON.stringify([NOTES.puerta, NOTES.galio, EXIT_STEPS]), /pestillo|candado/);
  assert.doesNotMatch(story, /disuelve el aluminio|derrite el aluminio/);
  assert.match(MISSION_5_DONE, /no disolvió la cerradura/);
  assert.equal(s.flags.escapado, undefined, 'abrir el panel no cambia nada: se puede cerrar y repetir');
  breakLock(s);
  assert.equal(s.flags.escapado, true);
  assert.equal(s.flags.mision5, true);
  assert.equal(s.inventory.includes('galio'), false);
  assert.match(interact(s, 'puerta').line, /abierta/);
  assert.match(currentStep(s).objective, /Has escapado/);
  assert.equal(loadSave(JSON.stringify(s)).flags.escapado, true);
});

test('partida completa de principio a fin, en el orden previsto', () => {
  const s = afterMission4();
  tryCode(s, '2976');
  takeVial(s, 'Ga');
  breakLock(s);
  for (const flag of ['mision1', 'mision2', 'mision3', 'mision4', 'mision5', 'escapado']) assert.equal(s.flags[flag], true, flag);
  assert.equal(new Set(s.notes).size, s.notes.length, 'ninguna entrada repetida en el cuaderno');
  for (const id of ['puerta', 'galio', 'inventario', 'tabla', 'indicador', 'sulfato', 'muestras-ae', 'pruebas', 'codigo', 'ficha-galio']) assert.ok(s.notes.includes(id), id);
  assert.deepEqual(s.inventory, ['sulfato-cobre']);
});

// --- Ambientación -----------------------------------------------------------------

test('la decoración no añade colisiones ni objetos: el plano sigue siendo el mismo', async () => {
  const lab = await import('../src/lab.js');
  assert.equal(lab.buildColliders().length, lab.WALLS.length + 1 + lab.FURNITURE.length);
  assert.equal(lab.FURNITURE.length, 10);
  assert.equal(lab.INTERACTABLES.length, 14); // los 13 de las misiones y la tabla periódica, que solo se consulta
});

// --- Tabla periódica ----------------------------------------------------------------

test('tabla periódica: 118 elementos, cada casilla en su sitio y datos correctos', async () => {
  const { ELEMENTS, CATEGORIES, periodicCells } = await import('../src/elements.js');
  assert.equal(ELEMENTS.length, 118);
  assert.equal(new Set(ELEMENTS.map((e) => e.symbol)).size, 118);
  assert.equal(new Set(ELEMENTS.map((e) => e.name)).size, 118);
  for (const e of ELEMENTS) assert.ok(CATEGORIES[e.category] && e.name && e.mass && e.state, e.symbol);

  // La disposición y los datos coinciden: mismo símbolo para cada número, sin casillas repetidas
  const cells = periodicCells();
  assert.equal(cells.length, 118);
  for (const cell of cells) assert.equal(ELEMENTS[cell.number - 1].symbol, cell.symbol, `número ${cell.number}`);
  assert.equal(new Set(cells.map((c) => `${c.col},${c.row}`)).size, 118);

  const get = (symbol) => ELEMENTS.find((e) => e.symbol === symbol);
  assert.deepEqual([get('H').number, get('Fe').number, get('Au').number, get('U').number, get('Og').number], [1, 26, 79, 92, 118]);
  assert.deepEqual(get('Ga'), { number: 31, symbol: 'Ga', name: 'Galio', mass: '69,723 u', category: 'om', state: 'sólido' });
  assert.deepEqual([get('Al').number, get('Al').name, get('Al').mass], [13, 'Aluminio', '26,982 u']);
  assert.deepEqual([get('Br').state, get('Hg').state, get('O').state, get('Cs').state], ['líquido', 'líquido', 'gas', 'sólido']);
  assert.match(get('Tc').mass, /\(98\) u/);
  assert.match(get('Og').state, /desconocido/);
  const place = (symbol) => { const c = cells.find((x) => x.symbol === symbol); return [c.col, c.row]; };
  assert.deepEqual([place('H'), place('He'), place('Ga'), place('Al'), place('La'), place('Og')], [[1, 0], [18, 0], [13, 3], [13, 2], [3, 7], [18, 6]]);

  // Los frascos de la vitrina se llaman igual que en la tabla
  for (const vial of VIALS) assert.equal(get(vial.symbol).name.toLowerCase(), vial.name);
});

test('la tabla periódica solo se consulta: no cambia la partida', () => {
  const s = freshState();
  const before = JSON.stringify(s);
  const result = interact(s, 'tabla-periodica');
  assert.equal(result.panel, 'tabla-periodica');
  assert.deepEqual(result.newNotes, []);
  assert.equal(JSON.stringify(s), before);
});

// --- Pistas por partes ------------------------------------------------------------

test('pistas: cada paso ayuda por partes, la primera orienta sin dar la solución', () => {
  for (const step of STEPS) {
    assert.ok(step.hints.length >= 1 && step.hints.every((h) => h.length > 40), step.objective);
    assert.equal(step.hint, step.hints.at(-1));
  }
  // Todos los pasos menos el final tienen al menos dos ayudas
  for (const step of STEPS.slice(0, -1)) assert.ok(step.hints.length >= 2, step.objective);
  const first = (pattern) => STEPS.find((x) => pattern.test(x.objective)).hints[0];
  assert.doesNotMatch(first(/ácido correcto/), /sulfúrico|H₂SO₄/);
  assert.doesNotMatch(first(/qué hay en cada frasco/), /A = |B = /);
  assert.doesNotMatch(first(/Ve al almacén y ábrela/), /2976/);
  assert.doesNotMatch(first(/Coge el frasco de galio/), /«Ga»/);
  assert.doesNotMatch(first(/Neutraliza las cinco muestras/), /añade gotas de base/);
});

test('pistas: se piden de una en una, sin límite, y cada paso empieza de nuevo', () => {
  const s = freshState();
  assert.equal(hintLevel(s), 1);
  assert.equal(moreHint(s), 2);
  assert.equal(moreHint(s), 2, 'no pasa de la última');
  assert.equal(loadSave(JSON.stringify(s)).hints[0], 2, 'se guarda con la partida');
  interact(s, 'puerta');
  assert.equal(hintLevel(s), 1, 'al avanzar, el paso siguiente empieza por su primera ayuda');
  // Una partida guardada antes de este cambio sigue cargando
  const old = freshState();
  delete old.hints;
  assert.equal(hintLevel(loadSave(JSON.stringify(old))), 1);

  const m2 = afterMission2();
  interact(m2, 'armario-acidos');
  interact(m2, 'nota-sal');
  assert.match(currentStep(m2).objective, /ácido correcto/);
  assert.equal(currentStep(m2).hints.length, 3);
  assert.equal(moreHint(m2), 2);
  assert.equal(moreHint(m2), 3);
});

// --- Sonidos ----------------------------------------------------------------------

test('sonidos: lo bloqueado, lo que se recoge y el armario dicen qué suena', () => {
  const s = freshState();
  assert.equal(interact(s, 'armario-acidos').sound, 'locked');
  assert.equal(interact(s, 'placa').sound, 'locked');
  assert.equal(interact(s, 'terminal').sound, 'locked');
  assert.equal(interact(s, 'papel').sound, 'paper');
  const m2 = afterMission2();
  assert.equal(interact(m2, 'armario-acidos').sound, 'cabinet');
  assert.equal(interact(m2, 'armario-acidos').sound, undefined, 'vacío ya no suena');
});

// --- Secretos -----------------------------------------------------------------------

test('secretos: son tres, con sus textos exactos, y no forman parte del juego', async () => {
  const { SECRETS, STICKY_119 } = await import('../src/eggs.js');
  const lab = await import('../src/lab.js');
  assert.deepEqual(SECRETS.map((s) => s.text), [
    'Experimento n.º 47. Otra vez falló. Voy a probar de nuevo hasta que salga.',
    'El elemento 119 todavía no tiene un nombre oficial reconocido. Quizás algún día alguien encuentre la forma de incorporarlo a esta tabla.',
    'Estado del gato: no disponible hasta que alguien abra la caja.',
  ]);
  assert.equal(STICKY_119, '¿Alguien ha visto el elemento 119?');
  // No están entre los objetos que se usan (los que llevan punto de luz y aviso) ni añaden colisiones
  for (const secret of SECRETS) assert.equal(lab.INTERACTABLES.some((item) => item.id === secret.id), false);
  assert.equal(lab.INTERACTABLES.length, 14);
  assert.equal(lab.buildColliders().length, lab.WALLS.length + 1 + lab.FURNITURE.length);
  // Todos en el laboratorio principal, y el vaso sobre el mesón central
  for (const secret of SECRETS) assert.equal(lab.roomAt(secret.x, secret.y).id, 'lab');
  const [x1, y1, x2, y2] = lab.FURNITURE.find((f) => f.id === 'meson-central').rect;
  assert.ok(SECRETS[0].x > x1 && SECRETS[0].x < x2 && SECRETS[0].y > y1 && SECRETS[0].y < y2);
  // Ninguna pista ni objetivo los menciona
  assert.doesNotMatch(JSON.stringify(STEPS.map((s) => [s.objective, s.hints])), /119|gato|n\.º 47/i);
});

// --- Explicaciones cortas con «Leer más» -------------------------------------------

test('las notas largas muestran lo imprescindible y dejan el resto en «Leer más»', () => {
  const visible = (html) => html.replace(/<details[\s\S]*?<\/details>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const hidden = (html) => (html.match(/<details[\s\S]*?<\/details>/g) || []).join(' ');

  const ph = NOTES.indicador.html;
  assert.match(visible(ph), /rojo, naranja o amarillo , ácida; verde , neutra; azul o violeta , básica/);
  assert.match(visible(ph), /Hay que neutralizarlas[\s\S]*una muestra ácida se neutraliza añadiéndole base, y una básica, añadiéndole ácido/);
  assert.match(hidden(ph), /Leer más[\s\S]*indicador universal[\s\S]*pH[\s\S]*0 a 14[\s\S]*iones[\s\S]*H⁺[\s\S]*OH⁻/);

  const sal = NOTES['nota-sal'].html;
  assert.match(visible(sal), /sulfato de cobre\(II\), CuSO₄/);
  assert.match(visible(sal), /clorhídrico → cloruro/);
  assert.doesNotMatch(visible(sal), /sulfúrico|H₂SO₄/, 'la parte visible no dice qué ácido es');
  assert.match(hidden(sal), /Cu\(OH\)₂ \+ H₂SO₄ → CuSO₄ \+ 2H₂O/);

  assert.doesNotMatch(visible(IONS_EXPLAINED), /iones|AgNO₃/);
  assert.match(hidden(IONS_EXPLAINED), /iones[\s\S]*Ejemplo/);

  // A la vista quedan como mucho unas tres líneas
  for (const html of [ph, sal, IONS_EXPLAINED]) assert.ok(visible(html).length < 330, `${visible(html).length} caracteres`);
});

// --- Idiomas -------------------------------------------------------------------------

test('inglés: los textos tienen la misma forma que en español', async () => {
  const es = await import('../src/content.es.js');
  const en = await import('../src/content.en.js');
  assert.deepEqual(Object.keys(en).sort(), Object.keys(es).sort());
  assert.deepEqual(Object.keys(en.NOTES), Object.keys(es.NOTES));
  assert.deepEqual(Object.keys(en.LINES), Object.keys(es.LINES));
  assert.equal(en.STEPS.length, es.STEPS.length);
  en.STEPS.forEach((step, i) => {
    assert.equal(String(step.when), String(es.STEPS[i].when), `paso ${i}`);
    assert.equal(step.hints.length, es.STEPS[i].hints.length, `ayudas del paso ${i}`);
  });
  const data = (list, text) => list.map((item) => Object.fromEntries(Object.entries(item).filter(([key]) => !text.includes(key))));
  assert.deepEqual(data(en.ACIDS, ['name', 'result']), data(es.ACIDS, ['name', 'result']));
  assert.deepEqual(data(en.VIALS, ['name', 'wrong']), data(es.VIALS, ['name', 'wrong']));
  assert.deepEqual(data(en.EXIT_STEPS, ['text']), data(es.EXIT_STEPS, ['text']));
  assert.deepEqual(en.MIX_SIGNALS.map((row) => [row[0], row[3]]), es.MIX_SIGNALS.map((row) => [row[0], row[3]]));
  assert.equal(en.VIAL_TARGET, es.VIAL_TARGET);
  // Mismas fórmulas en cada nota y en cada ayuda
  const formulas = (text) => (text.match(/[A-Z][A-Za-z()]*[₀-₉⁺⁻²³·][A-Za-z0-9()₀-₉⁺⁻²³·]*/g) || []).sort();
  for (const id of Object.keys(es.NOTES)) assert.deepEqual(formulas(en.NOTES[id].html), formulas(es.NOTES[id].html), `nota ${id}`);
  en.STEPS.forEach((step, i) => assert.deepEqual(formulas(step.hints.join(' ')), formulas(es.STEPS[i].hints.join(' ')), `paso ${i}`));
  // Y los mismos «Leer más»
  for (const id of Object.keys(es.NOTES)) assert.equal(en.NOTES[id].html.split('<details').length, es.NOTES[id].html.split('<details').length);
  assert.match(en.NOTES['ficha-galio'].html, /29\.76 °C/);
  assert.match(en.TABLE_HTML, /chick-yellow/);
});

test('inglés: con el idioma en inglés no queda texto en español', async () => {
  const { execFileSync } = await import('node:child_process');
  const script = `
    Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => 'en' }, configurable: true });
    const [content, lab, analysis, elements, eggs, core, signs] = await Promise.all(
      ['content', 'lab', 'analysis', 'elements', 'eggs', 'core', 'signs'].map((name) => import('./src/' + name + '.js')));
    console.log(JSON.stringify({
      title: content.GAME_TITLE,
      text: JSON.stringify([content, lab.ROOMS, lab.INTERACTABLES.map((i) => [i.label, i.verb]), analysis.SUBSTANCES, analysis.OBSERVATIONS,
        analysis.candidatesHtml(), analysis.resultsHtml(), analysis.explanationHtml(), elements.ELEMENTS, elements.CATEGORIES, eggs.SECRETS, eggs.STICKY_119,
        [1, 4, 5, 7, 9, 12].map(core.phColorName)]),
      signs: ['SALIDA', 'ALMACÉN', 'SALA DE ANÁLISIS', 'ÁCIDOS', 'Cu(OH)₂'].map(signs.tr),
      gallium: elements.ELEMENTS[30],
    }));`;
  const out = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', script], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }));
  assert.equal(out.title, 'Escape the Lab');
  assert.doesNotMatch(out.text, /[áéíóúñ¿¡«»]/);
  assert.deepEqual(out.signs, ['EXIT', 'STOREROOM', 'ANALYSIS ROOM', 'ACIDS', 'Cu(OH)₂']);
  assert.deepEqual([out.gallium.name, out.gallium.mass, out.gallium.state], ['Gallium', '69.723 u', 'solid']);
});
