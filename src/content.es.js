// Todos los textos del juego: documentos, cuaderno, observaciones, objetivos y pistas.
// Mantenerlos aquí permite pulir la redacción sin tocar la lógica.

import { candidatesHtml, resultsHtml, explanationHtml, VITRINA_CODE } from './analysis.js';

export const GAME_TITLE = 'Escape del lab'; // título provisional

// --- Tabla de referencia (mensaje oculto de la misión 1) -------------------
// Tiene más datos de los que se usan: parte del juego es encontrar la línea útil.

// Cada fila: [fórmula, nombre, cómo se ve, color del circulito]

export const ION_COLORS = [
  ['Cu²⁺', 'cobre', 'azul', '#2f8fd8'],
  ['Fe³⁺', 'hierro', 'de amarillo a marrón', '#c9962b'],
  ['Ni²⁺', 'níquel', 'verde', '#3fae5a'],
  ['MnO₄⁻', 'permanganato', 'violeta intenso', '#6a1fa0'],
  ['I⁻', 'yoduro', 'incoloro', 'transparent'],
];

export const MIX_SIGNALS = [
  ['PbI₂', 'yoduro de plomo', 'sólido amarillo pollito', '#f6d22e'],
  ['PbSO₄', 'sulfato de plomo', 'sólido blanco', '#f2f2ee'],
  ['PbCO₃', 'carbonato de plomo', 'sólido blanco', '#f2f2ee'],
  ['Cu(OH)₂', 'hidróxido de cobre', 'sólido azul pálido', '#9fd0ea'],
  ['CuI', 'yoduro de cobre', 'la mezcla se vuelve marrón y turbia', '#7a4a22'],
  ['CuCO₃', 'carbonato de cobre', 'sólido azul verdoso', '#5fb7a8'],
  ['Fe(OH)₃', 'hidróxido de hierro', 'sólido marrón óxido', '#9a4a1e'],
  ['AgCl', 'cloruro de plata', 'sólido blanco', '#f2f2ee'],
  ['BaSO₄', 'sulfato de bario', 'sólido blanco', '#f2f2ee'],
  ['CO₂', 'dióxido de carbono', 'burbujas de gas, cuando un carbonato toca un ácido', '#dfeff5'],
];

const rows = (list) => list
  .map(([formula, name, look, color]) => `<tr><td><b>${formula}</b> (${name})</td><td><i class="chip" style="background:${color}"></i>${look}</td></tr>`)
  .join('');

/** La parte de la tabla que dice qué sustancia aparece al mezclar (también se consulta en la misión 4). */
export const MIX_TABLE_HTML = `<table class="ref">${rows(MIX_SIGNALS)}</table>`;

export const TABLE_HTML = `
  <p class="hand">Para quien se quede encerrado aquí: guarda esto. Lo vas a necesitar.</p>
  <h3>Colores en disolución</h3>
  <table class="ref">${rows(ION_COLORS)}</table>
  <h3>Sustancias que pueden aparecer al mezclar</h3>
  ${MIX_TABLE_HTML}
  <p class="hand">«Sólido» quiere decir que aparece algo que enturbia el líquido y acaba en el fondo.</p>`;

// Explicación que acompaña a la misión 4.
// "more" envuelve lo que queda detrás de «Leer más»: a la vista va solo lo necesario para actuar.
const more = (html) => `<details class="more"><summary>Leer más</summary>${html}</details>`;

export const IONS_EXPLAINED = `
  <p>Al mezclar dos líquidos, lo que llevan disuelto puede combinarse y formar una sustancia nueva, y eso se ve: un sólido, un color, burbujas.</p>
  ${more(`
    <p>Cuando una sustancia se disuelve en agua, se separa en partes sueltas llamadas <b>iones</b>, que quedan libres en el líquido. Al mezclar dos disoluciones, los iones de una se encuentran con los de la otra y, si reaccionan, aparece la sustancia nueva.</p>
    <p><b>Ejemplo:</b> el nitrato de plata (AgNO₃) y el cloruro de sodio (NaCl) son dos líquidos transparentes. Al mezclarlos, la plata (Ag⁺) de uno y el cloruro (Cl⁻) del otro se juntan y forman cloruro de plata (AgCl), un sólido blanco.</p>
    <p class="equation">AgNO₃ + NaCl → AgCl + NaNO₃</p>`)}`;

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

Cierre de la puerta:
cerradura de aleación de aluminio</div>
      <p class="thought">Aluminio… El galio líquido lo vuelve quebradizo. Si hubiera galio en este laboratorio, podría romper esa cerradura.</p>`,
  },
  galio: {
    tag: 'Sustancias',
    title: 'Galio y aluminio',
    html: `
      <p>El <b>galio (Ga)</b> es un metal plateado que se funde con muy poco calor: basta el de una mano.</p>
      <p>Cuando el galio líquido toca una pieza de <b>aluminio</b>, se cuela dentro del metal y lo vuelve quebradizo. No lo disuelve, pero al rato la pieza se rompe con un golpe pequeño.</p>
      <p class="thought">La cerradura de la salida es de aluminio (Al). Con galio (Ga), sale.</p>`,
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
      <p class="hand">Las cinco muestras llevan un tinte que delata cómo son: <b>rojo, naranja o amarillo</b>, ácida; <b>verde</b>, neutra; <b>azul o violeta</b>, básica.</p>
      <p class="hand">Hay que <b>neutralizarlas</b>: una muestra ácida se neutraliza añadiéndole base, y una básica, añadiéndole ácido. Al lograrlo, el tinte queda verde. Hasta entonces no se abre el armario de los ácidos.</p>
      ${more(`
        <p class="hand">Neutralizar es dejar la muestra en el punto medio, ni ácida ni básica. Se puede porque un ácido y una base se contrarrestan.</p>
        <p class="hand">El tinte se llama <b>indicador universal</b>. Lo ácido o lo básico que es un líquido se mide con el <b>pH</b>, una escala que va de 0 a 14: por debajo de 7 es ácido, 7 es neutro (como el agua) y por encima es básico.</p>
        <p class="hand">Lo ácido se debe a unos <b>iones</b> (partes sueltas que quedan libres en el líquido), los H⁺, y lo básico a otros, los OH⁻. Cuando se encuentran, se juntan y forman agua: por eso uno anula al otro. Los dos frascos están muy diluidos, así que cada gota cambia el pH solo un poco.</p>`)}`,
  },
  'nota-sal': {
    tag: 'Documentos',
    title: 'Nota sobre la sal azul',
    html: `
      <p class="hand">Para identificar las muestras de la sala de análisis hace falta <b>sulfato de cobre(II), CuSO₄</b>. Se prepara añadiendo un ácido al sólido azul pálido del frasco, que es hidróxido de cobre(II), Cu(OH)₂.</p>
      <p class="hand">Cada ácido da una sal distinta, y el nombre lo delata:<br>clorhídrico → cloruro · nítrico → nitrato · fosfórico → fosfato</p>
      ${more(`
        <p class="hand">El hidróxido de cobre(II) es una base. Cuando una base y un ácido se juntan, se neutralizan: se forma agua y una <b>sal</b>.</p>
        <p class="hand">El sulfato de cobre se obtiene con ácido sulfúrico:<br>Cu(OH)₂ + H₂SO₄ → CuSO₄ + 2H₂O</p>`)}`,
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
      ${candidatesHtml()}
      ${IONS_EXPLAINED}`,
  },
  pruebas: {
    tag: 'Resultados',
    title: 'Resultados de las pruebas A–E',
    html: `<p>Lo que registró el terminal al mezclar unas gotas.</p>${resultsHtml()}`,
  },
  codigo: {
    tag: 'Resultados',
    title: 'Frascos identificados y código de la vitrina',
    html: `
      <p class="code-line">Código de la vitrina de reactivos especiales: <b>${VITRINA_CODE}</b></p>
      <p class="thought">Con ese código puedo abrir la vitrina del almacén.</p>
      <details class="more"><summary>Explicación del experimento</summary>${explanationHtml()}</details>`,
  },
  'ficha-galio': {
    tag: 'Sustancias',
    title: 'Ficha técnica del galio (Ga)',
    html: `
      <table class="ref">
        <tr><td>Símbolo químico</td><td><b>Ga</b></td></tr>
        <tr><td>Número atómico</td><td>31</td></tr>
        <tr><td>Aspecto</td><td>metal plateado</td></tr>
        <tr><td>Punto de fusión</td><td><b>29,76 °C</b>: se derrite con el calor de la mano</td></tr>
        <tr><td>Precaución</td><td>el galio (Ga) líquido vuelve quebradizo el aluminio (Al). No lo disuelve: se cuela dentro del metal y, al rato, la pieza se rompe con poco esfuerzo.</td></tr>
      </table>
      <p class="thought">29,76 °C… 2976. El código de la vitrina era su punto de fusión.</p>`,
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
  muestrasHechas: 'Las cinco muestras están neutralizadas, en verde. No hace falta tocarlas más.',
  armarioAcidos: 'Armario de ácidos, cerrado. Un letrero en la puerta: «Se desbloquea al neutralizar las cinco muestras del mesón central».',
  armarioAbierto: 'El armario se abre. Saco los cuatro frascos: ácido clorhídrico, sulfúrico, nítrico y fosfórico, y los dejo en el mesón norte, junto al sólido azul.',
  armarioVacio: 'El armario de ácidos está abierto y vacío: los cuatro frascos ya están en el mesón norte.',
  cobre: 'Un frasco con un sólido azul pálido: hidróxido de cobre(II), Cu(OH)₂. Para trabajar con él necesito los ácidos del armario amarillo, que sigue cerrado.',
  cobreSinAcidos: 'Hidróxido de cobre(II), Cu(OH)₂. El armario amarillo ya está abierto: primero voy por los ácidos.',
  cobreHecho: 'Ya tengo los cristales azules de sulfato de cobre. Aquí no queda nada por hacer.',
  terminal: 'En pantalla: «Identifique las muestras A–E. Reactivo de prueba requerido: sulfato de cobre(II)». No tengo sulfato de cobre; quizá pueda prepararlo en el laboratorio principal.',
  terminalSinTabla: 'Tengo el sulfato de cobre, pero sin una referencia no sabré interpretar lo que salga. Me falta revelar el papel en blanco del escritorio.',
  terminalHecho: `Identificación completa. En pantalla sigue el código de la vitrina: ${VITRINA_CODE}.`,
  vitrinaVacia: 'La vitrina sigue abierta. El frasco de galio (Ga) ya lo tengo; los demás, mejor ni tocarlos.',
  puertaAbierta: 'La puerta está abierta. La cerradura de aluminio (Al) quedó partida en dos.',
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

// --- Misión 5 ----------------------------------------------------------------

export const VITRINA_TEXT = 'Una vitrina de reactivos especiales: dentro hay seis frascos pequeños, cada uno rotulado con un símbolo. Pide un código de cuatro cifras. Un rótulo dice: «El código se emite en el terminal de la sala de análisis».';

export const VITRINA_OPEN = '<p>La cerradura hace clic y el cristal se desliza. Los seis frascos quedan a tu alcance.</p>';
export const VITRINA_PICK = 'Coge el frasco que necesitas.';

// Los frascos de la vitrina, en el orden en que están en el estante. Solo llevan el símbolo.
// fill y level son el aspecto real de cada elemento; wrong es lo que piensa el protagonista si coge ese.
export const VIALS = [
  { symbol: 'Na', name: 'sodio', hex: 0xc9b56a, level: 70, fill: 'radial-gradient(ellipse at 50% 72%, #c4c8ca 0 30%, transparent 32%), #d9c780',
    wrong: 'Eso es sodio (Na): un metal blando que se guarda en aceite porque reacciona con el agua. No es el que busco.' },
  { symbol: 'Br', name: 'bromo', hex: 0x6e1a12, level: 55, fill: '#6e1a12',
    wrong: 'Eso es bromo (Br): un líquido rojo oscuro que suelta vapores irritantes. Mejor lo dejo donde está.' },
  { symbol: 'Hg', name: 'mercurio', hex: 0xcfd6da, level: 30, fill: 'linear-gradient(#eef1f2, #98a1a6)',
    wrong: 'Eso es mercurio (Hg): plateado y líquido, pero tóxico. No es el que busco.' },
  { symbol: 'Ga', name: 'galio', hex: 0xd5dde2, level: 40, fill: 'linear-gradient(135deg, #f1f4f5, #aab3b8)' },
  { symbol: 'S', name: 'azufre', hex: 0xe3c62f, level: 50, fill: '#e3c62f',
    wrong: 'Eso es azufre (S): un polvo amarillo. No es el que busco.' },
  { symbol: 'I', name: 'yodo', hex: 0x3a3344, level: 35, fill: '#3a3344',
    wrong: 'Eso es yodo (I): cristales gris oscuro que sueltan un vapor violeta. No es el que busco.' },
];
export const VIAL_TARGET = 'Ga';
export const VIAL_TAKEN = '<p>Tomas el frasco rotulado «Ga» y la ficha técnica que había debajo.</p>';

export const EXIT_INTRO = `
  <p>La cerradura de la puerta es de aleación de aluminio (Al). Llevas un frasco de galio (Ga).</p>`;

// Lo que ocurre, paso a paso, al usar el galio. "wait" marca el paso en que pasa el tiempo;
// "stage" es lo que muestra la vista de cerca de la cerradura.
export const EXIT_STEPS = [
  { text: 'Calientas el frasco en la mano cerrada. Por encima de 29,76 °C el galio (Ga) se funde: ya es un líquido plateado.', stage: 'fundido' },
  { text: 'Raspas la cerradura para quitarle la capa que protege al aluminio (Al) y dejas caer el galio líquido encima.', stage: 'aplicado' },
  { text: 'Ahora, a esperar un momento…', wait: true, stage: 'agrietando' },
  { text: 'El galio (Ga) se ha colado dentro del aluminio (Al) y lo ha vuelto quebradizo. Empujas la puerta y la cerradura se quiebra con un chasquido.', stage: 'roto' },
];

export const MISSION_5_DONE = `
  <p>¡Lo conseguiste! El galio no disolvió la cerradura: la debilitó por dentro hasta que se partió con un simple empujón. La salida está libre.</p>`;

export const ENDING = `
  <p>La puerta se abre. Entra aire fresco.</p>
  <p>Nadie te dio la llave. Revelaste un mensaje con calor, neutralizaste cinco muestras, fabricaste una sal azul, identificaste cinco frascos sin etiqueta y rompiste una cerradura con un metal que se derrite en la mano.</p>
  <p>Saliste usando química.</p>`;

// --- Objetivos y pistas ------------------------------------------------------
// Cada paso: cuándo aplica, qué se muestra como objetivo y la pista completa.

// "hints" son las ayudas de ese paso, de menos a más: primero orientan sin decir cómo
// y la última lo dice todo. El botón de pista las va mostrando de una en una.
export const STEPS = [
  {
    when: (s) => !s.flags.puertaVista,
    mission: 'Encerrado',
    objective: 'Averigua cómo salir. Examina la puerta de salida.',
    hints: [
      'Antes de nada, mira bien la puerta por la que deberías salir. Tiene algo al lado.',
      'La puerta de salida está en la pared sur del laboratorio principal, la que tiene el rótulo SALIDA. A su derecha hay una pantalla pequeña: acércate, mírala y pulsa E (o «Usar»).',
    ],
  },
  {
    when: (s) => !s.flags.inventarioVisto,
    mission: 'Encerrado',
    objective: 'Necesitas galio. Busca algún registro de lo que se guarda en este laboratorio.',
    hints: [
      'Un laboratorio lleva un registro de lo que guarda. Busca una lista colgada en alguna pared del laboratorio principal.',
      'En la pared este del laboratorio principal, entre los dos pasos (ALMACÉN y SALA DE ANÁLISIS), cuelga un portapapeles con el inventario de reactivos. Léelo.',
    ],
  },
  {
    when: (s) => !s.flags.mision1 && !s.inventory.includes('papel'),
    mission: 'Misión 1 · El mensaje oculto',
    objective: 'El galio está en el almacén, bajo llave. Empieza por el escritorio: hay un papel extraño.',
    hints: [
      'Hay algo raro sobre el escritorio. Acércate y recógelo.',
      'El escritorio está junto a la pared oeste, cerca de donde despertaste. Recoge el papel en blanco y lee la nota manuscrita que hay a su lado.',
    ],
  },
  {
    when: (s) => !s.flags.mision1 && !s.notes.includes('nota-limon'),
    mission: 'Misión 1 · El mensaje oculto',
    objective: 'Tienes un papel en blanco. Lee la nota que había junto a él.',
    hints: [
      'Junto al papel había una nota. Léela: explica qué tiene de especial ese papel.',
      'La nota manuscrita sigue sobre el escritorio, junto a la pared oeste. Explica que el papel está escrito con zumo de limón y que el calor lo hace visible.',
    ],
  },
  {
    when: (s) => !s.flags.mision1,
    mission: 'Misión 1 · El mensaje oculto',
    objective: 'Calienta el papel para revelar lo que tiene escrito.',
    hints: [
      'La nota dice que el calor hace visible lo que está escrito. Busca en el laboratorio algo que caliente.',
      'La placa calefactora está en el mesón largo de la pared norte, hacia la izquierda. Úsala con el papel en tu poder y pulsa «Encender la placa». Solo hay que esperar a que suba la temperatura.',
    ],
  },
  {
    when: (s) => !s.flags.mision2 && !s.notes.includes('indicador'),
    mission: 'Misión 2 · Cinco soluciones',
    objective: 'En el mesón central hay cinco muestras de colores y una nota. Lee la nota.',
    hints: [
      'Lo siguiente está en la mesa del centro del laboratorio principal. Hay una nota: léela antes de tocar nada.',
      'El mesón central es la isla que está en medio del laboratorio principal. En uno de sus extremos hay una nota: explica qué significan los colores de las muestras y qué hay que conseguir.',
    ],
  },
  {
    when: (s) => !s.flags.mision2,
    mission: 'Misión 2 · Cinco soluciones',
    objective: 'Neutraliza las cinco muestras (pH cercano a 7) añadiendo gotas de ácido o de base.',
    hints: [
      'La nota del mesón central lo explica: el color dice si una muestra es ácida o básica, y el verde es el punto medio. Fíjate en el color de cada frasco.',
      'Neutralizar es dejar la muestra en el punto medio. Un ácido y una base se contrarrestan: a una muestra ácida hay que añadirle base, y a una básica, ácido, gota a gota, hasta que quede verde.',
      'Usa las cinco muestras del mesón central y elige un frasco. Si está rojo, naranja o amarillo es ácido: añade gotas de base hasta que se ponga verde. Si está azul o violeta es básico: añade gotas de ácido. El que ya está verde no se toca. Si te pasas, añade unas gotas del contrario o pulsa «Reiniciar esta muestra».',
    ],
  },
  {
    when: (s) => !s.flags.mision3 && !s.flags.acidos,
    mission: 'Misión 3 · La sal azul',
    objective: 'El armario amarillo de los ácidos se desbloqueó. Ve a buscarlos.',
    hints: [
      'Al terminar con las muestras se desbloqueó algo en el laboratorio principal. Busca un armario cuya luz pasó de roja a verde.',
      'El armario amarillo con el rótulo ÁCIDOS está contra la pared oeste del laboratorio principal, entre el escritorio y la puerta de salida. Su luz ahora es verde. Úsalo para sacar los cuatro frascos.',
    ],
  },
  {
    when: (s) => !s.flags.mision3 && !s.notes.includes('nota-sal'),
    mission: 'Misión 3 · La sal azul',
    objective: 'En el mesón norte hay un frasco con un sólido azul y una nota. Lee la nota.',
    hints: [
      'En el mesón largo del fondo hay una nota junto a un frasco con un sólido azul. Léela.',
      'El mesón norte es el largo, pegado a la pared del fondo. Hacia la derecha están el frasco de hidróxido de cobre y, a su lado, una nota que explica qué sal necesitas y cómo se prepara.',
    ],
  },
  {
    when: (s) => !s.flags.mision3,
    mission: 'Misión 3 · La sal azul',
    objective: 'Prepara sulfato de cobre: añade el ácido correcto al hidróxido de cobre.',
    hints: [
      'La nota junto al frasco dice qué sal necesitas. Fíjate en los nombres: cada ácido da una sal que se llama parecido a él.',
      'El ácido clorhídrico da cloruros, el nítrico da nitratos y el fosfórico da fosfatos. Tú necesitas un sulfato.',
      'Usa el frasco de hidróxido de cobre del mesón norte y elige el ácido sulfúrico, H₂SO₄. El nombre lo dice: el ácido sulfúrico da sulfatos. Si pruebas otro ácido no pasa nada: pulsa «Probar con otra porción» y vuelve a elegir.',
    ],
  },
  {
    when: (s) => !s.flags.mision4 && !s.flags.pruebas,
    mission: 'Misión 4 · Los cinco frascos sin etiqueta',
    objective: 'Lleva el sulfato de cobre al terminal de la sala de análisis y realiza las pruebas.',
    hints: [
      'Ya tienes el sulfato de cobre (CuSO₄). En el laboratorio hay una sala donde sirve para analizar muestras: búscala.',
      'La sala de análisis está al este del laboratorio principal, por el paso con el rótulo SALA DE ANÁLISIS. El terminal es la pantalla de la mesa del fondo. Úsalo y pulsa «Realizar pruebas».',
    ],
  },
  {
    when: (s) => !s.flags.mision4,
    mission: 'Misión 4 · Los cinco frascos sin etiqueta',
    objective: 'Usa los resultados de las pruebas y la tabla de referencia para saber qué hay en cada frasco.',
    hints: [
      'Todo lo que se vio en las pruebas aparece en la tabla de referencia que revelaste con calor. Busca en ella cada color o sólido y mira qué sustancia es.',
      'Empieza por las pruebas con el sulfato de cobre (CuSO₄). El nombre de lo que se forma delata el frasco: si se forma carbonato de cobre (CuCO₃), el frasco tenía un carbonato; si se forma sulfato de plomo (PbSO₄), tenía plomo. El frasco que no cambia es el que queda al final.',
      'En el terminal, asigna: A = carbonato de sodio (Na₂CO₃), B = yoduro de potasio (KI), C = ácido clorhídrico (HCl), D = nitrato de plomo, Pb(NO₃)₂, E = hidróxido de sodio (NaOH). Por qué: busca en la tabla de referencia lo que se vio en cada prueba. A dio un sólido azul verdoso con el sulfato de cobre (CuSO₄): es carbonato de cobre (CuCO₃), así que A es el carbonato. B se puso marrón: yoduro de cobre (CuI), B es el yoduro. D dio un sólido blanco: sulfato de plomo (PbSO₄), D es el plomo. E dio un sólido azul pálido: hidróxido de cobre, Cu(OH)₂, E es el hidróxido. C no cambió: es el que queda, el ácido.',
    ],
  },
  {
    when: (s) => !s.flags.vitrinaAbierta,
    mission: 'Misión 5 · El último experimento',
    objective: 'El terminal emitió el código de la vitrina (está en tu cuaderno). Ve al almacén y ábrela.',
    hints: [
      'El código que emitió el terminal abre algo en el almacén. Lo tienes apuntado en el cuaderno.',
      `El almacén está al este del laboratorio principal, por el paso con el rótulo ALMACÉN. La vitrina de reactivos especiales está en la pared del fondo. Úsala y marca el código ${VITRINA_CODE}.`,
    ],
  },
  {
    when: (s) => !s.flags.galioTomado,
    mission: 'Misión 5 · El último experimento',
    objective: 'La vitrina está abierta. Coge el frasco de galio.',
    hints: [
      'Cada frasco lleva el símbolo de un elemento. ¿Cuál es el del galio? Está en tu cuaderno y en la tabla periódica de la pared.',
      'Usa la vitrina del almacén y elige el frasco rotulado «Ga», que es el símbolo del galio. Si coges otro no pasa nada: lo devuelves y eliges de nuevo.',
    ],
  },
  {
    when: (s) => !s.flags.escapado,
    mission: 'Misión 5 · El último experimento',
    objective: 'Tienes el galio (Ga). Llévalo a la puerta de salida y úsalo en la cerradura de aluminio (Al).',
    hints: [
      'Ya tienes lo que hacía falta. Vuelve a donde empezó todo: la puerta de salida.',
      'Vuelve al laboratorio principal y ve a la puerta con el rótulo SALIDA, en la pared sur. Usa la pantalla que está a su derecha y pulsa «Usar el galio en la cerradura». Después solo hay que esperar.',
    ],
  },
  {
    when: () => true,
    mission: 'Fuera',
    objective: 'Has escapado. Puedes seguir recorriendo el laboratorio si quieres.',
    hints: [
      'Ya no queda nada por resolver: la puerta de salida está abierta.',
    ],
  },
];
// La pista completa de cada paso es la última ayuda de su lista.
for (const step of STEPS) step.hint = step.hints.at(-1);

