// Misión 4: la química de los cinco frascos sin etiqueta.
// Todo sale de una sola tabla de reacciones reales (REACTIONS): los resultados que
// muestra el terminal, la comprobación y las pruebas de que la solución es única.
// Este archivo no depende de ningún otro.

export const FLASKS = ['A', 'B', 'C', 'D', 'E'];

// Las cinco sustancias, todas incoloras en disolución.
export const SUBSTANCES = [
  { id: 'KI', name: 'Yoduro de potasio', formula: 'KI' },
  { id: 'Pb', name: 'Nitrato de plomo', formula: 'Pb(NO₃)₂' },
  { id: 'NaOH', name: 'Hidróxido de sodio', formula: 'NaOH' },
  { id: 'Na2CO3', name: 'Carbonato de sodio', formula: 'Na₂CO₃' },
  { id: 'HCl', name: 'Ácido clorhídrico', formula: 'HCl' },
];

// El reactivo de prueba que el jugador preparó en la misión 3.
export const REAGENT = 'CuSO4';

// Qué hay de verdad en cada frasco.
export const ANSWER = { A: 'Na2CO3', B: 'KI', C: 'HCl', D: 'Pb', E: 'NaOH' };

export const VITRINA_CODE = '2976';

// Las pruebas que muestra el terminal: pocas, para no marear (como mucho 10).
// Cada frasco con el sulfato de cobre, y solo dos parejas de frascos entre sí.
export const TESTS = [
  ['A', REAGENT], ['B', REAGENT], ['C', REAGENT], ['D', REAGENT], ['E', REAGENT],
  ['B', 'D'], ['A', 'C'],
];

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

/** Resultados de las pruebas del terminal para un reparto de sustancias en los frascos. */
export function testResults(contents = ANSWER) {
  const what = (x) => (x === REAGENT ? REAGENT : contents[x]);
  return TESTS.map(([a, b]) => ({ a, b, result: observe(what(a), what(b)) }));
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
  const items = SUBSTANCES.map((s) => `<li>${s.name}, ${s.formula}</li>`).join('');
  return `<ul class="candidates">${items}</ul>`;
}

export function resultsHtml() {
  const label = (x) => (x === REAGENT ? 'sulfato de cobre (CuSO₄)' : `Frasco ${x}`);
  const rows = testResults().map((t) => row(`${label(t.a)} + ${label(t.b)}`, t.result)).join('');
  return `<table class="ref results">${rows}</table>`;
}

// Por qué cada frasco es lo que es, en una frase.
const REASONS = {
  Na2CO3: 'con el sulfato de cobre (CuSO₄) dio un sólido azul verdoso, carbonato de cobre (CuCO₃), y burbujeó con el ácido.',
  KI: 'se puso marrón con el sulfato de cobre (CuSO₄) por el yoduro de cobre (CuI), y con el plomo dio el sólido amarillo pollito, yoduro de plomo (PbI₂).',
  HCl: 'fue el único que no cambió con el sulfato de cobre (CuSO₄), y el que hizo burbujear al carbonato: el gas es dióxido de carbono (CO₂).',
  Pb: 'dio un sólido blanco con el sulfato de cobre (CuSO₄), sulfato de plomo (PbSO₄), y el amarillo pollito con el yoduro, yoduro de plomo (PbI₂).',
  NaOH: 'dio un sólido azul pálido con el sulfato de cobre (CuSO₄): hidróxido de cobre, Cu(OH)₂, el mismo de la misión anterior.',
};

export function explanationHtml() {
  const lines = FLASKS.map((flask) => {
    const s = substance(ANSWER[flask]);
    return `<tr><td><b>${flask}</b> · ${s.name}, ${s.formula}</td><td>${REASONS[s.id]}</td></tr>`;
  }).join('');
  return `<table class="ref">${lines}</table>`;
}
