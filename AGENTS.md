# AGENTS.md

Guía compacta para sesiones de OpenCode en este repo.

## Proyecto

Clon de Pac-Man en JS/HTML/CSS vanilla (grid 28x31, 3 vidas, ganas comiendo todos los dots). Sin bundler, sin gestor de paquetes, sin runner de tests, sin linter. El entry point es `src/index.html`, se abre directo en el navegador.

## Verificación

No existe `npm run lint`, `typecheck` ni `test` — no los inventes. Para verificar un cambio, abrí `src/index.html` en el navegador y jugá una partida. Esa partida manual es la única comprobación que existe.

## Arquitectura: las globales en `window` son intencionales

Los cuatro scripts se cargan como `<script>` planos en `src/index.html` en orden estricto y se comunican vía globales en `window`:

1. `src/js/maze.js` — exporta `MAZE`, `TUNNEL_ROW`, `PACMAN_START`, `GHOST_STARTS`
2. `src/js/game.js` — consume las globales de maze; exporta `createGame`, `update`, `DIRS`
3. `src/js/render.js` — consume las globales de game; exporta `draw`
4. `src/js/main.js` — bucle de entrada; cablea teclado + overlay a `createGame`/`update`/`draw`

NO refactorices esto a módulos ES, IIFEs o un bundler sin una decisión explícita. El orden de carga es el contrato de dependencias — un script nuevo debe encajarse en `index.html` en la posición correcta respecto a lo que consume. El comentario superior de cada archivo indica exactamente qué globales espera y cuáles exporta.

## Códigos de tile (maze.js)

El laberinto se escribe como 31 strings legibles de 28 chars y se parsea a números:

- `#` → `1` pared
- `.` → `2` dot
- ` ` (espacio) → `0` transitable
- `-` → `3` puerta de la pen

La puerta (`3`) bloquea a Pac-Man pero NO a los fantasmas (ver `isWall` en `game.js`). Conservá esta asimetría al editar movimiento o datos del maze.

Geometría a mantener intacta:

- El maze es simétrico respecto al eje vertical entre las columnas 13 y 14.
- El wrap del túnel ocurre en la fila 14 (ambos bordes abiertos).
- Pac-Man arranca en `(13, 23)`; los fantasmas spawnean dentro de la pen en la fila 14.
- Tile = 20px; el canvas es 560x620 (28 cols x 31 filas + HUD).

## Idioma

El README, los comentarios del código y los strings de UI (p. ej. el overlay "GANASTE"/"PERDISTE") están en español. Mantenelo así para nuevo texto orientado al usuario y para comentarios.

## Workflow spec-driven

Este repo practica el método spec-driven. Hay dos skills instaladas (fijadas en `skills-lock.json`, con fuente bajo `.agents/skills/`):

- `/spec <feature>` — diseñador interactivo. Produce `specs/NN-slug.md` en estado `Draft`. Hace preguntas aclaratorias antes de escribir; no te saltees la fase de preguntas.
- `/spec-impl NN-slug` — implementa un spec aprobado. Exige que el estado del spec signifique "Approved" (p. ej. `Approved`, `Aprobado`). Crea y se cambia a la rama `spec-NN-slug` (configurable vía `specs/.spec-config.yml`; `AutoCreateBranch` por defecto `true`). Implementa el plan paso a paso, pausando para revisar diffs, y nunca commitea solo.

Leé los archivos de las skills bajo `.agents/skills/spec/` y `.agents/skills/spec-impl/` para el contrato completo antes de desviarte. Los specs nuevos van en `specs/`; la carpeta puede no existir todavía en un checkout fresco.
