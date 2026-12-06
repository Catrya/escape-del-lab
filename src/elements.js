// Los 118 elementos de la tabla periódica: datos y posición de cada casilla.
// Lo usan el cartel de la pared (decor.js) y la tabla en pantalla (ui.js).
import { t } from './lang.js';

export const CATEGORIES = {
  nm: { name: t('no metal', 'nonmetal'), color: '#cfe6c8' },
  gn: { name: t('gas noble', 'noble gas'), color: '#cfdcf2' },
  al: { name: t('metal alcalino', 'alkali metal'), color: '#f4d2c2' },
  at: { name: t('metal alcalinotérreo', 'alkaline earth metal'), color: '#f3e3bd' },
  md: { name: t('metaloide', 'metalloid'), color: '#d6e3c0' },
  ha: { name: t('halógeno', 'halogen'), color: '#c9ecec' },
  tr: { name: t('metal de transición', 'transition metal'), color: '#d7e2e8' },
  om: { name: t('otro metal', 'other metal'), color: '#c7d3dc' },
  la: { name: t('lantánido', 'lanthanide'), color: '#e7d9ee' },
  ac: { name: t('actínido', 'actinide'), color: '#eed3de' },
};

// símbolo, nombre, masa atómica (entre paréntesis: isótopo más estable; vacío: sin valor fijo), tipo
const DATA = `
H,Hidrógeno,1.008,nm|He,Helio,4.003,gn|Li,Litio,6.94,al|Be,Berilio,9.012,at|B,Boro,10.81,md|C,Carbono,12.011,nm|
N,Nitrógeno,14.007,nm|O,Oxígeno,15.999,nm|F,Flúor,18.998,ha|Ne,Neón,20.180,gn|Na,Sodio,22.990,al|Mg,Magnesio,24.305,at|
Al,Aluminio,26.982,om|Si,Silicio,28.085,md|P,Fósforo,30.974,nm|S,Azufre,32.06,nm|Cl,Cloro,35.45,ha|Ar,Argón,39.95,gn|
K,Potasio,39.098,al|Ca,Calcio,40.078,at|Sc,Escandio,44.956,tr|Ti,Titanio,47.867,tr|V,Vanadio,50.942,tr|Cr,Cromo,51.996,tr|
Mn,Manganeso,54.938,tr|Fe,Hierro,55.845,tr|Co,Cobalto,58.933,tr|Ni,Níquel,58.693,tr|Cu,Cobre,63.546,tr|Zn,Zinc,65.38,tr|
Ga,Galio,69.723,om|Ge,Germanio,72.630,md|As,Arsénico,74.922,md|Se,Selenio,78.971,nm|Br,Bromo,79.904,ha|Kr,Kriptón,83.798,gn|
Rb,Rubidio,85.468,al|Sr,Estroncio,87.62,at|Y,Itrio,88.906,tr|Zr,Circonio,91.224,tr|Nb,Niobio,92.906,tr|Mo,Molibdeno,95.95,tr|
Tc,Tecnecio,(98),tr|Ru,Rutenio,101.07,tr|Rh,Rodio,102.91,tr|Pd,Paladio,106.42,tr|Ag,Plata,107.87,tr|Cd,Cadmio,112.41,tr|
In,Indio,114.82,om|Sn,Estaño,118.71,om|Sb,Antimonio,121.76,md|Te,Telurio,127.60,md|I,Yodo,126.90,ha|Xe,Xenón,131.29,gn|
Cs,Cesio,132.91,al|Ba,Bario,137.33,at|La,Lantano,138.91,la|Ce,Cerio,140.12,la|Pr,Praseodimio,140.91,la|Nd,Neodimio,144.24,la|
Pm,Prometio,(145),la|Sm,Samario,150.36,la|Eu,Europio,151.96,la|Gd,Gadolinio,157.25,la|Tb,Terbio,158.93,la|Dy,Disprosio,162.50,la|
Ho,Holmio,164.93,la|Er,Erbio,167.26,la|Tm,Tulio,168.93,la|Yb,Iterbio,173.05,la|Lu,Lutecio,174.97,la|Hf,Hafnio,178.49,tr|
Ta,Tantalio,180.95,tr|W,Wolframio,183.84,tr|Re,Renio,186.21,tr|Os,Osmio,190.23,tr|Ir,Iridio,192.22,tr|Pt,Platino,195.08,tr|
Au,Oro,196.97,tr|Hg,Mercurio,200.59,tr|Tl,Talio,204.38,om|Pb,Plomo,207.2,om|Bi,Bismuto,208.98,om|Po,Polonio,(209),om|
At,Astato,(210),ha|Rn,Radón,(222),gn|Fr,Francio,(223),al|Ra,Radio,(226),at|Ac,Actinio,(227),ac|Th,Torio,232.04,ac|
Pa,Protactinio,231.04,ac|U,Uranio,238.03,ac|Np,Neptunio,(237),ac|Pu,Plutonio,(244),ac|Am,Americio,(243),ac|Cm,Curio,(247),ac|
Bk,Berkelio,(247),ac|Cf,Californio,(251),ac|Es,Einstenio,(252),ac|Fm,Fermio,(257),ac|Md,Mendelevio,(258),ac|No,Nobelio,(259),ac|
Lr,Lawrencio,(266),ac|Rf,Rutherfordio,,tr|Db,Dubnio,,tr|Sg,Seaborgio,,tr|Bh,Bohrio,,tr|Hs,Hasio,,tr|Mt,Meitnerio,,tr|
Ds,Darmstatio,,tr|Rg,Roentgenio,,tr|Cn,Copernicio,,tr|Nh,Nihonio,,om|Fl,Flerovio,,om|Mc,Moscovio,,om|Lv,Livermorio,,om|
Ts,Teneso,,ha|Og,Oganesón,,gn`;

// Los mismos 118, en inglés y en el mismo orden
const NAMES_EN = 'Hydrogen Helium Lithium Beryllium Boron Carbon Nitrogen Oxygen Fluorine Neon Sodium Magnesium Aluminium Silicon Phosphorus Sulfur Chlorine Argon Potassium Calcium Scandium Titanium Vanadium Chromium Manganese Iron Cobalt Nickel Copper Zinc Gallium Germanium Arsenic Selenium Bromine Krypton Rubidium Strontium Yttrium Zirconium Niobium Molybdenum Technetium Ruthenium Rhodium Palladium Silver Cadmium Indium Tin Antimony Tellurium Iodine Xenon Caesium Barium Lanthanum Cerium Praseodymium Neodymium Promethium Samarium Europium Gadolinium Terbium Dysprosium Holmium Erbium Thulium Ytterbium Lutetium Hafnium Tantalum Tungsten Rhenium Osmium Iridium Platinum Gold Mercury Thallium Lead Bismuth Polonium Astatine Radon Francium Radium Actinium Thorium Protactinium Uranium Neptunium Plutonium Americium Curium Berkelium Californium Einsteinium Fermium Mendelevium Nobelium Lawrencium Rutherfordium Dubnium Seaborgium Bohrium Hassium Meitnerium Darmstadtium Roentgenium Copernicium Nihonium Flerovium Moscovium Livermorium Tennessine Oganesson'.split(' ');

const GASES = new Set('H He N O F Ne Cl Ar Kr Xe Rn'.split(' '));
const LIQUIDS = new Set(['Br', 'Hg']);

/** Estado a temperatura ambiente (25 °C). De los elementos creados en laboratorio no se sabe. */
function stateOf(symbol, number) {
  if (number >= 104) return t('desconocido (solo se han fabricado unos pocos átomos)', 'unknown (only a few atoms have ever been made)');
  if (GASES.has(symbol)) return 'gas';
  if (LIQUIDS.has(symbol)) return t('líquido', 'liquid');
  return t('sólido', 'solid');
}

/** Masa atómica escrita para leer: con coma decimal en español y con punto en inglés. */
function massText(mass) {
  if (!mass) return t('sin valor fijo (no tiene isótopos estables)', 'no fixed value (it has no stable isotopes)');
  if (mass.startsWith('(')) return `${mass} u${t(', la de su isótopo más estable', ', that of its most stable isotope')}`;
  return `${t(mass.replace('.', ','), mass)} u`;
}

export const ELEMENTS = DATA.replace(/\n/g, '').split('|').map((entry, i) => {
  const [symbol, name, mass, category] = entry.split(',');
  const number = i + 1;
  return { number, symbol, name: t(name, NAMES_EN[i]), mass: massText(mass), category, state: stateOf(symbol, number) };
});

// --- Dónde va cada casilla: por filas, [grupo de inicio, símbolos] ----------------

const PERIODS = [
  [[1, 'H'], [18, 'He']],
  [[1, 'Li Be'], [13, 'B C N O F Ne']],
  [[1, 'Na Mg'], [13, 'Al Si P S Cl Ar']],
  [[1, 'K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr']],
  [[1, 'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe']],
  [[1, 'Cs Ba'], [4, 'Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn']],
  [[1, 'Fr Ra'], [4, 'Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og']],
];
const LANTHANIDES = 'La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu'.split(' ');
const ACTINIDES = 'Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr'.split(' ');

/** Todas las casillas: { symbol, number, col (1–18), row (0–8; 7 y 8 son las dos filas de abajo) }. */
export function periodicCells() {
  const cells = [];
  let number = 0;
  PERIODS.forEach((parts, row) => {
    for (const [start, symbols] of parts) {
      // Los lantánidos y actínidos ocupan sus números aunque se dibujen aparte
      if (start === 4 && row === 5) LANTHANIDES.forEach((symbol, i) => cells.push({ symbol, number: ++number, col: 3 + i, row: 7 }));
      if (start === 4 && row === 6) ACTINIDES.forEach((symbol, i) => cells.push({ symbol, number: ++number, col: 3 + i, row: 8 }));
      symbols.split(' ').forEach((symbol, i) => cells.push({ symbol, number: ++number, col: start + i, row }));
    }
  });
  return cells;
}
