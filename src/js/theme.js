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
    background: '#a97db5',
    wall: '#d6ecff',
    door: '#ffc2df',
    dot: '#ffdeb8',
    pellet: '#ffffb8',
    pacman: '#ffffb8',
    chaser: '#ffb3ba',
    ambusher: '#ffc2df',
    patrol: '#b8e0ff',
    shy: '#ffdeb8',
    frightened: '#b5e8c9',
    hud: '#3a2b47',
    popup: '#3a2b47',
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
