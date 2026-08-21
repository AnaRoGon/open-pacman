// render.js
// Dibujo arcade sobre canvas. Usa game.grid (no MAZE) para reflejar dots comidos.
// Consume la global getTheme() (theme.js): todos los colores salen de la paleta activa.

const TILE = 20;

function cellCenter( x, y ) {
  return { cx: x * TILE + TILE / 2, cy: y * TILE + TILE / 2 };
}

// Paredes estilo arcade: lineas finas redondeadas que conectan los centros
// de celdas-pared adyacentes. Produce el trazado continuo del original.
function drawWalls( ctx, grid, theme ) {
  const H = grid.length;
  const W = grid[ 0 ].length;
  ctx.strokeStyle = theme.wall;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for ( let y = 0; y < H; y++ ) {
    for ( let x = 0; x < W; x++ ) {
      if ( grid[ y ][ x ] !== 1 ) continue;
      const { cx, cy } = cellCenter( x, y );
      // Conectar solo hacia derecha y abajo evita trazos duplicados.
      if ( x + 1 < W && grid[ y ][ x + 1 ] === 1 ) {
        ctx.moveTo( cx, cy );
        ctx.lineTo( cx + TILE, cy );
      }
      if ( y + 1 < H && grid[ y + 1 ][ x ] === 1 ) {
        ctx.moveTo( cx, cy );
        ctx.lineTo( cx, cy + TILE );
      }
      // Celda-pared aislada (sin vecino): punto corto para que se vea.
      const lone =
        ( x + 1 >= W || grid[ y ][ x + 1 ] !== 1 ) &&
        ( x - 1 < 0 || grid[ y ][ x - 1 ] !== 1 ) &&
        ( y + 1 >= H || grid[ y + 1 ][ x ] !== 1 ) &&
        ( y - 1 < 0 || grid[ y - 1 ][ x ] !== 1 );
      if ( lone ) {
        ctx.moveTo( cx - 3, cy );
        ctx.lineTo( cx + 3, cy );
      }
    }
  }
  ctx.stroke();
}

function drawDoor( ctx, grid, theme ) {
  const H = grid.length;
  const W = grid[ 0 ].length;
  ctx.strokeStyle = theme.door;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for ( let y = 0; y < H; y++ ) {
    for ( let x = 0; x < W; x++ ) {
      if ( grid[ y ][ x ] !== 3 ) continue;
      const px = x * TILE;
      const py = y * TILE + TILE / 2;
      ctx.moveTo( px, py );
      ctx.lineTo( px + TILE, py );
    }
  }
  ctx.stroke();
}

function drawDots( ctx, grid, theme ) {
  ctx.fillStyle = theme.dot;
  for ( let y = 0; y < grid.length; y++ ) {
    for ( let x = 0; x < grid[ 0 ].length; x++ ) {
      if ( grid[ y ][ x ] !== 2 ) continue;
      const { cx, cy } = cellCenter( x, y );
      ctx.beginPath();
      ctx.arc( cx, cy, 2.5, 0, Math.PI * 2 );
      ctx.fill();
    }
  }
}

// Estrella de 5 puntas: 10 vertices alternando radio exterior/interior.
function drawStar( ctx, cx, cy, outerR, innerR, rot ) {
  ctx.beginPath();
  for ( let i = 0; i < 10; i++ ) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + ( Math.PI / 5 ) * i - Math.PI / 2;
    const px = cx + r * Math.cos( a );
    const py = cy + r * Math.sin( a );
    if ( i === 0 ) ctx.moveTo( px, py );
    else ctx.lineTo( px, py );
  }
  ctx.closePath();
  ctx.fill();
}

// Power pellets (tile 4): estrella dorada rotando y parpadeante.
function drawPowerPellets( ctx, grid, frame, theme ) {
  ctx.fillStyle = theme.pellet;
  for ( let y = 0; y < grid.length; y++ ) {
    for ( let x = 0; x < grid[ 0 ].length; x++ ) {
      if ( grid[ y ][ x ] !== 4 ) continue;
      if ( frame % 30 >= 20 ) continue; // parpadeo: invisible los ultimos 10 de cada 30 frames
      const { cx, cy } = cellCenter( x, y );
      drawStar( ctx, cx, cy, 7, 3, frame * 0.05 );
    }
  }
}

function drawPacman( ctx, p, frame, theme ) {
  const { cx, cy } = cellCenter( p.x, p.y );
  let rot = 0;
  if ( p.dir === 'right' ) rot = 0;
  else if ( p.dir === 'down' ) rot = Math.PI / 2;
  else if ( p.dir === 'left' ) rot = Math.PI;
  else if ( p.dir === 'up' ) rot = -Math.PI / 2;

  // Boca animada: abre/cierra con el frame.
  const open = ( Math.sin( frame * 0.3 ) * 0.5 + 0.5 ) * 0.28 + 0.02;

  ctx.fillStyle = theme.pacman;
  ctx.beginPath();
  ctx.moveTo( cx, cy );
  ctx.arc( cx, cy, TILE / 2 - 1, rot + open * Math.PI, rot - open * Math.PI );
  ctx.closePath();
  ctx.fill();
}

function drawGhost( ctx, g, color, showBody = true ) {
  const { cx, cy } = cellCenter( g.x, g.y );
  const r = TILE / 2 - 1;
  const top = cy - r;
  const bottom = cy + r;
  const left = cx - r;
  const right = cx + r;

  if ( showBody ) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc( cx, cy - 1, r, Math.PI, 0, false ); // cabeza
    ctx.lineTo( right, bottom );
    // falda ondulada (3 picos)
    ctx.lineTo( right - r * 0.66, bottom - 4 );
    ctx.lineTo( cx, bottom );
    ctx.lineTo( left + r * 0.66, bottom - 4 );
    ctx.lineTo( left, bottom );
    ctx.closePath();
    ctx.fill();
  }

  // ojos mirando segun direccion
  const dir = DIRS[ g.dir ] || { x: 0, y: 0 };
  const ex = dir.x * 1.6;
  const ey = dir.y * 1.6;
  for ( const off of [ -3.5, 3.5 ] ) {
    ctx.fillStyle = GHOST_EYE_WHITE;
    ctx.beginPath();
    ctx.arc( cx + off, cy - 1, 3, 0, Math.PI * 2 );
    ctx.fill();
    ctx.fillStyle = GHOST_EYE_PUPIL;
    ctx.beginPath();
    ctx.arc( cx + off + ex, cy - 1 + ey, 1.5, 0, Math.PI * 2 );
    ctx.fill();
  }
}

function drawHUD( ctx, game, W, theme ) {
  ctx.fillStyle = theme.hud;
  ctx.font = '14px "Courier New", monospace';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText( 'SCORE ' + game.score, 8, 8 );
  ctx.textAlign = 'right';
  ctx.fillText( 'VIDAS ' + game.lives, W * TILE - 8, 8 );
}

// Offset vertical del laberinto: deja una franja superior para el HUD
// (28 px) sin superponerlo con la pared superior del maze.
const HUD_MARGIN = 28;

const GHOST_EYE_WHITE = '#fff';
const GHOST_EYE_PUPIL = '#0000bb';

// Popups flotantes de puntaje (texto con color de paleta, ttl decrece en update).
function drawPopups( ctx, popups, theme ) {
  ctx.fillStyle = theme.popup;
  ctx.font = 'bold 12px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for ( const pop of popups ) {
    const { cx, cy } = cellCenter( pop.x, pop.y );
    ctx.fillText( pop.text, cx, cy );
  }
}

function draw( ctx, game, frame ) {
  const grid = game.grid;
  const W = grid[ 0 ].length;
  const H = grid.length;
  const theme = getTheme();

  ctx.fillStyle = theme.background;
  ctx.fillRect( 0, 0, W * TILE, H * TILE + HUD_MARGIN );

  // El laberinto se dibuja desplazado hacia abajo para dejar sitio al HUD.
  ctx.save();
  ctx.translate( 0, HUD_MARGIN );

  drawWalls( ctx, grid, theme );
  drawDoor( ctx, grid, theme );
  drawDots( ctx, grid, theme );
  drawPowerPellets( ctx, grid, frame, theme );
  drawPacman( ctx, game.pacman, frame, theme );
  game.ghosts.forEach( ( g ) => {
    if ( g.returning ) {
      drawGhost( ctx, g, '', false ); // ojos sin cuerpo
    } else if ( game.frightenedTimer > 0 ) {
      drawGhost( ctx, g, theme.frightened ); // frightened
    } else {
      drawGhost( ctx, g, theme[ g.kind ] || theme.chaser );
    }
  } );
  drawPopups( ctx, game.popups, theme );
  ctx.restore();
  drawHUD( ctx, game, W, theme );
}

window.draw = draw;
