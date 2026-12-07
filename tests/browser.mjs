// Prueba en un Chrome real, sin dependencias: `npm run test:browser`
// Arranca el servidor y el navegador, juega la parte construida con la interfaz
// de verdad y deja capturas en tests/artifacts/.
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'tests/artifacts');
fs.mkdirSync(output, { recursive: true });

const PORT = 8097;
const DEBUG_PORT = 9337;
const URL = `http://127.0.0.1:${PORT}/?test=1`;
const chromePath = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'escape-lab-chrome-'));
const server = spawn('python3', [path.join(root, 'iniciar.py'), '--no-browser', '--port', String(PORT)], { stdio: 'ignore' });
const chrome = spawn(chromePath, [
  '--headless=new', `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,720', 'about:blank',
], { stdio: 'ignore' });

function stop() {
  server.kill();
  chrome.kill();
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* da igual */ }
}

async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const tabs = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`).then((r) => r.json());
      const tab = tabs.find((t) => t.type === 'page');
      if (tab) return tab.webSocketDebuggerUrl;
    } catch { /* todavía arrancando */ }
    await delay(200);
  }
  throw new Error('Chrome no respondió');
}

async function main() {
  const ws = new WebSocket(await connect());
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let seq = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.id) {
      const p = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) p.reject(new Error(data.error.message)); else p.resolve(data.result);
    } else if (data.method === 'Runtime.exceptionThrown') {
      errors.push(data.params.exceptionDetails.exception?.description || data.params.exceptionDetails.text);
    } else if (data.method === 'Runtime.consoleAPICalled' && data.params.type === 'error') {
      errors.push(data.params.args.map((a) => a.value ?? a.description).join(' '));
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const shot = async (name) => {
    await delay(350);
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(output, `${name}.png`), Buffer.from(r.data, 'base64'));
  };
  const load = async () => {
    await send('Page.navigate', { url: URL });
    for (let i = 0; i < 60 && !(await evaluate('!!window.__game').catch(() => false)); i++) await delay(250);
    assert.equal(await evaluate('!!window.__game'), true, 'el juego carga');
    assert.equal(await evaluate(`document.getElementById('title-github').href`), 'https://github.com/Catrya/escape-del-lab');
    assert.equal(await evaluate(`(() => { const a = document.getElementById('title-github').getBoundingClientRect(), b = document.getElementById('title-settings').getBoundingClientRect(); return a.width > 20 && a.right <= b.left; })()`), true, 'el logo de GitHub queda junto a la tuerca, sin taparla');
    assert.match(await text('real-note'), /La química de este juego es real[\s\S]*puede hacerse en un laboratorio[\s\S]*No lo repitas en casa|The chemistry in this game is real[\s\S]*can be done in a laboratory[\s\S]*Do not try it at home/);
  };
  const text = (id) => evaluate(`document.getElementById('${id}').textContent`);
  const hidden = (id) => evaluate(`document.getElementById('${id}').hidden`);
  const key = (code) => evaluate(`window.dispatchEvent(new KeyboardEvent('keydown',{code:'${code}'}));window.dispatchEvent(new KeyboardEvent('keyup',{code:'${code}'}))`);
  /** Camina con las teclas de verdad hasta un punto (línea recta, usando las colisiones reales). */
  const walkTo = async (x, y) => evaluate(`(() => {
    const g = __game;
    for (let n = 0; n < 400 && Math.hypot(${x} - g.pos[0], ${y} - g.pos[1]) > 0.12; n++) {
      g.setPose(g.pos[0], g.pos[1], Math.atan2(-(${x} - g.pos[0]), ${y} - g.pos[1]));
      g.input.keys.KeyW = true; g.step(0.04); g.input.keys.KeyW = false;
    }
    return [...g.pos];
  })()`);
  const lookAt = (x, y, pitch = 0) => evaluate(`__game.setPose(__game.pos[0], __game.pos[1], Math.atan2(-(${x} - __game.pos[0]), ${y} - __game.pos[1]), ${pitch}); __game.target?.id ?? null`);

  await send('Runtime.enable');
  await send('Page.enable');
  // Idioma del navegador: español para toda la partida de prueba; al final se prueban los demás
  const userAgent = (await send('Browser.getVersion')).userAgent;
  const browserLanguage = (acceptLanguage) => send('Emulation.setUserAgentOverride', { userAgent, acceptLanguage });
  await browserLanguage('es-ES,es');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await load();
  await evaluate('localStorage.clear()');
  await load();
  await shot('01-inicio');
  assert.equal(await hidden('continue'), true, 'sin partida guardada no hay «Continuar»');

  // --- Empezar y mirar alrededor
  await evaluate(`document.getElementById('start').click()`);
  assert.equal(await hidden('hud'), false);
  assert.match(await text('objective'), /puerta/);
  assert.equal(await hidden('subtitle'), false, 'frase al despertar');
  await shot('02-despertar');
  // La letra manuscrita viaja con el juego, para los equipos sin Comic Sans (teléfonos)
  assert.equal(await evaluate(`document.fonts.check('30px "Comic Relief"') && [...document.fonts].some((f) => f.family.includes('Comic Relief') && f.status === 'loaded')`), true);
  assert.match(await evaluate(`getComputedStyle(Object.assign(document.body.appendChild(document.createElement('i')), { className: 'hand' })).fontFamily`), /Comic Sans MS.*Comic Relief/);

  // Ajustes (la tuerca): música y efectos por separado, también con las teclas M y N, y se recuerdan
  const checked = (id) => evaluate(`document.getElementById('${id}').getAttribute('aria-checked')`);
  assert.equal(await evaluate('__game.music.started && __game.music.enabled'), true);
  assert.equal(await evaluate(`!document.getElementById('btn-music') && !document.getElementById('btn-sfx')`), true, 'el sonido ya no tiene botones sueltos');
  await evaluate(`document.getElementById('btn-settings').click()`);
  assert.equal(await text('modal-title'), 'Ajustes');
  assert.deepEqual([await checked('set-music'), await checked('set-sfx')], ['true', 'true']);
  assert.equal(await evaluate(`document.querySelector('[data-lang="es"]').getAttribute('aria-pressed')`), 'true');
  await shot('02a-ajustes');
  await evaluate(`document.getElementById('set-music').click()`);
  assert.equal(await evaluate('__game.music.enabled'), false);
  assert.equal(await checked('set-music'), 'false');
  assert.equal(await evaluate(`localStorage.getItem('escape-del-lab-musica')`), 'off');
  await key('KeyM');
  assert.equal(await evaluate('__game.music.enabled'), true);
  assert.equal(await checked('set-music'), 'true', 'la tecla M también mueve el interruptor');
  assert.equal(await evaluate(`localStorage.getItem('escape-del-lab-musica')`), 'on');
  await evaluate(`document.getElementById('set-sfx').click()`);
  assert.equal(await evaluate('__game.music.sfxEnabled'), false);
  assert.equal(await evaluate('__game.music.enabled'), true, 'la música no cambia');
  assert.equal(await checked('set-sfx'), 'false');
  assert.equal(await evaluate(`localStorage.getItem('escape-del-lab-efectos')`), 'off');
  await key('KeyN');
  assert.equal(await evaluate('__game.music.sfxEnabled'), true);
  await key('Escape');
  assert.equal(await evaluate('__game.ui.isOpen'), false);
  await delay(1200);
  assert.ok(await evaluate('__game.music.chordIndex >= 1 || __game.music.ctx.state !== "running"'), 'la música programa acordes');
  // Todos los efectos que usa el juego existen y suenan sin errores
  const used = ['paper', 'tick', 'locked', 'ok', 'success', 'error', 'heat', 'drop', 'reset', 'cabinet', 'fizz', 'crystals', 'tests', 'key', 'unlock', 'clink', 'drip', 'creak', 'crack', 'door', 'ending'];
  assert.deepEqual(await evaluate(`(async () => { const { EFFECTS } = await import('./src/audio.js'); return ${JSON.stringify(used)}.filter((name) => !EFFECTS[name]); })()`), []);
  assert.equal(await evaluate(`(() => { try { for (const name of ${JSON.stringify(used)}) __game.music.play(name); __game.music.silence(); return 'ok'; } catch (e) { return String(e); } })()`), 'ok');
  console.log('Audio:', await evaluate('__game.music.ctx.state + ", acordes " + __game.music.chordIndex'));

  // La pista empieza por la primera ayuda y da más solo si se pide
  const parts = () => evaluate(`document.querySelectorAll('#hint-parts li').length`);
  await key('KeyP');
  assert.equal(await parts(), 1);
  assert.doesNotMatch(await text('hint-parts'), /pared sur/);
  await shot('02b-pista-primera');
  await evaluate(`document.getElementById('hint-more').click()`);
  assert.equal(await parts(), 2);
  assert.match(await text('hint-parts'), /pared sur/);
  assert.equal(await evaluate(`!!document.getElementById('hint-more')`), false);
  await shot('02c-pista-completa');
  await key('Escape');
  await key('KeyP');
  assert.equal(await parts(), 2, 'al volver a abrirla sigue lo ya pedido');
  await key('Escape');
  const info = await evaluate('({calls: __game.world.renderer.info.render.calls, triangles: __game.world.renderer.info.render.triangles})');
  console.log('Render:', info);

  // --- Escena inicial: la puerta
  await walkTo(5.6, 1.2);
  assert.equal(await lookAt(5.95, 0.12), 'puerta');
  assert.match(await text('prompt'), /Pantalla de la puerta/);
  await shot('03-puerta');
  await key('KeyE');
  assert.equal(await hidden('modal'), false);
  assert.match(await text('modal-body'), /cerradura de aleación de aluminio/);
  assert.match(await text('modal-body'), /Galio y aluminio/);
  await shot('04-pantalla-puerta');
  await key('Escape');
  assert.equal(await hidden('modal'), true);
  assert.equal(await text('note-count'), '2');

  // --- Inventario de reactivos
  await walkTo(9, 4);
  assert.equal(await lookAt(9.88, 4), 'inventario');
  await shot('05-inventario-pared');
  await key('KeyE');
  assert.match(await text('modal-body'), /Almacén, vitrina/);
  await key('Escape');
  assert.match(await text('mission'), /Misión 1/);

  // --- Recorrido libre: almacén y sala de análisis dicen qué falta
  await walkTo(9.4, 2); await walkTo(11, 2); await walkTo(12.6, 2);
  assert.equal(await text('room'), 'Almacén');
  assert.equal(await lookAt(13.33, 2), 'vitrina');
  await shot('06-vitrina');
  await key('KeyE');
  assert.match(await text('modal-body'), /terminal de la sala de análisis/);
  for (const digit of '1234') await evaluate(`document.querySelector('[data-key="${digit}"]').click()`);
  assert.match(await text('vt-result'), /Código incorrecto/);
  assert.equal(await evaluate('!!__game.state.flags.vitrinaAbierta'), false);
  await shot('06b-vitrina-cerrada');
  await key('Escape');
  await walkTo(11, 2); await walkTo(9.4, 2); await walkTo(9.4, 6); await walkTo(11.5, 6); await walkTo(12.6, 6);
  assert.equal(await text('room'), 'Sala de análisis');
  assert.equal(await lookAt(13.5, 6), 'terminal');
  await shot('07-terminal');
  await key('KeyE');
  assert.match(await text('subtitle'), /sulfato de cobre/);
  await walkTo(12, 6.9);
  assert.equal(await lookAt(12, 7.6, -0.5), 'frascos-ae');
  await shot('08-frascos-ae');

  // --- Misión 1
  await walkTo(11.5, 6); await walkTo(9.4, 6); await walkTo(2.6, 6.8);
  assert.equal(await lookAt(2.6, 7.6, -0.6), 'placa');
  await key('KeyE');
  assert.match(await text('subtitle'), /nada que calentar/);
  await walkTo(2.3, 5.0); await walkTo(1.05, 4.9);
  assert.equal(await lookAt(0.8, 5.65, -0.6), 'papel');
  await shot('09-escritorio');
  await key('KeyE');
  assert.equal(await evaluate('__game.state.inventory.includes("papel")'), true);
  assert.equal(await evaluate('__game.world.objects.get("papel").group.visible'), false);
  assert.equal(await lookAt(1.35, 5.7, -0.6), 'nota-limon');
  await key('KeyE');
  assert.match(await text('modal-body'), /ácido cítrico/);
  await shot('10-nota-limon');
  await key('Escape');
  await walkTo(2.3, 5.0); await walkTo(2.6, 6.8);
  await lookAt(2.6, 7.6, -0.6);
  await shot('11-placa');
  await key('KeyE');
  assert.match(await text('modal-title'), /Placa calefactora/);
  await shot('12-placa-fria');
  // Cerrar a medias no rompe nada: se puede repetir
  await evaluate(`document.getElementById('hp-start').click()`);
  await delay(1500);
  await key('Escape');
  assert.equal(await evaluate('!!__game.state.flags.mision1'), false);
  await key('KeyE');
  await evaluate(`document.getElementById('hp-start').click()`);
  await delay(4200);
  await shot('13-placa-calentando');
  await delay(3600);
  assert.equal(await evaluate('__game.state.flags.mision1'), true);
  assert.match(await text('modal-body'), /PbI₂ \(yoduro de plomo\)sólido amarillo pollito/);
  assert.equal(await evaluate(`document.querySelectorAll('.hotplate-sheet .chip').length`), 15);
  assert.match(await text('hp-result'), /Ahí está/);
  await shot('14-mensaje-revelado');
  // La ventana cabe en la pantalla y la tabla se puede leer entera con scroll
  const fit = await evaluate(`(() => { const p = document.querySelector('.panel').getBoundingClientRect(), b = document.getElementById('modal-body'); b.scrollTop = 99999; const last = [...b.querySelectorAll('table.ref tr')].pop().getBoundingClientRect(); return { bottom: p.bottom, screen: innerHeight, scrolled: b.scrollTop, lastRow: last.bottom }; })()`);
  assert.ok(fit.bottom <= fit.screen, 'la ventana no se sale de la pantalla');
  assert.ok(fit.scrolled > 100 && fit.lastRow <= fit.screen, 'se llega al final de la tabla con scroll');
  await shot('14b-tabla-final');
  await evaluate(`document.getElementById('modal-body').scrollTop = 0`);
  await evaluate(`document.getElementById('hp-done').click()`);
  assert.equal(await hidden('modal'), true);
  assert.match(await text('mission'), /Misión 2/);

  // --- Misión 2
  const liquid = () => evaluate(`'#' + __game.world.objects.get('muestras').group.userData.liquids[3].color.getHexString()`);
  await walkTo(2.6, 5.2); await walkTo(3.85, 2.9);
  assert.equal(await lookAt(3.85, 4, -0.6), 'nota-ph');
  await shot('21-meson-central');
  await key('KeyE');
  assert.match(await text('modal-body'), /indicador universal/);
  // La explicación larga está plegada: se abre con «Leer más»
  assert.equal(await evaluate(`document.querySelector('#modal-body details.more').open`), false);
  assert.equal(await evaluate(`document.querySelector('#modal-body details.more > p').checkVisibility()`), false);
  await shot('07a-nota-corta');
  await evaluate(`document.querySelector('#modal-body details.more summary').click()`);
  assert.equal(await evaluate(`document.querySelector('#modal-body details.more > p').checkVisibility()`), true);
  await shot('07b-nota-leer-mas');
  await key('Escape');
  await walkTo(5.2, 2.9);
  assert.equal(await lookAt(5.2, 4, -0.6), 'muestras');
  const colorBefore = await liquid();
  await key('KeyE');
  assert.match(await text('modal-title'), /Cinco muestras/);
  await shot('22-muestras-inicio');
  const names = () => evaluate(`[...document.querySelectorAll('.sample .name')].map((e) => e.textContent)`);
  assert.deepEqual(await names(), ['amarillo', 'violeta', 'verde', 'rojo', 'azul']);
  const click = (selector) => evaluate(`document.querySelector('${selector}').click()`);
  // Pasarse y reiniciar
  await click('[data-sample="0"]');
  for (let n = 0; n < 7; n++) await click('#ph-base');
  assert.equal((await names())[0], 'azul');
  await click('#ph-reset');
  assert.equal((await names())[0], 'amarillo');
  // Resolver mirando solo el nombre del color, como un jugador
  for (let i = 0; i < 5; i++) {
    await click(`[data-sample="${i}"]`);
    for (let n = 0; n < 30; n++) {
      const name = (await names())[i];
      if (name === 'verde') break;
      await click(['rojo', 'naranja', 'amarillo'].includes(name) ? '#ph-base' : '#ph-acid');
    }
    if (i === 2) await shot('23-muestras-a-medias');
  }
  assert.equal(await evaluate('__game.state.flags.mision2'), true);
  assert.match(await text('ph-result'), /Cinco de cinco/);
  assert.match(await text('ph-count'), /5 de 5/);
  await shot('24-muestras-neutras');
  await click('#ph-done');
  assert.notEqual(await liquid(), colorBefore, 'los frascos 3D cambian de color');
  await shot('25-frascos-verdes');
  await key('KeyE');
  assert.match(await text('subtitle'), /No hace falta/);
  await walkTo(1.6, 3.15);
  assert.equal(await lookAt(0.62, 3.15), 'armario-acidos');
  await shot('26-armario-abierto');
  await key('KeyE');
  assert.match(await text('subtitle'), /se abre/);
  assert.match(await text('mission'), /Misión 3/);

  // --- Misión 3
  await walkTo(2.6, 5.2); await walkTo(6.6, 6.8);
  assert.equal(await evaluate(`__game.world.objects.get('cobre').group.userData.acids.visible`), true, 'los ácidos están en el mesón');
  assert.equal(await lookAt(6.35, 7.6, -0.6), 'nota-sal');
  await shot('27-meson-norte');
  await key('KeyE');
  assert.match(await text('modal-body'), /clorhídrico → cloruro/);
  await shot('26a-nota-sal-corta');
  await key('Escape');
  assert.equal(await lookAt(7, 7.6, -0.6), 'cobre');
  await key('KeyE');
  assert.match(await text('modal-title'), /Hidróxido de cobre/);
  assert.match(await text('modal-body'), /Elige el ácido que, combinado con el hidróxido de cobre, forma sulfato de cobre/);
  await shot('28-cobre-inicio');
  // Un ácido equivocado: hay reacción, se explica y se repite sin castigo
  await click('[data-acid="HCl"]');
  assert.match(await text('cu-result'), /cloruro de cobre/);
  await delay(1600);
  await shot('29-cobre-clorhidrico');
  await click('#cu-retry');
  await click('[data-acid="H3PO4"]');
  assert.match(await text('cu-result'), /fosfato de cobre/);
  await delay(1600);
  await shot('30-cobre-fosforico');
  await click('#cu-retry');
  assert.equal(await evaluate('!!__game.state.flags.mision3'), false);
  await click('[data-acid="H2SO4"]');
  assert.match(await text('cu-result'), /sulfato de cobre\(II\), CuSO₄/);
  await delay(1500);
  await shot('31-cobre-sulfurico');
  await delay(2600);
  assert.match(await text('cu-result'), /Has conseguido sulfato de cobre/);
  await shot('32-cristales');
  assert.equal(await evaluate('__game.state.flags.mision3 && __game.state.inventory.includes("sulfato-cobre")'), true);
  await click('#cu-done');
  assert.equal(await evaluate(`__game.world.objects.get('cobre').group.userData.crystals.visible`), true);
  await shot('33-cristales-meson');
  assert.match(await text('mission'), /Misión 4/);

  // --- Misión 4
  await walkTo(9.4, 6); await walkTo(11.5, 6); await walkTo(12, 6.9);
  assert.equal(await lookAt(12, 7.6, -0.5), 'frascos-ae');
  await key('KeyE');
  assert.match(await text('modal-body'), /Yoduro de potasio, KI/);
  await key('Escape');
  await walkTo(12.6, 6);
  assert.equal(await lookAt(13.5, 6), 'terminal');
  await key('KeyE');
  assert.match(await text('modal-title'), /Terminal de análisis/);
  // En computadora: la nota a la izquierda y el acertijo a la derecha
  const sides = await evaluate(`(() => { const n = document.querySelector('.side-note').getBoundingClientRect(), p = document.querySelector('.puzzle').getBoundingClientRect(); return { noteRight: n.right, puzzleLeft: p.left, noteTop: n.top, puzzleTop: p.top }; })()`);
  assert.ok(sides.noteRight <= sides.puzzleLeft && Math.abs(sides.noteTop - sides.puzzleTop) < 4, 'nota y acertijo lado a lado');
  assert.match(await evaluate(`document.querySelector('.side-note').textContent`), /PbI₂ \(yoduro de plomo\)sólido amarillo pollito/);
  assert.equal(await evaluate(`document.querySelectorAll('.side-note .chip').length`), 15);
  await shot('34-terminal-inicio');
  await click('#an-check');
  assert.match(await text('an-result'), /Realizar pruebas/);
  await click('#an-run');
  assert.match(await text('an-tests'), /Frasco B \+ Frasco D/);
  assert.match(await text('modal-body'), /iones/);
  assert.match(await text('an-tests'), /sólido amarillo pollito/);
  assert.equal(await evaluate(`document.querySelectorAll('#an-tests table.results tr').length`), 7);
  await evaluate(`document.getElementById('an-tests').scrollIntoView()`);
  await shot('35-terminal-resultados');
  const choose = (flask, id) => evaluate(`(() => { const e = document.querySelector('select[data-flask="${flask}"]'); e.value = '${id}'; e.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await choose('A', 'NaOH'); await choose('B', 'KI'); await choose('C', 'HCl');
  await click('#an-check');
  assert.match(await text('an-result'), /sin asignar/);
  await choose('D', 'Pb'); await choose('E', 'Na2CO3');
  await click('#an-check');
  assert.match(await text('an-result'), /Hay 3 frascos bien identificados de 5/);
  await evaluate(`document.getElementById('an-result').scrollIntoView({ block: 'end' })`);
  await shot('36-terminal-intento');
  // Cerrar y volver: la asignación y los resultados siguen ahí
  await key('Escape');
  await key('KeyE');
  assert.equal(await evaluate(`document.querySelector('select[data-flask="D"]').value`), 'Pb');
  assert.equal(await evaluate(`document.querySelectorAll('#an-tests table.results tr').length`), 7);
  await choose('A', 'Na2CO3'); await choose('E', 'NaOH');
  await click('#an-check');
  assert.match(await text('an-result'), /2976/);
  assert.equal(await evaluate(`document.querySelector('#an-result .success').firstElementChild.className`), 'code-line', 'el código va lo primero');
  assert.equal(await evaluate(`document.querySelector('#an-explain').open`), false, 'la explicación empieza plegada');
  assert.equal(await evaluate(`document.querySelector('#an-explain > :not(summary)').checkVisibility()`), false);
  assert.match(await evaluate(`document.querySelector('#an-explain summary').textContent`), /Explicación del experimento/);
  assert.equal(await evaluate('__game.state.flags.mision4'), true);
  await delay(600);
  await shot('37-terminal-codigo');
  await click('#an-done');
  assert.match(await text('mission'), /Misión 5/);
  await key('KeyE');
  assert.match(await text('subtitle'), /2976/);

  // --- Secretos: responden a un clic mirándolos, sin ninguna señal antes
  const center = () => evaluate('__game.clickSecret(0, 0)');
  // Tras apuntar se espera a que la cámara se dibuje en su nueva posición, como en una partida real
  const aim = async (x, y, tx, ty, tz) => { await evaluate(`__game.setPose(${x}, ${y}, Math.atan2(-(${tx} - ${x}), ${ty} - ${y}), Math.atan2(${tz} - 1.6, Math.hypot(${tx} - ${x}, ${ty} - ${y})))`); await delay(120); };
  const markers = await evaluate('__game.world.scene.children.filter((c) => c.isSprite).length');
  assert.equal(markers, 14, 'los puntos de luz son solo los de los objetos del juego');
  await evaluate(`document.getElementById('subtitle').hidden = true`);

  await aim(3.2, 2.9, 3.74, 3.56, 0.95);
  // Si hay aviso en pantalla es el de un objeto del juego cercano, nunca el del secreto
  assert.doesNotMatch(await text('prompt'), /47|vaso|experimento/i, 'el vaso olvidado no muestra aviso');
  assert.ok(!['experimento-47', 'elemento-119', 'gato'].includes(await evaluate('__game.target?.id')));
  assert.equal(await hidden('subtitle'), true, 'nada antes del clic');
  await shot('70-secreto-vaso');
  await center();
  assert.equal(await text('subtitle'), 'Experimento n.º 47. Otra vez falló. Voy a probar de nuevo hasta que salga.');
  assert.equal(await evaluate('__game.ui.isOpen'), false);
  await shot('70b-secreto-vaso-texto');

  await aim(2.52, 1.7, 2.52, 0.1, 2.19);
  await shot('71-secreto-119');
  await center();
  assert.equal(await text('subtitle'), 'El elemento 119 todavía no tiene un nombre oficial reconocido. Quizás algún día alguien encuentre la forma de incorporarlo a esta tabla.');
  // La tabla periódica sigue siendo lo que se usa con E desde ahí
  assert.equal(await evaluate('__game.target?.id'), 'tabla-periodica');

  await aim(1.9, 6.59, 0.1, 6.59, 2.015);
  await shot('72-secreto-gato');
  await center();
  assert.equal(await text('subtitle'), 'Estado del gato: no disponible hasta que alguien abra la caja.');

  // Un clic en cualquier otro sitio no hace nada; tampoco desde lejos ni a través de una pared
  await evaluate(`document.getElementById('subtitle').hidden = true`);
  for (const [where, ...pose] of [['a un lado del dibujo', 1.9, 6.59, 0.1, 5.2, 2.015], ['desde lejos', 8.5, 6.59, 0.1, 6.59, 2.015], ['a través de una pared', 12, 2, 3.74, 3.56, 0.95]]) {
    await aim(...pose);
    await center();
    assert.equal(await hidden('subtitle'), true, `${where}: ${await text('subtitle')} / ${await evaluate('__game.world.pickSecret(0, 0)')}`);
  }
  // Con el ratón sin capturar (o con el dedo) cuenta el punto donde se pulsa
  await aim(1.9, 6.59, 0.1, 6.59, 2.015);
  await evaluate('__game.clickSecret(0.9, 0.9)');
  assert.equal(await hidden('subtitle'), true);
  await evaluate(`(() => { const c = document.getElementById('world'); const o = { clientX: innerWidth / 2, clientY: innerHeight / 2, bubbles: true }; c.dispatchEvent(new PointerEvent('pointerdown', o)); c.dispatchEvent(new MouseEvent('click', o)); })()`);
  assert.match(await text('subtitle'), /Estado del gato/);
  await evaluate(`document.getElementById('subtitle').hidden = true`);

  // --- Tabla periódica: se abre desde la pared y muestra los datos del elemento que se toca
  await evaluate('__game.setPose(2.25, 1.6, Math.PI)');
  assert.equal(await evaluate('__game.target?.id'), 'tabla-periodica');
  await shot('66-tabla-pared');
  await key('KeyE');
  assert.match(await text('modal-title'), /Tabla periódica/);
  assert.equal(await evaluate(`document.querySelectorAll('.element').length`), 118);
  await shot('67-tabla-abierta');
  await click('[data-number="31"]');
  for (const expected of [/Galio/, /Ga/, /31/, /69,723 u/, /otro metal/, /sólido/]) assert.match(await text('pt-detail'), expected);
  await shot('68-tabla-galio');
  await click('[data-number="80"]');
  assert.match(await text('pt-detail'), /Mercurio[\s\S]*líquido/);
  await key('Escape');

  // --- Ambientación: se ve, pero no cambia nada del juego
  assert.ok(await evaluate('__game.world.decor.children.length') > 10, 'hay decoración');
  for (const [name, x, y, yaw] of [
    ['50-lab-sur', 2.6, 3, Math.PI], ['51-lab-oeste', 3, 5.6, Math.PI / 2], ['52-lab-norte', 4.6, 5.6, 0], ['53-lab-este', 7.6, 4.4, -Math.PI / 2],
    ['54-lab-fregadero', 2.1, 6.6, 0.35], ['55-lab-general', 0.6, 0.6, -0.9],
    ['56-analisis-norte', 12, 5.6, 0], ['57-analisis-sur', 11.6, 6.6, Math.PI], ['58-analisis-mesa', 12.2, 6, -Math.PI / 2], ['59-analisis-oeste', 12.4, 5.4, Math.PI / 2],
    ['60-almacen-vitrina', 11.4, 2, -Math.PI / 2], ['61-almacen-sur', 12, 2.6, Math.PI], ['62-almacen-oeste', 12.6, 2.4, Math.PI / 2], ['63-almacen-norte', 12.2, 1.4, 0],
  ]) {
    await evaluate(`__game.setPose(${x}, ${y}, ${yaw})`);
    await delay(120);
    await shot(name);
  }
  await evaluate('__game.setPose(12.75, 2, -Math.PI / 2, -0.45)');
  await delay(120);
  await shot('64-vitrina-frascos');
  await evaluate('__game.setPose(11.5, 6, 0)');

  // --- Misión 5
  await walkTo(11.5, 6); await walkTo(9.4, 6); await walkTo(9.4, 2); await walkTo(11, 2); await walkTo(12.6, 2);
  assert.equal(await lookAt(13.33, 2), 'vitrina');
  await key('KeyE');
  assert.match(await text('modal-title'), /Vitrina de reactivos especiales/);
  // Tecleando en el teclado de la computadora, con un fallo y una corrección
  const type = (k) => evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: '${k}', code: 'Digit${k}' }))`);
  await type('2'); await type('9'); await type('8');
  await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', code: 'Backspace' }))`);
  await type('7');
  await shot('38-vitrina-codigo');
  await type('6');
  assert.equal(await evaluate('__game.state.flags.vitrinaAbierta && !__game.state.inventory.includes("galio")'), true, 'abrir no da el galio');
  assert.equal(await evaluate(`document.querySelectorAll('.vial').length`), 6);
  assert.equal(await evaluate(`[...document.querySelectorAll('.vial')].map((v) => v.textContent.trim()).join(' ')`), 'Na Br Hg Ga S I', 'solo el símbolo');
  assert.match(await text('objective'), /Coge el frasco de galio/);
  await delay(300);
  await shot('39-vitrina-abierta');
  // Coger otro no pasa nada; se puede cerrar y volver, y el estante sigue abierto
  await click('[data-vial="Hg"]');
  assert.match(await text('vt-result'), /mercurio \(Hg\)/);
  assert.equal(await evaluate('__game.state.inventory.includes("galio")'), false);
  await shot('39b-vitrina-otro');
  await key('Escape');
  await key('KeyE');
  assert.equal(await evaluate(`document.querySelectorAll('.vial').length`), 6, 'al volver sigue abierta');
  await click('[data-vial="Ga"]');
  assert.equal(await evaluate('__game.state.inventory.includes("galio") && __game.state.flags.galioTomado'), true);
  assert.match(await text('vt-result'), /29,76 °C/);
  await delay(300);
  await shot('39c-vitrina-galio');
  await click('#vt-done');
  assert.equal(await evaluate(`__game.world.furniture.get('vitrina').userData.sample.visible`), false, 'el frasco ya no está en la vitrina');
  await evaluate('__game.setPose(12.75, 2, -Math.PI / 2, -0.45)');
  await delay(120);
  await shot('65-vitrina-sin-galio');
  await evaluate('__game.setPose(12.6, 2, -Math.PI / 2)');
  assert.match(await text('objective'), /puerta de salida/);
  await walkTo(11, 2); await walkTo(9.4, 2); await walkTo(5.6, 1.2);
  assert.equal(await lookAt(5.95, 0.12), 'puerta');
  await key('KeyE');
  assert.match(await text('modal-title'), /Puerta de salida/);
  assert.equal(await evaluate(`document.querySelector('.lock-view').dataset.stage`), 'intacto');
  await shot('40-salida-inicio');
  // Cerrar a medias no gasta el galio
  await click('#ex-use');
  await delay(1200);
  await key('Escape');
  assert.equal(await evaluate('__game.state.inventory.includes("galio") && !__game.state.flags.escapado'), true);
  await key('KeyE');
  await click('#ex-use');
  await delay(6500);
  assert.match(await text('ex-steps'), /Ahora, a esperar un momento/);
  assert.equal(await evaluate('!!__game.state.flags.escapado'), false, 'todavía esperando');
  assert.equal(await evaluate(`document.querySelector('.lock-view').dataset.stage`), 'agrietando');
  await delay(2600);
  await shot('41-salida-esperando');
  await delay(4900);
  assert.match(await text('ex-steps'), /se quiebra con un chasquido/);
  assert.equal(await evaluate(`document.querySelector('.lock-view').dataset.stage`), 'roto');
  await delay(700);
  // Las dos mitades de la placa se separan: sus centros quedan más lejos que el ancho de media placa
  const gap = await evaluate(`(() => { const mid = (el) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; };
    const plate = document.querySelector('.lock-view svg').getBoundingClientRect().width * 132 / 240;
    return (mid(document.querySelector('.half.right polygon')) - mid(document.querySelector('.half.left polygon'))) / plate; })()`);
  assert.ok(gap > 0.62, `las dos mitades se separan (${gap})`);
  assert.match(await text('ex-result'), /Lo conseguiste/);
  assert.equal(await evaluate('__game.state.flags.escapado'), true);
  await delay(500);
  await shot('42-salida-rota');
  await click('#ex-open');
  assert.equal(await hidden('ending'), false);
  assert.match(await text('ending-text'), /Saliste usando química/);
  await shot('43-final');
  await click('#ending-explore');
  assert.equal(await hidden('ending'), true);
  assert.equal(await evaluate('__game.world.exitOutside.visible && __game.world.exitLeaf.rotation.y > 1'), true);
  assert.equal(await evaluate(`__game.world.objects.get('puerta').group.userData.open.visible`), true, 'la pantalla de la puerta dice ABIERTO');
  await evaluate('__game.setPose(5, 2.4, Math.PI)');
  await shot('44-puerta-abierta');
  // La salida abierta no deja caer al jugador fuera del plano
  await evaluate(`(() => { const g = __game; g.input.keys.KeyW = true; for (let n = 0; n < 80; n++) g.step(0.04); g.input.keys.KeyW = false; })()`);
  assert.ok(await evaluate('__game.pos[1] > 0.2'), 'no se sale del laboratorio');
  await key('KeyE');
  assert.match(await text('mission'), /Fuera/);
  await walkTo(5.6, 2.5); await walkTo(2.6, 5.2); await walkTo(2.6, 6.8);

  // --- Cuaderno y pista
  await key('KeyC');
  assert.match(await text('modal-tag'), /Cuaderno/);
  assert.equal(await evaluate(`document.querySelectorAll('[data-note]').length`), 12);
  assert.match(await text('modal-body'), /Llevas contigo: cristales de sulfato de cobre \(CuSO₄\)/);
  await shot('15-cuaderno');
  await evaluate(`document.querySelector('[data-note="galio"]').click()`);
  assert.match(await text('modal-title'), /Galio y aluminio/);
  await key('KeyC');
  await key('KeyP');
  assert.match(await text('modal-tag'), /Pista/);
  assert.equal(await evaluate(`document.querySelectorAll('#hint-parts li').length`), 1);
  assert.equal(await evaluate(`!!document.getElementById('hint-more')`), false, 'al final no queda más ayuda que pedir');
  await shot('16-pista');
  await key('Escape');

  // --- Guardado: recargar y continuar
  await evaluate('__game.save()');
  await load();
  assert.equal(await hidden('continue'), false);
  await evaluate(`document.getElementById('continue').click()`);
  assert.equal(await evaluate('__game.state.flags.escapado && __game.state.notes.length'), 12);
  assert.equal(await evaluate('__game.world.exitOutside.visible'), true, 'al continuar, la puerta sigue abierta');
  assert.ok(await evaluate('Math.hypot(__game.pos[0] - 2.6, __game.pos[1] - 6.8) < 0.3'), 'conserva la posición');

  // --- Móvil: controles táctiles con eventos reales
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await load();
  await shot('17-movil-inicio');
  await evaluate(`document.getElementById('continue').click()`);
  assert.equal(await evaluate(`document.body.classList.contains('touch')`), true);
  assert.equal(await hidden('touch'), false);
  await evaluate('__game.setPose(5, 2.2, 0)');
  const before = await evaluate('[...__game.pos]');
  const joy = await evaluate(`(() => { const r = document.getElementById('joystick').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: joy[0], y: joy[1], id: 1 }] });
  await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: joy[0], y: joy[1] - 45, id: 1 }] });
  await delay(700);
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const after = await evaluate('[...__game.pos]');
  assert.ok(after[1] > before[1] + 0.3, `el joystick mueve al jugador: ${before} → ${after}`);
  const yawBefore = await evaluate('__game.state && (__game.save(), __game.state.yaw)');
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 250, y: 400, id: 2 }] });
  await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 330, y: 400, id: 2 }] });
  await delay(200);
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const yawAfter = await evaluate('(__game.save(), __game.state.yaw)');
  assert.ok(Math.abs(yawAfter - yawBefore) > 0.2, 'arrastrar gira la cámara');
  // En móvil se juega la misión 2 de nuevo, tocando
  await evaluate(`localStorage.clear()`);
  await load();
  await evaluate(`document.getElementById('start').click()`);
  await evaluate('__game.setPose(5.2, 3.0, 0, -0.4)');
  assert.equal(await hidden('use-btn'), false);
  assert.match(await text('use-btn'), /Cinco muestras/);
  await shot('18-movil-juego');
  const tap = async (selector) => {
    const [x, y] = await evaluate(`(() => { const e = document.querySelector('${selector}'); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 3 }] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await delay(60);
  };
  await tap('#use-btn');
  assert.match(await text('modal-title'), /Cinco muestras/);
  await tap('[data-sample="3"]');
  await tap('#ph-base');
  assert.equal(await evaluate('__game.state.ph[3]'), 3.5, 'una gota con el dedo');
  await shot('19a-movil-muestras');
  await evaluate(`document.getElementById('modal-close').click()`);
  await evaluate(`(() => { const s = __game.state; s.flags.mision2 = true; s.flags.acidos = true; __game.setPose(7, 6.8, 0, -0.6); })()`);
  await tap('#use-btn');
  assert.match(await text('modal-title'), /Hidróxido de cobre/);
  await tap('[data-acid="HNO3"]');
  assert.match(await text('cu-result'), /nitrato de cobre/);
  await delay(1600);
  await shot('19b-movil-cobre');
  await evaluate(`document.getElementById('modal-close').click()`);
  await evaluate(`(() => { const s = __game.state; s.flags.mision3 = true; s.inventory.push('sulfato-cobre'); s.notes.push('tabla'); __game.setPose(12.6, 6, -Math.PI / 2); })()`);
  await tap('#use-btn');
  assert.match(await text('modal-title'), /Terminal de análisis/);
  await shot('19c0-movil-terminal-nota');
  await tap('#an-run');
  assert.equal(await evaluate('__game.state.flags.pruebas'), true);
  await evaluate(`document.getElementById('an-tests').scrollIntoView()`);
  const stacked = await evaluate(`(() => { const n = document.querySelector('.side-note').getBoundingClientRect(), p = document.querySelector('.puzzle').getBoundingClientRect(); return n.bottom <= p.top + 1 && Math.abs(n.left - p.left) < 2; })()`);
  assert.equal(stacked, true, 'en móvil la nota va arriba y el acertijo debajo');
  await shot('19c-movil-terminal');
  await evaluate(`document.querySelector('.assign').scrollIntoView()`);
  await shot('19d-movil-asignar');
  await evaluate(`document.getElementById('modal-close').click()`);
  // Móvil: la tabla periódica se desplaza de lado y el dato queda arriba
  await evaluate('__game.setPose(2.25, 1.6, Math.PI)');
  await tap('#use-btn');
  await tap('[data-number="13"]');
  assert.match(await text('pt-detail'), /Aluminio/);
  await shot('19g-movil-tabla');
  await evaluate(`document.getElementById('modal-close').click()`);
  // Móvil: teclado de la vitrina con el dedo y pantalla final
  await evaluate('__game.setPose(12.6, 2, -Math.PI / 2)');
  await tap('#use-btn');
  for (const digit of '2976') await tap(`[data-key="${digit}"]`);
  assert.equal(await evaluate('!!__game.state.flags.vitrinaAbierta'), true, 'código marcado con el dedo');
  assert.equal(await evaluate(`new Set([...document.querySelectorAll('.vial')].map((v) => Math.round(v.getBoundingClientRect().top))).size`), 1, 'los seis frascos en una fila');
  await shot('19e0-movil-estante');
  await tap('[data-vial="Ga"]');
  assert.equal(await evaluate('__game.state.inventory.includes("galio")'), true, 'frasco elegido con el dedo');
  await shot('19e-movil-vitrina');
  await evaluate(`document.getElementById('vt-done').click()`);
  await evaluate('__game.setPose(5.6, 1.2, Math.atan2(-(5.95 - 5.6), 0.12 - 1.2))');
  await tap('#use-btn');
  assert.match(await text('modal-title'), /Puerta de salida/);
  await shot('19f-movil-salida');
  await evaluate(`document.getElementById('modal-close').click()`);
  await evaluate(`document.getElementById('btn-notebook').click()`);
  await shot('19-movil-cuaderno');
  await evaluate(`document.getElementById('modal-close').click()`);
  // Móvil en horizontal
  await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
  await delay(300);
  await shot('20-movil-horizontal');

  // --- Inglés: se cambia en Ajustes, el juego se recarga y la partida sigue donde estaba
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const SPANISH = /[áéíóúñ¿¡«»]/;
  const switchTo = async (lang) => {
    await evaluate(`document.getElementById('btn-settings').click()`);
    await evaluate(`document.querySelector('[data-lang="${lang}"]').click()`);
    for (let i = 0; i < 80 && !(await evaluate(`!!window.__game && document.readyState === 'complete' && localStorage.getItem('escape-del-lab-idioma') === '${lang}' && !document.getElementById('hud').hidden`).catch(() => false)); i++) await delay(250);
  };
  // Con todas las notas en el cuaderno, para poder repasarlas una a una en inglés
  await evaluate(`(async () => { const { NOTES } = await import('./src/content.js'); __game.state.notes = Object.keys(NOTES); __game.save(); })()`);
  const notesBefore = await evaluate('__game.state.notes.length');
  await switchTo('en');
  assert.equal(await evaluate('document.documentElement.lang'), 'en');
  assert.equal(await evaluate('document.title'), 'Escape the Lab');
  assert.equal(await hidden('title'), true, 'la partida se retoma sola');
  assert.equal(await evaluate('__game.state.notes.length'), notesBefore, 'con todo lo que se llevaba');
  assert.doesNotMatch(await text('objective') + (await text('mission')), SPANISH);
  assert.match(await text('objective'), /gallium|exit door|laboratory/);
  assert.match(await text('btn-notebook'), /Notebook/);
  assert.match(await text('btn-hint'), /Hint/);
  await evaluate('__game.setPose(5, 2.6, Math.PI, 0.25)');
  assert.equal(await text('room'), 'Main laboratory');
  await delay(200);
  await shot('80-ingles-salida');
  await evaluate('__game.setPose(5.6, 1.2, Math.atan2(-(5.95 - 5.6), 0.12 - 1.2))');
  assert.equal(await text('prompt'), 'E Examine: Door screen');
  await evaluate('__game.setPose(8.2, 4, -Math.PI / 2, 0.2)');
  await delay(200);
  await shot('81-ingles-pasos');
  await evaluate('__game.setPose(1.9, 6.59, Math.PI / 2, 0.15)');
  await delay(200);
  await shot('82-ingles-pizarra');
  // El cuaderno entero, nota por nota, sin restos de español
  await key('KeyC');
  assert.equal(await text('modal-tag'), 'Research notebook');
  for (const id of await evaluate('__game.state.notes')) {
    await evaluate(`document.querySelector('[data-note="${id}"]').click()`);
    assert.doesNotMatch(await text('modal'), SPANISH, `nota ${id}`);
  }
  await evaluate(`document.querySelector('[data-note="tabla"]').click()`);
  assert.match(await text('modal-body'), /PbI₂ \(lead iodide\)chick-yellow solid/);
  await shot('83-ingles-cuaderno');
  await key('Escape');
  await key('KeyP');
  assert.equal(await text('modal-tag'), 'Hint');
  assert.doesNotMatch(await text('modal'), SPANISH);
  await key('Escape');
  await evaluate('__game.setPose(2.25, 1.6, Math.PI)');
  await key('KeyE');
  assert.equal(await text('modal-title'), 'Periodic table of the elements');
  await evaluate(`document.querySelector('.element[data-number="31"]').click()`);
  assert.match(await text('pt-detail'), /Gallium[\s\S]*69\.723 u[\s\S]*other metal[\s\S]*solid/);
  assert.doesNotMatch(await text('modal'), SPANISH);
  await key('Escape');
  await evaluate(`document.getElementById('btn-settings').click()`);
  assert.equal(await text('modal-title'), 'Settings');
  assert.equal(await evaluate(`document.querySelector('[data-lang="en"]').getAttribute('aria-pressed')`), 'true');
  await shot('84-ingles-ajustes');
  await key('Escape');
  // La pantalla de inicio también sale en inglés y tiene su tuerca
  await load();
  assert.equal(await text('game-title'), 'Escape the Lab');
  assert.doesNotMatch(await text('title'), SPANISH);
  await shot('85-ingles-inicio');
  await evaluate(`document.getElementById('title-settings').click()`);
  assert.equal(await text('modal-title'), 'Settings');
  await evaluate(`document.querySelector('[data-lang="es"]').click()`);
  for (let i = 0; i < 80 && !(await evaluate(`!!window.__game && document.readyState === 'complete' && localStorage.getItem('escape-del-lab-idioma') === 'es'`).catch(() => false)); i++) await delay(250);
  assert.equal(await text('game-title'), 'Escape del lab');
  assert.equal(await hidden('title'), false, 'desde el inicio se vuelve al inicio');

  // Sin idioma elegido, el juego arranca en el del navegador (inglés para los que no son español)
  for (const [accept, title] of [['en-US,en', 'Escape the Lab'], ['fr-FR,fr', 'Escape the Lab'], ['es-MX,es', 'Escape del lab'], ['ca,es,en', 'Escape del lab']]) {
    await evaluate(`localStorage.removeItem('escape-del-lab-idioma')`);
    await browserLanguage(accept);
    await load();
    assert.equal(await text('game-title'), title, `navegador en ${accept}`);
  }
  // Lo elegido en Ajustes manda sobre el navegador
  await evaluate(`localStorage.setItem('escape-del-lab-idioma', 'en')`);
  await load();
  assert.equal(await text('game-title'), 'Escape the Lab');

  // Volver al inicio desde Ajustes: solo durante la partida, y la partida queda guardada
  await evaluate(`localStorage.setItem('escape-del-lab-idioma', 'es')`);
  await load();
  await evaluate(`document.getElementById('title-settings').click()`);
  assert.equal(await evaluate(`!document.getElementById('set-home')`), true, 'en el inicio no hace falta');
  await key('Escape');
  await evaluate(`document.getElementById('start').click()`);
  await delay(400);
  await evaluate(`document.getElementById('btn-settings').click()`);
  await shot('60-ajustes-volver');
  await evaluate('delete window.__game');
  await evaluate(`document.getElementById('set-home').click()`);
  for (let i = 0; i < 60 && !(await evaluate('!!window.__game').catch(() => false)); i++) await delay(250);
  assert.equal(await hidden('title'), false, 'vuelve a la pantalla de inicio');
  assert.equal(await hidden('continue'), false, 'y se puede continuar');

  assert.deepEqual(errors, [], 'sin errores en la consola');
  console.log('Prueba de navegador: todo correcto. Capturas en tests/artifacts/');
  ws.close();
}

main().then(() => { stop(); }).catch((error) => { console.error(error); stop(); process.exit(1); });
