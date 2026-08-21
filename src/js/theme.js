// theme.js
// Registro de paletas de color del juego. No consume globales.
// Exporta: PALETTES, getTheme, toggleTheme (via window).

const PALETTES = {
  classic: {
    background: '#000',
    wall: '#2121ff',
    door: '#ffb8ff',
    dot: '#ffb897',
    pellet: '#ffd700',
    pacman: '#ffff00',
    chaser: '#ff0000',
    ambusher: '#ffb8ff',
    patrol: '#00ffff',
    shy: '#ffb852',
    frightened: '#2121de',
    hud: '#fff',
    popup: '#fff',
  },
  pastel: {
    background: '#2a1d38',
    wall: '#ffdeb8',
    door: '#ffc2df',
    dot: '#d6ecff',
    pellet: '#6fd6ff',
    pacman: '#ffffb8',
    chaser: '#ff8a95',
    ambusher: '#ff9fce',
    patrol: '#7cc4ff',
    shy: '#ffc98a',
    frightened: '#8db600',
    hud: '#ffffb8',
    popup: '#ffffb8',
  },
};

const THEME_NAMES = Object.keys( PALETTES );
let currentTheme = 'classic';

function getTheme() {
  return PALETTES[ currentTheme ];
}

// Alterna entre temas registrados y refleja el tema en el body (clase CSS).
function toggleTheme() {
  const idx = THEME_NAMES.indexOf( currentTheme );
  currentTheme = THEME_NAMES[ ( idx + 1 ) % THEME_NAMES.length ];
  document.body.classList.toggle( 'theme-pastel', currentTheme === 'pastel' );
}

window.PALETTES = PALETTES;
window.getTheme = getTheme;
window.toggleTheme = toggleTheme;
