# SPEC 02 — Salida animada de los fantasmas de la pen

> **Estado:** Implementado
> **Depende on:** SPEC 01
> **Fecha:** 2026-08-21
> **Objetivo:** Los fantasmas esperan dentro de la pen rebotando verticalmente en lugar de quedarse congelados, y al ser liberados suben por la puerta hacia el laberinto.

## Scope

**In:**

- Animación de espera (rebote vertical) para todo fantasma no liberado dentro de la pen, desde el primer frame de `playing`.
- Liberación limpia desde posición fraccional: al cumplirse su delay, el fantasma sube por la puerta (cols 13-14) sin esperar alineación.
- Mismo comportamiento de espera y salida tras perder una vida (`resetPositions`).

**Out of scope (for future specs):**

- Modo asustado (power pellets) y regreso de fantasmas comidos a la pen (modo "ojos").
- Cambios de tiempos de liberación o de posiciones iniciales.
- Cambios en `maze.js`, `render.js` o `main.js`.

## Data model

Solo cambia el estado por fantasma en `createGame()` (`src/js/game.js`):

```js
// ghost — nuevo campo
{
  x: 13, y: 15,
  homeY: 15,        // NUEVO: fila de origen; centro del rebote
  dir: 'up',        // durante la espera alterna 'up'/'down' (los ojos del render lo siguen)
  speed: 0.1,
  kind: 'patrol',
  releaseDelay: 0,
  released: false,
  exiting: false,
  wpIndex: 0,
}
```

No hay nuevas estructuras globales ni cambios en `maze.js`.

## Implementation plan

Todos los pasos en `src/js/game.js`:

1. En `createGame()`, agregar `homeY: g.y` a cada fantasma del `.map()` sobre `GHOST_STARTS`. _Test manual: el juego carga sin errores (comportamiento idéntico al actual)._
2. Nueva función `idleGhost( g )`: mueve `g.y` según `DIRS[g.dir].y * IDLE_SPEED` (constante nueva, `0.02` celdas/frame — más lenta que `g.speed` para que la espera se lea natural, ciclo completo ~0.85 s) e invierte `g.dir` entre 'up'/'down' al alcanzar los límites `g.homeY - 0.25` y `g.homeY + 0.25` (clamp al límite antes de invertir). _Test manual: al jugar, los 4 fantasmas rebotan dentro de la pen._
3. En `update()`, llamar `idleGhost( g )` para los fantasmas con `!g.released` (rama `else` del `forEach` existente). _Test manual: ningún fantasma sale de la pen antes de su delay._
4. En el bloque de liberación de `update()`, al setear `released = true; exiting = true`, fijar también `g.dir = 'up'`. Además, en `moveGhost()`, manejar la salida **fuera** de la puerta de alineación: mientras `g.exiting`, el fantasma sube (`g.y -= g.speed`) desde cualquier `y` — fraccional inclusive — sin consultar `canMove` (el trayecto pen→fila 11 es siempre transitable para fantasmas); al llegar a `y <= 11` hace snap (`y = 11`, `x = Math.round(x)`), apaga `exiting` y retoma la IA alineado. _Motivo: con `IDLE_SPEED = 0.02` la `y` de liberación es fraccional en una grilla distinta a `g.speed`, por lo que el fantasma nunca alineaba y atravesaba paredes hasta salir del tablero._ _Test manual: cada fantasma sale a los 0/2/4/6 s y retoma su IA al llegar a la fila 11._
5. En `resetPositions()`, restaurar `g.dir = 'up'` (ya lo hace) y dejar `homeY` intacto (es constante por partida). _Test manual: tras perder una vida, los fantasmas vuelven a la pen y rebotan igual._

## Acceptance criteria

- [x] Desde el primer frame de juego, los 4 fantasmas se mueven (rebotan) dentro de la pen; ninguno queda inmóvil.
- [x] Ningún fantasma en espera atraviesa la puerta ni sale de la pen antes de cumplirse su `releaseDelay`.
- [x] Fantasmas que comparten columna (filas 14 y 15 en cols 13-14) nunca se solapan visualmente durante el rebote.
- [x] Los fantasmas se liberan a los 0, 2, 4 y 6 segundos, suben por las columnas 13-14 y retoman su IA al superar la fila 11.
- [x] Tras perder una vida, los fantasmas regresan a la pen y rebotan durante la espera con los mismos delays.
- [x] Pac-Man no puede entrar a la pen ni colisionar con fantasmas que esperan adentro.
- [x] Una partida completa (ganar o perder) no produce errores en consola.

## Decisions

- **Yes:** rebote vertical de ±0,25 celdas (5 px) alrededor de la fila de origen. Evita solapamiento entre fantasmas de la misma columna (que distan 1 celda) y se lee como "espera" al estilo arcade.
- **Yes:** velocidad del rebote con constante propia `IDLE_SPEED = 0.02` (no `g.speed`): más lenta y natural; con `g.speed` (0.1) el rebote se ve frenético. Ciclo completo ~0.85 s.
- **No:** vagar aleatorio dentro de la pen. Exige lógica de colisión extra sin ganancia visual.
- **Yes:** mantener posiciones iniciales y delays actuales (0/2/4/6 s). El problema reportado es la inmovilidad, no el timing.
- **Yes:** reutilizar `g.dir` como dirección del rebote — el render ya orienta los ojos según `dir`, así miran arriba/abajo sin tocar `render.js`.
- **Yes:** fijar `dir = 'up'` al liberar, para subir desde una y fraccional sin esperar alineación.
- **No:** modo ojos / regreso tras ser comido. No existe modo asustado; merece su propio spec.

## Risks

| Riesgo                                                                    | Mitigación                                                                                                  |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Fantasma liberado desde y fraccional queda esperando alineación           | La salida no depende de alineación: `moveGhost` sube desde cualquier `y` y hace snap en la fila 11 (paso 4) |
| Fantasma liberado desde y fraccional atraviesa paredes y sale del tablero | Ídem: la salida usa movimiento propio con snap, sin `canMove` ni bloque de alineación                       |
| Solapamiento visual entre fantasmas de la misma columna                   | Amplitud de rebote ±0,25 mantiene mínimo 0,5 celdas de separación                                           |

## What is **not** in this spec

- Modo asustado y power pellets.
- Regreso de fantasmas comidos a la pen (modo "ojos").
- Cambios de timing, posiciones iniciales o de render.

Cada uno de esos, si llega, va en su propio spec.
