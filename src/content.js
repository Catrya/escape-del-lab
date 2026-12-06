// Todos los textos del juego: documentos, cuaderno, observaciones, objetivos y pistas.
// Mantenerlos aquí permite pulir la redacción sin tocar la lógica.

import { candidatesHtml, resultsHtml, explanationHtml, VITRINA_CODE } from './analysis.js';

export const GAME_TITLE = 'Escape del lab'; // título provisional

// --- Tabla de referencia (mensaje oculto de la misión 1) -------------------
// Tiene más datos de los que se usan: parte del juego es encontrar la línea útil.

export const ION_COLORS = [
  ['Cobre, Cu²⁺', 'azul'],
  ['Hierro, Fe³⁺', 'de amarillo a marrón, según las condiciones'],
  ['Níquel, Ni²⁺', 'verde'],
  ['Permanganato, MnO₄⁻', 'violeta intenso'],
  ['Yoduro, I⁻', 'incoloro'],
  ['Plomo, Pb²⁺', 'incoloro'],
  ['Sodio, Na⁺ · Potasio, K⁺', 'incoloros'],
  ['Carbonato, CO₃²⁻ · Sulfato, SO₄²⁻ · Cloruro, Cl⁻', 'incoloros'],
];

export const MIX_SIGNALS = [
  ['Plomo (Pb²⁺) + yoduro (I⁻)', 'sólido amarillo pollito'],
  ['Plomo (Pb²⁺) + sulfato (SO₄²⁻)', 'sólido blanco'],
  ['Plomo (Pb²⁺) + carbonato (CO₃²⁻)', 'sólido blanco'],
  ['Plomo (Pb²⁺) + una base (OH⁻)', 'sólido blanco'],
  ['Plomo (Pb²⁺) + cloruro (Cl⁻)', 'sólido blanco, si la disolución está concentrada'],
  ['Cobre (Cu²⁺) + una base (OH⁻)', 'sólido azul pálido'],
  ['Cobre (Cu²⁺) + yoduro (I⁻)', 'la mezcla se vuelve marrón y turbia'],
  ['Cobre (Cu²⁺) + carbonato (CO₃²⁻)', 'sólido azul verdoso'],
  ['Hierro (Fe³⁺) + una base (OH⁻)', 'sólido marrón óxido'],
  ['Plata (Ag⁺) + cloruro (Cl⁻)', 'sólido blanco'],
  ['Bario (Ba²⁺) + sulfato (SO₄²⁻)', 'sólido blanco'],
  ['Carbonato (CO₃²⁻) + un ácido', 'burbujas de gas'],
  ['Un ácido + una base', 'ningún cambio a la vista; la mezcla se entibia'],
];

const rows = (list) => list.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');

export const TABLE_HTML = `
  <p class="hand">Para quien se quede encerrado aquí: guarda esto. Lo vas a necesitar.</p>
  <h3>Colores en disolución</h3>
  <table class="ref">${rows(ION_COLORS)}</table>
  <h3>Qué se ve al mezclar</h3>
  <table class="ref">${rows(MIX_SIGNALS)}</table>
  <p class="hand">«Sólido» quiere decir que aparece algo que enturbia el líquido y acaba en el fondo.</p>`;

// --- Cuaderno de investigación ---------------------------------------------
// tag = sección bajo la que aparece en el cuaderno.

export const NOTES = {
  puerta: {
    tag: 'Documentos',
    title: 'Pantalla de la puerta',
    html: `
      <div class="screen-text">SISTEMA DE SEGURIDAD
<b>BLOQUEADO</b>
ACCESO DENEGADO

Mecanismo de cierre:
pestillo de aleación de aluminio</div>
      <p class="thought">Aluminio… El galio líquido lo vuelve quebradizo. Si hubiera galio en este laboratorio, podría romper ese pestillo.</p>`,
  },
  galio: {
    tag: 'Sustancias',
    title: 'Galio y aluminio',
    html: `
      <p>El <b>galio (Ga)</b> es un metal plateado que se funde con muy poco calor: basta el de una mano.</p>
      <p>Cuando el galio líquido toca una pieza de <b>aluminio</b>, se cuela dentro del metal y lo vuelve quebradizo. No lo disuelve, pero al rato la pieza se rompe con un golpe pequeño.</p>
      <p class="thought">El pestillo de la salida es de aluminio. Con galio, sale.</p>`,
  },
  inventario: {
    tag: 'Documentos',
    title: 'Inventario de reactivos',
    html: `
      <table class="ref">
        <tr><td>Ácidos: clorhídrico, sulfúrico, nítrico, fosfórico</td><td>Armario amarillo, laboratorio</td></tr>
        <tr><td>Hidróxido de cobre(II), Cu(OH)₂</td><td>Mesón norte, laboratorio</td></tr>
        <tr><td>Indicador universal</td><td>Mesón central, laboratorio</td></tr>
        <tr><td>Muestras A–E, sin identificar</td><td>Sala de análisis</td></tr>
        <tr><td><b>Galio, Ga — 1 muestra</b></td><td><b>Almacén, vitrina de acceso restringido</b></td></tr>
      </table>
      <p class="thought">Hay galio. Está en el almacén.</p>`,
  },
  'nota-limon': {
    tag: 'Documentos',
    title: 'Nota manuscrita',
    html: `
      <p class="hand">El papel no está en blanco. Lo escribí con zumo de limón.</p>
      <p class="hand">El zumo lleva ácido cítrico (C₆H₈O₇) y otros compuestos que, al secarse, no se ven. Con calor se transforman y se oscurecen antes de que el papel llegue a quemarse.</p>
      <p class="hand">Caliéntalo en la placa del mesón y léelo.</p>`,
  },
  indicador: {
    tag: 'Documentos',
    title: 'Nota sobre las cinco muestras',
    html: `
      <p class="hand">Las cinco muestras ya llevan unas gotas de <b>indicador universal</b>: un tinte que cambia de color según lo ácido o lo básico que sea un líquido. Eso se mide con el <b>pH</b>, una escala que va de 0 a 14.</p>
      <p class="hand">Rojo, naranja o amarillo: es ácido (pH bajo).<br>Verde: es neutro, cerca de pH 7, como el agua.<br>Azul o violeta: es básico (pH alto).</p>
      <p class="hand">Un ácido y una base se contrarrestan. Si la muestra es ácida, añade base; si es básica, añade ácido. Los dos frascos están muy diluidos, así que cada gota cambia el color solo un poco.</p>
      <p class="hand">Deja las cinco en verde. El armario de los ácidos no se abre hasta entonces.</p>`,
  },
  'nota-sal': {
    tag: 'Documentos',
    title: 'Nota sobre la sal azul',
    html: `
      <p class="hand">Para identificar las muestras de la sala de análisis hace falta <b>sulfato de cobre(II), CuSO₄</b>. Aquí no queda, pero se puede preparar.</p>
      <p class="hand">El sólido azul pálido del frasco es hidróxido de cobre(II), Cu(OH)₂. Es una base. Si le añades un ácido, los dos se neutralizan: se forma agua y una <b>sal</b>.</p>
      <p class="hand">Qué sal sale depende del ácido, y el nombre lo delata:<br>clorhídrico → cloruro · sulfúrico → sulfato<br>nítrico → nitrato · fosfórico → fosfato</p>
      <p class="hand">El sulfato de cobre se obtiene con ácido sulfúrico:<br>Cu(OH)₂ + H₂SO₄ → CuSO₄ + 2H₂O</p>`,
  },
  sulfato: {
    tag: 'Reacciones',
    title: 'Cómo obtuve el sulfato de cobre',
    html: `
      <p><b>Cu(OH)₂ + H₂SO₄ → CuSO₄ + 2H₂O</b></p>
      <p>Hidróxido de cobre(II) (una base) más ácido sulfúrico dan sulfato de cobre(II) (una sal) y agua. Una base y un ácido que se neutralizan siempre dan una sal y agua.</p>
      <p>El sólido azul pálido se deshizo y quedó un líquido azul. Al evaporarse el agua sobrante, la sal apareció en forma de cristales azules. Esos cristales todavía guardan algo de agua dentro (CuSO₄·5H₂O).</p>
      <p class="thought">Tengo sulfato de cobre: el reactivo de prueba que pide el terminal de la sala de análisis.</p>`,
  },
  'muestras-ae': {
    tag: 'Documentos',
    title: 'Lista de las muestras A–E',
    html: `
      <p>Una hoja pegada junto a los frascos:</p>
      <p>«Las etiquetas se perdieron. Los cinco frascos contienen estas cinco sustancias, una en cada uno, pero no sé en qué orden. Todas son líquidos transparentes.»</p>
      ${candidatesHtml()}`,
  },
  pruebas: {
    tag: 'Resultados',
    title: 'Resultados de las pruebas A–E',
    html: `<p>Lo que registró el terminal al mezclar unas gotas de cada frasco.</p>${resultsHtml()}`,
  },
  codigo: {
    tag: 'Resultados',
    title: 'Frascos identificados y código de la vitrina',
    html: `
      ${explanationHtml()}
      <p class="code-line">Código de la vitrina del galio: <b>${VITRINA_CODE}</b></p>
      <p class="thought">Con ese código puedo abrir la vitrina del almacén.</p>`,
  },
  tabla: {
    tag: 'Tablas de referencia',
    title: 'Tabla de referencia (mensaje oculto)',
    html: TABLE_HTML,
  },
};

// --- Observaciones cortas (aparecen como subtítulo, sin abrir nada) ---------

export const LINES = {
  despertar: 'Me duele la cabeza. Esto es un laboratorio… y no recuerdo haber entrado.',
  cuadernoActualizado: 'Cuaderno actualizado.',
  papelRecogido: 'Un papel en blanco. Qué raro: algunas zonas están rígidas, como si se hubiera mojado y secado.',
  placaSinPapel: 'Una placa calefactora. Funciona, pero no tengo nada que calentar.',
  placaHecha: 'La placa ya está fría. El mensaje que reveló está en el cuaderno.',
  muestrasHechas: 'Las cinco muestras están en verde. No hace falta tocarlas más.',
  armarioAcidos: 'Armario de ácidos, cerrado. Un letrero en la puerta: «Se desbloquea al neutralizar las cinco muestras del mesón central».',
  armarioAbierto: 'El armario se abre. Saco los cuatro frascos: ácido clorhídrico, sulfúrico, nítrico y fosfórico, y los dejo en el mesón norte, junto al sólido azul.',
  armarioVacio: 'El armario de ácidos está abierto y vacío: los cuatro frascos ya están en el mesón norte.',
  cobre: 'Un frasco con un sólido azul pálido: hidróxido de cobre(II), Cu(OH)₂. Para trabajar con él necesito los ácidos del armario amarillo, que sigue cerrado.',
  cobreSinAcidos: 'Hidróxido de cobre(II), Cu(OH)₂. El armario amarillo ya está abierto: primero voy por los ácidos.',
  cobreHecho: 'Ya tengo los cristales azules de sulfato de cobre. Aquí no queda nada por hacer.',
  terminal: 'En pantalla: «Identifique las muestras A–E. Reactivo de prueba requerido: sulfato de cobre(II)». No tengo sulfato de cobre; quizá pueda prepararlo en el laboratorio principal.',
  terminalSinTabla: 'Tengo el sulfato de cobre, pero sin una referencia no sabré interpretar lo que salga. Me falta revelar el papel en blanco del escritorio.',
  terminalHecho: `Identificación completa. En pantalla sigue el código de la vitrina: ${VITRINA_CODE}.`,
  vitrinaConCodigo: `Dentro está el frasco de galio. Tengo el código: ${VITRINA_CODE}. (Misión 5: en construcción.)`,
  vitrina: 'Dentro hay un frasco con un metal plateado, rotulado «Ga». La vitrina pide un código de cuatro cifras. Un rótulo: «El código se emite en el terminal de la sala de análisis».',
};

// --- Misión 1 ----------------------------------------------------------------

export const MISSION_1_DONE = `
  <p>¡Ahí está! El calor oscureció lo que estaba escrito con zumo de limón antes de que el papel se quemara, y el mensaje apareció.</p>
  <p>Es una tabla de referencia: colores de sustancias y lo que se ve al mezclarlas. Ya está guardada en el cuaderno. Algo me dice que la vamos a necesitar.</p>`;

// --- Misión 2 ----------------------------------------------------------------

export const MISSION_2_DONE = `
  <p>¡Cinco de cinco! Todas las muestras están en verde, cerca de pH 7: ya no son ni ácidas ni básicas. Conseguimos neutralizarlas.</p>
  <p>Algo acaba de hacer clic en el armario amarillo de los ácidos. Ahora sí, podemos continuar.</p>`;

// --- Misión 3 ----------------------------------------------------------------
// Los cuatro ácidos reaccionan de verdad con el Cu(OH)₂; solo uno da la sal buscada.
// outcome: 'disuelve' (el sólido desaparece) o 'solido' (queda otro sólido).

export const ACIDS = [
  {
    id: 'HCl', formula: 'HCl', name: 'Ácido clorhídrico', outcome: 'disuelve', liquid: '#3cb3a4',
    result: 'El sólido se deshace y queda un líquido azul verdoso. Hubo reacción, pero la sal que se formó es <b>cloruro de cobre(II), CuCl₂</b>: el ácido clorhídrico da cloruros. No es la que buscamos.',
  },
  {
    id: 'H2SO4', formula: 'H₂SO₄', name: 'Ácido sulfúrico', outcome: 'disuelve', liquid: '#2f8fd8', correct: true,
    result: 'El sólido azul pálido se deshace y el líquido queda de un azul limpio. Es <b>sulfato de cobre(II), CuSO₄</b>, disuelto en agua.',
  },
  {
    id: 'HNO3', formula: 'HNO₃', name: 'Ácido nítrico', outcome: 'disuelve', liquid: '#3a94dc',
    result: 'El sólido se deshace y el líquido queda azul. Se parece mucho a lo que queremos, pero es <b>nitrato de cobre(II), Cu(NO₃)₂</b>: el ácido nítrico da nitratos. El color solo no basta para saber qué sal es.',
  },
  {
    id: 'H3PO4', formula: 'H₃PO₄', name: 'Ácido fosfórico', outcome: 'solido', solid: '#63b9ae',
    result: 'El sólido no desaparece: se transforma en otro, azul verdoso, que se queda en el fondo. Es <b>fosfato de cobre(II), Cu₃(PO₄)₂</b>, que no se disuelve en agua. No nos sirve.',
  },
];

export const CRYSTALLIZING = 'Dejas la disolución azul en un plato, cerca del calor de la placa. El agua sobrante se va evaporando…';

export const MISSION_3_DONE = `
  <p>¡Muy bien! Has conseguido sulfato de cobre. Al evaporarse el agua sobrante, la sal quedó en forma de cristales azules.</p>
  <p>Ahora tenemos una sustancia que nos servirá para identificar otros compuestos.</p>`;

// --- Misión 4 ----------------------------------------------------------------

export const MISSION_4_DONE = `
  <p>¡Las cinco identificadas! Nadie nos dijo qué había en cada frasco: lo dedujimos de lo que pasó al mezclarlos.</p>`;

// --- Objetivos y pistas ------------------------------------------------------
// Cada paso: cuándo aplica, qué se muestra como objetivo y la pista completa.

export const STEPS = [
  {
    when: (s) => !s.flags.puertaVista,
    mission: 'Encerrado',
    objective: 'Averigua cómo salir. Examina la puerta de salida.',
    hint: 'La puerta de salida está en la pared sur del laboratorio principal, la que tiene el rótulo SALIDA. A su derecha hay una pantalla pequeña: acércate, mírala y pulsa E (o «Usar»).',
  },
  {
    when: (s) => !s.flags.inventarioVisto,
    mission: 'Encerrado',
    objective: 'Necesitas galio. Busca algún registro de lo que se guarda en este laboratorio.',
    hint: 'En la pared este del laboratorio principal, entre los dos pasos (ALMACÉN y SALA DE ANÁLISIS), cuelga un portapapeles con el inventario de reactivos. Léelo.',
  },
  {
    when: (s) => !s.flags.mision1 && !s.inventory.includes('papel'),
    mission: 'Misión 1 · El mensaje oculto',
    objective: 'El galio está en el almacén, bajo llave. Empieza por el escritorio: hay un papel extraño.',
    hint: 'El escritorio está junto a la pared oeste, cerca de donde despertaste. Recoge el papel en blanco y lee la nota manuscrita que hay a su lado.',
  },
  {
    when: (s) => !s.flags.mision1 && !s.notes.includes('nota-limon'),
    mission: 'Misión 1 · El mensaje oculto',
    objective: 'Tienes un papel en blanco. Lee la nota que había junto a él.',
    hint: 'La nota manuscrita sigue sobre el escritorio, junto a la pared oeste. Explica que el papel está escrito con zumo de limón y que el calor lo hace visible.',
  },
  {
    when: (s) => !s.flags.mision1,
    mission: 'Misión 1 · El mensaje oculto',
    objective: 'Calienta el papel para revelar lo que tiene escrito.',
    hint: 'La placa calefactora está en el mesón largo de la pared norte, hacia la izquierda. Úsala con el papel en tu poder y pulsa «Encender la placa». Solo hay que esperar a que suba la temperatura.',
  },
  {
    when: (s) => !s.flags.mision2 && !s.notes.includes('indicador'),
    mission: 'Misión 2 · Cinco soluciones',
    objective: 'En el mesón central hay cinco muestras de colores y una nota. Lee la nota.',
    hint: 'El mesón central es la isla que está en medio del laboratorio principal. En uno de sus extremos hay una nota: explica qué significan los colores de las muestras y qué hay que conseguir.',
  },
  {
    when: (s) => !s.flags.mision2,
    mission: 'Misión 2 · Cinco soluciones',
    objective: 'Deja las cinco muestras en verde (pH cercano a 7) añadiendo gotas de ácido o de base.',
    hint: 'Usa las cinco muestras del mesón central y elige un frasco. Si está rojo, naranja o amarillo es ácido: añade gotas de base hasta que se ponga verde. Si está azul o violeta es básico: añade gotas de ácido. El que ya está verde no se toca. Si te pasas, añade unas gotas del contrario o pulsa «Reiniciar esta muestra».',
  },
  {
    when: (s) => !s.flags.mision3 && !s.flags.acidos,
    mission: 'Misión 3 · La sal azul',
    objective: 'El armario amarillo de los ácidos se desbloqueó. Ve a buscarlos.',
    hint: 'El armario amarillo con el rótulo ÁCIDOS está contra la pared oeste del laboratorio principal, entre el escritorio y la puerta de salida. Su luz ahora es verde. Úsalo para sacar los cuatro frascos.',
  },
  {
    when: (s) => !s.flags.mision3 && !s.notes.includes('nota-sal'),
    mission: 'Misión 3 · La sal azul',
    objective: 'En el mesón norte hay un frasco con un sólido azul y una nota. Lee la nota.',
    hint: 'El mesón norte es el largo, pegado a la pared del fondo. Hacia la derecha están el frasco de hidróxido de cobre y, a su lado, una nota que explica qué sal necesitas y cómo se prepara.',
  },
  {
    when: (s) => !s.flags.mision3,
    mission: 'Misión 3 · La sal azul',
    objective: 'Prepara sulfato de cobre: añade el ácido correcto al hidróxido de cobre.',
    hint: 'Usa el frasco de hidróxido de cobre del mesón norte y elige el ácido sulfúrico, H₂SO₄. El nombre lo dice: el ácido sulfúrico da sulfatos. Si pruebas otro ácido no pasa nada: pulsa «Probar con otra porción» y vuelve a elegir.',
  },
  {
    when: (s) => !s.flags.mision4 && !s.flags.pruebas,
    mission: 'Misión 4 · Los cinco frascos sin etiqueta',
    objective: 'Lleva el sulfato de cobre al terminal de la sala de análisis y realiza las pruebas.',
    hint: 'La sala de análisis está al este del laboratorio principal, por el paso con el rótulo SALA DE ANÁLISIS. El terminal es la pantalla de la mesa del fondo. Úsalo y pulsa «Realizar pruebas».',
  },
  {
    when: (s) => !s.flags.mision4,
    mission: 'Misión 4 · Los cinco frascos sin etiqueta',
    objective: 'Usa los resultados de las pruebas y la tabla de referencia para saber qué hay en cada frasco.',
    hint: 'En el terminal, asigna: A = carbonato de sodio, B = yoduro de potasio, C = ácido clorhídrico, D = nitrato de plomo(II), E = hidróxido de sodio. Por qué: B + D dan el sólido amarillo pollito, que solo sale con plomo y yoduro; de los dos, el que se pone marrón con el cobre es el yoduro (B), así que D es el plomo. C es el único que no cambia con el sulfato de cobre: es el ácido. A burbujea con el ácido: es el carbonato. Queda E, que da el sólido azul pálido con el cobre: es la base.',
  },
  {
    when: () => true,
    mission: 'Fin de esta parte',
    objective: `Tienes el código de la vitrina del galio: ${VITRINA_CODE}. La misión 5 está en construcción.`,
    hint: 'Por ahora no hay nada más que resolver. El siguiente paso será abrir la vitrina del almacén con el código y usar el galio en la puerta de salida.',
  },
];
