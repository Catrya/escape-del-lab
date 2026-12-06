// Textos del juego en el idioma elegido. Los textos están en content.es.js (español)
// y content.en.js (inglés); los dos archivos tienen exactamente la misma forma.
import { LANG } from './lang.js';
import * as es from './content.es.js';
import * as en from './content.en.js';

const content = LANG === 'en' ? en : es;

export const {
  GAME_TITLE, ION_COLORS, MIX_SIGNALS, MIX_TABLE_HTML, TABLE_HTML, IONS_EXPLAINED, NOTES, LINES,
  MISSION_1_DONE, MISSION_2_DONE, ACIDS, CRYSTALLIZING, MISSION_3_DONE, MISSION_4_DONE,
  VITRINA_TEXT, VITRINA_OPEN, VITRINA_PICK, VIALS, VIAL_TARGET, VIAL_TAKEN,
  EXIT_INTRO, EXIT_STEPS, MISSION_5_DONE, ENDING, STEPS,
} = content;
