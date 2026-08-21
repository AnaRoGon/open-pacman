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
    background: "#2a1d38",
    wall: "#ffdeb8",
    door: "#ffc2df",
    dot: "#d6ecff",
    pellet: "#6fd6ff",
    pacman: "#ffffb8",
    chaser: "#ff8a95",
    ambusher: "#ff9fce",
    patrol: "#7cc4ff",
    shy: "#ffc98a",
    frightened: "#8db600",
    hud: "#ffffb8",
    popup: "#ffffb8",
  },
};
```

Estado: variable de tema actual (`'classic'` por defecto) + clase CSS `theme-pastel` en `<body>` para la página.

La paleta pastel se basa en "Dreamy Pastel Bliss" (colormagic.app): sundown `#ffb3ba`, frangipani `#ffdeb8`, portafino `#ffffb8`, french pass `#b8e0ff`, cotton candy `#ffc2df`, con fondo morado muy oscuro `#2a1d38` para contrastar con los elementos pastel. Paredes y dots con colores intercambiados (paredes `#ffdeb8`, dots `#d6ecff`) para que el cambio de modo sea más evidente. Fantasmas con versiones más saturadas de los tonos pastel (`#ff8a95`, `#ff9fce`, `#7cc4ff`, `#ffc98a`) para destacar sobre el fondo oscuro. Pellets (estrellas) en cian `#6fd6ff` y frightened en verde manzana `#8db600`.

## Implementation plan

1. Crear `src/js/theme.js` con `PALETTES`, `getTheme()` y `toggleTheme()` (alterna tema y clase del body). Cargarlo en `index.html` entre `game.js` y `render.js`.
2. Refactorizar `render.js` para leer todos los colores de `getTheme()` en vez de constantes/literales hex. Verificación: el juego se ve exactamente igual sin pulsar W.
3. Agregar reglas `.theme-pastel` en `style.css` (body, overlay, título, botón, win `#a8e6a3`, lose `#ff9e9e`).
4. Capturar `w`/`W` en el listener `keydown` de `main.js` y llamar `toggleTheme()`.

## Acceptance criteria

- [ ] La página carga sin errores de consola y con el aspecto clásico idéntico al actual.
- [ ] Pulsar W cambia a pastel en cualquier estado (inicio, jugando, ganado, perdido); pulsar W de nuevo vuelve a clásico.
- [ ] En pastel: fondo `#2a1d38`, paredes `#ffdeb8`, Pac-Man `#ffffb8`, pellets (estrellas) `#6fd6ff`, dots `#d6ecff`, fantasmas `#ff8a95`/`#ff9fce`/`#7cc4ff`/`#ffc98a`, frightened `#8db600`, GANASTE verde pastel y PERDISTE rojo pastel.
- [ ] Ningún cambio en movimiento, puntaje, vidas, colisiones ni estados del juego.
- [ ] Recargar la página siempre arranca en modo clásico.

## Decisions

- **Sí:** tecla W activa siempre (cualquier estado). Es un cambio visual reversible y sin riesgo.
- **Sí:** sin persistencia. El modo clásico como default en cada carga es el comportamiento menos sorpresivo.
- **Sí:** archivo nuevo `theme.js` con registro extensible por nombre. Permite sumar temas futuros sin refactor.
- **Sí:** paredes y dots con colores intercambiados respecto a la propuesta inicial (paredes frangipani `#ffdeb8`, dots tinte azul `#d6ecff`). Hace el cambio de modo más evidente y evita que el fantasma patrol (`#b8e0ff`) se camufle contra las paredes.
- **Sí:** frightened en verde manzana `#8db600`. Matiz no usado por otros elementos y visible sobre el fondo púrpura oscuro.
- **Sí:** página re-coloreada vía clase `body.theme-pastel` + reglas CSS, no inline styles.
- **No:** localStorage, selector visual en pantalla, indicador de tema activo. Fuera de alcance.

## What is **not** in this spec

- Persistencia del tema entre sesiones.
- Tercer tema o más.
- Cambios en la lógica o jugabilidad.
