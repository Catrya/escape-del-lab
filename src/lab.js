// Plano del laboratorio. Todo en metros, visto desde arriba:
// x crece hacia el este, y hacia el norte, z es la altura.
// Este archivo solo contiene datos y geometría 2D; no depende de Three.js.
import { t } from './lang.js';

export const WALL_HEIGHT = 3;
export const WALL_THICKNESS = 0.2;
export const DOOR_HEIGHT = 2.15;

export const START = { pos: [1.3, 4.6], yaw: -Math.PI / 2 }; // mirando al este

// Salas: rect = [x1, y1, x2, y2]
export const ROOMS = [
  { id: 'lab', name: t('Laboratorio principal', 'Main laboratory'), rect: [0, 0, 10, 8] },
  { id: 'analisis', name: t('Sala de análisis', 'Analysis room'), rect: [10, 4, 14, 8] },
  { id: 'almacen', name: t('Almacén', 'Storeroom'), rect: [10, 0, 14, 4] },
];

// Tramos de pared [x1, y1, x2, y2], ya cortados donde hay un paso.
export const WALLS = [
  // Laboratorio: sur (con el hueco de la puerta de salida), oeste y norte
  [0, 0, 4.4, 0], [5.6, 0, 10, 0],
  [0, 0, 0, 8],
  [0, 8, 14, 8],
  // Pared entre el laboratorio y las dos salas, con dos pasos
  [10, 0, 10, 1.5], [10, 2.5, 10, 5.5], [10, 6.5, 10, 8],
  // Salas del este
  [10, 4, 14, 4],
  [14, 0, 14, 8],
  [10, 0, 14, 0],
];

// Pasos abiertos entre salas (para dinteles y rótulos).
export const DOORWAYS = [
  { id: 'paso-almacen', axis: 'y', line: 10, center: 2, width: 1, sign: 'ALMACÉN' },
  { id: 'paso-analisis', axis: 'y', line: 10, center: 6, width: 1, sign: 'SALA DE ANÁLISIS' },
];

// La puerta de salida: cerrada hasta el final del juego.
export const EXIT_DOOR = { axis: 'x', line: 0, center: 5, width: 1.2 };

// Muebles. rect = huella en el suelo, height = altura, front = lado que da a la sala.
// Todos bloquean el paso.
export const FURNITURE = [
  { id: 'escritorio', front: 'east', kind: 'desk', rect: [0.25, 5.3, 1.75, 6.05], height: 0.76 },
  { id: 'meson-norte', front: 'south', kind: 'bench', rect: [1, 7.3, 9, 7.9], height: 0.9 },
  { id: 'meson-central', front: 'south', kind: 'bench', rect: [3.5, 3.4, 6.5, 4.6], height: 0.9 },
  { id: 'armario-acidos', front: 'east', kind: 'cabinet', rect: [0.1, 2.4, 0.6, 3.9], height: 2, color: 0xd9b23a, sign: 'ÁCIDOS' },
  { id: 'estante-lab', front: 'north', kind: 'shelf', rect: [6.6, 0.1, 9.4, 0.5], height: 2 },
  { id: 'meson-analisis', front: 'south', kind: 'bench', rect: [10.6, 7.3, 13.4, 7.9], height: 0.9 },
  { id: 'mesa-terminal', front: 'west', kind: 'desk', rect: [13.2, 5.2, 13.9, 6.8], height: 0.76 },
  { id: 'estante-almacen-sur', front: 'north', kind: 'shelf', rect: [10.5, 0.1, 13.5, 0.5], height: 2 },
  { id: 'estante-almacen-norte', front: 'south', kind: 'shelf', rect: [11.3, 3.5, 13.5, 3.9], height: 2 },
  { id: 'vitrina', front: 'west', kind: 'vitrina', rect: [13.35, 1.5, 13.9, 2.5], height: 1.9 },
];

// Objetos con los que se puede interactuar. x, y = posición; z = altura del objeto.
// "prop" indica qué dibuja world.js en ese punto; "face" hacia dónde mira si va en una pared.
export const INTERACTABLES = [
  { id: 'puerta', face: 'north', prop: 'pantalla', room: 'lab', x: 5.95, y: 0.12, z: 1.35, label: t('Pantalla de la puerta', 'Door screen'), verb: t('Examinar', 'Examine') },
  { id: 'inventario', face: 'west', prop: 'portapapeles', room: 'lab', x: 9.88, y: 4, z: 1.45, label: t('Inventario de reactivos', 'Reagent inventory'), verb: t('Leer', 'Read') },
  { id: 'tabla-periodica', prop: null, room: 'lab', x: 2.25, y: 0.12, z: 1.55, label: t('Tabla periódica', 'Periodic table'), verb: t('Consultar', 'Look up') },
  { id: 'papel', prop: 'papel', room: 'lab', x: 0.8, y: 5.65, z: 0.77, label: t('Papel en blanco', 'Blank paper'), verb: t('Recoger', 'Pick up') },
  { id: 'nota-limon', prop: 'nota', room: 'lab', x: 1.35, y: 5.7, z: 0.77, label: t('Nota manuscrita', 'Handwritten note'), verb: t('Leer', 'Read') },
  { id: 'placa', prop: 'placa', room: 'lab', x: 2.6, y: 7.6, z: 0.9, label: t('Placa calefactora', 'Hot plate'), verb: t('Usar', 'Use') },
  { id: 'nota-ph', prop: 'nota', room: 'lab', x: 3.85, y: 4, z: 0.9, label: t('Nota sobre las muestras', 'Note about the samples'), verb: t('Leer', 'Read') },
  { id: 'muestras', prop: 'frascos-ph', room: 'lab', x: 5.2, y: 4, z: 0.9, label: t('Cinco muestras', 'Five samples'), verb: t('Usar', 'Use') },
  { id: 'armario-acidos', prop: null, room: 'lab', x: 0.62, y: 3.15, z: 1.3, label: t('Armario de ácidos', 'Acid cabinet'), verb: t('Examinar', 'Examine') },
  { id: 'nota-sal', prop: 'nota', room: 'lab', x: 6.35, y: 7.6, z: 0.9, label: t('Nota sobre la sal azul', 'Note about the blue salt'), verb: t('Leer', 'Read') },
  { id: 'cobre', prop: 'frasco-cobre', room: 'lab', x: 7, y: 7.6, z: 0.9, label: t('Frasco de hidróxido de cobre', 'Jar of copper hydroxide'), verb: t('Usar', 'Use') },
  { id: 'frascos-ae', prop: 'frascos-ae', room: 'analisis', x: 12, y: 7.6, z: 0.9, label: t('Frascos A–E y su lista', 'Flasks A–E and their list'), verb: t('Examinar', 'Examine') },
  { id: 'terminal', face: 'west', prop: 'terminal', room: 'analisis', x: 13.5, y: 6, z: 0.76, label: t('Terminal de análisis', 'Analysis terminal'), verb: t('Usar', 'Use') },
  { id: 'vitrina', prop: null, room: 'almacen', x: 13.33, y: 2, z: 1.2, label: t('Vitrina de reactivos', 'Reagent case'), verb: t('Examinar', 'Examine') },
];

// ---------------------------------------------------------------------------
// Geometría 2D derivada

/** Caja [x1, y1, x2, y2] que ocupa un tramo de pared. */
export function wallBox([x1, y1, x2, y2]) {
  const t = WALL_THICKNESS / 2;
  return [Math.min(x1, x2) - t, Math.min(y1, y2) - t, Math.max(x1, x2) + t, Math.max(y1, y2) + t];
}

export function exitDoorBox() {
  const d = EXIT_DOOR;
  return [d.center - d.width / 2, d.line - 0.08, d.center + d.width / 2, d.line + 0.08];
}

/** Cajas que no se pueden atravesar. Las paredes van marcadas para la línea de visión. */
export function buildColliders({ exitOpen = false } = {}) {
  const boxes = WALLS.map((w) => ({ box: wallBox(w), wall: true }));
  if (!exitOpen) boxes.push({ box: exitDoorBox(), wall: true });
  for (const f of FURNITURE) boxes.push({ box: f.rect, wall: false, id: f.id });
  return boxes;
}

export function roomAt(x, y) {
  return ROOMS.find((r) => x >= r.rect[0] && x <= r.rect[2] && y >= r.rect[1] && y <= r.rect[3]) || null;
}
