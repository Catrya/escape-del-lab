# Escape del lab

Juego educativo de química en primera persona. Despiertas encerrado en un
laboratorio y solo puedes salir usando la química que vas aprendiendo dentro.
El título es provisional.

**Estado:** el juego se puede jugar completo, de la escena inicial al escape,
con las cinco misiones.

La ambientación (tabla periódica, pizarra, material de vidrio, señales de
seguridad, etc.) está en `src/decor.js`. Solo se ve: no añade colisiones ni
objetos que se usen, así que se puede cambiar sin tocar el plano de `src/lab.js`.

La música de fondo y los efectos de sonido se generan con Web Audio en
`src/audio.js` (sin archivos de sonido). La música se silencia con la tecla M o
con el botón ♪, y los efectos con la tecla N o el botón del altavoz.

## Jugar

```sh
python3 iniciar.py
```

Abre <http://127.0.0.1:8090>. No hay que instalar nada. Para probarlo en un
móvil de la misma wifi: `python3 iniciar.py --lan` y entra con la IP del equipo.

| Acción | Computadora | Móvil |
|---|---|---|
| Caminar | W A S D (Shift para ir más rápido) | Círculo de la izquierda |
| Mirar | Ratón (o flechas ← →) | Arrastrar la pantalla |
| Usar / examinar | E | Botón «Usar» |
| Cuaderno | C | Botón «Cuaderno» |
| Pista | P | Botón «Pista» |

La partida se guarda sola en el navegador.

## Cómo está hecho

Three.js sin motor ni compilación: son archivos estáticos.

| Archivo | Qué contiene |
|---|---|
| `src/lab.js` | El plano: salas, paredes, muebles y objetos, en metros |
| `src/content.js` | Todos los textos: documentos, cuaderno, objetivos y pistas |
| `src/core.js` | Reglas del juego y colisiones, sin 3D (se prueban con Node) |
| `src/analysis.js` | Química de la misión 4: sustancias, reacciones y resultados |
| `src/world.js` | Dibuja el laboratorio en 3D a partir del plano |
| `src/ui.js` | Ventanas: documentos, cuaderno, pista y experimentos |
| `src/input.js` | Teclado, ratón y controles táctiles |
| `src/main.js` | Arranque y bucle principal |

Para mover un mueble o un objeto basta cambiar sus coordenadas en `src/lab.js`.
Para cambiar un texto, `src/content.js`.

## Pruebas

```sh
npm test               # reglas, colisiones y que todo objeto sea alcanzable
npm run test:browser   # juega la parte construida en Chrome y guarda capturas
```

La prueba de navegador necesita Google Chrome o Chromium y deja las capturas
en `tests/artifacts/`.

## Diseño acordado

Principios: no se exige saber química; todo se explica antes de usarse; el
cuaderno se llena solo; el botón de pista da la pista completa, sin límite ni
penalización; los errores se corrigen repitiendo solo ese experimento; el tono
es de aventura, no de clase.

Recorrido libre: las tres salas están abiertas desde el principio. Lo que se
bloquea son armarios, vitrinas y puestos de trabajo, y cada uno dice qué falta
y dónde buscarlo.

| Parte | Qué pasa | Qué da |
|---|---|---|
| Inicio | La pantalla de la puerta dice que la cerradura es de aleación de aluminio; el protagonista deduce que necesita galio. El inventario de reactivos confirma que hay galio en el almacén. | Objetivo del juego |
| 1 · El mensaje oculto | Papel escrito con zumo de limón; se revela en la placa calefactora. | Tabla de referencia (con más datos de los necesarios) |
| 2 · Cinco soluciones | Llevar cinco muestras a pH ≈ 7 con indicador universal. Cada gota mueve medio punto de pH; vale el rango 6,5–7,5. Empiezan en pH 5, 11, 7, 3 y 8,5; solo se ve el color, nunca el número. | Abre el armario de ácidos |
| 3 · La sal azul | Cu(OH)₂ + H₂SO₄ → CuSO₄ + 2H₂O. Los otros ácidos también reaccionan y dan otra sal («obtuviste cloruro de cobre, no sulfato»). El fosfórico deja otro sólido (fosfato de cobre, insoluble). Los ácidos se sacan del armario tras la misión 2. Cristaliza solo: «al evaporarse el agua sobrante». | Sulfato de cobre |
| 4 · Cinco frascos sin etiqueta | Cinco líquidos incoloros: KI, Pb(NO₃)₂, NaOH, Na₂CO₃ y HCl. Reparto: A carbonato, B yoduro, C ácido, D plomo, E base. Se asignan leyendo resultados de mezclas ya hechas («Realizar pruebas»), con el CuSO₄ propio como reactivo de prueba. El terminal dice cuántos están bien, no cuáles. Requiere la tabla de la misión 1. | Código de la vitrina: 2976 |
| 5 · El último experimento | La vitrina de reactivos especiales se abre tecleando 2976 (fallar no cuesta nada). Dentro hay seis frascos rotulados solo con su símbolo (Na, Br, Hg, Ga, S, I); hay que coger el Ga, que da el galio y su ficha (funde a 29,76 °C). En la puerta, una sola acción: usarlo en la cerradura. Se narra que se fundió, «Ahora, a esperar un momento…», pasa el tiempo y la cerradura se quiebra, con una vista de cerca. | Salida |

Misión 4, para que sea fácil de leer: el terminal muestra solo 7 pruebas (los
cinco frascos con el sulfato de cobre, B + D y A + C; nunca más de 10). La
tabla de referencia nombra la sustancia que aparece, con un circulito de su
color: «PbI₂ (yoduro de plomo): sólido **amarillo pollito**». El terminal
explica antes que los iones quedan libres al disolverse y se combinan al
mezclar, con un ejemplo que no destripa la solución (cloruro de plata).

Three.js 0.170 está en `vendor/` con su licencia MIT.

## Idiomas

El juego está en español y en inglés (estadounidense). Arranca en el idioma del
navegador (inglés si no es español) y se cambia en Ajustes (la tuerca, arriba a la
derecha, también en la pantalla de inicio); al cambiarlo la página se recarga y la
partida sigue donde estaba.

- `src/lang.js`: idioma elegido y la función `t('español', 'English')`.
- `src/content.es.js` y `src/content.en.js`: notas, pistas y mensajes. Tienen la misma
  forma; `src/content.js` entrega el del idioma elegido. Al cambiar un texto hay que
  cambiarlo en los dos.
- `src/signs.js`: traducción de los rótulos y carteles pintados en el 3D.
- El resto (ventanas, tabla periódica, etiquetas) usa `t()` en su sitio.

## Licencia

Copyright © 2026 Catrya.

Este juego es software libre: puedes redistribuirlo y modificarlo bajo los términos de
la [GNU Affero General Public License, versión 3](LICENSE) (AGPL-3.0). Si lo usas o lo
adaptas, también ofrecido por red, tu versión tiene que publicarse con su código bajo
esta misma licencia. Se distribuye sin ninguna garantía.

Lo que hay en `vendor/` conserva su propia licencia: Three.js (MIT) y la letra Comic
Relief (SIL Open Font License).
