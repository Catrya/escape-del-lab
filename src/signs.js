// Rótulos, carteles y textos pintados en el mundo 3D, en inglés.
// El código los escribe en español y "tr" busca aquí su traducción cuando el idioma es inglés.
import { LANG } from './lang.js';

const EN = {
  // Puertas y muebles
  'SALIDA': 'EXIT',
  'ALMACÉN': 'STOREROOM',
  'SALA DE ANÁLISIS': 'ANALYSIS ROOM',
  'ÁCIDOS': 'ACIDS',
  'BLOQUEADO': 'LOCKED',
  'ACCESO DENEGADO': 'ACCESS DENIED',
  'ABIERTO': 'OPEN',
  'IDENTIFIQUE': 'IDENTIFY',
  'LAS MUESTRAS A–E': 'SAMPLES A–E',
  // Carteles
  'TABLA PERIÓDICA DE LOS ELEMENTOS': 'PERIODIC TABLE OF THE ELEMENTS',
  'USA GAFAS': 'WEAR GOGGLES',
  'USA BATA': 'WEAR LAB COAT',
  'PLACA CALIENTE': 'HOT PLATE',
  'EXTINTOR': 'EXTINGUISHER',
  'BOTIQUÍN': 'FIRST AID',
  'LAVAOJOS': 'EYEWASH',
  'CORROSIVO': 'CORROSIVE',
  'INFLAMABLE': 'FLAMMABLE',
  'IRRITANTE': 'IRRITANT',
  'REACTIVOS SÓLIDOS': 'SOLID REAGENTS',
  'SALES Y DISOLUCIONES': 'SALTS AND SOLUTIONS',
  'SOLO PERSONAL': 'AUTHORIZED',
  'AUTORIZADO': 'STAFF ONLY',
  'ACCESO RESTRINGIDO': 'RESTRICTED ACCESS',
  'MUESTRAS ESPECIALES': 'SPECIAL SAMPLES',
  // Papeles
  'FICHA TÉCNICA': 'DATA SHEET',
  'PROTOCOLO': 'PROTOCOL',
  'FICHA DE SEGURIDAD': 'SAFETY SHEET',
  'TURNOS': 'SHIFTS',
  'CALIBRACIÓN': 'CALIBRATION',
  'REGISTRO': 'LOG',
  'MUESTRAS A–E': 'SAMPLES A–E',
  'NORMAS DEL LABORATORIO': 'LABORATORY RULES',
  'Usa siempre gafas y bata.': 'Always wear goggles and a coat.',
  'No comas ni bebas aquí.': 'Do not eat or drink here.',
  'Etiqueta todo lo que prepares.': 'Label everything you prepare.',
  'Los ácidos, en su armario.': 'Acids go in their cabinet.',
  'Lávate las manos al salir.': 'Wash your hands on leaving.',
  'Deja el material limpio.': 'Leave the glassware clean.',
  'Avisa de cualquier derrame.': 'Report any spill.',
  // Pizarra
  'ácido + base → sal + agua': 'acid + base → salt + water',
  '¡Lavar el material': 'Wash the glassware',
  'antes de irse!': 'before you leave!',
  'Pedido de reactivos: jueves': 'Reagent order: Thursday',
  'Calibrar balanza ✓': 'Calibrate balance ✓',
  '(ac)': '(aq)', // estado «acuoso» en las reacciones
  '6,022': '6.022', // número de Avogadro: coma decimal en español, punto en inglés
  // Secretos
  'n.º 47': 'no. 47',
  'otra vez…': 'again…',
  'no abrir': 'do not open',
  '¿ ? ?': '? ? ?',
};

/** Devuelve el rótulo en el idioma del juego. Lo que no está en la lista (fórmulas, símbolos) se deja igual. */
export const tr = (text) => (LANG === 'en' && typeof text === 'string' ? EN[text] ?? text : text);
