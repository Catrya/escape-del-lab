// Interfaz HTML sobre el 3D: objetivo, avisos, documentos, cuaderno, pista y experimentos.
import {
  NOTES, TABLE_HTML, MISSION_1_DONE, MISSION_2_DONE,
  ACIDS, CRYSTALLIZING, MISSION_3_DONE, MISSION_4_DONE, IONS_EXPLAINED,
  VITRINA_TEXT, VITRINA_OPEN, EXIT_INTRO, EXIT_STEPS, MISSION_5_DONE, VITRINA_PICK, VIALS, VIAL_TAKEN,
} from './content.js';
import { phColor, phColorName, isNeutral } from './core.js';
import { ELEMENTS, CATEGORIES, periodicCells } from './elements.js';
import { t, LANG, LANGUAGES } from './lang.js';
import { FLASKS, SUBSTANCES, VITRINA_CODE, candidatesHtml, resultsHtml, explanationHtml } from './analysis.js';

const $ = (id) => document.getElementById(id);

// Comillas del idioma: «así» en español, “así” en inglés
const quote = (text) => t(`«${text}»`, `“${text}”`);
const NOTEBOOK = t('Cuaderno de investigación', 'Research notebook');
const NEXT = t('Seguir', 'Continue');
const SAMPLE = t('Muestra', 'Sample');

const ITEM_NAMES = {
  papel: t('un papel en blanco', 'a blank sheet of paper'),
  'sulfato-cobre': t('cristales de sulfato de cobre (CuSO₄)', 'copper sulfate crystals (CuSO₄)'),
  galio: t('un frasco de galio (Ga)', 'a vial of gallium (Ga)'),
};

export class UI {
  /** onClose se llama cada vez que se cierra la ventana, para devolver el control al jugador. */
  constructor({ onClose, play = () => {} }) {
    this.onClose = onClose;
    this.play = play; // efectos de sonido, por nombre (ver audio.js)
    this.cleanup = null; // lo que haya que detener al cerrar (temporizadores de un experimento)
    this.subtitleTimer = 0;
    $('modal-close').addEventListener('click', () => this.closeModal());
    $('modal').addEventListener('pointerdown', (event) => {
      if (event.target === $('modal')) this.closeModal();
    });
  }

  // --- Elementos fijos de la partida ---------------------------------------

  setObjective(step) {
    $('mission').textContent = step.mission;
    $('objective').textContent = step.objective;
  }

  setRoom(name) {
    $('room').textContent = name;
  }

  /** Muestra qué se puede usar ahora mismo (o nada si target es null). */
  setPrompt(target) {
    const text = target ? `${target.verb}: ${target.label}` : '';
    $('prompt').hidden = !target;
    $('prompt').querySelector('span').textContent = text;
    $('use-btn').hidden = !target;
    $('use-btn').textContent = text;
  }

  setNoteCount(count, pulse = false) {
    const badge = $('note-count');
    badge.textContent = count;
    if (pulse) {
      badge.classList.remove('pulse');
      void badge.offsetWidth; // reinicia la animación
      badge.classList.add('pulse');
    }
  }

  /** Observación corta del protagonista; se va sola según lo larga que sea. */
  showLine(text) {
    const box = $('subtitle');
    box.textContent = text;
    box.hidden = false;
    clearTimeout(this.subtitleTimer);
    this.subtitleTimer = setTimeout(() => { box.hidden = true; }, 2500 + text.length * 55);
  }

  // --- Ventana ---------------------------------------------------------------

  get isOpen() {
    return !$('modal').hidden;
  }

  /** wide: ventana ancha, para experimentos que muestran una nota al lado. */
  showModal(tag, title, html, { wide = false } = {}) {
    this.stopExperiment();
    document.querySelector('#modal .panel').classList.toggle('wide', wide);
    $('modal-tag').textContent = tag;
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = html;
    $('modal-body').scrollTop = 0;
    $('modal').hidden = false;
    return $('modal-body');
  }

  closeModal() {
    if (!this.isOpen) return;
    this.stopExperiment();
    $('modal').hidden = true;
    this.onClose();
  }

  stopExperiment() {
    if (this.cleanup) this.cleanup();
    this.cleanup = null;
  }

  // --- Documentos, cuaderno y pista -----------------------------------------

  /** newNotes: entradas que esta lectura acaba de añadir al cuaderno. */
  openDocument(id, newNotes = []) {
    const note = NOTES[id];
    const saved = newNotes.length
      ? `${t('Guardado en el cuaderno', 'Saved to the notebook')}: ${newNotes.map((n) => quote(NOTES[n].title)).join(t(' y ', ' and '))}.`
      : t('Ya está en el cuaderno.', 'Already in the notebook.');
    this.showModal(note.tag, note.title, `${this.noteHtml(id)}<p class="saved">${saved}</p>`);
  }

  noteHtml(id) {
    const html = NOTES[id].html;
    // Los textos manuscritos se muestran sobre papel
    return html.includes('class="hand"') ? `<div class="sheet">${html}</div>` : html;
  }

  openNotebook(state, selected) {
    const ids = state.notes;
    if (!ids.length) {
      this.showModal(NOTEBOOK, t('Cuaderno', 'Notebook'), `<p class="empty">${t('Todavía no has anotado nada. Lo que leas y descubras se guardará aquí solo.', 'You have not noted anything yet. What you read and discover will be saved here automatically.')}</p>`);
      return;
    }
    const current = ids.includes(selected) ? selected : ids[ids.length - 1];
    const tags = [...new Set(ids.map((id) => NOTES[id].tag))];
    const list = tags.map((tag) => {
      const buttons = ids
        .filter((id) => NOTES[id].tag === tag)
        .map((id) => `<button data-note="${id}" aria-current="${id === current}">${NOTES[id].title}</button>`)
        .join('');
      return `<h3>${tag}</h3>${buttons}`;
    }).join('');
    const carrying = state.inventory.length
      ? `<p class="carrying">${t('Llevas contigo', 'You are carrying')}: ${state.inventory.map((item) => ITEM_NAMES[item] ?? item).join(', ')}.</p>`
      : '';

    const body = this.showModal(NOTEBOOK, NOTES[current].title,
      `${carrying}<div class="notebook"><nav class="note-list">${list}</nav><article>${this.noteHtml(current)}</article></div>`);
    for (const button of body.querySelectorAll('[data-note]')) {
      button.addEventListener('click', () => this.openNotebook(state, button.dataset.note));
    }
  }

/**
   * Pista del paso actual, por partes: primero orienta y, si se pide más, lo va diciendo todo.
   * getLevel(): cuántas ayudas se han pedido ya. onMore(): pide la siguiente.
   */
  openHint(step, { getLevel, onMore }) {
    const body = this.showModal(t('Pista', 'Hint'), step.mission, `
      <p><b>${t('Objetivo', 'Objective')}:</b> ${step.objective}</p>
      <ol id="hint-parts" class="hint-parts"></ol>
      <div id="hint-more-box" class="panel-actions"></div>`);
    const render = () => {
      const level = getLevel();
      body.querySelector('#hint-parts').innerHTML = step.hints.slice(0, level).map((hint) => `<li>${hint}</li>`).join('');
      body.querySelector('#hint-more-box').innerHTML = level < step.hints.length
        ? `<button id="hint-more">${t('Dame más ayuda', 'Give me more help')}</button>`
        : (step.hints.length > 1 ? `<p class="micro">${t('Esa es toda la ayuda para este paso.', 'That is all the help for this step.')}</p>` : '');
      body.querySelector('#hint-more')?.addEventListener('click', () => { onMore(); render(); });
    };
    render();
  }

  // --- Ajustes: sonido e idioma ------------------------------------------------

  /**
   * getSound(): { music, sfx }. onMusic() y onSfx() los alternan. onLanguage(código) cambia el idioma.
   */
  openSettings({ getSound, onMusic, onSfx, onLanguage }) {
    const body = this.showModal(t('Juego', 'Game'), t('Ajustes', 'Settings'), `
      <div class="settings">
        <div class="setting"><span>${t('Música de fondo', 'Background music')}</span><button id="set-music" class="switch" role="switch" aria-label="${t('Música de fondo', 'Background music')}"><i></i></button></div>
        <div class="setting"><span>${t('Efectos de sonido', 'Sound effects')}</span><button id="set-sfx" class="switch" role="switch" aria-label="${t('Efectos de sonido', 'Sound effects')}"><i></i></button></div>
        <div class="setting"><span>${t('Idioma', 'Language')}</span>
          <div class="segmented" role="group" aria-label="${t('Idioma', 'Language')}">
            ${LANGUAGES.map(([code, name]) => `<button data-lang="${code}" aria-pressed="${code === LANG}">${name}</button>`).join('')}
          </div>
        </div>
        <p class="micro">${t('Al cambiar el idioma el juego se recarga. Tu partida se conserva.', 'Changing the language reloads the game. Your progress is kept.')}</p>
      </div>`);
    this.renderSound = () => {
      const sound = getSound();
      body.querySelector('#set-music')?.setAttribute('aria-checked', String(sound.music));
      body.querySelector('#set-sfx')?.setAttribute('aria-checked', String(sound.sfx));
    };
    body.querySelector('#set-music').addEventListener('click', onMusic);
    body.querySelector('#set-sfx').addEventListener('click', onSfx);
    for (const button of body.querySelectorAll('[data-lang]')) {
      button.addEventListener('click', () => { if (button.dataset.lang !== LANG) onLanguage(button.dataset.lang); });
    }
    this.renderSound();
  }

  /** Si la ventana de ajustes está abierta, pone los interruptores al día. */
  refreshSettings() {
    this.renderSound?.();
  }

  // --- Misión 1: placa calefactora -------------------------------------------

  /**
   * El papel se calienta poco a poco y el mensaje aparece.
   * onFinish se llama una sola vez, cuando el texto ya es legible.
   */
  openHotplate({ onFinish }) {
    const ROOM_TEMP = 22;
    const MAX_TEMP = 180;
    const REVEAL_FROM = 95; // por debajo de esto el papel sigue en blanco
    const SECONDS = 7;

    const body = this.showModal(t('Misión 1 · El mensaje oculto', 'Mission 1 · The hidden message'), t('Placa calefactora', 'Hot plate'), `
      <p>${t('Colocas el papel sobre la placa.', 'You place the paper on the hot plate.')}</p>
      <div class="readout"><span>${t('Temperatura', 'Temperature')}: <b id="hp-temp">${ROOM_TEMP}</b> °C</span><div class="bar"><i id="hp-bar"></i></div></div>
      <div id="hp-result" class="panel-actions"><button id="hp-start" class="primary">${t('Encender la placa', 'Turn on the hot plate')}</button></div>
      <div class="sheet hotplate-sheet">
        <div class="blank">${t('(papel en blanco)', '(blank paper)')}</div>
        <div class="ink">${TABLE_HTML}</div>
      </div>`);

    const sheet = body.querySelector('.hotplate-sheet');
    const ink = body.querySelector('.ink');
    const blank = body.querySelector('.blank');
    const startButton = body.querySelector('#hp-start');
    let frame = 0;

    const finish = () => {
      onFinish();
      this.play('success');
      const result = body.querySelector('#hp-result');
      result.classList.remove('panel-actions');
      result.innerHTML = `
        <div class="success">${MISSION_1_DONE}
          <div class="panel-actions"><button id="hp-done" class="primary">${NEXT}</button></div>
        </div>`;
      body.querySelector('#hp-done').addEventListener('click', () => this.closeModal());
      body.scrollTop = 0;
    };

    const heat = (startTime) => {
      const progress = Math.min(1, (performance.now() - startTime) / (SECONDS * 1000));
      const temp = ROOM_TEMP + (MAX_TEMP - ROOM_TEMP) * progress;
      const reveal = Math.max(0, Math.min(1, (temp - REVEAL_FROM) / (MAX_TEMP - REVEAL_FROM - 15)));
      body.querySelector('#hp-temp').textContent = Math.round(temp);
      body.querySelector('#hp-bar').style.width = `${progress * 100}%`;
      ink.style.opacity = reveal;
      blank.style.opacity = 1 - Math.min(1, reveal * 3);
      sheet.style.backgroundColor = `rgb(${246 - reveal * 10}, ${241 - reveal * 16}, ${227 - reveal * 30})`;
      if (progress < 1) frame = requestAnimationFrame(() => heat(startTime));
      else finish();
    };

    startButton.addEventListener('click', () => {
      startButton.disabled = true;
      startButton.textContent = t('Calentando…', 'Heating…');
      this.play('heat');
      heat(performance.now());
    });
    // Si se cierra a medias no pasa nada: se puede volver a intentar.
    this.cleanup = () => cancelAnimationFrame(frame);
  }
  // --- Misión 2: cinco soluciones ---------------------------------------------

  /**
   * getPh(): pH actual de las cinco muestras.
   * onDrop(i, 'acido' | 'base'): añade una gota; devuelve true si se completó la misión.
   * onReset(i): devuelve la muestra i a su estado inicial.
   */
  openSamples({ getPh, onDrop, onReset }) {
    const body = this.showModal(t('Misión 2 · Cinco soluciones', 'Mission 2 · Five solutions'), t('Cinco muestras', 'Five samples'), `
      <p>${t('<b>Neutraliza cada muestra:</b> elige un frasco y añade gotas de ácido o de base hasta que el tinte quede <b>verde</b>.', '<b>Neutralize each sample:</b> choose a flask and add drops of acid or base until the dye turns <b>green</b>.')}</p>
      <div class="ph-scale">
        <div class="ph-gradient"></div>
        <div class="ph-labels"><span>${t('ácido', 'acidic')}<br><small>${t('rojo · naranja · amarillo', 'red · orange · yellow')}</small></span><span>${t('neutro', 'neutral')}<br><small>${t('verde', 'green')}</small></span><span>${t('básico', 'basic')}<br><small>${t('azul · violeta', 'blue · violet')}</small></span></div>
      </div>
      <div class="samples" role="radiogroup" aria-label="${t('Muestras', 'Samples')}"></div>
      <p id="ph-status" class="ph-status" role="status"></p>
      <div id="ph-actions" class="panel-actions">
        <button id="ph-acid">＋ ${t('Gota de ácido', 'Drop of acid')}</button>
        <button id="ph-base">＋ ${t('Gota de base', 'Drop of base')}</button>
        <button id="ph-reset" class="quiet">${t('Reiniciar esta muestra', 'Reset this sample')}</button>
      </div>
      <div id="ph-result"></div>`);

    const row = body.querySelector('.samples');
    const status = body.querySelector('#ph-status');
    let selected = 0;

    const render = () => {
      const values = getPh();
      row.innerHTML = values.map((ph, i) => `
        <button class="sample" role="radio" data-sample="${i}" aria-checked="${i === selected}">
          <span class="flask"><i style="background:${phColor(ph)}"></i></span>
          <b><span class="word">${SAMPLE} </span>${i + 1}</b>
          <span class="name">${phColorName(ph)}</span>
          <span class="check">${isNeutral(ph) ? '✓' : ''}</span>
        </button>`).join('');
      for (const button of row.querySelectorAll('.sample')) {
        button.addEventListener('click', () => {
          selected = Number(button.dataset.sample);
          status.textContent = describe(values[selected]);
          render();
        });
      }
      body.querySelector('#ph-count')?.remove();
      const green = values.filter(isNeutral).length;
      row.insertAdjacentHTML('afterend', `<p id="ph-count" class="saved">${green} ${t('de 5 neutras', 'of 5 neutral')}</p>`);
    };

    const describe = (ph) => {
      const name = phColorName(ph);
      if (isNeutral(ph)) return t(`Muestra ${selected + 1}: verde. Está neutra; no hace falta tocarla.`, `Sample ${selected + 1}: green. It is neutral; no need to touch it.`);
      // Dice cómo es la muestra, no qué echarle: esa decisión es del jugador
      const acidic = ph < 7;
      return t(`Muestra ${selected + 1}: ${name}. Es ${acidic ? 'ácida' : 'básica'}. ¿Qué le añades para neutralizarla?`,
        `Sample ${selected + 1}: ${name}. It is ${acidic ? 'acidic' : 'basic'}. What do you add to neutralize it?`);
    };

    /** Qué le hizo la gota a la muestra: el jugador aprende de la consecuencia. */
    const effect = (phBefore, ph) => {
      if (isNeutral(ph)) return isNeutral(phBefore) ? t('Sigue neutra.', 'It is still neutral.') : t('¡Neutralizada!', 'Neutralized!');
      const kindNow = ph < 7 ? t('ácida', 'acidic') : t('básica', 'basic');
      if (isNeutral(phBefore)) return t(`Estaba neutra y te pasaste: ahora es ${kindNow}.`, `It was neutral and you overshot: now it is ${kindNow}.`);
      if (ph === phBefore) return t(`No puede ser más ${kindNow}.`, `It cannot get any more ${kindNow}.`);
      return Math.abs(ph - 7) < Math.abs(phBefore - 7)
        ? t('Se acerca al neutro.', 'It is getting closer to neutral.')
        : t(`Ahora es más ${kindNow}: se aleja del neutro.`, `Now it is more ${kindNow}: it is moving away from neutral.`);
    };

    const drop = (kind) => {
      const phBefore = getPh()[selected];
      const before = phColorName(phBefore);
      const wasNeutral = isNeutral(phBefore);
      const finished = onDrop(selected, kind);
      const ph = getPh()[selected];
      this.play('drop');
      if (finished) this.play('success');
      else if (isNeutral(ph) && !wasNeutral) this.play('ok');
      const after = phColorName(ph);
      const what = kind === 'acido' ? t('ácido', 'acid') : 'base';
      const change = after === before
        ? t(`Sigue ${after}, pero el tono cambia un poco.`, `Still ${after}, but the shade changes a little.`)
        : t(`Pasa de ${before} a ${after}.`, `It goes from ${before} to ${after}.`);
      status.textContent = `${t(`Una gota de ${what} en la muestra ${selected + 1}.`, `A drop of ${what} in sample ${selected + 1}.`)} ${change} ${effect(phBefore, ph)}`;
      render();
      if (finished) finish();
    };

    const finish = () => {
      body.querySelector('#ph-actions').remove();
      status.remove();
      body.querySelector('#ph-result').innerHTML = `
        <div class="success">${MISSION_2_DONE}
          <div class="panel-actions"><button id="ph-done" class="primary">${NEXT}</button></div>
        </div>`;
      body.querySelector('#ph-done').addEventListener('click', () => this.closeModal());
      body.querySelector('#ph-result').scrollIntoView({ block: 'nearest' });
    };

    body.querySelector('#ph-acid').addEventListener('click', () => drop('acido'));
    body.querySelector('#ph-base').addEventListener('click', () => drop('base'));
    body.querySelector('#ph-reset').addEventListener('click', () => {
      onReset(selected);
      this.play('reset');
      status.textContent = t(`Muestra ${selected + 1} reiniciada: vuelve a estar ${phColorName(getPh()[selected])}.`, `Sample ${selected + 1} reset: it is ${phColorName(getPh()[selected])} again.`);
      render();
    });

    render();
    status.textContent = describe(getPh()[selected]);
  }

  // --- Misión 3: la sal azul ----------------------------------------------------

  /** onReact(acidId) aplica la reacción y devuelve { acid, correct }. */
  openCopper({ onReact }) {
    const CRYSTAL_DELAY = 2600; // milisegundos entre la disolución y los cristales
    const body = this.showModal(t('Misión 3 · La sal azul', 'Mission 3 · The blue salt'), t('Hidróxido de cobre', 'Copper hydroxide'), `
      <p>${t('En el vaso hay agua con un poco de hidróxido de cobre(II): un sólido azul pálido que no se disuelve.', 'The beaker holds water with a little copper(II) hydroxide: a pale blue solid that does not dissolve.')}</p>
      <p><b>${t('Elige el ácido que, combinado con el hidróxido de cobre, forma sulfato de cobre.', 'Choose the acid that, combined with copper hydroxide, forms copper sulfate.')}</b></p>
      <div class="reaction">
        <div class="beaker"><div class="liquid"></div><div class="solid"></div><div class="crystals"></div></div>
        <div class="acids">
          ${ACIDS.map((acid) => `<button data-acid="${acid.id}"><b>${acid.formula}</b><span>${acid.name}</span></button>`).join('')}
        </div>
      </div>
      <div id="cu-result" role="status"></div>`);

    const beaker = body.querySelector('.beaker');
    const liquid = body.querySelector('.liquid');
    const solid = body.querySelector('.solid');
    const result = body.querySelector('#cu-result');
    const buttons = [...body.querySelectorAll('[data-acid]')];
    let timer = 0;

    const reset = () => {
      beaker.className = 'beaker';
      liquid.style.background = '';
      solid.style.background = '';
      solid.style.opacity = '';
      result.innerHTML = '';
      buttons.forEach((button) => { button.disabled = false; button.removeAttribute('aria-pressed'); });
    };

    const react = (button) => {
      const { acid, correct } = onReact(button.dataset.acid);
      this.play('fizz');
      buttons.forEach((b) => { b.disabled = true; });
      button.setAttribute('aria-pressed', 'true');
      if (acid.outcome === 'disuelve') {
        solid.style.opacity = 0;
        liquid.style.background = acid.liquid;
      } else {
        solid.style.background = acid.solid;
      }

      if (!correct) {
        result.innerHTML = `<p>${acid.result}</p><div class="panel-actions"><button id="cu-retry" class="primary">${t('Probar con otra porción', 'Try another portion')}</button></div>`;
        body.querySelector('#cu-retry').addEventListener('click', reset);
        return;
      }
      result.innerHTML = `<p>${acid.result}</p><p class="saved">${CRYSTALLIZING}</p>`;
      timer = setTimeout(() => {
        beaker.classList.add('dry');
        this.play('crystals');
        result.innerHTML = `
          <div class="success">${MISSION_3_DONE}
            <div class="panel-actions"><button id="cu-done" class="primary">${NEXT}</button></div>
          </div>`;
        body.querySelector('#cu-done').addEventListener('click', () => this.closeModal());
        result.scrollIntoView({ block: 'nearest' });
      }, CRYSTAL_DELAY);
    };

    buttons.forEach((button) => button.addEventListener('click', () => react(button)));
    this.cleanup = () => clearTimeout(timer);
  }

  // --- Misión 4: los cinco frascos sin etiqueta ----------------------------------

  /**
   * getState(): { tested, assignment } — si ya se hicieron las pruebas y qué se asignó a cada frasco.
   * onTest(): «Realizar pruebas». onAssign(frasco, sustancia | null). onCheck(): { right, total, done }.
   */
  openTerminal({ getState, onTest, onAssign, onCheck }) {
    const options = (current) => [`<option value="">${t('— elegir —', '— choose —')}</option>`]
      .concat(SUBSTANCES.map((s) => `<option value="${s.id}"${s.id === current ? ' selected' : ''}>${s.name}, ${s.formula}</option>`))
      .join('');
    const { assignment } = getState();

    // En pantallas anchas la nota queda a la izquierda y el acertijo a la derecha;
    // en el móvil, la nota arriba y el acertijo debajo (lo decide style.css).
    const body = this.showModal(t('Misión 4 · Los cinco frascos sin etiqueta', 'Mission 4 · The five unlabeled flasks'), t('Terminal de análisis', 'Analysis terminal'), `
      <div class="with-note">
        <aside class="side-note" aria-label="${t('La nota que revelaste con calor', 'The note you revealed with heat')}">
          <div class="sheet">${TABLE_HTML}</div>
        </aside>
        <div class="puzzle">
          ${IONS_EXPLAINED}
          <p>${t('<b>Tu tarea:</b> el terminal mezcla unas gotas de los frascos A–E y anota lo que se ve. Busca cada resultado en tu nota y di qué hay en cada frasco.', '<b>Your task:</b> the terminal mixes a few drops from flasks A–E and records what is seen. Look up each result in your note and say what is in each flask.')}</p>
          <h3>${t('Qué puede haber en los frascos', 'What the flasks may contain')}</h3>
          ${candidatesHtml()}
          <div id="an-tests"></div>
          <h3>${t('Tu identificación', 'Your identification')}</h3>
          <div class="assign">
            ${FLASKS.map((flask) => `<label><b>${t('Frasco', 'Flask')} ${flask}</b><select data-flask="${flask}">${options(assignment[flask])}</select></label>`).join('')}
          </div>
          <div class="panel-actions"><button id="an-check" class="primary">${t('Comprobar', 'Check')}</button></div>
          <div id="an-result" role="status"></div>
        </div>
      </div>`, { wide: true });

    const tests = body.querySelector('#an-tests');
    const result = body.querySelector('#an-result');

    const showTests = () => {
      if (getState().tested) {
        tests.innerHTML = `<h3>${t('Resultados de las pruebas', 'Test results')}</h3>${resultsHtml()}`;
        return;
      }
      tests.innerHTML = `<div class="panel-actions"><button id="an-run" class="primary">${t('Realizar pruebas', 'Run tests')}</button></div>`;
      tests.querySelector('#an-run').addEventListener('click', () => { onTest(); this.play('tests'); showTests(); result.innerHTML = ''; });
    };

    for (const select of body.querySelectorAll('select[data-flask]')) {
      select.addEventListener('change', () => {
        onAssign(select.dataset.flask, select.value || null);
        this.play('tick');
        result.innerHTML = '';
      });
    }

    body.querySelector('#an-check').addEventListener('click', () => {
      const state = getState();
      if (!state.tested) {
        result.innerHTML = `<p>${t('Primero pulsa «Realizar pruebas»: sin resultados no hay nada que interpretar.', 'First press “Run tests”: without results there is nothing to interpret.')}</p>`;
        return;
      }
      if (FLASKS.some((flask) => !state.assignment[flask])) {
        result.innerHTML = `<p>${t('Todavía hay frascos sin asignar.', 'Some flasks are still unassigned.')}</p>`;
        return;
      }
      const check = onCheck();
      this.play(check.done ? 'success' : 'error');
      if (!check.done) {
        const count = check.right === 1
          ? t('Hay 1 frasco bien identificado', '1 flask is correctly identified')
          : t(`Hay ${check.right} frascos bien identificados`, `${check.right} flasks are correctly identified`);
        result.innerHTML = `<p><b>${count} ${t('de', 'out of')} ${check.total}.</b> ${t('El terminal no dice cuáles. Revisa los resultados y vuelve a comprobar.', 'The terminal does not say which. Go over the results and check again.')}</p>`;
        return;
      }
      body.querySelector('#an-check').remove();
      for (const select of body.querySelectorAll('select[data-flask]')) select.disabled = true;
      result.innerHTML = `
        <div class="success">
          <p class="code-line">${t('El terminal emite el código de la vitrina de reactivos especiales', 'The terminal issues the code for the special reagents case')}: <b>${VITRINA_CODE}</b></p>
          ${MISSION_4_DONE}
          <p>${t('El código ya está apuntado en el cuaderno.', 'The code is already written down in the notebook.')}</p>
          <details class="more" id="an-explain"><summary>${t('Explicación del experimento', 'Explanation of the experiment')}</summary>${explanationHtml()}</details>
          <div class="panel-actions"><button id="an-done" class="primary">${NEXT}</button></div>
        </div>`;
      body.querySelector('#an-done').addEventListener('click', () => this.closeModal());
      result.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });

    showTests();
  }

  // --- Misión 5: la vitrina y la salida --------------------------------------------

  /** onCode(código) devuelve { ok }. Fallar no cuesta nada. */
  /** La tabla periódica de la pared, en pantalla: se toca un elemento y se ven sus datos. */
  openPeriodicTable() {
    const cells = periodicCells().map((cell) => {
      const element = ELEMENTS[cell.number - 1];
      const row = cell.row >= 7 ? cell.row + 2 : cell.row + 1; // una fila vacía antes de las dos de abajo
      return `<button class="element" data-number="${cell.number}" aria-label="${element.name}"
        style="grid-column:${cell.col};grid-row:${row};background:${CATEGORIES[element.category].color}">
        <small>${cell.number}</small><b>${cell.symbol}</b></button>`;
    }).join('');
    const body = this.showModal(t('Laboratorio principal', 'Main laboratory'), t('Tabla periódica de los elementos', 'Periodic table of the elements'), `
      <div id="pt-detail" class="element-card" role="status"></div>
      <div class="periodic-scroll"><div class="periodic">${cells}</div></div>
      <ul class="periodic-legend">
        ${Object.values(CATEGORIES).map((c) => `<li><i style="background:${c.color}"></i>${c.name}</li>`).join('')}
      </ul>`, { wide: true });

    const detail = body.querySelector('#pt-detail');
    const show = (number) => {
      const element = ELEMENTS[number - 1];
      for (const button of body.querySelectorAll('.element')) button.classList.toggle('selected', Number(button.dataset.number) === number);
      detail.innerHTML = `
        <div class="element-big" style="background:${CATEGORIES[element.category].color}"><small>${element.number}</small><b>${element.symbol}</b></div>
        <dl>
          <div><dt>${t('Nombre', 'Name')}</dt><dd><b>${element.name}</b></dd></div>
          <div><dt>${t('Símbolo', 'Symbol')}</dt><dd>${element.symbol}</dd></div>
          <div><dt>${t('Número atómico', 'Atomic number')}</dt><dd>${element.number}</dd></div>
          <div><dt>${t('Masa atómica', 'Atomic mass')}</dt><dd>${element.mass}</dd></div>
          <div><dt>${t('Tipo', 'Type')}</dt><dd>${CATEGORIES[element.category].name}</dd></div>
          <div><dt>${t('A temperatura ambiente', 'At room temperature')}</dt><dd>${element.state}</dd></div>
        </dl>`;
    };
    for (const button of body.querySelectorAll('.element')) {
      button.addEventListener('click', () => show(Number(button.dataset.number)));
    }
    detail.innerHTML = `<p class="pt-empty">${t('Toca un elemento para ver sus datos.', 'Tap an element to see its data.')}</p>`;
  }

  /**
   * Vitrina de reactivos especiales: primero el código y después elegir el frasco.
   * isOpen(): si ya se abrió antes. onCode(code) → { ok }. onPick(symbol) → { ok, line }.
   */
  openVitrina({ isOpen, onCode, onPick }) {
    const LENGTH = VITRINA_CODE.length;
    const DELETE = t('Borrar', 'Delete');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', DELETE, '0'];
    const body = this.showModal(t('Almacén', 'Storeroom'), t('Vitrina de reactivos especiales', 'Special reagents case'), `
      <p id="vt-intro">${VITRINA_TEXT}</p>
      <div class="keypad">
        <div class="code-display" id="vt-display" aria-live="polite"></div>
        <div class="keys">
          ${keys.map((key) => `<button data-key="${key}"${key === DELETE ? ' class="quiet"' : ''}>${key}</button>`).join('')}
        </div>
      </div>
      <div id="vt-shelf"></div>
      <div id="vt-result" role="status"></div>`);

    const display = body.querySelector('#vt-display');
    const shelf = body.querySelector('#vt-shelf');
    const result = body.querySelector('#vt-result');
    let typed = '';
    let open = false;

    const render = () => {
      display.innerHTML = Array.from({ length: LENGTH }, (_, i) => `<span>${typed[i] ?? '·'}</span>`).join('');
    };

    /** El estante con los seis frascos, cada uno solo con su símbolo. */
    const showShelf = (justOpened) => {
      open = true;
      body.querySelector('.keypad').remove();
      body.querySelector('#vt-intro').innerHTML = justOpened ? VITRINA_OPEN.replace(/<\/?p>/g, '') : t('La vitrina está abierta.', 'The case is open.');
      shelf.innerHTML = `
        <p><b>${VITRINA_PICK}</b></p>
        <div class="vial-shelf">
          ${VIALS.map((vial) => `
            <button class="vial" data-vial="${vial.symbol}" aria-label="${t('Frasco', 'Vial')} ${vial.symbol}">
              <span class="vial-glass"><i style="height:${vial.level}%;background:${vial.fill}"></i></span>
              <b class="vial-tag">${vial.symbol}</b>
            </button>`).join('')}
        </div>`;
      for (const button of shelf.querySelectorAll('[data-vial]')) {
        button.addEventListener('click', () => {
          const pick = onPick(button.dataset.vial);
          this.play('clink');
          if (pick.ok) this.play('ok');
          for (const other of shelf.querySelectorAll('.vial')) other.classList.remove('wrong');
          if (!pick.ok) {
            button.classList.add('wrong');
            result.innerHTML = `<p class="thought">${pick.line}</p>`;
            return;
          }
          button.classList.add('taken');
          for (const other of shelf.querySelectorAll('.vial')) other.disabled = true;
          result.innerHTML = `
            <div class="success">${VIAL_TAKEN}
              ${NOTES['ficha-galio'].html}
              <p class="saved">${t('Guardado en el cuaderno', 'Saved to the notebook')}: ${quote(NOTES['ficha-galio'].title)}.</p>
              <div class="panel-actions"><button id="vt-done" class="primary">${NEXT}</button></div>
            </div>`;
          body.querySelector('#vt-done').addEventListener('click', () => this.closeModal());
        });
      }
    };

    const press = (key) => {
      if (open) return;
      if (key === DELETE) typed = typed.slice(0, -1);
      else if (typed.length < LENGTH) typed += key;
      result.innerHTML = '';
      render();
      this.play('key');
      if (typed.length < LENGTH) return;
      if (!onCode(typed).ok) {
        this.play('error');
        result.innerHTML = `<p>${t('Código incorrecto. La vitrina sigue cerrada; puedes probar otra vez.', 'Wrong code. The case stays locked; you can try again.')}</p>`;
        typed = '';
        render();
        return;
      }
      this.play('unlock');
      showShelf(true);
    };

    for (const button of body.querySelectorAll('[data-key]')) {
      button.addEventListener('click', () => press(button.dataset.key));
    }
    // También se puede teclear en computadora
    const onKey = (event) => {
      if (/^[0-9]$/.test(event.key)) press(event.key);
      else if (event.key === 'Backspace') press(DELETE);
    };
    window.addEventListener('keydown', onKey);
    this.cleanup = () => window.removeEventListener('keydown', onKey);
    render();
    if (isOpen()) showShelf(false);
  }

  /**
   * Una sola acción: usar el galio. Lo demás se narra y el tiempo pasa solo.
   * onBreak(): la cerradura se quiebra. onLeave(): el jugador abre la puerta.
   */
  openExit({ onBreak, onLeave }) {
    const STEP_MS = 2600;
    const WAIT_MS = 5200;
    const body = this.showModal(t('Misión 5 · El último experimento', 'Mission 5 · The last experiment'), t('Puerta de salida', 'Exit door'), `
      ${EXIT_INTRO}
      <figure class="lock-view" data-stage="intacto" aria-label="${t('Vista de cerca de la cerradura', 'Close-up of the lock')}">
        <svg viewBox="0 0 240 215" role="img">
          <defs>
            <linearGradient id="lk-metal" gradientUnits="userSpaceOnUse" x1="60" y1="20" x2="192" y2="200">
              <stop offset="0" stop-color="#e3e9ec"/><stop offset="1" stop-color="#9aa6ad"/>
            </linearGradient>
          </defs>
          <!-- Marco de la puerta y cerrojo que entra en él -->
          <rect class="frame" x="208" y="0" width="32" height="215" />
          <rect class="bolt" x="186" y="128" width="34" height="24" rx="3" />
          <!-- Las dos mitades en que se partirá la placa -->
          <g class="half left">
            <polygon points="60,20 128,20 117,55 133,95 115,140 129,200 60,200" />
            <rect class="lever" x="26" y="70" width="80" height="17" rx="8.5" /><circle class="rosette" cx="98" cy="78" r="17" />
          </g>
          <g class="half right">
            <polygon points="128,20 192,20 192,200 129,200 115,140 133,95 117,55" />
            <circle cx="160" cy="140" r="9" class="keyhole" /><rect x="156" y="144" width="8" height="20" class="keyhole" />
          </g>
          <!-- Placa entera: tapa la línea de rotura hasta que se parte -->
          <g class="whole">
            <rect class="plate" x="60" y="20" width="132" height="180" rx="5" />
            <rect class="lever" x="26" y="70" width="80" height="17" rx="8.5" /><circle class="rosette" cx="98" cy="78" r="17" />
            <circle cx="160" cy="140" r="9" class="keyhole" /><rect x="156" y="144" width="8" height="20" class="keyhole" />
          </g>
          <path class="crack main" d="M128 20 L117 55 L133 95 L115 140 L129 200" />
          <path class="crack" d="M117 55 L94 62 L84 50" />
          <path class="crack" d="M133 95 L156 100 L172 118" />
          <path class="crack" d="M115 140 L92 150 L86 172" />
          <g transform="translate(30 -58)">
            <path class="gallium" d="M92 96 q28 -16 58 0 q6 14 -2 30 q-4 10 -9 -1 q-3 -10 -9 -9 q-6 2 -8 18 q-4 12 -8 -2 q-2 -16 -8 -18 q-8 -2 -6 -18 z" />
          </g>
          <circle class="drop" cx="150" cy="4" r="10" />
        </svg>
        <figcaption></figcaption>
      </figure>
      <div id="ex-actions" class="panel-actions"><button id="ex-use" class="primary">${t('Usar el galio en la cerradura', 'Use the gallium on the lock')}</button></div>
      <ol id="ex-steps" class="exit-steps"></ol>
      <div id="ex-result" role="status"></div>`);

    const CAPTIONS = {
      intacto: t('La cerradura, de cerca.', 'The lock, up close.'),
      fundido: t('Galio (Ga) líquido.', 'Liquid gallium (Ga).'),
      aplicado: t('El galio (Ga) moja el aluminio (Al).', 'The gallium (Ga) wets the aluminum (Al).'),
      agrietando: t('El galio (Ga) se va colando en el metal…', 'The gallium (Ga) is seeping into the metal…'),
      roto: t('Partida en dos.', 'Split in two.'),
    };
    const figure = body.querySelector('.lock-view');
    figure.style.setProperty('--wait', `${WAIT_MS}ms`);
    const setStage = (stage) => {
      figure.dataset.stage = stage;
      figure.querySelector('figcaption').textContent = CAPTIONS[stage];
    };
    setStage('intacto');
    const list = body.querySelector('#ex-steps');
    let timer = 0;

    const finish = () => {
      onBreak();
      this.play('success');
      body.querySelector('#ex-result').innerHTML = `
        <div class="success">${MISSION_5_DONE}
          <div class="panel-actions"><button id="ex-open" class="primary">${t('Abrir la puerta', 'Open the door')}</button></div>
        </div>`;
      body.querySelector('#ex-open').addEventListener('click', () => { this.closeModal(); onLeave(); });
      body.querySelector('#ex-result').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };

    const show = (index) => {
      if (index >= EXIT_STEPS.length) { finish(); return; }
      const step = EXIT_STEPS[index];
      setStage(step.stage);
      this.play({ fundido: 'tick', aplicado: 'drip', agrietando: 'creak', roto: 'crack' }[step.stage]);
      const item = document.createElement('li');
      item.textContent = step.text;
      if (step.wait) {
        item.classList.add('waiting');
        item.insertAdjacentHTML('beforeend', `<span class="wait-bar"><i style="animation-duration:${WAIT_MS}ms"></i></span>`);
      }
      list.append(item);
      item.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      timer = setTimeout(() => show(index + 1), step.wait ? WAIT_MS : STEP_MS);
    };

    body.querySelector('#ex-use').addEventListener('click', () => {
      body.querySelector('#ex-actions').remove();
      show(0);
    });
    // Si se cierra a medias no pasa nada: el galio sigue en el frasco y se repite.
    this.cleanup = () => clearTimeout(timer);
  }
}
