// Ambientación: todo lo que hace que el laboratorio parezca un laboratorio y no se usa.
// Solo dibuja. No añade colisiones ni objetos interactivos: cada pieza va pegada a una
// pared, encima de un mueble que ya existe o en el techo, para no estorbar el paso.
import * as THREE from 'three';
import { ELEMENTS, CATEGORIES, periodicCells } from './elements.js';
import { tr } from './signs.js';

// Caras interiores de las paredes de cada sala (ver lab.js)
const LAB = { south: 0.1, west: 0.1, north: 7.9, east: 9.9 };
const ANALISIS = { south: 4.1, west: 10.1, north: 7.9, east: 13.9 };
const ALMACEN = { south: 0.1, west: 10.1, north: 3.9, east: 13.9 };
const BENCH_TOP = 0.9;
const DESK_TOP = 0.76;
const SHELF_TOP = 2;
const CEILING = 3;

/** Une todas las mallas de un grupo en una sola por material: menos trabajo al dibujar. */
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const byMaterial = new Map();
  root.traverse((node) => {
    if (!node.isMesh) return;
    const geometry = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, node.matrixWorld));
    if (!byMaterial.has(node.material)) byMaterial.set(node.material, []);
    byMaterial.get(node.material).push(geometry);
  });
  root.clear();
  for (const [material, parts] of byMaterial) {
    const merged = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const array = new Float32Array(parts.reduce((total, g) => total + g.attributes[name].array.length, 0));
      let offset = 0;
      for (const g of parts) { array.set(g.attributes[name].array, offset); offset += g.attributes[name].array.length; }
      merged.setAttribute(name, new THREE.BufferAttribute(array, size));
    }
    parts.forEach((g) => g.dispose());
    root.add(new THREE.Mesh(merged, material));
  }
  return root;
}

/**
 * Construye toda la decoración. kit = piezas básicas de world.js
 * (box, cylinder, sign, canvasTexture, lambert, MAT, to3, FACE_ANGLE).
 */
export function buildDecor(kit) {
  const { box, cylinder, sign, canvasTexture, lambert, MAT, to3, FACE_ANGLE } = kit;
  const root = new THREE.Group();

  // Materiales propios, compartidos entre todas las piezas
  const M = {
    steel: lambert(0xb7c0c6),
    plastic: lambert(0xe4e8e6),
    grey: lambert(0xcfd5d8),
    kraft: lambert(0xb9a98c),
    red: lambert(0xc23b30),
    cork: lambert(0xb08a5a),
    glow: new THREE.MeshBasicMaterial({ color: 0xeef8fc }),
    led: new THREE.MeshBasicMaterial({ color: 0x38d26a }),
    water: lambert(0xbfdfe8, { transparent: true, opacity: 0.6 }),
    blue: lambert(0x2f6fb5),
    green: lambert(0x4b8f5a),
    amber: lambert(0xc08a2e),
    violet: lambert(0x6a4a8c),
  };
  const LIQUIDS = [M.blue, M.green, M.amber, M.violet, M.water];

  // --- Colocación ------------------------------------------------------------

  /** Pone una pieza en el plano. face: hacia dónde mira su frente (+Z). */
  const at = (object, x, y, z = 0, face = 'south') => {
    object.position.copy(to3(x, y, z));
    object.rotation.y = typeof face === 'number' ? face : FACE_ANGLE[face];
    root.add(object);
    return object;
  };
  const group = (...children) => { const g = new THREE.Group(); g.add(...children); return g; };
  const cone = (top, bottom, h, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, 14), material);
    mesh.position.set(x, y, z);
    return mesh;
  };
  /** Plano con una imagen pintada, de w × h metros. */
  const picture = (texture, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture }));
  /** Imagen con marco, para colgar: origen en la pared, frente hacia +Z. */
  const framed = (texture, w, h, frame = MAT.metal) => {
    const image = picture(texture, w, h);
    image.position.z = 0.022;
    return group(box(w + 0.05, h + 0.05, 0.02, frame, 0, 0, 0.01), image);
  };

  // --- Imágenes pintadas -------------------------------------------------------

  const periodicTexture = () => canvasTexture(1152, 672, (g, W, H) => {
    g.fillStyle = '#f6f7f4';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#26313a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 30px sans-serif';
    g.fillText(tr('TABLA PERIÓDICA DE LOS ELEMENTOS'), W / 2, 34);
    const size = 60;
    const left = (W - 18 * size) / 2;
    const top = 66;
    // Mismos colores por tipo que la tabla que se abre en pantalla
    const tint = (cell) => CATEGORIES[ELEMENTS[cell.number - 1].category].color;
    for (const cell of periodicCells()) {
      const x = left + (cell.col - 1) * size;
      const y = top + cell.row * size + (cell.row >= 7 ? 22 : 0);
      g.fillStyle = tint(cell);
      g.fillRect(x + 1.5, y + 1.5, size - 3, size - 3);
      g.strokeStyle = '#9aa6ad';
      g.lineWidth = 1;
      g.strokeRect(x + 1.5, y + 1.5, size - 3, size - 3);
      g.fillStyle = '#56636c';
      g.font = '12px sans-serif';
      g.textAlign = 'left';
      g.fillText(String(cell.number), x + 6, y + 13);
      g.fillStyle = '#1d262d';
      g.font = 'bold 25px sans-serif';
      g.textAlign = 'center';
      g.fillText(cell.symbol, x + size / 2, y + size / 2 + 7);
    }
    // Hueco de los lantánidos y actínidos en la tabla principal
    g.fillStyle = '#7b8891';
    g.font = '12px sans-serif';
    g.fillText('57–71', left + 2.5 * size, top + 5.5 * size);
    g.fillText('89–103', left + 2.5 * size, top + 6.5 * size);
  });

  const whiteboardTexture = () => canvasTexture(1024, 512, (g, W, H) => {
    g.fillStyle = '#fbfcfa';
    g.fillRect(0, 0, W, H);
    g.textBaseline = 'middle';
    const write = (text, x, y, size, color, angle = 0) => {
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      g.fillStyle = color;
      g.font = `${size}px "Comic Sans MS", "Comic Relief", "Segoe Print", cursive, sans-serif`;
      g.fillText(tr(text), 0, 0);
      g.restore();
    };
    // Fórmula con subíndices y exponentes: cada parte es un texto, { sub: 'pequeño y bajo' } o { sup: 'pequeño y alto' }.
    // Si no cabe en maxWidth, la letra se encoge hasta que quepa.
    const formula = (parts, x, y, size, color, angle = 0, maxWidth = Infinity) => {
      const family = '"Comic Sans MS", "Comic Relief", "Segoe Print", cursive, sans-serif';
      const pieces = parts.map((part) => {
        if (typeof part === 'string') return { text: part, scale: 1, drop: 0 };
        return part.sup ? { text: part.sup, scale: 0.58, drop: -0.36 } : { text: tr(part.sub), scale: 0.58, drop: 0.3 };
      });
      const widthAt = (px) => pieces.reduce((sum, piece) => {
        g.font = `${px * piece.scale}px ${family}`;
        return sum + g.measureText(piece.text).width;
      }, 0);
      const fitted = Math.min(size, size * (maxWidth / widthAt(size)));
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      g.fillStyle = color;
      let cursor = 0;
      for (const piece of pieces) {
        g.font = `${fitted * piece.scale}px ${family}`;
        g.fillText(piece.text, cursor, fitted * piece.drop);
        cursor += g.measureText(piece.text).width;
      }
      g.restore();
    };
    write('pH = −log [H⁺]', 50, 62, 46, '#1f3f8a', -0.02);
    write('C₁·V₁ = C₂·V₂', 50, 142, 44, '#1f3f8a', 0.01);
    write('n = m / M', 50, 218, 44, '#1f3f8a', -0.01);
    write('ΔG° = −RT ln K', 50, 298, 42, '#1f3f8a', 0.01);
    // A la derecha, entre y = 104 y 226, queda libre el sitio del gato (uno de los secretos)
    formula(['Zn', { sub: '(s)' }, ' + 2 AgNO₃', { sub: '(ac)' }, ' → Zn(NO₃)₂', { sub: '(ac)' }, ' + 2 Ag', { sub: '(s)' }], 425, 58, 34, '#23272b', 0.008, 570);
    write('P·V = n·R·T', 560, 150, 42, '#23272b', -0.02);
    formula(['N', { sub: 'A' }, ` = ${tr('6,022')} × 10`, { sup: '23' }], 470, 228, 42, '#1d6b3c', 0.01, 370);
    write('ácido + base → sal + agua', 440, 305, 34, '#1d6b3c', 0.01);
    g.strokeStyle = '#b3261e';
    g.lineWidth = 3;
    g.strokeRect(40, 378, 300, 96);
    write('¡Lavar el material', 56, 408, 26, '#b3261e');
    write('antes de irse!', 56, 446, 26, '#b3261e');
    write('Pedido de reactivos: jueves', 590, 400, 30, '#23272b', -0.015);
    write('Calibrar balanza ✓', 590, 455, 30, '#23272b', 0.01);
  });

  const clockTexture = () => canvasTexture(256, 256, (g) => {
    g.fillStyle = '#fbfbf8';
    g.fillRect(0, 0, 256, 256);
    g.translate(128, 128);
    g.strokeStyle = '#23272b';
    g.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      g.lineWidth = i % 3 === 0 ? 7 : 3;
      g.beginPath();
      g.moveTo(Math.sin((i * Math.PI) / 6) * 96, -Math.cos((i * Math.PI) / 6) * 96);
      g.lineTo(Math.sin((i * Math.PI) / 6) * 110, -Math.cos((i * Math.PI) / 6) * 110);
      g.stroke();
    }
    const hand = (angle, length, width) => {
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.sin(angle) * length, -Math.cos(angle) * length);
      g.stroke();
    };
    hand((10 + 10 / 60) * (Math.PI / 6), 58, 9); // las 10:10
    hand(10 * (Math.PI / 30), 88, 6);
    g.fillStyle = '#23272b';
    g.beginPath();
    g.arc(0, 0, 8, 0, Math.PI * 2);
    g.fill();
  });

  /**
   * Señal de seguridad con su forma y color normalizados.
   * kind: obligacion (círculo azul), peligro (triángulo amarillo), socorro (verde),
   * incendio (rojo), riesgo (rombo de borde rojo).
   */
  const safetyTexture = (kind, glyph, caption) => canvasTexture(256, 320, (g, W, H) => {
    const COLORS = { obligacion: '#1d5fa8', peligro: '#f2c230', socorro: '#1f8a4c', incendio: '#c2281d', riesgo: '#ffffff' };
    g.fillStyle = '#f7f8f5';
    g.fillRect(0, 0, W, H);
    g.fillStyle = COLORS[kind];
    g.strokeStyle = kind === 'riesgo' ? '#c2281d' : '#1b1b1b';
    g.lineWidth = 12;
    g.lineJoin = 'round';
    g.beginPath();
    if (kind === 'obligacion') g.arc(128, 122, 104, 0, Math.PI * 2);
    else if (kind === 'peligro') { g.moveTo(128, 22); g.lineTo(238, 214); g.lineTo(18, 214); g.closePath(); }
    else if (kind === 'riesgo') { g.moveTo(128, 20); g.lineTo(230, 122); g.lineTo(128, 224); g.lineTo(26, 122); g.closePath(); }
    else g.rect(20, 18, 216, 208);
    g.fill();
    if (kind === 'peligro' || kind === 'riesgo') g.stroke();
    const ink = kind === 'peligro' || kind === 'riesgo' ? '#1b1b1b' : '#ffffff';
    g.fillStyle = ink;
    g.strokeStyle = ink;
    g.lineWidth = 12;
    g.lineCap = 'round';
    const cy = kind === 'peligro' ? 150 : 122;
    if (glyph === 'cruz') { g.fillRect(104, cy - 70, 48, 140); g.fillRect(58, cy - 24, 140, 48); }
    if (glyph === 'gafas') {
      g.lineWidth = 14;
      g.beginPath(); g.arc(86, cy, 34, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(170, cy, 34, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(120, cy); g.lineTo(136, cy); g.stroke();
    }
    if (glyph === 'bata') {
      g.beginPath();
      g.moveTo(92, cy - 62); g.lineTo(128, cy - 30); g.lineTo(164, cy - 62); g.lineTo(206, cy - 34);
      g.lineTo(184, cy + 2); g.lineTo(172, cy - 6); g.lineTo(172, cy + 70); g.lineTo(84, cy + 70);
      g.lineTo(84, cy - 6); g.lineTo(72, cy + 2); g.lineTo(50, cy - 34); g.closePath();
      g.fill();
    }
    if (glyph === 'ojo') {
      g.lineWidth = 12;
      g.beginPath(); g.moveTo(52, cy); g.quadraticCurveTo(128, cy - 78, 204, cy); g.quadraticCurveTo(128, cy + 78, 52, cy); g.stroke();
      g.beginPath(); g.arc(128, cy, 22, 0, Math.PI * 2); g.fill();
    }
    if (glyph === 'extintor') {
      g.fillRect(96, cy - 36, 64, 104);
      g.fillRect(114, cy - 62, 28, 30);
      g.beginPath(); g.moveTo(140, cy - 54); g.lineTo(184, cy - 54); g.lineTo(184, cy - 20); g.stroke();
    }
    if (glyph === 'gota') { // corrosivo
      g.beginPath(); g.moveTo(128, cy - 62); g.quadraticCurveTo(178, cy + 6, 128, cy + 30); g.quadraticCurveTo(78, cy + 6, 128, cy - 62); g.fill();
      g.fillRect(74, cy + 48, 108, 12);
    }
    if (glyph === 'llama') {
      g.beginPath(); g.moveTo(128, cy - 66); g.quadraticCurveTo(190, cy, 160, cy + 54); g.quadraticCurveTo(128, cy + 76, 96, cy + 54);
      g.quadraticCurveTo(70, cy + 14, 108, cy - 16); g.quadraticCurveTo(110, cy + 6, 124, cy + 4); g.quadraticCurveTo(110, cy - 30, 128, cy - 66); g.fill();
    }
    if (glyph === 'exclamacion') { g.fillRect(114, cy - 62, 28, 82); g.beginPath(); g.arc(128, cy + 50, 16, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#1b1b1b';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = 34;
    g.font = `bold ${size}px sans-serif`;
    caption = tr(caption);
    const width = g.measureText(caption).width;
    if (width > 232) size *= 232 / width;
    g.font = `bold ${size}px sans-serif`;
    g.fillText(caption, 128, 278);
  });
  const safetySign = (kind, glyph, caption, w = 0.3) => {
    const image = picture(safetyTexture(kind, glyph, caption), w, w * 1.25);
    image.position.z = 0.008;
    return group(box(w + 0.012, w * 1.25 + 0.012, 0.006, MAT.white, 0, 0, 0.003), image);
  };

  /** Hoja impresa: título, renglones y, si se pide, una tablita. */
  const drawSheet = (g, x, y, w, h, title, { table = false, angle = 0 } = {}) => {
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.rotate(angle);
    g.translate(-w / 2, -h / 2);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(4, 5, w, h);
    g.fillStyle = '#fbfaf5';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#26313a';
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.font = `bold ${Math.round(w * 0.085)}px sans-serif`;
    g.fillText(tr(title), w * 0.08, h * 0.06);
    g.fillRect(w * 0.08, h * 0.16, w * 0.84, 2);
    g.fillStyle = '#8b959c';
    const rows = table ? 4 : 9;
    for (let i = 0; i < rows; i++) g.fillRect(w * 0.08, h * (0.22 + i * 0.065), w * (0.55 + ((i * 37) % 30) / 100), 3);
    if (table) {
      g.strokeStyle = '#8b959c';
      g.lineWidth = 2;
      for (let i = 0; i < 5; i++) g.strokeRect(w * 0.08, h * (0.52 + i * 0.08), w * 0.84, h * 0.08);
      g.beginPath(); g.moveTo(w * 0.45, h * 0.52); g.lineTo(w * 0.45, h * 0.92); g.stroke();
    }
    g.restore();
  };

  const corkTexture = () => canvasTexture(1024, 640, (g, W, H) => {
    g.fillStyle = '#b48d5c';
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(90,60,25,0.18)';
    let seed = 11;
    for (let i = 0; i < 900; i++) {
      seed = (seed * 16807) % 2147483647;
      const x = seed % W;
      seed = (seed * 16807) % 2147483647;
      g.fillRect(x, seed % H, 3, 3);
    }
    drawSheet(g, 50, 50, 260, 360, 'FICHA TÉCNICA', { table: true, angle: -0.03 });
    drawSheet(g, 360, 40, 260, 360, 'PROTOCOLO', { angle: 0.02 });
    drawSheet(g, 680, 60, 280, 380, 'FICHA DE SEGURIDAD', { table: true, angle: 0.04 });
    drawSheet(g, 120, 440, 300, 170, 'TURNOS', { angle: 0.02 });
    drawSheet(g, 500, 450, 300, 160, 'CALIBRACIÓN', { angle: -0.02 });
    g.fillStyle = '#c2281d';
    for (const [x, y] of [[180, 62], [490, 52], [820, 74], [270, 452], [650, 462]]) { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); }
  });

  const sheetTexture = (title, table) => canvasTexture(256, 362, (g, W, H) => {
    g.fillStyle = '#fbfaf5';
    g.fillRect(0, 0, W, H);
    drawSheet(g, 0, 0, W, H, title, { table });
  });

  const rulesTexture = () => canvasTexture(384, 544, (g, W, H) => {
    g.fillStyle = '#f7f8f5';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#26313a';
    g.fillRect(0, 0, W, 74);
    g.fillStyle = '#f7f8f5';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 27px sans-serif';
    g.fillText(tr('NORMAS DEL LABORATORIO'), W / 2, 38);
    g.fillStyle = '#26313a';
    g.textAlign = 'left';
    g.font = '22px sans-serif';
    ['Usa siempre gafas y bata.', 'No comas ni bebas aquí.', 'Etiqueta todo lo que prepares.', 'Los ácidos, en su armario.',
      'Lávate las manos al salir.', 'Deja el material limpio.', 'Avisa de cualquier derrame.'].forEach((rule, i) => {
      g.fillText(`${i + 1}.  ${tr(rule)}`, 26, 124 + i * 58);
    });
  });

  const tapeTexture = () => {
    const texture = canvasTexture(128, 32, (g) => {
      g.fillStyle = '#e8c53a';
      g.fillRect(0, 0, 128, 32);
      g.fillStyle = '#1e1e1e';
      for (let x = -32; x < 160; x += 32) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 32); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.closePath(); g.fill(); }
    });
    texture.wrapS = THREE.RepeatWrapping;
    return texture;
  };

  // --- Material de laboratorio (origen en la base, sobre la mesa) -----------------

  const beaker = (liquid, scale = 1) => {
    const g = group(cylinder(0.036, 0.05, liquid, 0, 0.026), cylinder(0.04, 0.1, MAT.glass, 0, 0.05));
    g.scale.setScalar(scale);
    return g;
  };
  const erlenmeyer = (liquid, scale = 1) => {
    const g = group(
      cone(0.033, 0.047, 0.04, liquid, 0, 0.022),
      cone(0.016, 0.052, 0.1, MAT.glass, 0, 0.05),
      cylinder(0.016, 0.035, MAT.glass, 0, 0.117),
    );
    g.scale.setScalar(scale);
    return g;
  };
  const probeta = (liquid) => group(
    cylinder(0.036, 0.008, M.plastic, 0, 0.004),
    cylinder(0.013, 0.12, liquid, 0, 0.07),
    cylinder(0.016, 0.24, MAT.glass, 0, 0.128),
  );
  /** Gradilla con seis tubos de ensayo. */
  const gradilla = (offset = 0) => {
    const g = group(
      box(0.27, 0.008, 0.07, M.plastic, 0, 0.03, 0),
      box(0.27, 0.008, 0.07, M.plastic, 0, 0.08, 0),
      box(0.008, 0.09, 0.07, M.plastic, -0.135, 0.045, 0),
      box(0.008, 0.09, 0.07, M.plastic, 0.135, 0.045, 0),
    );
    for (let i = 0; i < 6; i++) {
      const x = -0.1 + i * 0.04;
      g.add(cylinder(0.007, 0.05, LIQUIDS[(i + offset) % LIQUIDS.length], x, 0.06, 0, 8));
      g.add(cylinder(0.009, 0.11, MAT.glass, x, 0.085, 0, 8));
    }
    return g;
  };
  const washBottle = () => group(cylinder(0.03, 0.12, M.plastic, 0, 0.06), cylinder(0.008, 0.05, M.plastic, 0, 0.145), box(0.05, 0.006, 0.006, M.plastic, 0.025, 0.168, 0));
  const paperStack = (height = 0.02) => box(0.21, height, 0.297, MAT.paper, 0, height / 2, 0);

  // --- Piezas de pared (origen en la pared, frente hacia +Z) -----------------------

  const outlet = () => group(box(0.085, 0.085, 0.012, MAT.white, 0, 0, 0.006), box(0.012, 0.022, 0.002, MAT.darkMetal, -0.016, 0, 0.013), box(0.012, 0.022, 0.002, MAT.darkMetal, 0.016, 0, 0.013));
  /** Canaleta con enchufes a lo largo de un mesón. */
  const raceway = (length, count) => {
    const g = group(box(length, 0.07, 0.025, M.grey, 0, 0, 0.0125));
    for (let i = 0; i < count; i++) {
      const plug = outlet();
      plug.position.set(-length / 2 + (length / count) * (i + 0.5), 0, 0.02);
      g.add(plug);
    }
    return g;
  };

  // ============================== LABORATORIO PRINCIPAL ==============================

  // Tabla periódica, en el tramo libre de la pared sur
  at(framed(periodicTexture(), 2.6, 1.52), 2.25, LAB.south, 1.78, 'north');

  // Pizarra blanca sobre el escritorio, con su repisa y dos rotuladores
  const board = framed(whiteboardTexture(), 2.2, 1.1, M.steel);
  board.add(box(1.2, 0.02, 0.06, M.steel, 0, -0.6, 0.03));
  board.add(box(0.11, 0.016, 0.016, M.blue, -0.3, -0.582, 0.035), box(0.11, 0.016, 0.016, MAT.darkMetal, -0.12, -0.582, 0.04), box(0.1, 0.03, 0.045, MAT.darkMetal, 0.35, -0.575, 0.032));
  at(board, LAB.west, 5.68, 1.82, 'east');

  // Reloj
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.155, 28), new THREE.MeshBasicMaterial({ map: clockTexture() }));
  clockFace.position.z = 0.032;
  const clockBody = cylinder(0.175, 0.03, MAT.darkMetal, 0, 0, 0.015, 28);
  clockBody.rotation.x = Math.PI / 2;
  at(group(clockBody, clockFace), 5, LAB.north, 2.45, 'south');

  // Pared norte: canaleta con enchufes sobre el mesón y señales de obligación
  at(raceway(7.8, 6), 5, LAB.north, 1.14, 'south');
  at(safetySign('obligacion', 'gafas', 'USA GAFAS'), 3.55, LAB.north, 2, 'south');
  at(safetySign('obligacion', 'bata', 'USA BATA'), 3.95, LAB.north, 2, 'south');
  at(safetySign('peligro', 'exclamacion', 'PLACA CALIENTE', 0.24), 2.6, LAB.north, 1.75, 'south');

  // Fregadero con grifo, en el extremo oeste del mesón norte
  const tap = cylinder(0.014, 0.17, M.steel, 0, 0.27, -0.065, 10);
  tap.rotation.x = Math.PI / 2;
  at(group(
    box(0.56, 0.012, 0.44, M.steel, 0, 0.006, 0),
    box(0.46, 0.006, 0.32, MAT.darkMetal, 0, 0.014, 0.02),
    cylinder(0.022, 0.004, M.steel, 0, 0.019, 0.02, 12),
    cylinder(0.017, 0.27, M.steel, 0, 0.14, -0.15, 10),
    tap,
    cylinder(0.014, 0.03, M.steel, 0, 0.255, 0.02, 10),
    box(0.05, 0.02, 0.02, M.steel, -0.07, 0.04, -0.15),
    box(0.05, 0.02, 0.02, M.steel, 0.07, 0.04, -0.15),
    cylinder(0.03, 0.12, M.green, 0.2, 0.066, -0.14, 10), // jabón
  ), 1.6, 7.6, BENCH_TOP);

  // Material sobre el mesón norte (tramos libres, hacia el fondo)
  at(washBottle(), 2.1, 7.74, BENCH_TOP);
  at(gradilla(0), 3.35, 7.72, BENCH_TOP, 0.12);
  at(erlenmeyer(M.blue, 1.2), 3.85, 7.7, BENCH_TOP);
  at(beaker(M.water, 1.1), 4.15, 7.66, BENCH_TOP);
  at(probeta(M.green), 4.45, 7.76, BENCH_TOP);
  at(beaker(M.amber, 1.4), 4.95, 7.72, BENCH_TOP);
  at(erlenmeyer(M.water, 1.4), 5.3, 7.68, BENCH_TOP);
  at(probeta(M.water), 5.6, 7.76, BENCH_TOP);
  at(beaker(M.violet, 0.9), 5.82, 7.64, BENCH_TOP);
  at(gradilla(2), 8.45, 7.7, BENCH_TOP, -0.1);
  at(erlenmeyer(M.green), 8.82, 7.62, BENCH_TOP);
  at(box(0.24, 0.08, 0.13, M.grey, 0, 0.04, 0), 8.2, 7.78, BENCH_TOP); // caja de guantes

  // Mesón central: al fondo y en los extremos, lejos de las cinco muestras
  at(gradilla(1), 4.25, 4.42, BENCH_TOP, 0.08);
  at(erlenmeyer(M.amber, 1.1), 4.7, 4.44, BENCH_TOP);
  at(beaker(M.water, 1.2), 5.45, 4.42, BENCH_TOP);
  at(probeta(M.blue), 5.72, 4.46, BENCH_TOP);
  at(washBottle(), 6.3, 4.4, BENCH_TOP);
  at(paperStack(0.012), 4.15, 3.62, BENCH_TOP, 0.2);
  at(box(0.24, 0.08, 0.13, M.grey, 0, 0.04, 0), 6.25, 3.6, BENCH_TOP, 0.15);

  // Seguridad: extintor junto a la salida
  const hose = box(0.015, 0.2, 0.015, MAT.darkMetal, 0.075, 0.06, 0.08);
  at(group(
    box(0.12, 0.05, 0.03, MAT.darkMetal, 0, 0.05, 0.015),
    cylinder(0.065, 0.4, M.red, 0, -0.03, 0.085),
    cylinder(0.03, 0.06, MAT.darkMetal, 0, 0.2, 0.085),
    box(0.1, 0.02, 0.03, MAT.darkMetal, 0.02, 0.24, 0.085),
    hose,
  ), 4.02, LAB.south, 0.85, 'north');
  at(safetySign('incendio', 'extintor', 'EXTINTOR', 0.24), 4.02, LAB.south, 1.5, 'north');

  // Pared este: botiquín, lavaojos y normas
  const cross = picture(canvasTexture(128, 128, (g) => {
    g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#1f8a4c'; g.fillRect(50, 22, 28, 84); g.fillRect(22, 50, 84, 28);
  }), 0.3, 0.3);
  cross.position.z = 0.103;
  at(group(box(0.38, 0.38, 0.1, MAT.white, 0, 0, 0.05), cross, box(0.02, 0.06, 0.012, M.steel, 0.16, 0, 0.106)), LAB.east, 3.25, 1.6, 'west');
  at(safetySign('socorro', 'cruz', 'BOTIQUÍN', 0.2), LAB.east, 3.25, 2.02, 'west');

  at(group(
    cylinder(0.014, 1, M.steel, 0, -0.5, 0.03, 8), // tubería que baja al suelo
    box(0.04, 0.04, 0.1, M.steel, 0, 0, 0.05),
    cone(0.11, 0.05, 0.05, M.steel, 0, 0.02, 0.12),
    cylinder(0.012, 0.03, M.green, -0.045, 0.055, 0.12, 8),
    cylinder(0.012, 0.03, M.green, 0.045, 0.055, 0.12, 8),
    box(0.1, 0.07, 0.008, M.green, 0.13, 0.06, 0.07), // palanca
  ), LAB.east, 4.78, 1, 'west');
  at(safetySign('socorro', 'ojo', 'LAVAOJOS', 0.24), LAB.east, 4.78, 1.72, 'west');
  at(framed(rulesTexture(), 0.5, 0.71), LAB.east, 7.2, 1.62, 'west');

  // Pared oeste: perchero con una bata y rombo de corrosivo sobre el armario de ácidos
  const rack = group(box(0.75, 0.06, 0.02, M.steel, 0, 0, 0.01));
  for (const x of [-0.26, 0, 0.26]) rack.add(box(0.02, 0.02, 0.08, M.steel, x, 0.005, 0.05));
  rack.add(
    box(0.4, 0.92, 0.05, MAT.white, -0.26, -0.5, 0.065),
    box(0.085, 0.6, 0.05, MAT.white, -0.5, -0.38, 0.06),
    box(0.085, 0.6, 0.05, MAT.white, -0.02, -0.38, 0.06),
    box(0.012, 0.86, 0.004, M.grey, -0.26, -0.52, 0.092),
    box(0.1, 0.11, 0.004, M.grey, -0.37, -0.68, 0.092), // bolsillo
  );
  at(rack, LAB.west, 1.3, 1.78, 'east');
  at(safetySign('riesgo', 'gota', 'CORROSIVO', 0.26), LAB.west, 3.15, 2.42, 'east');

  // Enchufes bajos y rejillas de ventilación en el techo
  at(outlet(), LAB.west, 4.6, 0.35, 'east');
  at(outlet(), LAB.west, 0.45, 0.35, 'east');
  at(outlet(), 0.6, LAB.south, 0.35, 'north');
  at(outlet(), LAB.east, 7.2, 0.35, 'west');
  const vent = () => {
    const g = group(box(0.6, 0.02, 0.6, M.grey, 0, 0, 0));
    for (let i = 0; i < 6; i++) g.add(box(0.5, 0.006, 0.04, MAT.darkMetal, 0, -0.012, -0.225 + i * 0.09));
    return g;
  };
  at(vent(), 5, 2, CEILING - 0.012);
  at(vent(), 5, 6, CEILING - 0.012);
  at(vent(), 12, 4.9, CEILING - 0.012);

  // ================================= SALA DE ANÁLISIS =================================

  // Ordenador junto al terminal: torre, ratón y papeles
  at(group(
    box(0.18, 0.4, 0.42, M.grey, 0, 0.2, 0),
    box(0.14, 0.03, 0.004, MAT.darkMetal, 0, 0.33, 0.212),
    box(0.14, 0.008, 0.004, MAT.darkMetal, 0, 0.27, 0.212),
    box(0.014, 0.014, 0.004, M.led, 0.05, 0.1, 0.212),
  ), 13.66, 6.57, DESK_TOP, 'west');
  at(box(0.06, 0.025, 0.1, MAT.darkMetal, 0, 0.0125, 0), 13.36, 5.7, DESK_TOP, 'west');
  at(paperStack(0.03), 13.55, 5.42, DESK_TOP, 0.25);
  const loose = picture(sheetTexture('FICHA TÉCNICA', true), 0.21, 0.297);
  loose.rotation.x = -Math.PI / 2;
  loose.position.y = 0.032;
  at(group(loose), 13.52, 5.42, DESK_TOP, 1.2);
  at(box(0.23, 0.035, 0.31, M.blue, 0, 0.0175, 0), 13.72, 5.35, DESK_TOP, -0.1); // carpeta

  // Microscopio en el mesón de análisis
  const tube = cylinder(0.02, 0.15, MAT.darkMetal, 0, 0.27, -0.005, 10);
  tube.rotation.x = -0.45;
  const arm = box(0.035, 0.24, 0.045, MAT.white, 0, 0.14, -0.06);
  arm.rotation.x = 0.12;
  const knob = cylinder(0.02, 0.07, MAT.darkMetal, 0, 0.1, -0.06, 10);
  knob.rotation.z = Math.PI / 2;
  at(group(
    box(0.15, 0.025, 0.19, MAT.white, 0, 0.0125, 0),
    arm, tube, knob,
    box(0.11, 0.01, 0.11, MAT.darkMetal, 0, 0.11, 0.02),
    cylinder(0.012, 0.04, M.steel, 0, 0.15, 0.025, 8),
    cylinder(0.024, 0.012, M.glow, 0, 0.031, 0.025, 10),
  ), 10.95, 7.6, BENCH_TOP, 0.3);
  at(box(0.076, 0.004, 0.026, MAT.glass, 0, 0.002, 0), 11.2, 7.55, BENCH_TOP, 0.4); // portaobjetos

  // Gradillas, vasos y fichas en el resto del mesón
  at(gradilla(3), 11.3, 7.76, BENCH_TOP, 0.05);
  at(gradilla(1), 12.85, 7.72, BENCH_TOP, -0.08);
  at(gradilla(4), 13.15, 7.56, BENCH_TOP, 0.1);
  at(beaker(M.water, 1.1), 12.6, 7.74, BENCH_TOP);
  at(probeta(M.water), 13.3, 7.78, BENCH_TOP);
  at(paperStack(0.008), 10.78, 7.42, BENCH_TOP, -0.15);
  at(raceway(2.6, 3), 12, ANALISIS.north, 1.14, 'south');

  // Tablón con fichas técnicas y portapapeles colgados
  at(framed(corkTexture(), 1.5, 0.94, M.cork), 12, ANALISIS.south, 1.6, 'north');
  const clipboard = (title) => {
    const sheet = picture(sheetTexture(title, title !== 'REGISTRO'), 0.21, 0.297);
    sheet.position.set(0, -0.015, 0.018);
    return group(box(0.25, 0.35, 0.015, MAT.board, 0, 0, 0.008), sheet, box(0.1, 0.03, 0.02, MAT.metal, 0, 0.155, 0.02));
  };
  at(clipboard('FICHA TÉCNICA'), ANALISIS.west, 4.55, 1.5, 'east');
  at(clipboard('REGISTRO'), ANALISIS.west, 4.9, 1.5, 'east');
  at(clipboard('MUESTRAS A–E'), ANALISIS.west, 5.25, 1.5, 'east');
  at(safetySign('obligacion', 'gafas', 'USA GAFAS', 0.24), ANALISIS.west, 7.2, 1.75, 'east');
  at(outlet(), ANALISIS.east, 4.7, 0.35, 'west');
  at(outlet(), ANALISIS.east, 7.1, 0.9, 'west');

  // ===================================== ALMACÉN =====================================

  // Rótulos sobre los estantes y cajas encima
  at(sign('REACTIVOS SÓLIDOS', { w: 1.5, h: 0.2 }), 12, ALMACEN.south + 0.006, 2.5, 'north');
  at(sign('SALES Y DISOLUCIONES', { w: 1.5, h: 0.2 }), 12.4, ALMACEN.north - 0.006, 2.5, 'south');
  at(box(0.5, 0.26, 0.32, M.kraft, 0, 0.13, 0), 11.1, 0.3, SHELF_TOP, 0.06);
  at(box(0.36, 0.2, 0.3, M.grey, 0, 0.1, 0), 11.75, 0.3, SHELF_TOP, -0.05);
  at(box(0.42, 0.3, 0.32, M.kraft, 0, 0.15, 0), 13, 0.3, SHELF_TOP, 0.03);
  at(box(0.46, 0.24, 0.32, M.kraft, 0, 0.12, 0), 11.9, 3.7, SHELF_TOP, -0.04);
  at(box(0.34, 0.2, 0.3, M.grey, 0, 0.1, 0), 12.9, 3.7, SHELF_TOP, 0.07);
  at(box(0.4, 0.22, 0.3, M.kraft, 0, 0.11, 0), 7.3, 0.3, SHELF_TOP, 0.05); // y sobre el estante del laboratorio
  at(box(0.32, 0.18, 0.3, M.grey, 0, 0.09, 0), 8.6, 0.3, SHELF_TOP, -0.06);

  // Señales de almacenamiento en la pared oeste
  at(safetySign('riesgo', 'llama', 'INFLAMABLE', 0.26), ALMACEN.west, 2.85, 1.7, 'east');
  at(safetySign('riesgo', 'gota', 'CORROSIVO', 0.26), ALMACEN.west, 3.2, 1.7, 'east');
  at(safetySign('riesgo', 'exclamacion', 'IRRITANTE', 0.26), ALMACEN.west, 3.55, 1.7, 'east');
  at(sign(['SOLO PERSONAL', 'AUTORIZADO'], { w: 0.7, h: 0.3, bg: '#f7f8f5', fg: '#26313a' }), ALMACEN.west + 0.006, 0.8, 1.7, 'east');
  at(outlet(), ALMACEN.west, 0.8, 0.35, 'east');

  // La vitrina de reactivos especiales: fondo iluminado, luminaria, rótulo y cinta en el suelo
  at(box(0.94, 0.92, 0.008, M.glow, 0, 0, 0.004), ALMACEN.east, 2, 1.425, 'west');
  at(box(0.3, 0.02, 0.9, M.glow, 0, 0, 0), 13.6, 2, CEILING - 0.05);
  at(box(0.36, 0.05, 0.96, MAT.darkMetal, 0, 0, 0), 13.6, 2, CEILING - 0.02);
  at(sign(['ACCESO RESTRINGIDO', 'MUESTRAS ESPECIALES'], { w: 1, h: 0.3, bg: '#26313a', fg: '#f1f4f2' }), ALMACEN.east - 0.006, 2, 2.3, 'west');
  const tape = (length) => {
    const texture = tapeTexture();
    texture.repeat.set(length / 0.4, 1);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(length, 0.08), new THREE.MeshBasicMaterial({ map: texture }));
    strip.rotation.x = -Math.PI / 2;
    return group(strip);
  };
  at(tape(1.5), 12.9, 2, 0.004, 'west');
  at(tape(0.5), 13.11, 2.79, 0.004, 'south');
  at(tape(0.5), 13.11, 1.21, 0.004, 'south');

  return mergeStatic(root);
}
