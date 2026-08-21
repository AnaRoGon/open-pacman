# SPEC 01 — Fantasmas con personalidades propias

> **Estado:** Approved
> **Depende de:** —
> **Fecha:** 2026-08-21
> **Objetivo:** Tener 4 fantasmas en el juego, cada uno con una personalidad de IA distinta (chaser, emboscador, patrullero, cobarde), saliendo escalonados de la pen, donde el chaser persigue agresivamente a Pac-Man en línea directa.

## Scope

**In:**

- Ampliar `GHOST_STARTS` (`src/js/maze.js`) de 2 a 4 fantasmas, con 4 posiciones interiores de la pen y un `releaseDelay` (en frames) por fantasma.
- Reescribir `decideGhost` (`src/js/game.js`) como un `switch` por `kind` con 4 personalidades concretas: `chaser`, `ambusher`, `patrol`, `shy`.
- Agregar liberación escalonada de la pen por timer (`game.releaseClock` + flags `released`/`exiting` por fantasma) y forzado de salida hacia arriba hasta pasar la puerta.
- Mapear color por `kind` en `src/js/render.js` (reemplazar `GHOST_COLORS[i]` por `GHOST_COLOR_BY_KIND`).

**Out of scope (for future specs):**

- Modos chase/scatter con timer de alternancia.
- Power pellets y modo frightened (comer fantasmas).
- Que un fantasma dependa de la posición de otro (p. ej. Inky clásico usa a Blinky).
- Dificultad escalable por nivel o ajuste fino de velocidades.

## Data model

```js
// src/js/maze.js — GHOST_STARTS pasa de 2 a 4 entradas
const GHOST_STARTS = [
  { x: 13, y: 15, kind: "patrol", releaseDelay: 0 }, // 0s
  { x: 14, y: 15, kind: "chaser", releaseDelay: 120 }, // 2s (agresivo)
  { x: 13, y: 14, kind: "ambusher", releaseDelay: 240 }, // 4s
  { x: 14, y: 14, kind: "shy", releaseDelay: 360 }, // 6s
];
// 4 waypoints cíclicos para el patrullero (esquinas transitables del maze)
const PATROL_WAYPOINTS = [
  { x: 2, y: 1 },
  { x: 25, y: 1 },
  { x: 25, y: 29 },
  { x: 2, y: 29 },
];
```

```js
// src/js/game.js — cada fantasma gana campos en createGame()
ghost = {
  x,
  y,
  dir: "up",
  speed: GHOST_SPEED,
  kind, // 'chaser' | 'ambusher' | 'patrol' | 'shy'
  released: false, // ¿ya salió de la pen?
  exiting: false, // ¿forzando subida hacia la puerta?
  wpIndex: 0, // índice en PATROL_WAYPOINTS (lo usa patrol)
};
// el estado del juego gana un reloj de liberación:
game.releaseClock = 0; // frames desde inicio/última muerte
```

Convenciones:

- Coordenadas en celdas, origen arriba-izquierda.
- `releaseDelay` y `releaseClock` en frames (60 fps → 120 frames = 2s).
- `GHOST_SPEED` (0.1) y `PACMAN_SPEED` (0.125) sin cambios; el chaser no es más rápido, solo más directo.

## Implementation plan

1. **maze.js:** ampliar `GHOST_STARTS` a las 4 entradas de arriba (con `kind` y `releaseDelay`) y agregar `PATROL_WAYPOINTS`. Exportar ambas por `window`. _Test manual: abrir `src/index.html`, ver 4 fantasmas en la pen con sus colores y sin errores de consola._
2. **game.js — `createGame`:** inicializar cada fantasma con `released:false, exiting:false, wpIndex:0` y `game.releaseClock = 0`. _Test: al iniciar, los 4 fantasmas quedan quietos en la pen._
3. **game.js — liberación escalonada:** en `update`, incrementar `releaseClock` solo con `state==='playing'`; cuando `releaseClock >= g.releaseDelay` y `!g.released`, poner `g.released = true` y `g.exiting = true`. _Test: a los 0/2/4/6s cada fantasma empieza a moverse._
4. **game.js — salida forzada:** en `moveGhost`, si `g.exiting`, forzar `dir='up'` (sin correr `decideGhost`) y, al alinear con `y <= 11`, poner `g.exiting = false`. _Test: cada fantasma sube y sale por la puerta (cols 13-14) sin trabarse en el piso de la pen._
5. **game.js — `decideGhost` por personalidad:** reescribir con `switch (g.kind)`:
   - `chaser`: target = `(round(p.x), round(p.y))`; elegir dir no-reversa que minimice Manhattan al target (comportamiento actual del `hunter`).
   - `ambusher`: target = celda de Pac-Man + 4 tiles en `p.dir`; mismo greedy al target.
   - `patrol`: target = `PATROL_WAYPOINTS[g.wpIndex]`; al estar a Manhattan ≤ 1, `g.wpIndex = (g.wpIndex + 1) % 4`.
   - `shy`: si Manhattan a Pac-Man ≤ 8, elegir dir no-reversa que **maximice** la distancia; si no, wander aleatorio (comportamiento actual del `random`).
     _Test: el chaser va directo a Pac-Man, el ambusher corta paso, el patrullero recorre esquinas, el cobarde huye al acercarse._
6. **game.js — `resetPositions`:** al resetear tras muerte, restaurar `released:false, exiting:false, wpIndex:0` por fantasma y `releaseClock = 0` (re-escalona cada vida). _Test: morir y confirmar que vuelven a la pen y salen escalonados de nuevo._
7. **render.js — color por `kind`:** reemplazar `GHOST_COLORS[i]` por `GHOST_COLOR_BY_KIND = { chaser:'#ff0000', ambusher:'#ffb8ff', patrol:'#00ffff', shy:'#ffb852' }` y pintar con `GHOST_COLOR_BY_KIND[g.kind]`. _Test: cada personalidad tiene su color estable sin depender del orden de `GHOST_STARTS`._

La verificación final está en los criterios de aceptación.

## Acceptance criteria

- [ ] `src/index.html` carga sin errores en la consola.
- [ ] Se ven 4 fantasmas dentro de la pen al iniciar, con 4 colores distintos (rojo, rosa, cian, naranja).
- [ ] Los 4 fantasmas salen de la pen escalonados (~0s, 2s, 4s, 6s), no todos a la vez.
- [ ] Cada fantasma sale hacia arriba por la puerta (cols 13-14) y no queda atascado en el piso de la pen.
- [ ] El chaser (rojo) se dirige en línea recta hacia la celda actual de Pac-Man en cada cruce.
- [ ] El ambusher (rosa) apunta ~4 tiles adelante de la dirección de Pac-Man.
- [ ] El patrullero (cian) recorre cíclicamente las 4 esquinas del maze.
- [ ] El cobarde (naranja) huye de Pac-Man cuando está a ≤ 8 tiles y vaga alejándose cuando está lejos.
- [ ] El túnel de la fila 14 sigue funcionando (wrap) para Pac-Man y fantasmas.
- [ ] La puerta (`-`) sigue bloqueando a Pac-Man y NO a los fantasmas.
- [ ] Perder una vida resetea posiciones y re-escalona la salida de la pen.
- [ ] `state` `won`/`lost` y el overlay GANASTE/PERDISTE siguen funcionando.

## Decisions

- **Yes:** 4 personalidades simples propias (chaser/ambusher/patrol/shy), sin dependencias entre fantasmas. Más simple de razonar y mantener que el set clásico Inky→Blinky.
- **No:** los 4 clásicos (Blinky/Pinky/Inky/Clyde). Descartado porque Inky depende de Blinky y el usuario pidió personalidades independientes.
- **Yes:** solo personalidades en este spec; sin modos scatter/chase, sin power pellets, sin frightened. Mantiene el cambio enfocado; cada uno va en su propio spec.
- **Yes:** el chaser persigue con target directo en cada cruce y a la **misma** velocidad que los demás. Define "agresivo" como decisión de target, no de velocidad; evita un fantasma imbatible.
- **No:** chaser más rápido. Haría el inicio injusto y rompe la simetría de `GHOST_SPEED`.
- **Yes:** liberación escalonada por timer con re-escalonamiento en cada muerte. Evita 4 fantasmas pululando desde el frame 1 y da gracia tras perder una vida.
- **Yes:** forzar `dir='up'` mientras `exiting` hasta pasar la puerta. Sin esto, un fantasma recién liberado cuyo target está abajo intentaría bajar y se trabaría contra el piso de la pen.
- **Yes:** color mapeado por `kind` (no por índice). Desacopla color del orden de `GHOST_STARTS` y asocia visual a personalidad.
- **Lookahead = 4 tiles** (ambusher) y **umbral = 8 tiles** (shy): defaults razonables/clásicos, ajustables luego sin romper el contrato.

## Risks

| Riesgo                                                                      | Mitigación                                                                                  |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Un fantasma queda atascado en la pen si su target está "abajo" al liberarse | Flag `exiting` fuerza `dir='up'` hasta `y <= 11`; `decideGhost` no corre durante la salida. |
| `PATROL_WAYPOINTS` en celda-pared trabaría al patrullero                    | Waypoints en celdas transitables verificadas: (2,1), (25,1), (25,29), (2,29).               |
| Re-escalonar en cada muerte puede sentirse lento                            | Períodos cortos (0/2/4/6s); se puede reducir en otro spec si molesta.                       |
| 4 fantasmas dejan el inicio muy duro                                        | El chaser sale a los 2s (no frame 1) y el cobarde de último; gracia inicial.                |

## What is **not** in this spec

- Modos chase/scatter con timer de alternancia.
- Power pellets y modo frightened (comer fantasmas).
- Que un fantasma dependa de otro (Inky clásico).
- Dificultad por nivel o ajuste de velocidades.

Cada uno de esos, si llega, va en su propio spec.
