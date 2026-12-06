// Idioma del juego: español o inglés. Arranca en el del navegador; se cambia en Ajustes y se recuerda.
// Cambiarlo recarga la página: así los textos, las notas y los rótulos del 3D salen todos
// en el mismo idioma sin tener que rehacerlos uno a uno.

const KEY = 'escape-del-lab-idioma';
export const LANGUAGES = [['es', 'Español'], ['en', 'English']];

/**
 * Sin idioma elegido, se usa el del navegador: español si es uno de sus idiomas preferidos
 * antes que el inglés, e inglés para todos los demás. Fuera del navegador (pruebas), español.
 */
function detect() {
  if (typeof document === 'undefined' || typeof navigator === 'undefined') return 'es';
  const preferred = navigator.languages?.length ? navigator.languages : [navigator.language || ''];
  for (const tag of preferred) {
    const code = String(tag).slice(0, 2).toLowerCase();
    if (code === 'es' || code === 'en') return code;
  }
  return 'en';
}

function read() {
  try {
    const saved = globalThis.localStorage?.getItem(KEY);
    if (saved === 'en' || saved === 'es') return saved;
  } catch { /* sin almacenamiento: se decide por el navegador */ }
  return detect();
}

export const LANG = read();

/** Elige el texto según el idioma: t('Salida', 'Exit'). */
export const t = (es, en) => (LANG === 'en' ? en : es);

/** Guarda el idioma y recarga la página para aplicarlo. */
export function setLang(lang) {
  try { localStorage.setItem(KEY, lang); } catch { /* no se recuerda */ }
  location.reload();
}
