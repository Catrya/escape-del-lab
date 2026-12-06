// Misión 4: la química de los cinco frascos sin etiqueta.
// Todo sale de una sola tabla de reacciones reales (REACTIONS): los resultados que
// muestra el terminal, la comprobación y las pruebas de que la solución es única.
// Solo depende del idioma (lang.js).
import { t } from './lang.js';

export const FLASKS = ['A', 'B', 'C', 'D', 'E'];

// Las cinco sustancias, todas incoloras en disolución.
export const SUBSTANCES = [
  { id: 'KI', name: t('Yoduro de potasio', 'Potassium iodide'), formula: 'KI' },
  { id: 'Pb', name: t('Nitrato de plomo', 'Lead nitrate'), formula: 'Pb(NO₃)₂' },
  { id: 'NaOH', name: t('Hidróxido de sodio', 'Sodium hydroxide'), formula: 'NaOH' },
  { id: 'Na2CO3', name: t('Carbonato de sodio', 'Sodium carbonate'), formula: 'Na₂CO₃' },
  { id: 'HCl', name: t('Ácido clorhídrico', 'Hydrochloric acid'), formula: 'HCl' },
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
  nada: { text: t('sin cambio a la vista', 'no visible change'), color: 'transparent' },
  tibio: { text: t('sin cambio a la vista; el tubo se entibia', 'no visible change; the tube gets warm'), color: 'transparent' },
  burbujas: { text: t('burbujas de gas', 'gas bubbles'), color: '#dfeff5' },
  blanco: { text: t('sólido blanco', 'white solid'), color: '#f2f2ee' },
  amarillo: { text: t('sólido amarillo pollito', 'chick-yellow solid'), color: '#f6d22e' },
  marron: { text: t('la mezcla se vuelve marrón y turbia', 'the mixture turns brown and cloudy'), color: '#7a4a22' },
  'azul-palido': { text: t('sólido azul pálido', 'pale blue solid'), color: '#9fd0ea' },
  'azul-verdoso': { text: t('sólido azul verdoso', 'blue-green solid'), color: '#5fb7a8' },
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
  const label = (x) => (x === REAGENT ? t('sulfato de cobre (CuSO₄)', 'copper sulfate (CuSO₄)') : `${t('Frasco', 'Flask')} ${x}`);
  const rows = testResults().map((t) => row(`${label(t.a)} + ${label(t.b)}`, t.result)).join('');
  return `<table class="ref results">${rows}</table>`;
}

// Por qué cada frasco es lo que es, en una frase.
const REASONS = {
  Na2CO3: t('con el sulfato de cobre (CuSO₄) dio un sólido azul verdoso, carbonato de cobre (CuCO₃), y burbujeó con el ácido.',
    'with copper sulfate (CuSO₄) it gave a blue-green solid, copper carbonate (CuCO₃), and it bubbled with the acid.'),
  KI: t('se puso marrón con el sulfato de cobre (CuSO₄) por el yoduro de cobre (CuI), y con el plomo dio el sólido amarillo pollito, yoduro de plomo (PbI₂).',
    'it turned brown with copper sulfate (CuSO₄) because of copper iodide (CuI), and with the lead it gave the chick-yellow solid, lead iodide (PbI₂).'),
  HCl: t('fue el único que no cambió con el sulfato de cobre (CuSO₄), y el que hizo burbujear al carbonato: el gas es dióxido de carbono (CO₂).',
    'it was the only one that did not change with copper sulfate (CuSO₄), and the one that made the carbonate bubble: the gas is carbon dioxide (CO₂).'),
  Pb: t('dio un sólido blanco con el sulfato de cobre (CuSO₄), sulfato de plomo (PbSO₄), y el amarillo pollito con el yoduro, yoduro de plomo (PbI₂).',
    'it gave a white solid with copper sulfate (CuSO₄), lead sulfate (PbSO₄), and the chick yellow with the iodide, lead iodide (PbI₂).'),
  NaOH: t('dio un sólido azul pálido con el sulfato de cobre (CuSO₄): hidróxido de cobre, Cu(OH)₂, el mismo de la misión anterior.',
    'it gave a pale blue solid with copper sulfate (CuSO₄): copper hydroxide, Cu(OH)₂, the same one as in the previous mission.'),
};

export function explanationHtml() {
  const lines = FLASKS.map((flask) => {
    const s = substance(ANSWER[flask]);
    return `<tr><td><b>${flask}</b> · ${s.name}, ${s.formula}</td><td>${REASONS[s.id]}</td></tr>`;
  }).join('');
  return `<table class="ref">${lines}</table>`;
}
