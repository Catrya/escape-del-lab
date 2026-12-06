// Todos los textos del juego: documentos, cuaderno, observaciones, objetivos y pistas.
// Mantenerlos aquí permite pulir la redacción sin tocar la lógica.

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
  armarioAbierto: 'El armario está abierto: ácido clorhídrico, sulfúrico, nítrico y fosfórico. (Misión 3: en construcción.)',
  cobre: 'Un frasco con un sólido azul pálido: hidróxido de cobre(II), Cu(OH)₂. Para trabajar con él necesito los ácidos del armario amarillo.',
  cobreConAcidos: 'Hidróxido de cobre(II), Cu(OH)₂, y ya tengo acceso a los ácidos. (Misión 3: en construcción.)',
  frascosAE: 'Cinco frascos con líquidos transparentes, rotulados A, B, C, D y E. A simple vista son idénticos.',
  terminal: 'En pantalla: «Identifique las muestras A–E. Reactivo de prueba requerido: sulfato de cobre(II)». No tengo sulfato de cobre; quizá pueda prepararlo en el laboratorio principal.',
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
    when: () => true,
    mission: 'Fin de esta parte',
    objective: 'El armario de ácidos está abierto. Puedes seguir explorando; la misión 3 está en construcción.',
    hint: 'Por ahora no hay nada más que resolver. El siguiente paso será preparar sulfato de cobre con el hidróxido de cobre del mesón norte y uno de los ácidos del armario.',
  },
];
