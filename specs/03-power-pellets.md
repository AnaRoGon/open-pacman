# SPEC 03 — Power pellets y modo frightened

> **Estado:** Aprobado
> **Depende on:** SPEC 01, SPEC 02
> **Fecha:** 2026-08-21
> **Objetivo:** Agregar 4 power pellets en las esquinas del tablero que activan un modo frightened de 6 segundos donde los fantasmas huyen más lento y pueden ser comidos por Pac-Man.

## Scope

**In:**

- Tile nuevo `4` (power pellet, char `'o'`) en `maze.js` en `(1,3)`, `(26,3)`, `(1,23)`, `(26,23)` — reemplazan los dots existentes en esas celdas.
- Comer un pellet: +50 puntos, activa frightened por 360 frames (6 s a 60 fps).
- Fantasmas frightened: velocidad 0.075 (75% de 0.1) e IA de huida (alejan de Pac-Man).
- Fantasma comido: +200/400/800/1600 según combo (reiniciado con cada pellet), vuelve como ojos a 0.2 celdas/frame, entra a la pen por la puerta (`3`), revive y sale de inmediato.
- Segundo pellet con frightened activo: reinicia timer y combo.
- Pellet renderizado como estrella de 5 puntas dorada (`#ffd700`, ~14px de diámetro), rotando lentamente y parpadeante; fantasmas frightened azules; ojos sin cuerpo al volver.
- Popup flotante con el puntaje en el lugar del fantasma comido (~60 frames).
- Al perder una vida, el frightened se cancela (`frightenedTimer = 0`).

**Out of scope (for future specs):**

- Parpadeo de advertencia cuando el frightened está por expirar.
- Escalado de duración por nivel o decrecimiento por pellets comidos.
- Sonidos, pausa, niveles múltiples, high scores.

## Data model

```js
// src/js/game.js — createGame() agrega al estado:
{
  frightenedTimer: 0,   // frames restantes; >0 = frightened activo
  comboIndex: 0,        // 0..3 -> 200/400/800/1600
  popups: [],           // { x, y, text, ttl } — ttl arranca en 60
}

// cada fantasma agrega:
ghost = {
  // ...campos actuales...
  returning: false, // true = es ojos volviendo a la pen
}
```

```js
// src/js/maze.js — parseTile
'o' -> 4 // power pellet
```

Convenciones: frames a 60 fps (360 frames = 6 s); `dotsRemaining` sigue contando solo `=== 2` — los pellets **no** cuentan para ganar.

## Implementation plan

1. **maze.js:** `'o'` en `parseTile` (→ `4`) y reemplazo de los 4 chars en filas 3 y 23 (cols 1 y 26). _Test manual: cargar `src/index.html` sin errores; los dots de esas celdas siguen pintándose como dots hasta el paso 2._
2. **render.js:** dibujar tile `4` con una función `drawStar` (path de 10 vértices alternando radio exterior 7px / interior ~3px), relleno `#ffd700`, rotación de `frame * 0.05` rad y parpadeo `frame % 30 < 20`. _Test: se ven 4 estrellas doradas rotando y parpadeando en las esquinas._
3. **game.js — comer pellet:** en `movePacman`, celda `4` → `grid = 0`, `score += 50`, `frightenedTimer = 360`, `comboIndex = 0`. _Test: HUD suma 50 y los fantasmas cambian de color (paso 7)._
4. **game.js — frightened en IA:** en `update`, decrementar `frightenedTimer` (solo si > 0); en `moveGhost`/`decideGhost`, si timer > 0 y no `returning`: velocidad 0.075 y target = alejarse de Pac-Man (reutilizar `greedyDir` con `minimize: false`, análogo al `shy`). _Test: los fantasmas huyen más lento._
5. **game.js — comer fantasma:** en el chequeo de colisiones, si frightened activo: no se pierde vida; `returning = true`, `score += 200 * 2^comboIndex`, `comboIndex = min(comboIndex+1, 3)`, push a `popups`. _Test: aparece popup con el puntaje y el fantasma queda en ojos._
6. **game.js — ojos vuelven:** si `returning`: velocidad 0.2, greedy hacia `(13.5, 14)` (centro de la pen); extender `canMove`/`isWall` con actor `'eyes'` que pasa la puerta (`3`). Al llegar (dist ≤ ~0.5): `returning = false`, `released = true`, `exiting = true` (reutiliza la salida de SPEC 02). En `resetPositions`, cancelar `returning` y limpiar `popups`/`frightenedTimer`. _Test: el fantasma revive en la pen y vuelve a salir._
7. **render.js — frightened, ojos y popups:** color `#2121de` si timer > 0 y no `returning`; si `returning`, solo ojos; dibujar `popups` (texto blanco, `ttl` decrecido en `update`). _Test visual completo de una partida._

## Acceptance criteria

- [ ] `src/index.html` carga sin errores en la consola.
- [ ] Los 4 power pellets aparecen como estrellas doradas rotando y parpadeando en las esquinas al iniciar.
- [ ] Comer un pellet suma exactamente 50 puntos y vuelve azul a los fantasmas liberados.
- [ ] Durante los 6 s los fantasmas huyen de Pac-Man a velocidad visiblemente menor.
- [ ] Comer fantasmas consecutivos suma 200/400/800/1600; un segundo pellet reinicia el combo.
- [ ] El fantasma comido se ve solo como ojos, entra a la pen, revive y sale.
- [ ] A los 6 s los fantasmas recuperan color y comportamiento normal.
- [ ] Perder una vida durante frightened cancela el modo y resetea posiciones.
- [ ] Ganar sigue siendo comer todos los dots (los pellets no cuentan en `dotsRemaining`).
- [ ] El túnel de la fila 14 y la puerta de la pen siguen funcionando como antes.

## Decisions

- **Yes:** posiciones del original `(1,3), (26,3), (1,23), (26,23)`. Ya hay dots ahí: se reemplazan sin alterar geometría ni simetría.
- **Yes:** frightened completo (huida + comestible) y no solo puntos. Sin esto el pellet es un dot caro.
- **Yes:** fantasma comido vuelve como ojos y revive. Conserva la dificultad; desaparecerlo trivializa la partida.
- **Yes:** duración fija 6 s (360 frames). Juego de un solo nivel; el escalado va en otro spec.
- **Yes:** puntaje original (pellet 50, combo 200/400/800/1600).
- **Yes:** velocidad frightened 0.075 (75%). Da chance real de cazar; a 0.1 casi no se atrapan.
- **Yes:** segundo pellet reinicia timer y combo. Comportamiento original.
- **Yes:** ojos a 0.2 celdas/frame que entran por la puerta. Regreso rápido, reutiliza `exiting` de SPEC 02.
- **Yes:** estrella de 5 puntas dorada (`#ffd700`) en vez del círculo clásico. Pedido explícito del usuario; la dorada se distingue de los dots melón y refuerza que es un ítem especial.
- **Yes:** popup flotante de puntaje (~60 frames). Feedback claro en el tablero además del HUD.
- **No:** parpadeo de fin de frightened. Postergado; no bloquea nada.
- **No:** pellets cuentan para ganar. `dotsRemaining` mide solo dots; cambiarlo alteraría el balance de partida.

## Risks

| Riesgo                                                 | Mitigación                                                                                                                                            |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ojos se traban buscando la pen a través de paredes     | Greedy por Manhattan con reversa permitida cuando no hay opciones (misma lógica que `decideGhost`); el trayecto fila 11→puerta es siempre transitable |
| Colisión fantasma-ojos confundida como muerte          | El chequeo de colisión ignora fantasmas con `returning === true`                                                                                      |
| `comboIndex` crece sin límite si se comen >4 fantasmas | Clamp en 3 (1600 es el máximo)                                                                                                                        |
| Timer decrementa también en `start`/`won`              | Decremento condicionado a `state === 'playing'`                                                                                                       |

## What is **not** in this spec

- Parpadeo de advertencia de fin de frightened.
- Escalado de duración por nivel o pellets.
- Sonidos, pausa, niveles múltiples, high scores.

Cada uno de esos, si llega, va en su propio spec.
