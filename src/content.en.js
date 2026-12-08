// English version of content.es.js. Same exports, same keys, same order: only the wording changes.
// (Las condiciones "when" de STEPS y los datos que no son texto deben ser idénticos a los del español.)

import { candidatesHtml, resultsHtml, explanationHtml, VITRINA_CODE } from './analysis.js';

export const GAME_TITLE = 'Escape the Lab';

// --- Reference table (hidden message of mission 1) ---------------------------

export const ION_COLORS = [
  ['Cu²⁺', 'copper', 'blue', '#2f8fd8'],
  ['Fe³⁺', 'iron', 'yellow to brown', '#c9962b'],
  ['Ni²⁺', 'nickel', 'green', '#3fae5a'],
  ['MnO₄⁻', 'permanganate', 'deep violet', '#6a1fa0'],
  ['I⁻', 'iodide', 'colorless', 'transparent'],
];

export const MIX_SIGNALS = [
  ['PbI₂', 'lead iodide', 'chick-yellow solid', '#f6d22e'],
  ['PbSO₄', 'lead sulfate', 'white solid', '#f2f2ee'],
  ['PbCO₃', 'lead carbonate', 'white solid', '#f2f2ee'],
  ['Cu(OH)₂', 'copper hydroxide', 'pale blue solid', '#9fd0ea'],
  ['CuI', 'copper iodide', 'the mixture turns brown and cloudy', '#7a4a22'],
  ['CuCO₃', 'copper carbonate', 'blue-green solid', '#5fb7a8'],
  ['Fe(OH)₃', 'iron hydroxide', 'rust-brown solid', '#9a4a1e'],
  ['AgCl', 'silver chloride', 'white solid', '#f2f2ee'],
  ['BaSO₄', 'barium sulfate', 'white solid', '#f2f2ee'],
  ['CO₂', 'carbon dioxide', 'gas bubbles, when a carbonate meets an acid', '#dfeff5'],
];

const rows = (list) => list
  .map(([formula, name, look, color]) => `<tr><td><b>${formula}</b> (${name})</td><td><i class="chip" style="background:${color}"></i>${look}</td></tr>`)
  .join('');

export const MIX_TABLE_HTML = `<table class="ref">${rows(MIX_SIGNALS)}</table>`;

export const TABLE_HTML = `
  <p class="hand">To whoever gets locked in here: keep this. You are going to need it.</p>
  <h3>Colors in solution</h3>
  <table class="ref">${rows(ION_COLORS)}</table>
  <h3>Substances that can appear when you mix</h3>
  ${MIX_TABLE_HTML}
  <p class="hand">“Solid” means something appears that clouds the liquid and settles at the bottom.</p>`;

const more = (html) => `<details class="more"><summary>Read more</summary>${html}</details>`;

export const IONS_EXPLAINED = `
  <p>When you mix two liquids, what is dissolved in them can combine and form a new substance, and you can see it: a solid, a color, bubbles.</p>
  ${more(`
    <p>When a substance dissolves in water, it splits into loose parts called <b>ions</b>, which float free in the liquid. When you mix two solutions, the ions of one meet the ions of the other and, if they react, the new substance appears.</p>
    <p><b>Example:</b> silver nitrate (AgNO₃) and sodium chloride (NaCl) are two clear liquids. When you mix them, the silver (Ag⁺) from one and the chloride (Cl⁻) from the other join and form silver chloride (AgCl), a white solid.</p>
    <p class="equation">AgNO₃ + NaCl → AgCl + NaNO₃</p>`)}`;

// --- Research notebook --------------------------------------------------------

export const NOTES = {
  puerta: {
    tag: 'Documents',
    title: 'Door screen',
    html: `
      <div class="screen-text">SECURITY SYSTEM
<b>LOCKED</b>
ACCESS DENIED

Door lock:
aluminum alloy lock</div>
      <p class="thought">Aluminum… Liquid gallium makes it brittle. If there were gallium in this lab, I could break that lock.</p>`,
  },
  galio: {
    tag: 'Substances',
    title: 'Gallium and aluminum',
    html: `
      <p><b>Gallium (Ga)</b> is a silvery metal that melts with very little heat: the warmth of a hand is enough.</p>
      <p>When liquid gallium touches a piece of <b>aluminum</b>, it seeps into the metal and makes it brittle. It does not dissolve it, but after a while the piece breaks with a light knock.</p>
      <p class="thought">The lock on the exit is aluminum (Al). With gallium (Ga), I get out.</p>`,
  },
  inventario: {
    tag: 'Documents',
    title: 'Reagent inventory',
    html: `
      <table class="ref">
        <tr><td>Acids: hydrochloric, sulfuric, nitric, phosphoric</td><td>Yellow cabinet, laboratory</td></tr>
        <tr><td>Copper(II) hydroxide, Cu(OH)₂</td><td>North bench, laboratory</td></tr>
        <tr><td>Universal indicator</td><td>Central bench, laboratory</td></tr>
        <tr><td>Samples A–E, unidentified</td><td>Analysis room</td></tr>
        <tr><td><b>Gallium, Ga — 1 sample</b></td><td><b>Storeroom, restricted-access case</b></td></tr>
      </table>
      <p class="thought">There is gallium. It is in the storeroom.</p>`,
  },
  'nota-limon': {
    tag: 'Documents',
    title: 'Handwritten note',
    html: `
      <p class="hand">The paper is not blank. I wrote on it with lemon juice.</p>
      <p class="hand">The juice contains citric acid (C₆H₈O₇) and other compounds that cannot be seen once dry. With heat they change and darken before the paper starts to burn.</p>
      <p class="hand">Heat it on the hot plate on the bench and read it.</p>`,
  },
  indicador: {
    tag: 'Documents',
    title: 'Note about the five samples',
    html: `
      <p class="hand">The five samples contain a dye that gives away what they are like: <b>red, orange or yellow</b>, acidic; <b>green</b>, neutral; <b>blue or violet</b>, basic.</p>
      <p class="hand">They have to be <b>neutralized</b>: an acidic sample is neutralized by adding base, and a basic one by adding acid. When you get there, the dye turns green. The acid cabinet will not open until then.</p>
      ${more(`
        <p class="hand">Neutralizing means bringing the sample to the midpoint, neither acidic nor basic. It works because an acid and a base cancel each other out.</p>
        <p class="hand">The dye is called <b>universal indicator</b>. How acidic or basic a liquid is gets measured with <b>pH</b>, a scale from 0 to 14: below 7 is acidic, 7 is neutral (like water) and above 7 is basic.</p>
        <p class="hand">Acidity comes from one kind of <b>ion</b> (loose pieces that float free in the liquid), H⁺, and basicity from another, OH⁻. When they meet, they join and form water: that is why one cancels the other. Both bottles are very dilute, so each drop changes the pH only a little.</p>`)}`,
  },
  'nota-sal': {
    tag: 'Documents',
    title: 'Note about the blue salt',
    html: `
      <p class="hand">To identify the samples in the analysis room you need <b>copper(II) sulfate, CuSO₄</b>. You make it by adding an acid to the pale blue solid in the jar, which is copper(II) hydroxide, Cu(OH)₂.</p>
      <p class="hand">Each acid gives a different salt, and the name gives it away:<br>hydrochloric → chloride · nitric → nitrate · phosphoric → phosphate</p>
      ${more(`
        <p class="hand">Copper(II) hydroxide is a base. When a base and an acid meet, they neutralize each other: water and a <b>salt</b> are formed.</p>
        <p class="hand">Copper sulfate is made with sulfuric acid:<br>Cu(OH)₂ + H₂SO₄ → CuSO₄ + 2H₂O</p>`)}`,
  },
  sulfato: {
    tag: 'Reactions',
    title: 'How I made copper sulfate',
    html: `
      <p><b>Cu(OH)₂ + H₂SO₄ → CuSO₄ + 2H₂O</b></p>
      <p>Copper(II) hydroxide (a base) plus sulfuric acid gives copper(II) sulfate (a salt) and water. A base and an acid that neutralize each other always give a salt and water.</p>
      <p>The pale blue solid broke up and left a blue liquid. As the excess water evaporated, the salt appeared as blue crystals. Those crystals still hold some water inside (CuSO₄·5H₂O).</p>
      <p class="thought">I have copper sulfate: the test reagent the terminal in the analysis room asks for.</p>`,
  },
  'muestras-ae': {
    tag: 'Documents',
    title: 'List of samples A–E',
    html: `
      <p>A sheet stuck next to the flasks:</p>
      <p>“The labels were lost. The five flasks contain these five substances, one in each, but I do not know in which order. All of them are clear liquids.”</p>
      ${candidatesHtml()}
      ${IONS_EXPLAINED}`,
  },
  pruebas: {
    tag: 'Results',
    title: 'Results of tests A–E',
    html: `<p>What the terminal recorded when mixing a few drops.</p>${resultsHtml()}`,
  },
  codigo: {
    tag: 'Results',
    title: 'Identified flasks and case code',
    html: `
      <p class="code-line">Code for the special reagents case: <b>${VITRINA_CODE}</b></p>
      <p class="thought">With that code I can open the case in the storeroom.</p>
      <details class="more"><summary>Explanation of the experiment</summary>${explanationHtml()}</details>`,
  },
  'ficha-galio': {
    tag: 'Substances',
    title: 'Gallium (Ga) data sheet',
    html: `
      <table class="ref">
        <tr><td>Chemical symbol</td><td><b>Ga</b></td></tr>
        <tr><td>Atomic number</td><td>31</td></tr>
        <tr><td>Appearance</td><td>silvery metal</td></tr>
        <tr><td>Melting point</td><td><b>29.76 °C</b>: it melts with the warmth of a hand</td></tr>
        <tr><td>Caution</td><td>liquid gallium (Ga) makes aluminum (Al) brittle. It does not dissolve it: it seeps into the metal and, after a while, the piece breaks with little effort.</td></tr>
      </table>
      <p class="thought">29.76 °C… 2976. The code for the case was its melting point.</p>`,
  },
  tabla: {
    tag: 'Reference tables',
    title: 'Reference table (hidden message)',
    html: TABLE_HTML,
  },
};

// --- Short observations (shown as a subtitle) ---------------------------------

export const LINES = {
  despertar: 'My head hurts. This is a laboratory… and I do not remember coming in.',
  cuadernoActualizado: 'Notebook updated.',
  papelRecogido: 'A blank sheet of paper. Odd: some areas are stiff, as if it had been wet and then dried.',
  placaSinPapel: 'A hot plate. It works, but I have nothing to heat.',
  placaHecha: 'The hot plate is cold now. The message it revealed is in the notebook.',
  muestrasHechas: 'All five samples are neutralized, green. No need to touch them again.',
  armarioAcidos: 'Acid cabinet, locked. A sign on the door: “Unlocks when the five samples on the central bench are neutralized”.',
  armarioAbierto: 'The cabinet opens. I take out the four bottles: hydrochloric, sulfuric, nitric and phosphoric acid, and leave them on the north bench, next to the blue solid.',
  armarioVacio: 'The acid cabinet is open and empty: the four bottles are already on the north bench.',
  cobre: 'A jar with a pale blue solid: copper(II) hydroxide, Cu(OH)₂. To work with it I need the acids from the yellow cabinet, which is still locked.',
  cobreSinAcidos: 'Copper(II) hydroxide, Cu(OH)₂. The yellow cabinet is open now: first I will get the acids.',
  cobreHecho: 'I already have the blue crystals of copper sulfate. Nothing left to do here.',
  terminal: 'On screen: “Identify samples A–E. Test reagent required: copper(II) sulfate”. I have no copper sulfate; maybe I can make it in the main laboratory.',
  terminalSinTabla: 'I have the copper sulfate, but without a reference I will not know how to read the results. I still need to reveal the blank paper from the desk.',
  terminalHecho: `Identification complete. The case code is still on screen: ${VITRINA_CODE}.`,
  vitrinaVacia: 'The case is still open. I already have the vial of gallium (Ga); the others are better left alone.',
  puertaAbierta: 'The door is open. The aluminum (Al) lock ended up split in two.',
};

// --- Mission 1 ------------------------------------------------------------------

export const MISSION_1_DONE = `
  <p>There it is! The heat darkened what was written in lemon juice before the paper burned, and the message appeared.</p>
  <p>It is a reference table: colors of substances and what you see when you mix them. It is saved in the notebook. Something tells me we are going to need it.</p>`;

// --- Mission 2 ------------------------------------------------------------------

export const MISSION_2_DONE = `
  <p>Five out of five! All the samples are green, close to pH 7: they are no longer acidic or basic. We neutralized them.</p>
  <p>Something just clicked in the yellow acid cabinet. Now we can carry on.</p>`;

// --- Mission 3 ------------------------------------------------------------------

export const ACIDS = [
  {
    id: 'HCl', formula: 'HCl', name: 'Hydrochloric acid', outcome: 'disuelve', liquid: '#3cb3a4',
    result: 'The solid breaks up and leaves a blue-green liquid. There was a reaction, but the salt that formed is <b>copper(II) chloride, CuCl₂</b>: hydrochloric acid gives chlorides. Not the one we are after.',
  },
  {
    id: 'H2SO4', formula: 'H₂SO₄', name: 'Sulfuric acid', outcome: 'disuelve', liquid: '#2f8fd8', correct: true,
    result: 'The pale blue solid breaks up and the liquid turns a clean blue. It is <b>copper(II) sulfate, CuSO₄</b>, dissolved in water.',
  },
  {
    id: 'HNO3', formula: 'HNO₃', name: 'Nitric acid', outcome: 'disuelve', liquid: '#3a94dc',
    result: 'The solid breaks up and the liquid turns blue. It looks a lot like what we want, but it is <b>copper(II) nitrate, Cu(NO₃)₂</b>: nitric acid gives nitrates. Color alone is not enough to tell which salt it is.',
  },
  {
    id: 'H3PO4', formula: 'H₃PO₄', name: 'Phosphoric acid', outcome: 'solido', solid: '#63b9ae',
    result: 'The solid does not disappear: it turns into another one, blue-green, that stays at the bottom. It is <b>copper(II) phosphate, Cu₃(PO₄)₂</b>, which does not dissolve in water. No use to us.',
  },
];

export const CRYSTALLIZING = 'You leave the blue solution in a dish, near the warmth of the hot plate. The excess water slowly evaporates…';

export const MISSION_3_DONE = `
  <p>Well done! You made copper sulfate. As the excess water evaporated, the salt was left as blue crystals.</p>
  <p>Now we have a substance that will help us identify other compounds.</p>`;

// --- Mission 4 ------------------------------------------------------------------

export const MISSION_4_DONE = `
  <p>All five identified! Nobody told us what was in each flask: we worked it out from what happened when they were mixed.</p>`;

// --- Mission 5 ------------------------------------------------------------------

export const VITRINA_TEXT = 'A case of special reagents: inside there are six small vials, each labeled with a symbol. It asks for a four-digit code. A sign says: “The code is issued by the terminal in the analysis room”.';

export const VITRINA_OPEN = '<p>The lock clicks and the glass slides aside. The six vials are within reach.</p>';
export const VITRINA_PICK = 'Take the vial you need.';

export const VIALS = [
  { symbol: 'Na', name: 'sodium', hex: 0xc9b56a, level: 70, fill: 'radial-gradient(ellipse at 50% 72%, #c4c8ca 0 30%, transparent 32%), #d9c780',
    wrong: 'That is sodium (Na): a soft metal kept under oil because it reacts with water. Not the one I am looking for.' },
  { symbol: 'Br', name: 'bromine', hex: 0x6e1a12, level: 55, fill: '#6e1a12',
    wrong: 'That is bromine (Br): a dark red liquid that gives off irritating fumes. Better leave it where it is.' },
  { symbol: 'Hg', name: 'mercury', hex: 0xcfd6da, level: 30, fill: 'linear-gradient(#eef1f2, #98a1a6)',
    wrong: 'That is mercury (Hg): silvery and liquid, but toxic. Not the one I am looking for.' },
  { symbol: 'Ga', name: 'gallium', hex: 0xd5dde2, level: 40, fill: 'linear-gradient(135deg, #f1f4f5, #aab3b8)' },
  { symbol: 'S', name: 'sulfur', hex: 0xe3c62f, level: 50, fill: '#e3c62f',
    wrong: 'That is sulfur (S): a yellow powder. Not the one I am looking for.' },
  { symbol: 'I', name: 'iodine', hex: 0x3a3344, level: 35, fill: '#3a3344',
    wrong: 'That is iodine (I): dark gray crystals that give off a violet vapor. Not the one I am looking for.' },
];
export const VIAL_TARGET = 'Ga';
export const VIAL_TAKEN = '<p>You take the vial labeled “Ga” and the data sheet that was under it.</p>';

export const EXIT_INTRO = `
  <p>The door lock is made of aluminum (Al) alloy. You are carrying a vial of gallium (Ga).</p>`;

export const EXIT_STEPS = [
  { text: 'You warm the vial in your closed hand. Above 29.76 °C the gallium (Ga) melts: it is now a silvery liquid.', stage: 'fundido' },
  { text: 'You scrape the lock to remove the layer that protects the aluminum (Al) and let the liquid gallium fall on it.', stage: 'aplicado' },
  { text: 'Now, wait a moment…', wait: true, stage: 'agrietando' },
  { text: 'The gallium (Ga) has seeped into the aluminum (Al) and made it brittle. You push the door and the lock breaks with a snap.', stage: 'roto' },
];

export const MISSION_5_DONE = `
  <p>You did it! The gallium did not dissolve the lock: it weakened it from the inside until it split with a simple push. The way out is clear.</p>`;

export const ENDING = `
  <p>The door opens. Fresh air comes in.</p>
  <p>Nobody gave you the key. You revealed a message with heat, neutralized five samples, made a blue salt, identified five unlabeled flasks and broke a lock with a metal that melts in your hand.</p>
  <p>You got out using chemistry.</p>`;

// --- Objectives and hints -------------------------------------------------------

export const STEPS = [
  {
    when: (s) => !s.flags.puertaVista,
    mission: 'Locked in',
    objective: 'Find out how to get out. Examine the exit door.',
    hints: [
      'First of all, take a good look at the door you should leave through. There is something next to it.',
      'The exit door is on the south wall of the main laboratory, the one with the EXIT sign. To its right there is a small screen: go up to it, look at it and press E (or “Use”).',
    ],
  },
  {
    when: (s) => !s.flags.inventarioVisto,
    mission: 'Locked in',
    objective: 'You need gallium. Look for a record of what is kept in this laboratory.',
    hints: [
      'A laboratory keeps a record of what it stores. Look for a list hanging on a wall of the main laboratory.',
      'On the east wall of the main laboratory, between the two doorways (STOREROOM and ANALYSIS ROOM), hangs a clipboard with the reagent inventory. Read it.',
    ],
  },
  {
    when: (s) => !s.flags.mision1 && !s.inventory.includes('papel'),
    mission: 'Mission 1 · The hidden message',
    objective: 'The gallium is in the storeroom, locked away. Start at the desk: there is a strange piece of paper.',
    hints: [
      'There is something odd on the desk. Go and pick it up.',
      'The desk is by the west wall, near where you woke up. Pick up the blank paper and read the handwritten note next to it.',
    ],
  },
  {
    when: (s) => !s.flags.mision1 && !s.notes.includes('nota-limon'),
    mission: 'Mission 1 · The hidden message',
    objective: 'You have a blank sheet of paper. Read the note that was next to it.',
    hints: [
      'There was a note next to the paper. Read it: it explains what is special about that paper.',
      'The handwritten note is still on the desk, by the west wall. It explains that the paper was written on with lemon juice and that heat makes it visible.',
    ],
  },
  {
    when: (s) => !s.flags.mision1,
    mission: 'Mission 1 · The hidden message',
    objective: 'Heat the paper to reveal what is written on it.',
    hints: [
      'The note says heat makes the writing visible. Look around the laboratory for something that heats.',
      'The hot plate is on the long bench along the north wall, towards the left. Use it while carrying the paper and press “Turn on the hot plate”. Then just wait for the temperature to rise.',
    ],
  },
  {
    when: (s) => !s.flags.mision2 && !s.notes.includes('indicador'),
    mission: 'Mission 2 · Five solutions',
    objective: 'On the central bench there are five colored samples and a note. Read the note.',
    hints: [
      'The next thing is on the table in the middle of the main laboratory. There is a note: read it before touching anything.',
      'The central bench is the island in the middle of the main laboratory. At one end there is a note: it explains what the colors of the samples mean and what you have to achieve.',
    ],
  },
  {
    when: (s) => !s.flags.mision2,
    mission: 'Mission 2 · Five solutions',
    objective: 'Neutralize all five samples (pH close to 7) by adding drops of acid or base.',
    hints: [
      'The note on the central bench explains it: the color tells you whether a sample is acidic or basic, and green is the midpoint. Look at the color of each flask.',
      'Neutralizing means bringing the sample to the midpoint. An acid and a base cancel each other out: an acidic sample needs base, and a basic one needs acid, drop by drop, until it turns green.',
      'Use the five samples on the central bench and choose a flask. If it is red, orange or yellow it is acidic: add drops of base until it turns green. If it is blue or violet it is basic: add drops of acid. Leave the one that is already green alone. If you overshoot, add a few drops of the opposite or press “Reset this sample”.',
    ],
  },
  {
    when: (s) => !s.flags.mision3 && !s.flags.acidos,
    mission: 'Mission 3 · The blue salt',
    objective: 'The yellow acid cabinet has unlocked. Go and get the acids.',
    hints: [
      'Finishing the samples unlocked something in the main laboratory. Look for a cabinet whose light went from red to green.',
      'The yellow cabinet with the ACIDS sign stands against the west wall of the main laboratory, between the desk and the exit door. Its light is now green. Use it to take out the four bottles.',
    ],
  },
  {
    when: (s) => !s.flags.mision3 && !s.notes.includes('nota-sal'),
    mission: 'Mission 3 · The blue salt',
    objective: 'On the north bench there is a jar with a blue solid and a note. Read the note.',
    hints: [
      'On the long bench at the back there is a note next to a jar with a blue solid. Read it.',
      'The north bench is the long one against the back wall. Towards the right are the jar of copper hydroxide and, beside it, a note that explains which salt you need and how to make it.',
    ],
  },
  {
    when: (s) => !s.flags.mision3,
    mission: 'Mission 3 · The blue salt',
    objective: 'Make copper sulfate: add the right acid to the copper hydroxide.',
    hints: [
      'The note next to the jar says which salt you need. Look at the names: each acid gives a salt with a name similar to its own.',
      'Hydrochloric acid gives chlorides, nitric acid gives nitrates and phosphoric acid gives phosphates. You need a sulfate.',
      'Use the jar of copper hydroxide on the north bench and choose sulfuric acid, H₂SO₄. The name says it: sulfuric acid gives sulfates. If you try another acid nothing bad happens: press “Try another portion” and choose again.',
    ],
  },
  {
    when: (s) => !s.flags.mision4 && !s.flags.pruebas,
    mission: 'Mission 4 · The five unlabeled flasks',
    objective: 'Take the copper sulfate to the terminal in the analysis room and run the tests.',
    hints: [
      'You now have copper sulfate (CuSO₄). There is a room in the laboratory where it is used to analyse samples: find it.',
      'The analysis room is to the east of the main laboratory, through the doorway with the ANALYSIS ROOM sign. The terminal is the screen on the table at the back. Use it and press “Run tests”.',
    ],
  },
  {
    when: (s) => !s.flags.mision4,
    mission: 'Mission 4 · The five unlabeled flasks',
    objective: 'Use the test results and the reference table to work out what is in each flask.',
    hints: [
      'Everything seen in the tests appears in the reference table you revealed with heat. Look up each color or solid in it and see which substance it is.',
      'Start with the tests with copper sulfate (CuSO₄). The name of what forms gives the flask away: if copper carbonate (CuCO₃) forms, the flask held a carbonate; if lead sulfate (PbSO₄) forms, it held lead. The flask that does not change is the one left at the end.',
      'On the terminal, assign: A = sodium carbonate (Na₂CO₃), B = potassium iodide (KI), C = hydrochloric acid (HCl), D = lead nitrate, Pb(NO₃)₂, E = sodium hydroxide (NaOH). Why: look up in the reference table what was seen in each test. A gave a blue-green solid with copper sulfate (CuSO₄): that is copper carbonate (CuCO₃), so A is the carbonate. B turned brown: copper iodide (CuI), so B is the iodide. D gave a white solid: lead sulfate (PbSO₄), so D is the lead. E gave a pale blue solid: copper hydroxide, Cu(OH)₂, so E is the hydroxide. C did not change: it is the one left over, the acid.',
    ],
  },
  {
    when: (s) => !s.flags.vitrinaAbierta,
    mission: 'Mission 5 · The last experiment',
    objective: 'The terminal issued the code for the case (it is in your notebook). Go to the storeroom and open it.',
    hints: [
      'The code the terminal issued opens something in the storeroom. You have it written down in the notebook.',
      `The storeroom is to the east of the main laboratory, through the doorway with the STOREROOM sign. The special reagents case is on the back wall. Use it and enter the code ${VITRINA_CODE}.`,
    ],
  },
  {
    when: (s) => !s.flags.galioTomado,
    mission: 'Mission 5 · The last experiment',
    objective: 'The case is open. Take the vial of gallium.',
    hints: [
      'Each vial carries the symbol of an element. Which one is gallium? It is in your notebook and on the periodic table on the wall.',
      'Use the case in the storeroom and choose the vial labeled “Ga”, the symbol for gallium. If you take another one nothing bad happens: you put it back and choose again.',
    ],
  },
  {
    when: (s) => !s.flags.escapado,
    mission: 'Mission 5 · The last experiment',
    objective: 'You have the gallium (Ga). Take it to the exit door and use it on the aluminum (Al) lock.',
    hints: [
      'You now have what you needed. Go back to where it all began: the exit door.',
      'Go back to the main laboratory and to the door with the EXIT sign, on the south wall. Use the screen to its right and press “Use the gallium on the lock”. After that you only have to wait.',
    ],
  },
  {
    when: () => true,
    mission: 'Outside',
    objective: 'You have escaped. You can keep exploring the laboratory if you like.',
    hints: [
      'There is nothing left to solve: the exit door is open.',
    ],
  },
];
for (const step of STEPS) step.hint = step.hints.at(-1);
