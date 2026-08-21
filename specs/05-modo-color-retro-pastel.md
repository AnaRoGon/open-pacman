# SPEC 05 — Modo de color retro pastel con tecla W

> **Estado:** Approved
> **Depende on:** —
> **Fecha:** 2026-08-21
> **Objetivo:** Agregar un segundo modo de color "retro pastel" al juego, alternado con la tecla W, sin tocar la lógica del juego.

## Scope

**In:**

- Registro de paletas con dos temas: `classic` (idéntico al actual) y `pastel`.
- Tecla `w` (y `W`) alterna entre temas en cualquier estado del juego.
- Re-colorear canvas (fondo, paredes, puerta, dots, pellets, Pac-Man, 4 fantasmas, frightened, HUD, popups) y página (body, overlay, botón).
- Nuevo archivo `src/js/theme.js` + ajustes en `render.js`, `main.js`, `style.css` e `index.html`.

**Out of scope (for future specs):**

- Persistencia del modo elegido (siempre arranca en clásico).
- Más de 2 temas / selector visual en pantalla.
- Indicador en pantalla del tema activo.
- Cambios de cualquier tipo en la lógica del juego.

## Data model

```js
// src/js/theme.js
const PALETTES = {
  classic: {
    /* colores actuales exactos: bg '#000', wall '#2121ff', door '#ffb8ff',
               dot '#ffb897', pellet '#ffd700', pacman '#ffff00', chaser '#ff0000',
               ambusher '#ffb8ff', patrol '#00ffff', shy '#ffb852', frightened '#2121de',
               hud '#fff', popup '#fff' */
  },
  pastel: {
    background: "#a97db5",
    wall: "#d6ecff",
    door: "#ffc2df",
    dot: "#ffdeb8",
    pellet: "#ffffb8",
    pacman: "#ffffb8",
    chaser: "#ffb3ba",
    ambusher: "#ffc2df",
    patrol: "#b8e0ff",
    shy: "#ffdeb8",
    frightened: "#b5e8c9",
    hud: "#3a2b47",
    popup: "#3a2b47",
  },
};
```

Estado: variable de tema actual (`'classic'` por defecto) + clase CSS `theme-pastel` en `<body>` para la página.

La paleta pastel se basa en "Dreamy Pastel Bliss" (colormagic.app): sundown `#ffb3ba`, frangipani `#ffdeb8`, portafino `#ffffb8`, french pass `#b8e0ff`, cotton candy `#ffc2df`, con fondo `#a97db5` elegido por el usuario.

## Implementation plan

1. Crear `src/js/theme.js` con `PALETTES`, `getTheme()` y `toggleTheme()` (alterna tema y clase del body). Cargarlo en `index.html` entre `game.js` y `render.js`.
2. Refactorizar `render.js` para leer todos los colores de `getTheme()` en vez de constantes/literales hex. Verificación: el juego se ve exactamente igual sin pulsar W.
3. Agregar reglas `.theme-pastel` en `style.css` (body, overlay, título, botón, win `#a8e6a3`, lose `#ff9e9e`).
4. Capturar `w`/`W` en el listener `keydown` de `main.js` y llamar `toggleTheme()`.

## Acceptance criteria

- [ ] La página carga sin errores de consola y con el aspecto clásico idéntico al actual.
- [ ] Pulsar W cambia a pastel en cualquier estado (inicio, jugando, ganado, perdido); pulsar W de nuevo vuelve a clásico.
- [ ] En pastel: fondo `#a97db5`, paredes `#d6ecff`, Pac-Man y pellets `#ffffb8`, dots `#ffdeb8`, fantasmas `#ffb3ba`/`#ffc2df`/`#b8e0ff`/`#ffdeb8`, frightened `#b5e8c9`, GANASTE verde pastel y PERDISTE rojo pastel.
- [ ] Ningún cambio en movimiento, puntaje, vidas, colisiones ni estados del juego.
- [ ] Recargar la página siempre arranca en modo clásico.

## Decisions

- **Sí:** tecla W activa siempre (cualquier estado). Es un cambio visual reversible y sin riesgo.
- **Sí:** sin persistencia. El modo clásico como default en cada carga es el comportamiento menos sorpresivo.
- **Sí:** archivo nuevo `theme.js` con registro extensible por nombre. Permite sumar temas futuros sin refactor.
- **Sí:** paredes pastel en tinte `#d6ecff` en lugar de french pass puro. Evita que el fantasma patrol (`#b8e0ff`) se camufle contra las paredes.
- **Sí:** frightened en menta `#b5e8c9`. Matiz no usado por otros elementos y visible sobre el fondo púrpura.
- **Sí:** página re-coloreada vía clase `body.theme-pastel` + reglas CSS, no inline styles.
- **No:** localStorage, selector visual en pantalla, indicador de tema activo. Fuera de alcance.

## What is **not** in this spec

- Persistencia del tema entre sesiones.
- Tercer tema o más.
- Cambios en la lógica o jugabilidad.
