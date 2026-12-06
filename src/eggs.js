// Tres secretos opcionales. No son objetos del juego: no tienen punto de luz, ni aviso,
// ni entran en el sistema de «usar». Solo responden si se les hace clic mirándolos.
// x, y, z = dónde están (metros, como en lab.js).
import { t } from './lang.js';

export const SECRET_REACH = 3.2; // distancia máxima para que el clic cuente

export const SECRETS = [
  {
    id: 'experimento-47', // vaso olvidado en una esquina del mesón central
    x: 3.68, y: 3.56, z: 0.9,
    text: t('Experimento n.º 47. Otra vez falló. Voy a probar de nuevo hasta que salga.',
      'Experiment no. 47. Failed again. I will keep trying until it works.'),
  },
  {
    id: 'elemento-119', // nota adhesiva en el hueco vacío de la tabla periódica
    x: 2.52, y: 0.1, z: 2.19,
    text: t('El elemento 119 todavía no tiene un nombre oficial reconocido. Quizás algún día alguien encuentre la forma de incorporarlo a esta tabla.',
      'Element 119 does not have an officially recognized name yet. Maybe one day someone will find a way to add it to this table.'),
  },
  {
    id: 'gato', // dibujo en la pizarra blanca
    x: 0.1, y: 6.59, z: 2.015,
    text: t('Estado del gato: no disponible hasta que alguien abra la caja.',
      'Cat status: not available until someone opens the box.'),
  },
];
export const STICKY_119 = t('¿Alguien ha visto el elemento 119?', 'Has anyone seen element 119?');
