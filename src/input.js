// Entrada del jugador: teclado y ratón en computadora, joystick y arrastre en pantallas táctiles.

const MOUSE_SENSITIVITY = 0.0022; // radianes por píxel
const TOUCH_SENSITIVITY = 0.0055;
const JOYSTICK_RADIUS = 46; // píxeles que recorre la palanca

export class Input {
  /**
   * canvas: donde se mira con el ratón o el dedo.
   * isActive(): true cuando el jugador controla al personaje (sin ventanas abiertas).
   */
  constructor(canvas, { isActive, onLockChange }) {
    this.canvas = canvas;
    this.isActive = isActive;
    this.onLockChange = onLockChange; // avisa cuando cambia la forma de mirar
    this.keys = {};
    this.joystick = { x: 0, y: 0 }; // x: derecha, y: adelante; entre -1 y 1
    this.lookX = 0; // giro acumulado desde la última lectura
    this.lookY = 0;
    this.touch = window.matchMedia('(pointer: coarse)').matches;
    document.body.classList.toggle('touch', this.touch);

    // Teclado
    window.addEventListener('keydown', (event) => { this.keys[event.code] = true; });
    window.addEventListener('keyup', (event) => { this.keys[event.code] = false; });
    window.addEventListener('blur', () => this.release());

    // Ratón con el puntero capturado
    document.addEventListener('mousemove', (event) => {
      if (document.pointerLockElement !== canvas || !this.isActive()) return;
      this.lookX += event.movementX * MOUSE_SENSITIVITY;
      this.lookY += event.movementY * MOUSE_SENSITIVITY;
    });
    document.addEventListener('pointerlockchange', () => onLockChange());
    canvas.addEventListener('click', () => this.lockPointer());

    this.setupTouchLook();
    this.setupJoystick();
  }

  get pointerLocked() {
    return document.pointerLockElement === this.canvas;
  }

  /** Captura el ratón para mirar. Solo funciona tras un clic o una tecla del usuario. */
  lockPointer() {
    if (this.touch || this.pointerLocked || !this.isActive()) return;
    try {
      const request = this.canvas.requestPointerLock();
      if (request && request.catch) request.catch(() => {});
    } catch { /* el navegador no lo permite ahora; queda el botón para reintentar */ }
  }

  unlockPointer() {
    if (this.pointerLocked) document.exitPointerLock();
  }

  /** Suelta todas las teclas y la palanca (al abrir una ventana o perder el foco). */
  release() {
    this.keys = {};
    this.joystick.x = 0;
    this.joystick.y = 0;
    this.lookX = 0;
    this.lookY = 0;
    const knob = document.querySelector('#joystick i');
    if (knob) knob.style.transform = '';
  }

  /** Devuelve cuánto se giró desde la última vez y lo pone a cero. */
  consumeLook() {
    const look = [this.lookX, this.lookY];
    this.lookX = 0;
    this.lookY = 0;
    return look;
  }

  /** Movimiento pedido: [adelante, derecha], cada uno entre -1 y 1. */
  moveVector() {
    const k = this.keys;
    const forward = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + this.joystick.y;
    const right = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + this.joystick.x;
    return [Math.max(-1, Math.min(1, forward)), Math.max(-1, Math.min(1, right))];
  }

  /** Pasa a controles táctiles si alguien toca la pantalla en un equipo con ratón. */
  enableTouch() {
    if (this.touch) return;
    this.touch = true;
    document.body.classList.add('touch');
    this.unlockPointer();
    document.getElementById('touch').hidden = false;
    this.onLockChange();
  }

  setupTouchLook() {
    let pointerId = null;
    let lastX = 0;
    let lastY = 0;
    this.canvas.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch') return;
      this.enableTouch();
      if (pointerId !== null) return;
      pointerId = event.pointerId;
      lastX = event.clientX;
      lastY = event.clientY;
    });
    this.canvas.addEventListener('pointermove', (event) => {
      if (event.pointerId !== pointerId) return;
      if (this.isActive()) {
        this.lookX += (event.clientX - lastX) * TOUCH_SENSITIVITY;
        this.lookY += (event.clientY - lastY) * TOUCH_SENSITIVITY;
      }
      lastX = event.clientX;
      lastY = event.clientY;
    });
    const end = (event) => { if (event.pointerId === pointerId) pointerId = null; };
    this.canvas.addEventListener('pointerup', end);
    this.canvas.addEventListener('pointercancel', end);
  }

  setupJoystick() {
    const base = document.getElementById('joystick');
    const knob = base.querySelector('i');
    let pointerId = null;

    const update = (event) => {
      const rect = base.getBoundingClientRect();
      let dx = event.clientX - (rect.left + rect.width / 2);
      let dy = event.clientY - (rect.top + rect.height / 2);
      const length = Math.hypot(dx, dy);
      if (length > JOYSTICK_RADIUS) {
        dx *= JOYSTICK_RADIUS / length;
        dy *= JOYSTICK_RADIUS / length;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.joystick.x = dx / JOYSTICK_RADIUS;
      this.joystick.y = -dy / JOYSTICK_RADIUS;
    };
    const end = (event) => {
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      this.joystick.x = 0;
      this.joystick.y = 0;
      knob.style.transform = '';
    };

    base.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      pointerId = event.pointerId;
      base.setPointerCapture(pointerId);
      update(event);
    });
    base.addEventListener('pointermove', (event) => { if (event.pointerId === pointerId) update(event); });
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
  }
}
