# SPEC 04 — Snap defensivo de fantasmas frightened

> **Estado:** Approved
> **Depende on:** SPEC 03
> **Fecha:** 2026-08-21
> **Objetivo:** Corregir la desalineación de los fantasmas en modo frightened (velocidad 0.075, que no divide 1) con un snap defensivo en `moveGhost` (`snapToGrid` con tolerancia ≤ velocidad), sin cambiar `FRIGHTENED_SPEED`.

## Por qué existe este spec

`FRIGHTENED_SPEED = 0.075` no divide 1: desde una posición alineada, `x` pasa por múltiplos de 0.075 y nunca vuelve a ser entero. El bloque de alineación de `moveGhost` (que dispara `decideGhost` y el chequeo de `canMove`) deja de ejecutarse durante el fright, así que el fantasma sigue de largo en su dirección actual, atraviesa muros y puede salir del tablero para siempre. Tampoco se autocorrige al expirar el fright: el offset 0.075 más pasos de 0.1 (`GHOST_SPEED`) nunca produce un entero. Bug introducido en el commit 3cb6e01 (Step 4 de SPEC 03).

## Scope

**In:**

- Nueva función `snapToGrid( g, tol )` en `src/js/game.js`: redondea `g.x`/`g.y` al entero más cercano cuando la distancia fraccional es ≤ `tol`.
- Snap en la rama principal de `moveGhost` (cubre frightened y velocidad normal), con `tol = speed / 2` (mitad de la velocidad del paso), inmediatamente después de actualizar posición y antes de `wrapTunnel`.
- Snap defensivo en la rama `returning` (ojos) con `tol = EYES_SPEED / 2` (0.1), en el mismo punto del movimiento.

**Out of scope (for future specs):**

- Cambiar `FRIGHTENED_SPEED` (se mantiene en 0.075).
- Tocar `movePacman` (`PACMAN_SPEED = 0.125` divide 1, alinea cada 8 frames) ni la rama `exiting` (ya tiene snap propio en la fila 11, SPEC 02).
- Cambios en `maze.js`, `render.js`, `main.js` o en la IA (`decideGhost`, `greedyDir`).
- Parpadeo de fin de frightened (sigue fuera, como en SPEC 03).

## Data model

Este feature no introduce estructuras de datos nuevas. Solo se agrega una función auxiliar en `src/js/game.js`; el estado por fantasma y de partida queda igual.

## Implementation plan

Todos los pasos en `src/js/game.js`:

1. Helper `snapToGrid( g, tol )` junto a `aligned()`: para cada eje, si `Math.abs(v - Math.round(v)) <= tol`, entonces `v = Math.round(v)`. _Test manual: el juego carga y se comporta idéntico (nadie la llama todavía)._
2. Rama principal de `moveGhost`: llamar `snapToGrid( g, speed / 2 )` después de `g.x += / g.y +=` y **antes** de `wrapTunnel` — así un snap al borde derecho (`x → 28`) cae en el wrap a `0` en el mismo frame y no queda fuera de grilla. _Test manual: comer un pellet y ver al fantasma frightened doblar en las esquinas sin incrustarse en muros._
3. Rama `returning` (ojos): llamada defensiva `snapToGrid( g, EYES_SPEED / 2 )` en el mismo punto (tras el movimiento, antes de `wrapTunnel`). _Test manual: comer un fantasma y verificar que los ojos regresan a la pen, entran por la puerta, reviven y salen como antes._

## Acceptance criteria

- [ ] `src/index.html` carga sin errores en la consola.
- [ ] Un fantasma frightened dobla en cada esquina de su recorrido; nunca se incrusta en un muro ni lo atraviesa.
- [ ] Al expirar el fright con fantasmas en movimiento, estos retoman su IA normal (persecución/patrulla) sin trabarse ni salir del tablero.
- [ ] Los ojos regresan a la pen, entran por la puerta, reviven y salen exactamente como antes del cambio.
- [ ] El wrap del túnel de la fila 14 sigue funcionando durante el fright (salir por un borde reaparece por el otro).
- [ ] `FRIGHTENED_SPEED` sigue en 0.075: la velocidad de huida se ve igual (solo cambia que ahora doblan).
- [ ] El diff toca únicamente `src/js/game.js` y solo agrega `snapToGrid` + dos llamadas; `movePacman` y la rama `exiting` quedan intactas.

## Decisions

- **Yes:** snap defensivo en `moveGhost` en vez de cambiar `FRIGHTENED_SPEED` a un divisor de 1. El 75% de velocidad es parte del balance aprobado en SPEC 03; cambiar la velocidad para evitar un bug de movimiento altera el juego.
- **Yes:** tolerancia = mitad de la velocidad del paso (`speed / 2` en la rama principal, `EYES_SPEED / 2` en ojos). Con `tol = speed` un fantasma alineado que da un paso queda a exactamente `speed` del entero y el snap lo devuelve a la celda de origen, congelándolo en el sitio (además, por punto flotante, `13 - 0.1 = 12.9000000000000004` hace inútil el `<` estricto). `tol = speed / 2` garantiza recapturar la alineación en algún frame cercano sin deshacer el paso recién dado ni saltar más de medio paso. _Enmendado durante la implementación al detectar el congelamiento al salir de la pen._
- **Yes:** snap también en la rama `returning` aunque hoy `EYES_SPEED = 0.2` divide 1 y alinea. Es defensivo: si la velocidad o el punto de partida de los ojos cambian, no se reintroduce esta clase de bug.
- **Yes:** `tol = 0.1` en ojos es `< 0.5` (radio de llegada al objetivo `(13.5, 14)`). Cerca del centro (x ≈ 13.5, a 0.5 de los enteros 13 y 14) el snap nunca dispara y la detección de llegada queda intacta.
- **Yes:** snap entre el movimiento y `wrapTunnel`. En el orden inverso, un snap a `x = 28` quedaría un frame fuera de grilla.
- **No:** condicionar el snap a `frightenedTimer > 0`. El snap incondicional con `tol = speed` también re-alinea al fantasma que queda con offset 0.075 cuando el fright expira (0.075 + 0.1·k nunca es entero).
- **No:** tocar `movePacman` ni la rama `exiting`. Ya alinean por diseño propio (SPEC 01 y SPEC 02).

## Risks

| Riesgo                                                                                   | Mitigación                                                                                                                                                                                 |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Salto visual perceptible al snapear (≤ medio paso: 0.0375–0.1 celdas = 0.75–2 px) | Imperceptible a 60 fps; ocurre como mucho una vez cada ~13 frames en frightened |
| Snap interfiere con la llegada de los ojos al centro `(13.5, 14)` | `tol = 0.1 < 0.5`: cerca del centro, `x ≈ 13.5` está a 0.5 de los enteros 13 y 14, así que el snap nunca dispara ahí; la detección de llegada (dist ≤ 0.5) queda intacta |
| Fantasma frightened pasa por el centro de una celda (offset 0.5) sin que el snap dispare | Las posiciones desde una celda alineada son múltiplos de 0.075; con `tol = speed / 2` el snap recaptura la alineación a más tardar ~13 frames después (0.075 × 13 = 0.975, a 0.025 del entero) |

## What is **not** in this spec

- Cambiar `FRIGHTENED_SPEED` (o cualquier constante de velocidad).
- Refactor de `movePacman` o de la rama `exiting`.
- Parpadeo de fin de frightened (sigue postergado, como en SPEC 03).

Cada uno de esos, si llega, va en su propio spec.
