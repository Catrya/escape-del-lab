// Idioma del juego: español (por defecto) o inglés. Se elige en Ajustes y se recuerda.
// Cambiarlo recarga la página: así los textos, las notas y los rótulos del 3D salen todos
// en el mismo idioma sin tener que rehacerlos uno a uno.

const KEY = 'escape-del-lab-idioma';
export const LANGUAGES = [['es', 'Español'], ['en', 'English']];

function read() {
  try {
    const saved = globalThis.localStorage?.getItem(KEY);
    if (saved === 'en' || saved === 'es') return saved;
  } catch { /* sin almacenamiento: español */ }
  return 'es';
}

export const LANG = read();

/** Elige el texto según el idioma: t('Salida', 'Exit'). */
export const t = (es, en) => (LANG === 'en' ? en : es);

/** Guarda el idioma y recarga la página para aplicarlo. */
export function setLang(lang) {
  try { localStorage.setItem(KEY, lang); } catch { /* no se recuerda */ }
  location.reload();
}
