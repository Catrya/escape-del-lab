// Misión 4: la química de los cinco frascos sin etiqueta.
// Todo sale de una sola tabla de reacciones reales (REACTIONS): los resultados que
// muestra el terminal, la comprobación y las pruebas de que la solución es única.
// Este archivo no depende de ningún otro.

export const FLASKS = ['A', 'B', 'C', 'D', 'E'];

// Las cinco sustancias, todas incoloras en disolución. "clue" dice qué lleva cada una,
// para poder relacionarla con la tabla de referencia de la misión 1.
export const SUBSTANCES = [
  { id: 'KI', name: 'Yoduro de potasio', formula: 'KI', clue: 'lleva yoduro (I⁻)' },
  { id: 'Pb', name: 'Nitrato de plomo(II)', formula: 'Pb(NO₃)₂', clue: 'lleva plomo (Pb²⁺)' },
  { id: 'NaOH', name: 'Hidróxido de sodio', formula: 'NaOH', clue: 'es una base (OH⁻)' },
  { id: 'Na2CO3', name: 'Carbonato de sodio', formula: 'Na₂CO₃', clue: 'lleva carbonato (CO₃²⁻)' },
  { id: 'HCl', name: 'Ácido clorhídrico', formula: 'HCl', clue: 'es un ácido y lleva cloruro (Cl⁻)' },
];

// El reactivo de prueba que el jugador preparó en la misión 3.
export const REAGENT = 'CuSO4';

// Qué hay de verdad en cada frasco.
export const ANSWER = { A: 'Na2CO3', B: 'KI', C: 'HCl', D: 'Pb', E: 'NaOH' };

export const VITRINA_CODE = '2976';

// Lo que se ve al mezclar. color = muestra de color que acompaña al texto.
export const OBSERVATIONS = {
  nada: { text: 'sin cambio a la vista', color: 'transparent' },
  tibio: { text: 'sin cambio a la vista; el tubo se entibia', color: 'transparent' },
  burbujas: { text: 'burbujas de gas', color: '#dfeff5' },
  blanco: { text: 'sólido blanco', color: '#f2f2ee' },
  amarillo: { text: 'sólido amarillo pollito', color: '#f6d22e' },
  marron: { text: 'la mezcla se vuelve marrón y turbia', color: '#7a4a22' },
  'azul-palido': { text: 'sólido azul pálido', color: '#9fd0ea' },
  'azul-verdoso': { text: 'sólido azul verdoso', color: '#5fb7a8' },
};

const pairKey = (a, b) => [a, b].sort().join('+');

// Reacciones reales entre las seis sustancias. Las parejas que no aparecen no dan cambio visible.
const REACTIONS = {
  [pairKey('Pb', 'KI')]: 'amarillo', //        Pb²⁺ + 2I⁻ → PbI₂(s)
  [pairKey('Pb', 'Na2CO3')]: 'blanco', //      PbCO₃(s)
  [pairKey('Pb', 'NaOH')]: 'blanco', //        Pb(OH)₂(s)
  [pairKey('Pb', 'HCl')]: 'blanco', //         PbCl₂(s), con disoluciones concentradas
  [pairKey('Pb', 'CuSO4')]: 'blanco', //       PbSO₄(s)
  [pairKey('HCl', 'Na2CO3')]: 'burbujas', //   CO₂(g)
  [pairKey('HCl', 'NaOH')]: 'tibio', //        neutralización: sal soluble y agua
  [pairKey('CuSO4', 'KI')]: 'marron', //       2Cu²⁺ + 4I⁻ → 2CuI(s) + I₂
  [pairKey('CuSO4', 'NaOH')]: 'azul-palido', // Cu(OH)₂(s)
  [pairKey('CuSO4', 'Na2CO3')]: 'azul-verdoso', // carbonato básico de cobre(s)
};

/** Qué se observa al mezclar dos sustancias (identificadores). */
export function observe(a, b) {
  return REACTIONS[pairKey(a, b)] ?? 'nada';
}

/**
 * Resultados de todas las pruebas para un reparto de sustancias en los frascos:
 * cada frasco con el reactivo, y cada pareja de frascos entre sí.
 */
export function testResults(contents = ANSWER) {
  const withReagent = FLASKS.map((flask) => ({ flask, result: observe(contents[flask], REAGENT) }));
  const pairs = [];
  for (let i = 0; i < FLASKS.length; i++) {
    for (let j = i + 1; j < FLASKS.length; j++) {
      pairs.push({ a: FLASKS[i], b: FLASKS[j], result: observe(contents[FLASKS[i]], contents[FLASKS[j]]) });
    }
  }
  return { withReagent, pairs };
}

/** Cuántos frascos están bien identificados en una asignación { A: 'KI', ... }. */
export function countRight(assignment) {
  return FLASKS.filter((flask) => assignment[flask] === ANSWER[flask]).length;
}

/** Todos los repartos posibles que darían exactamente los mismos resultados (debe ser solo uno). */
export function consistentAssignments() {
  const target = JSON.stringify(testResults(ANSWER));
  const ids = SUBSTANCES.map((s) => s.id);
  const found = [];
  const permute = (rest, chosen) => {
    if (!rest.length) {
      const contents = Object.fromEntries(FLASKS.map((flask, i) => [flask, chosen[i]]));
      if (JSON.stringify(testResults(contents)) === target) found.push(contents);
      return;
    }
    rest.forEach((id, i) => permute([...rest.slice(0, i), ...rest.slice(i + 1)], [...chosen, id]));
  };
  permute(ids, []);
  return found;
}

// --- Textos generados a partir de los datos -----------------------------------

const chip = (result) => `<i class="chip" style="background:${OBSERVATIONS[result].color}"></i>`;
const row = (label, result) => `<tr><td>${label}</td><td>${chip(result)}${OBSERVATIONS[result].text}</td></tr>`;
const substance = (id) => SUBSTANCES.find((s) => s.id === id);

export function candidatesHtml() {
  const items = SUBSTANCES.map((s) => `<li><b>${s.name}, ${s.formula}</b>: ${s.clue}.</li>`).join('');
  return `<ul class="candidates">${items}</ul>`;
}

export function resultsHtml() {
  const { withReagent, pairs } = testResults();
  return `
    <h3>Cada frasco con tu sulfato de cobre</h3>
    <p class="saved">El sulfato de cobre lleva cobre (Cu²⁺) y sulfato (SO₄²⁻).</p>
    <table class="ref results">${withReagent.map((t) => row(`${t.flask} + sulfato de cobre`, t.result)).join('')}</table>
    <h3>Los frascos entre sí</h3>
    <table class="ref results">${pairs.map((t) => row(`${t.a} + ${t.b}`, t.result)).join('')}</table>`;
}

// Por qué cada frasco es lo que es, en una frase.
const REASONS = {
  Na2CO3: 'burbujeó con el ácido y dio un sólido azul verdoso con el cobre.',
  KI: 'dio el sólido amarillo pollito con el plomo y se puso marrón con el cobre.',
  HCl: 'fue el único que no cambió con el sulfato de cobre, y el que hizo burbujear al carbonato.',
  Pb: 'dio sólido blanco con casi todo y el amarillo pollito con el yoduro.',
  NaOH: 'dio el sólido azul pálido con el cobre: el mismo hidróxido de cobre de la misión anterior.',
};

export function explanationHtml() {
  const lines = FLASKS.map((flask) => {
    const s = substance(ANSWER[flask]);
    return `<tr><td><b>${flask}</b> · ${s.name}, ${s.formula}</td><td>${REASONS[s.id]}</td></tr>`;
  }).join('');
  return `<table class="ref">${lines}</table>`;
}
