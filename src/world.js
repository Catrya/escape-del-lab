// Escena 3D: construye el laboratorio con Three.js a partir de los datos de lab.js.
import * as THREE from 'three';
import {
  WALLS, DOORWAYS, EXIT_DOOR, FURNITURE, INTERACTABLES,
  WALL_HEIGHT, WALL_THICKNESS, DOOR_HEIGHT, wallBox,
} from './lab.js';
import { buildDecor, mergeStatic } from './decor.js';
import { VIALS, VIAL_TARGET } from './content.js';
import { SECRETS, SECRET_REACH, STICKY_119 } from './eggs.js';
import { tr } from './signs.js';

/** Convierte coordenadas del plano (x, y, altura) a las de Three.js (y hacia arriba). */
export const to3 = (x, y, z = 0) => new THREE.Vector3(x, z, -y);

// Giro que hace que la cara frontal de una pieza mire hacia ese lado del plano.
const FACE_ANGLE = { south: 0, north: Math.PI, east: Math.PI / 2, west: -Math.PI / 2 };

const EYE_HEIGHT = 1.6;

// --- Materiales --------------------------------------------------------------

const lambert = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const MAT = {
  wall: lambert(0xdfe5e3),
  baseboard: lambert(0x4d5b63),
  ceiling: lambert(0xf4f5f2),
  benchBody: lambert(0x8a98a6),
  benchTop: lambert(0x2f3438),
  desk: lambert(0xb9a182),
  shelf: lambert(0xaab3ba),
  metal: lambert(0x6c757d),
  darkMetal: lambert(0x30363b),
  white: lambert(0xf2f2ee),
  paper: lambert(0xfbfaf2),
  sticky: lambert(0xf2dc6b),
  board: lambert(0x8a6a45),
  silver: lambert(0xd5dde2, { emissive: 0x30363a }),
  glass: new THREE.MeshLambertMaterial({ color: 0xdff1f5, transparent: true, opacity: 0.22, depthWrite: false }),
  lightPanel: new THREE.MeshBasicMaterial({ color: 0xffffff }),
};

// --- Piezas básicas ----------------------------------------------------------

function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function cylinder(radius, h, material, x = 0, y = 0, z = 0, segments = 14) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, h, segments), material);
  mesh.position.set(x, y, z);
  return mesh;
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Rótulo plano con texto, de w × h metros. lines puede ser una cadena o varias líneas.
 * La letra se ajusta sola para llenar el rótulo.
 */
function sign(lines, { w = 0.9, h = 0.22, bg = '#1f2a30', fg = '#f1f4f2', mono = false } = {}) {
  const list = (Array.isArray(lines) ? lines : [lines]).map(tr); // en el idioma del juego
  const pxH = 256;
  const pxW = Math.max(64, Math.round((pxH * w) / h));
  const family = mono ? 'monospace' : 'sans-serif';
  const texture = canvasTexture(pxW, pxH, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, pxW, pxH);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = (pxH * 0.72) / list.length;
    g.font = `bold ${size}px ${family}`;
    const widest = Math.max(...list.map((line) => g.measureText(line).width));
    if (widest > pxW * 0.86) size *= (pxW * 0.86) / widest;
    g.font = `bold ${size}px ${family}`;
    const lineHeight = pxH / list.length;
    list.forEach((line, i) => g.fillText(line, pxW / 2, lineHeight * (i + 0.5) + size * 0.04));
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture }));
}

function floorTexture() {
  const texture = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#c9cfd1';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#aab2b6';
    g.lineWidth = 3;
    g.strokeRect(0, 0, 256, 256);
    g.strokeRect(0, 0, 128, 128);
    g.strokeRect(128, 128, 128, 128);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function markerTexture() {
  return canvasTexture(64, 64, (g) => {
    const gradient = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.3, 'rgba(70,255,120,0.95)');
    gradient.addColorStop(1, 'rgba(70,255,120,0)');
    g.fillStyle = gradient;
    g.fillRect(0, 0, 64, 64);
  });
}

/** Números repetibles para que la decoración salga igual en cada partida. */
function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

/** Frasco de vidrio con líquido de un color. Altura total ~14 cm. */
function flask(liquidColor, { opacity = 0.9, scale = 1 } = {}) {
  const group = new THREE.Group();
  const liquid = new THREE.MeshLambertMaterial({ color: liquidColor, transparent: opacity < 1, opacity });
  group.add(cylinder(0.034, 0.07, liquid, 0, 0.037));
  group.add(cylinder(0.04, 0.11, MAT.glass, 0, 0.055));
  group.add(cylinder(0.018, 0.035, MAT.glass, 0, 0.127));
  group.add(cylinder(0.021, 0.014, MAT.darkMetal, 0, 0.15));
  group.scale.setScalar(scale);
  group.userData.liquid = liquid;
  return group;
}

// --- Muebles -----------------------------------------------------------------
// Cada constructor recibe ancho (w), fondo (d) y altura (h) y dibuja la pieza
// centrada en el origen, con el frente hacia +Z.

const BOTTLE_MATS = [0x7a4a22, 0xf0f0ea, 0x2f6f8f, 0x9fb7c2, 0x4b7d4f, 0xb5892e, 0x5b3d6e].map((color) => lambert(color));
const BOX_MATS = [0xd9dcd8, 0xb9a98c, 0xcfd5d8].map((color) => lambert(color));

const FURNITURE_BUILDERS = {
  bench(group, w, d, h) {
    group.add(box(w - 0.04, h - 0.14, d - 0.06, MAT.benchBody, 0, (h - 0.14) / 2 + 0.1, -0.01));
    group.add(box(w - 0.1, 0.1, d - 0.14, MAT.darkMetal, 0, 0.05, -0.03));
    group.add(box(w, 0.04, d, MAT.benchTop, 0, h - 0.02, 0));
    const doors = Math.max(1, Math.round(w / 0.75));
    for (let i = 1; i < doors; i++) {
      group.add(box(0.012, h - 0.22, 0.01, MAT.darkMetal, -w / 2 + (w / doors) * i, h / 2 + 0.03, d / 2 - 0.035));
    }
  },

  desk(group, w, d, h) {
    group.add(box(w, 0.04, d, MAT.desk, 0, h - 0.02, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      group.add(box(0.05, h - 0.04, 0.05, MAT.darkMetal, sx * (w / 2 - 0.06), (h - 0.04) / 2, sz * (d / 2 - 0.06)));
    }
  },

  cabinet(group, w, d, h, item) {
    group.add(box(w, h, d, lambert(item.color ?? 0xaab3ba), 0, h / 2, 0));
    group.add(box(0.012, h - 0.1, 0.012, MAT.darkMetal, 0, h / 2, d / 2 + 0.004));
    for (const sx of [-1, 1]) group.add(box(0.02, 0.16, 0.03, MAT.darkMetal, sx * 0.06, h * 0.52, d / 2 + 0.018));
    // Luz de la cerradura: roja cerrada, verde abierta
    const led = box(0.05, 0.05, 0.012, new THREE.MeshBasicMaterial({ color: 0xe0392b }), 0, h * 0.52 + 0.2, d / 2 + 0.006);
    group.add(led);
    group.userData.led = led.material;
    if (item.sign) {
      const plate = sign(item.sign, { w: 0.5, h: 0.14, bg: '#1b1b1b', fg: '#f6d24a' });
      plate.position.set(0, h - 0.28, d / 2 + 0.006);
      group.add(plate);
    }
  },

  shelf(group, w, d, h, item) {
    const random = seededRandom(item.id.length * 7919 + Math.round(w * 100));
    const pick = (list) => list[Math.floor(random() * list.length)];
    group.add(box(w, h, 0.02, MAT.shelf, 0, h / 2, -d / 2 + 0.01));
    for (const sx of [-1, 1]) group.add(box(0.03, h, d, MAT.shelf, sx * (w / 2 - 0.015), h / 2, 0));
    for (let level = 0; level < 5; level++) {
      const y = 0.12 + level * ((h - 0.16) / 4);
      group.add(box(w - 0.06, 0.025, d - 0.02, MAT.shelf, 0, y, 0.01));
      if (level === 4) continue;
      const top = y + 0.0125;
      // Etiquetas en el canto de la balda
      for (let x = -w / 2 + 0.3; x < w / 2 - 0.2; x += 0.62) group.add(box(0.1, 0.02, 0.003, MAT.paper, x, y, d / 2 + 0.002));
      // Recipientes variados: botellas, tarros, cajas y frascos pequeños
      for (let x = -w / 2 + 0.16; x < w / 2 - 0.14;) {
        const kind = random();
        let width;
        if (kind < 0.4) { // botella con tapón y etiqueta
          const radius = 0.035 + random() * 0.02;
          const height = 0.13 + random() * 0.15;
          group.add(cylinder(radius, height, pick(BOTTLE_MATS), x, top + height / 2, 0.02, 10));
          group.add(cylinder(radius * 0.5, 0.03, MAT.darkMetal, x, top + height + 0.015, 0.02, 8));
          group.add(box(radius * 1.3, height * 0.4, 0.004, MAT.paper, x, top + height * 0.45, 0.02 + radius));
          width = radius * 2;
        } else if (kind < 0.6) { // tarro ancho con tapa
          const radius = 0.055 + random() * 0.015;
          const height = 0.09 + random() * 0.05;
          group.add(cylinder(radius, height, pick(BOTTLE_MATS), x, top + height / 2, 0.02, 12));
          group.add(cylinder(radius + 0.004, 0.02, MAT.white, x, top + height + 0.01, 0.02, 12));
          width = radius * 2;
        } else if (kind < 0.8) { // caja
          width = 0.1 + random() * 0.08;
          const height = 0.1 + random() * 0.12;
          group.add(box(width, height, 0.16, pick(BOX_MATS), x, top + height / 2, 0.02));
          group.add(box(width * 0.6, 0.03, 0.004, MAT.paper, x, top + height * 0.6, 0.102));
        } else { // dos frascos pequeños
          for (const dx of [-0.03, 0.03]) {
            group.add(cylinder(0.022, 0.1, pick(BOTTLE_MATS), x + dx, top + 0.05, 0.03, 8));
            group.add(cylinder(0.014, 0.02, MAT.white, x + dx, top + 0.11, 0.03, 8));
          }
          width = 0.1;
        }
        x += width + 0.07 + random() * 0.14;
      }
    }
    mergeStatic(group); // nada de esto cambia: se dibuja como una sola pieza por material
  },

  vitrina(group, w, d, h) {
    const base = 0.95;
    group.add(box(w, base, d, MAT.darkMetal, 0, base / 2, 0));
    group.add(box(w, h - base, d, MAT.glass, 0, base + (h - base) / 2, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      group.add(box(0.03, h - base, 0.03, MAT.metal, sx * (w / 2 - 0.015), base + (h - base) / 2, sz * (d / 2 - 0.015)));
    }
    group.add(box(w, 0.03, d, MAT.metal, 0, h - 0.015, 0));
    // Los seis frascos, cada uno con su símbolo; el del galio se puede retirar
    group.add(box(w - 0.12, 0.03, 0.22, MAT.white, 0, base + 0.015, 0));
    VIALS.forEach((vial, i) => {
      const item = new THREE.Group();
      item.position.set(-0.35 + i * 0.14, base + 0.03, 0);
      const fill = 0.012 + vial.level * 0.0007;
      item.add(cylinder(0.025, fill, vial.symbol === VIAL_TARGET ? MAT.silver : lambert(vial.hex), 0, fill / 2, 0, 12));
      item.add(cylinder(0.031, 0.085, MAT.glass, 0, 0.0425, 0, 12));
      item.add(cylinder(0.02, 0.016, MAT.darkMetal, 0, 0.093, 0, 12));
      const tag = sign(vial.symbol, { w: 0.07, h: 0.045, bg: '#f4f4ee', fg: '#1b1b1b' });
      tag.position.set(0, -0.004, 0.112);
      tag.rotation.x = -0.5;
      item.add(tag);
      group.add(item);
      if (vial.symbol === VIAL_TARGET) group.userData.sample = item;
    });
    // Teclado del código
    const keypad = sign(['1 2 3', '4 5 6', '7 8 9'], { w: 0.14, h: 0.16, bg: '#11181c', fg: '#7ee0a3', mono: true });
    keypad.position.set(w / 2 - 0.16, base - 0.14, d / 2 + 0.012);
    group.add(box(0.17, 0.19, 0.02, MAT.metal, w / 2 - 0.16, base - 0.14, d / 2 + 0.002), keypad);
  },
};

// --- Objetos sobre los que se actúa --------------------------------------------
// Se dibujan con el origen en el punto del objeto (sobre la mesa o en la pared).

const PH_COLORS = [0x999999, 0x999999, 0x999999, 0x999999, 0x999999]; // main.js pone los reales

const PROP_BUILDERS = {
  pantalla(group) {
    group.add(box(0.34, 0.26, 0.04, MAT.darkMetal, 0, 0, 0.02));
    const screen = sign(['BLOQUEADO', 'ACCESO DENEGADO'], { w: 0.3, h: 0.22, bg: '#190707', fg: '#ff5a4a', mono: true });
    screen.position.z = 0.042;
    // Lo que muestra cuando la salida queda libre
    const open = sign(['ABIERTO'], { w: 0.3, h: 0.22, bg: '#06190d', fg: '#6fe39a', mono: true });
    open.position.z = 0.042;
    open.visible = false;
    group.add(screen, open);
    group.userData.locked = screen;
    group.userData.open = open;
  },

  portapapeles(group) {
    group.add(box(0.26, 0.36, 0.015, MAT.board, 0, 0, 0.008));
    group.add(box(0.22, 0.3, 0.004, MAT.paper, 0, -0.015, 0.018));
    group.add(box(0.1, 0.03, 0.02, MAT.metal, 0, 0.16, 0.02));
    for (let i = 0; i < 6; i++) group.add(box(0.17, 0.006, 0.002, MAT.darkMetal, 0, 0.09 - i * 0.04, 0.021));
  },

  papel(group) {
    const sheet = box(0.21, 0.004, 0.297, MAT.paper, 0, 0.002, 0);
    sheet.rotation.y = 0.25;
    group.add(sheet);
  },

  nota(group) {
    const note = box(0.11, 0.004, 0.11, MAT.sticky, 0, 0.002, 0);
    note.rotation.y = -0.2;
    group.add(note);
    for (let i = 0; i < 3; i++) {
      const line = box(0.07, 0.001, 0.005, MAT.darkMetal, 0, 0.005, -0.025 + i * 0.022);
      line.rotation.y = -0.2;
      group.add(line);
    }
  },

  placa(group) {
    group.add(box(0.32, 0.08, 0.32, MAT.white, 0, 0.04, 0));
    group.add(box(0.26, 0.012, 0.22, MAT.darkMetal, 0, 0.086, -0.035));
    const knob = cylinder(0.022, 0.02, MAT.darkMetal, -0.08, 0.045, 0.165);
    knob.rotation.x = Math.PI / 2;
    group.add(knob);
    group.add(box(0.02, 0.012, 0.004, new THREE.MeshBasicMaterial({ color: 0x38d26a }), 0.09, 0.045, 0.162));
  },

  'frascos-ph'(group) {
    group.add(box(0.72, 0.02, 0.16, MAT.white, 0, 0.01, 0));
    group.userData.liquids = PH_COLORS.map((color, i) => {
      const item = flask(color);
      item.position.set(-0.28 + i * 0.14, 0.02, 0);
      group.add(item);
      return item.userData.liquid;
    });
    // Indicador, ácido y base
    const dropper = flask(0x2f7d4a, { scale: 0.8 });
    dropper.position.set(-0.6, 0, 0.05);
    const acid = flask(0xf4f4f0, { opacity: 0.5, scale: 1.25 });
    acid.position.set(0.58, 0, 0.02);
    const base = flask(0xf4f4f0, { opacity: 0.5, scale: 1.25 });
    base.position.set(0.76, 0, 0.02);
    group.add(dropper, acid, base);
  },

  'frasco-cobre'(group) {
    group.add(cylinder(0.06, 0.13, MAT.glass, 0, 0.065, 0));
    group.add(cylinder(0.053, 0.06, lambert(0x8fc8e6), 0, 0.032, 0));
    group.add(cylinder(0.063, 0.02, MAT.darkMetal, 0, 0.14, 0));
    const tag = sign('Cu(OH)₂', { w: 0.1, h: 0.04, bg: '#f4f4ee', fg: '#1b1b1b' });
    tag.position.set(0, 0.075, 0.062);
    group.add(tag);

    // Los cuatro ácidos, que llegan del armario en la misión 3
    const acids = new THREE.Group();
    ['HCl', 'H₂SO₄', 'HNO₃', 'H₃PO₄'].forEach((formula, i) => {
      const bottle = flask(0xf4f4f0, { opacity: 0.5, scale: 1.2 });
      bottle.position.set(0.3 + i * 0.15, 0, -0.04);
      const label = sign(formula, { w: 0.075, h: 0.04, bg: '#f6d24a', fg: '#1b1b1b' });
      label.position.set(0.3 + i * 0.15, 0.07, 0.01);
      acids.add(bottle, label);
    });
    acids.visible = false;

    // Los cristales de sulfato de cobre, al terminar la misión 3
    const crystals = new THREE.Group();
    crystals.add(cylinder(0.09, 0.012, MAT.white, -0.22, 0.006, 0.05, 20));
    const blue = lambert(0x1f6fd6, { emissive: 0x0a2a66 });
    const random = seededRandom(77);
    for (let i = 0; i < 9; i++) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.012 + random() * 0.012), blue);
      crystal.position.set(-0.22 + (random() - 0.5) * 0.1, 0.02, 0.05 + (random() - 0.5) * 0.1);
      crystal.rotation.set(random() * 3, random() * 3, random() * 3);
      crystals.add(crystal);
    }
    crystals.visible = false;

    group.add(acids, crystals);
    group.userData.acids = acids;
    group.userData.crystals = crystals;
  },

  'frascos-ae'(group) {
    group.add(box(0.72, 0.02, 0.16, MAT.white, 0, 0.01, 0));
    ['A', 'B', 'C', 'D', 'E'].forEach((letter, i) => {
      const item = flask(0xeef6f8, { opacity: 0.45 });
      item.position.set(-0.28 + i * 0.14, 0.02, 0);
      const tag = sign(letter, { w: 0.045, h: 0.045, bg: '#f4f4ee', fg: '#1b1b1b' });
      tag.position.set(-0.28 + i * 0.14, 0.07, 0.043);
      group.add(item, tag);
    });
  },

  terminal(group) {
    group.add(box(0.18, 0.02, 0.14, MAT.darkMetal, 0, 0.01, -0.08));
    group.add(box(0.03, 0.14, 0.03, MAT.darkMetal, 0, 0.08, -0.08));
    group.add(box(0.5, 0.32, 0.03, MAT.darkMetal, 0, 0.3, -0.07));
    const screen = sign(['IDENTIFIQUE', 'LAS MUESTRAS A–E'], { w: 0.46, h: 0.28, bg: '#0b1d2b', fg: '#7fd4ff', mono: true });
    screen.position.set(0, 0.3, -0.053);
    group.add(screen);
    group.add(box(0.36, 0.015, 0.12, MAT.metal, 0, 0.008, 0.14));
  },
};

// --- El mundo ----------------------------------------------------------------

export class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0e1418);

    this.camera = new THREE.PerspectiveCamera(70, 1, 0.05, 60);
    this.camera.rotation.order = 'YXZ';

    this.objects = new Map(); // id → { group, marker, baseY }
    this.furniture = new Map(); // id → grupo del mueble
    this.targetId = null;

    this.buildLights();
    this.buildShell();
    this.buildFurniture();
    this.buildObjects();
    // Ambientación: solo se ve, no cambia por dónde se camina ni lo que se puede usar
    this.decor = buildDecor({ box, cylinder, sign, canvasTexture, lambert, MAT, to3, FACE_ANGLE });
    this.scene.add(this.decor);
    this.buildSecrets();
    this.resize();
  }

  buildLights() {
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xc4cace, 1.45));
    const lamps = [[2.5, 2], [2.5, 6], [7.5, 2], [7.5, 6], [12, 2], [12, 6]];
    for (const [x, y] of lamps) {
      const light = new THREE.PointLight(0xfff6e6, 3.2, 8, 1.4);
      light.position.copy(to3(x, y, WALL_HEIGHT - 0.35));
      this.scene.add(light);
      const panel = box(1.2, 0.03, 0.6, MAT.lightPanel);
      panel.position.copy(to3(x, y, WALL_HEIGHT - 0.02));
      this.scene.add(panel);
    }
  }

  /** Suelo, techo, paredes, dinteles y la puerta de salida. */
  buildShell() {
    const tiles = floorTexture();
    tiles.repeat.set(14, 8);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshLambertMaterial({ map: tiles }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.copy(to3(7, 4, 0));
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), MAT.ceiling);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.copy(to3(7, 4, WALL_HEIGHT));
    this.scene.add(floor, ceiling);

    for (const wall of WALLS) {
      const [x1, y1, x2, y2] = wallBox(wall);
      const mesh = box(x2 - x1, WALL_HEIGHT, y2 - y1, MAT.wall);
      mesh.position.copy(to3((x1 + x2) / 2, (y1 + y2) / 2, WALL_HEIGHT / 2));
      const baseboard = box(x2 - x1 + 0.02, 0.1, y2 - y1 + 0.02, MAT.baseboard);
      baseboard.position.copy(to3((x1 + x2) / 2, (y1 + y2) / 2, 0.05));
      this.scene.add(mesh, baseboard);
    }

    const lintelHeight = WALL_HEIGHT - DOOR_HEIGHT;
    const addLintel = (opening) => {
      const alongX = opening.axis === 'x';
      const mesh = box(alongX ? opening.width : WALL_THICKNESS, lintelHeight, alongX ? WALL_THICKNESS : opening.width, MAT.wall);
      const x = alongX ? opening.center : opening.line;
      const y = alongX ? opening.line : opening.center;
      mesh.position.copy(to3(x, y, DOOR_HEIGHT + lintelHeight / 2));
      this.scene.add(mesh);
    };

    for (const doorway of DOORWAYS) {
      addLintel(doorway);
      // Rótulo sobre el paso, visto desde el laboratorio principal
      const plate = sign(doorway.sign, { w: 1.1, h: 0.2 });
      plate.position.copy(to3(doorway.line - WALL_THICKNESS / 2 - 0.006, doorway.center, DOOR_HEIGHT + 0.22));
      plate.rotation.y = FACE_ANGLE.west;
      this.scene.add(plate);
    }

    // Puerta de salida: hoja metálica, marco y rótulo
    addLintel(EXIT_DOOR);
    const door = new THREE.Group();
    door.position.copy(to3(EXIT_DOOR.center, EXIT_DOOR.line, 0));
    door.rotation.y = FACE_ANGLE.north;
    // La hoja cuelga de una bisagra en su borde, para poder abrirla al final
    const width = EXIT_DOOR.width;
    const leaf = new THREE.Group();
    leaf.position.x = -width / 2;
    leaf.add(box(width, DOOR_HEIGHT, 0.1, lambert(0x56616b), width / 2, DOOR_HEIGHT / 2, 0));
    leaf.add(box(width - 0.3, 0.5, 0.012, lambert(0x4a545d), width / 2, 1.55, 0.052));
    leaf.add(box(width - 0.3, 0.7, 0.012, lambert(0x4a545d), width / 2, 0.6, 0.052));
    leaf.add(box(0.16, 0.03, 0.03, MAT.metal, width - 0.18, 1.06, 0.085)); // manija
    // La cerradura: placa de aluminio con su bocallave, bajo la manija
    leaf.add(box(0.09, 0.3, 0.014, MAT.silver, width - 0.12, 1.0, 0.056));
    leaf.add(cylinder(0.012, 0.004, MAT.darkMetal, width - 0.12, 0.92, 0.064).rotateX(Math.PI / 2));
    const exitSign = sign('SALIDA', { w: 0.7, h: 0.2, bg: '#0f3d24', fg: '#a8f5c4' });
    exitSign.position.set(0, DOOR_HEIGHT + 0.22, WALL_THICKNESS / 2 + 0.006);
    // La luz de fuera, que solo se ve con la puerta abierta
    const outside = new THREE.Mesh(new THREE.PlaneGeometry(width, DOOR_HEIGHT), new THREE.MeshBasicMaterial({ color: 0xf4fbff }));
    outside.position.set(0, DOOR_HEIGHT / 2, -0.09);
    outside.visible = false;
    door.add(leaf, exitSign, outside);
    this.scene.add(door);
    this.exitLeaf = leaf;
    this.exitOutside = outside;
  }

  buildFurniture() {
    for (const item of FURNITURE) {
      const [x1, y1, x2, y2] = item.rect;
      const sideways = item.front === 'east' || item.front === 'west';
      const w = sideways ? y2 - y1 : x2 - x1;
      const d = sideways ? x2 - x1 : y2 - y1;
      const group = new THREE.Group();
      group.position.copy(to3((x1 + x2) / 2, (y1 + y2) / 2, 0));
      group.rotation.y = FACE_ANGLE[item.front];
      FURNITURE_BUILDERS[item.kind](group, w, d, item.height, item);
      this.scene.add(group);
      this.furniture.set(item.id, group);
    }
  }

  buildObjects() {
    const markerMap = markerTexture();
    for (const item of INTERACTABLES) {
      const group = new THREE.Group();
      group.position.copy(to3(item.x, item.y, item.z));
      if (item.face) group.rotation.y = FACE_ANGLE[item.face];
      if (item.prop) PROP_BUILDERS[item.prop](group);
      this.scene.add(group);

      // Punto de luz que señala que aquí hay algo que se puede usar
      const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: markerMap, transparent: true, depthWrite: false }));
      const onWall = Boolean(item.face) || !item.prop;
      const baseY = item.z + (onWall ? 0.3 : 0.33);
      marker.position.copy(to3(item.x, item.y, baseY));
      this.scene.add(marker);
      this.objects.set(item.id, { group, marker, baseY, phase: item.x * 1.7 + item.y });
    }
  }

  /**
   * Los tres secretos: se ven como un objeto más y no llevan ninguna señal.
   * Cada uno tiene una caja invisible que solo sirve para saber si se le hizo clic.
   */
  buildSecrets() {
    const place = (object, secret, face) => {
      object.position.copy(to3(secret.x, secret.y, secret.z));
      if (face) object.rotation.y = FACE_ANGLE[face];
      this.scene.add(object);
      return object;
    };
    const unseen = new THREE.MeshBasicMaterial({ visible: false });
    this.secretTargets = [];
    const target = (parent, id, w, h, d, x = 0, y = 0, z = 0) => {
      const hit = box(w, h, d, unseen, x, y, z);
      hit.userData.secret = id;
      parent.add(hit);
      this.secretTargets.push(hit);
    };
    const [experiment, element, cat] = SECRETS;

    // 1. Un vaso olvidado, con un resto seco en el fondo, y su nota al lado
    const forgotten = new THREE.Group();
    forgotten.add(cylinder(0.036, 0.012, lambert(0x5b4a34), 0, 0.007, 0));
    forgotten.add(cylinder(0.04, 0.1, MAT.glass, 0, 0.05, 0));
    const scrap = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshBasicMaterial({
      map: canvasTexture(128, 128, (g) => {
        g.fillStyle = '#eadf9a';
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = '#2b3a67';
        g.font = '30px "Comic Sans MS", "Comic Relief", "Segoe Print", cursive, sans-serif';
        g.textAlign = 'center';
        g.fillText(tr('n.º 47'), 64, 56);
        g.font = '24px "Comic Sans MS", "Comic Relief", "Segoe Print", cursive, sans-serif';
        g.fillText(tr('otra vez…'), 64, 96);
      }),
    }));
    scrap.rotation.set(-Math.PI / 2, 0, 0.3);
    scrap.position.set(0.13, 0.003, 0.02);
    forgotten.add(scrap);
    target(forgotten, experiment.id, 0.3, 0.14, 0.16, 0.06, 0.07, 0.01);
    place(forgotten, experiment);

    // 2. Nota adhesiva en el hueco vacío de la tabla periódica
    const sticky = new THREE.Group();
    const note = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({
      map: canvasTexture(256, 256, (g) => {
        g.fillStyle = '#f2dc6b';
        g.fillRect(0, 0, 256, 256);
        g.fillStyle = 'rgba(0,0,0,0.08)';
        g.fillRect(0, 0, 256, 30);
        g.fillStyle = '#2b3a67';
        g.textAlign = 'center';
        g.font = '34px "Comic Sans MS", "Comic Relief", "Segoe Print", cursive, sans-serif';
        const words = STICKY_119.split(' ');
        [words.slice(0, 2), words.slice(2, 4), words.slice(4, 5), words.slice(5)].forEach((line, i) => g.fillText(line.join(' '), 128, 86 + i * 44));
      }),
    }));
    note.rotation.z = -0.06;
    note.position.z = 0.026;
    sticky.add(note);
    target(sticky, element.id, 0.2, 0.2, 0.03, 0, 0, 0.03);
    place(sticky, element, 'north');

    // 3. El gato en la caja, dibujado en la pizarra con el mismo fondo blanco
    const drawing = new THREE.Group();
    const sketch = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2625), new THREE.MeshBasicMaterial({
      map: canvasTexture(320, 280, (g) => {
        g.fillStyle = '#fbfcfa';
        g.fillRect(0, 0, 320, 280);
        g.strokeStyle = '#23272b';
        g.lineWidth = 5;
        g.lineJoin = 'round';
        g.lineCap = 'round';
        // la caja, con las solapas abiertas
        g.strokeRect(70, 130, 180, 110);
        g.beginPath(); g.moveTo(70, 130); g.lineTo(38, 100); g.moveTo(250, 130); g.lineTo(282, 100); g.stroke();
        // el gato asomado: cabeza, orejas, ojos y bigotes
        g.beginPath(); g.arc(160, 108, 44, Math.PI, 0); g.stroke();
        g.beginPath(); g.moveTo(120, 92); g.lineTo(124, 50); g.lineTo(150, 68); g.moveTo(200, 92); g.lineTo(196, 50); g.lineTo(170, 68); g.stroke();
        g.fillStyle = '#23272b';
        g.beginPath(); g.arc(144, 102, 5, 0, Math.PI * 2); g.arc(176, 102, 5, 0, Math.PI * 2); g.fill();
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(132, 116); g.lineTo(104, 112); g.moveTo(132, 122); g.lineTo(106, 128); g.moveTo(188, 116); g.lineTo(216, 112); g.moveTo(188, 122); g.lineTo(214, 128); g.stroke();
        g.fillStyle = '#1f3f8a';
        g.textAlign = 'center';
        g.font = '30px "Comic Sans MS", "Comic Relief", "Segoe Print", cursive, sans-serif';
        g.fillText(tr('¿ ? ?'), 160, 196);
        g.font = '22px "Comic Sans MS", "Comic Relief", "Segoe Print", cursive, sans-serif';
        g.fillText(tr('no abrir'), 160, 266);
      }),
    }));
    sketch.position.z = 0.0245;
    drawing.add(sketch);
    target(drawing, cat.id, 0.3, 0.26, 0.03, 0, 0, 0.03);
    place(drawing, cat, 'east');
  }

  /**
   * Devuelve el secreto que hay justo en ese punto de la pantalla, o null.
   * x, y van de −1 a 1 (0, 0 es el centro, donde está la mira).
   */
  pickSecret(x = 0, y = 0) {
    this.raycaster ??= new THREE.Raycaster();
    this.raycaster.far = SECRET_REACH;
    this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.camera);
    this.camera.updateMatrixWorld();
    this.scene.updateMatrixWorld();
    const hit = this.raycaster.intersectObjects(this.secretTargets, false)[0];
    return hit ? hit.object.userData.secret : null;
  }

  /** Muestra u oculta un objeto (por ejemplo, al recogerlo). */
  setPresent(id, present) {
    const object = this.objects.get(id);
    object.group.visible = present;
    object.marker.visible = present;
  }

  /** Colores ('#rrggbb') de las cinco muestras de la misión 2. */
  setSampleColors(colors) {
    const liquids = this.objects.get('muestras').group.userData.liquids;
    colors.forEach((color, i) => liquids[i].color.set(color));
  }

  setAcidCabinetOpen(open) {
    this.furniture.get('armario-acidos').userData.led.color.set(open ? 0x38d26a : 0xe0392b);
  }

  /** Misión 3: ácidos sobre el mesón y, al final, los cristales azules. */
  setCopperBench({ acids, crystals }) {
    const data = this.objects.get('cobre').group.userData;
    data.acids.visible = acids;
    data.crystals.visible = crystals;
  }

  /** Misión 5: al coger el galio, su frasco desaparece de la vitrina; los demás se quedan. */
  setGalliumTaken(taken) {
    this.furniture.get('vitrina').userData.sample.visible = !taken;
  }

  /** Final: la hoja de la puerta gira hacia fuera y entra la luz. */
  setExitOpen(open) {
    this.exitLeaf.rotation.y = open ? 1.9 : 0;
    this.exitOutside.visible = open;
    const screen = this.objects.get('puerta').group.userData;
    screen.locked.visible = !open;
    screen.open.visible = open;
  }

  setTarget(id) {
    this.targetId = id;
  }

  setCamera(pos, yaw, pitch, bob = 0) {
    this.camera.position.copy(to3(pos[0], pos[1], EYE_HEIGHT + bob));
    this.camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }

  update(time) {
    for (const [id, object] of this.objects) {
      const targeted = id === this.targetId;
      object.marker.position.y = object.baseY + Math.sin(time * 2 + object.phase) * 0.015;
      // Late un poco para llamar la atención; crece cuando es lo que se tiene delante
      const pulse = 1 + Math.sin(time * 3 + object.phase) * 0.12;
      object.marker.scale.setScalar((targeted ? 0.23 : 0.19) * pulse);
      object.marker.material.opacity = targeted ? 1 : 0.9;
    }
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    // En vertical (móvil) se abre el campo de visión para no perder los lados
    this.camera.fov = width < height ? 82 : 70;
    this.camera.updateProjectionMatrix();
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
