// Interfaz HTML sobre el 3D: objetivo, avisos, documentos, cuaderno, pista y experimentos.
import { NOTES, TABLE_HTML, MISSION_1_DONE } from './content.js';

const $ = (id) => document.getElementById(id);

const ITEM_NAMES = { papel: 'un papel en blanco' };

export class UI {
  /** onClose se llama cada vez que se cierra la ventana, para devolver el control al jugador. */
  constructor({ onClose }) {
    this.onClose = onClose;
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

  showModal(tag, title, html) {
    this.stopExperiment();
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
      ? `Guardado en el cuaderno: ${newNotes.map((n) => `«${NOTES[n].title}»`).join(' y ')}.`
      : 'Ya está en el cuaderno.';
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
      this.showModal('Cuaderno de investigación', 'Cuaderno', '<p class="empty">Todavía no has anotado nada. Lo que leas y descubras se guardará aquí solo.</p>');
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
      ? `<p class="carrying">Llevas contigo: ${state.inventory.map((item) => ITEM_NAMES[item] ?? item).join(', ')}.</p>`
      : '';

    const body = this.showModal('Cuaderno de investigación', NOTES[current].title,
      `${carrying}<div class="notebook"><nav class="note-list">${list}</nav><article>${this.noteHtml(current)}</article></div>`);
    for (const button of body.querySelectorAll('[data-note]')) {
      button.addEventListener('click', () => this.openNotebook(state, button.dataset.note));
    }
  }

  openHint(step) {
    this.showModal('Pista', step.mission, `<p><b>Objetivo:</b> ${step.objective}</p><p>${step.hint}</p>`);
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

    const body = this.showModal('Misión 1 · El mensaje oculto', 'Placa calefactora', `
      <p>Colocas el papel sobre la placa.</p>
      <div class="readout"><span>Temperatura: <b id="hp-temp">${ROOM_TEMP}</b> °C</span><div class="bar"><i id="hp-bar"></i></div></div>
      <div id="hp-result" class="panel-actions"><button id="hp-start" class="primary">Encender la placa</button></div>
      <div class="sheet hotplate-sheet">
        <div class="blank">(papel en blanco)</div>
        <div class="ink">${TABLE_HTML}</div>
      </div>`);

    const sheet = body.querySelector('.hotplate-sheet');
    const ink = body.querySelector('.ink');
    const blank = body.querySelector('.blank');
    const startButton = body.querySelector('#hp-start');
    let frame = 0;

    const finish = () => {
      onFinish();
      const result = body.querySelector('#hp-result');
      result.classList.remove('panel-actions');
      result.innerHTML = `
        <div class="success">${MISSION_1_DONE}
          <div class="panel-actions"><button id="hp-done" class="primary">Seguir</button></div>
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
      startButton.textContent = 'Calentando…';
      heat(performance.now());
    });
    // Si se cierra a medias no pasa nada: se puede volver a intentar.
    this.cleanup = () => cancelAnimationFrame(frame);
  }
}
