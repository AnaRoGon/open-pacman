// game.js
// Estado y reglas. Depende de globals de maze.js: MAZE, TUNNEL_ROW,
// PACMAN_START, GHOST_STARTS, PATROL_WAYPOINTS.

const DIRS = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};
const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };

const PACMAN_SPEED = 0.125; // 1/8 celda/frame -> alinea cada 8 frames
const GHOST_SPEED = 0.1;    // 1/10 celda/frame
const FRIGHTENED_SPEED = 0.075; // 75% de GHOST_SPEED
const EYES_SPEED = 0.2;         // regreso de ojos a la pen
const IDLE_SPEED = 0.02;    // rebote de espera en la pen (ciclo ~0.85 s)

// Crea una partida nueva. Copia MAZE (pristino) a game.grid para poder comer
// dots sin destruir el original, y reiniciar.
function createGame() {
  const grid = MAZE.map( ( row ) => row.slice() );
  // La celda de inicio de Pacman arranca sin dot.
  grid[ PACMAN_START.y ][ PACMAN_START.x ] = 0;

  let dots = 0;
  for ( const row of grid ) for ( const v of row ) if ( v === 2 ) dots++;

  return {
    state: 'start',
    score: 0,
    lives: 3,
    dotsRemaining: dots,
    grid,
    pacman: {
      x: PACMAN_START.x,
      y: PACMAN_START.y,
      dir: 'left',
      nextDir: null,
      speed: PACMAN_SPEED,
    },
    ghosts: GHOST_STARTS.map( ( g ) => ( {
      x: g.x,
      y: g.y,
      homeY: g.y,
      dir: 'up',
      speed: GHOST_SPEED,
      kind: g.kind,
      releaseDelay: g.releaseDelay,
      released: false,
      exiting: false,
      returning: false, // true = es ojos volviendo a la pen
      wpIndex: 0,
    } ) ),
    releaseClock: 0,
    frightenedTimer: 0, // frames restantes; >0 = frightened activo
    comboIndex: 0,      // 0..3 -> 200/400/800/1600
    popups: [],         // { x, y, text, ttl } — ttl arranca en 60
  };
}

function aligned( v ) {
  return Math.abs( v - Math.round( v ) ) < 1e-3;
}

// Snap defensivo: redondea cada eje al entero mas cercano cuando la
// distancia fraccional es <= tol. Recaptura la alineacion perdida por
// velocidades que no dividen 1 (p. ej. 0.075).
// tol debe ser < speed: con tol = speed un fantasma alineado que da un paso
// queda a exactamente speed del entero y el snap lo devuelve, congelandolo.
function snapToGrid( g, tol ) {
  if ( Math.abs( g.x - Math.round( g.x ) ) <= tol ) g.x = Math.round( g.x );
  if ( Math.abs( g.y - Math.round( g.y ) ) <= tol ) g.y = Math.round( g.y );
}

// Una celda es muro para el actor dado?
//   pacman: bloqueado por pared (1) y puerta (3)
//   ghost:  bloqueado solo por pared (1)
//   eyes:   igual que ghost — pasa la puerta (3) para entrar a la pen
function isWall( grid, x, y, actor ) {
  if ( y < 0 || y >= grid.length ) return true;
  if ( x < 0 || x >= grid[ 0 ].length ) return true;
  const v = grid[ y ][ x ];
  if ( v === 1 ) return true;
  if ( v === 3 && actor === 'pacman' ) return true;
  return false;
}

// Puede el actor avanzar desde (x,y) en la direccion dir?
function canMove( grid, x, y, dir, actor ) {
  const d = DIRS[ dir ];
  if ( !d ) return false;
  const tx = x + d.x;
  const ty = y + d.y;
  // Tunel: salir por un borde en la fila del tunel siempre es valido.
  if ( ty === TUNNEL_ROW && ( tx < 0 || tx >= grid[ 0 ].length ) ) return true;
  return !isWall( grid, tx, ty, actor );
}

function wrapTunnel( a, width ) {
  if ( Math.round( a.y ) === TUNNEL_ROW ) {
    if ( a.x < 0 ) a.x += width;
    else if ( a.x >= width ) a.x -= width;
  }
}

function movePacman( game ) {
  const p = game.pacman;
  const grid = game.grid;
  const width = grid[ 0 ].length;

  if ( aligned( p.x ) && aligned( p.y ) ) {
    p.x = Math.round( p.x );
    p.y = Math.round( p.y );

    // Aplicar giro pendiente si es posible.
    if ( p.nextDir && canMove( grid, p.x, p.y, p.nextDir, 'pacman' ) ) {
      p.dir = p.nextDir;
      p.nextDir = null;
    }
    // Comer dot.
    if ( grid[ p.y ][ p.x ] === 2 ) {
      grid[ p.y ][ p.x ] = 0;
      game.score += 10;
      game.dotsRemaining--;
    }
    // Comer power pellet: activa frightened y reinicia el combo.
    if ( grid[ p.y ][ p.x ] === 4 ) {
      grid[ p.y ][ p.x ] = 0;
      game.score += 50;
      game.frightenedTimer = 360; // 6 s a 60 fps
      game.comboIndex = 0;
    }
    // Si no puede seguir, se detiene en la celda.
    if ( !canMove( grid, p.x, p.y, p.dir, 'pacman' ) ) return;
  }

  const d = DIRS[ p.dir ];
  p.x += d.x * p.speed;
  p.y += d.y * p.speed;
  wrapTunnel( p, width );
}

function greedyDir( choices, g, target, minimize ) {
  let best = choices[ 0 ];
  let bestDist = minimize ? Infinity : -Infinity;
  for ( const dir of choices ) {
    const d = DIRS[ dir ];
    const nx = g.x + d.x;
    const ny = g.y + d.y;
    const dist = Math.abs( nx - target.x ) + Math.abs( ny - target.y );
    if ( minimize ? dist < bestDist : dist > bestDist ) {
      bestDist = dist;
      best = dir;
    }
  }
  return best;
}

function decideGhost( game, g ) {
  const grid = game.grid;
  const p = game.pacman;

  const options = Object.keys( DIRS ).filter(
    ( dir ) => dir !== OPPOSITE[ g.dir ] && canMove( grid, g.x, g.y, dir, 'ghost' )
  );
  // Sin salida (callejon): permitir el giro de 180.
  const choices = options.length ? options : [ '' + OPPOSITE[ g.dir ] ];

  // Frightened: huir de Pac-Man (maximizar distancia), como el shy cerca.
  if ( game.frightenedTimer > 0 && !g.returning ) {
    const target = { x: Math.round( p.x ), y: Math.round( p.y ) };
    g.dir = greedyDir( choices, g, target, false );
    return;
  }

  let target;
  switch ( g.kind ) {
    case 'chaser':
      target = { x: Math.round( p.x ), y: Math.round( p.y ) };
      g.dir = greedyDir( choices, g, target, true );
      break;
    case 'ambusher': {
      const pd = DIRS[ p.dir ];
      target = { x: Math.round( p.x ) + pd.x * 4, y: Math.round( p.y ) + pd.y * 4 };
      g.dir = greedyDir( choices, g, target, true );
      break;
    }
    case 'patrol': {
      target = PATROL_WAYPOINTS[ g.wpIndex ];
      if ( Math.abs( g.x - target.x ) + Math.abs( g.y - target.y ) <= 1 ) {
        g.wpIndex = ( g.wpIndex + 1 ) % PATROL_WAYPOINTS.length;
      }
      g.dir = greedyDir( choices, g, target, true );
      break;
    }
    case 'shy': {
      const px = Math.round( p.x );
      const py = Math.round( p.y );
      if ( Math.abs( g.x - px ) + Math.abs( g.y - py ) <= 8 ) {
        target = { x: px, y: py };
        g.dir = greedyDir( choices, g, target, false );
      } else {
        g.dir = choices[ Math.floor( Math.random() * choices.length ) ];
      }
      break;
    }
    default:
      g.dir = choices[ Math.floor( Math.random() * choices.length ) ];
  }
}

function moveGhost( game, g ) {
  const grid = game.grid;
  const width = grid[ 0 ].length;

  // Ojos volviendo a la pen: greedy hacia el centro (13.5, 14), entra por la
  // puerta (actor 'eyes' pasa el tile 3). Al llegar revive y sale de inmediato.
  if ( g.returning ) {
    if ( aligned( g.x ) && aligned( g.y ) ) {
      g.x = Math.round( g.x );
      g.y = Math.round( g.y );

      const target = { x: 13.5, y: 14 }; // centro de la pen
      const options = Object.keys( DIRS ).filter(
        ( dir ) => dir !== OPPOSITE[ g.dir ] && canMove( grid, g.x, g.y, dir, 'eyes' )
      );
      // Sin salida (callejon): permitir el giro de 180.
      const choices = options.length ? options : [ '' + OPPOSITE[ g.dir ] ];
      g.dir = greedyDir( choices, g, target, true );
      if ( !canMove( grid, g.x, g.y, g.dir, 'eyes' ) ) return;
    }

    const d = DIRS[ g.dir ];
    g.x += d.x * EYES_SPEED;
    g.y += d.y * EYES_SPEED;
    snapToGrid( g, EYES_SPEED / 2 ); // defensivo: recaptura alineacion si cambian velocidad/origen
    wrapTunnel( g, width );

    // Llego al centro de la pen: revive y reutiliza la salida de la pen.
    if ( Math.abs( g.x - 13.5 ) + Math.abs( g.y - 14 ) <= 0.5 ) {
      g.returning = false;
      g.released = true;
      g.exiting = true;
      g.dir = 'up';
    }
    return;
  }

  // Salida de la pen: sube desde cualquier y (fraccional inclusive) sin
  // depender de alineacion. El trayecto pen->fila 11 es siempre
  // transitable para fantasmas, por eso no se consulta canMove.
  if ( g.exiting ) {
    g.y -= g.speed;
    if ( g.y <= 11 ) {
      g.y = 11; // snap: retoma la IA alineado en la fila 11
      g.x = Math.round( g.x );
      g.exiting = false;
    }
    return;
  }

  if ( aligned( g.x ) && aligned( g.y ) ) {
    g.x = Math.round( g.x );
    g.y = Math.round( g.y );

    decideGhost( game, g );
    if ( !canMove( grid, g.x, g.y, g.dir, 'ghost' ) ) return;
  }

  // Frightened: velocidad reducida (no aplica a ojos volviendo).
  const frightened = game.frightenedTimer > 0 && !g.returning;
  const speed = frightened ? FRIGHTENED_SPEED : g.speed;

  const d = DIRS[ g.dir ];
  g.x += d.x * speed;
  g.y += d.y * speed;
  snapToGrid( g, speed / 2 ); // tol < speed: evita deshacer el paso recien dado
  wrapTunnel( g, width );
}

// Fantasma en espera dentro de la pen: rebote vertical de ±0.25 celdas
// alrededor de su fila de origen (homeY). Reutiliza g.dir para que el
// render oriente los ojos arriba/abajo.
function idleGhost( g ) {
  const d = DIRS[ g.dir ];
  g.y += d.y * IDLE_SPEED;

  const top = g.homeY - 0.25;
  const bottom = g.homeY + 0.25;
  if ( g.y <= top ) {
    g.y = top;
    g.dir = 'down';
  } else if ( g.y >= bottom ) {
    g.y = bottom;
    g.dir = 'up';
  }
}

function resetPositions( game ) {
  const p = game.pacman;
  p.x = PACMAN_START.x;
  p.y = PACMAN_START.y;
  p.dir = 'left';
  p.nextDir = null;
  game.releaseClock = 0;
  game.frightenedTimer = 0;
  game.popups = [];
  game.ghosts.forEach( ( g, i ) => {
    g.x = GHOST_STARTS[ i ].x;
    g.y = GHOST_STARTS[ i ].y;
    g.dir = 'up';
    g.released = false;
    g.exiting = false;
    g.returning = false;
    g.wpIndex = 0;
  } );
}

function collides( a, b ) {
  return Math.abs( a.x - b.x ) < 0.5 && Math.abs( a.y - b.y ) < 0.5;
}

function update( game ) {
  if ( game.state === 'playing' ) game.releaseClock++;
  if ( game.state === 'playing' && game.frightenedTimer > 0 ) game.frightenedTimer--;

  // Popups flotantes: ttl decrece y expira en 0.
  game.popups = game.popups.filter( ( pop ) => --pop.ttl > 0 );

  for ( const g of game.ghosts ) {
    if ( !g.released && game.releaseClock >= g.releaseDelay ) {
      g.released = true;
      g.exiting = true;
      g.dir = 'up';
    }
  }

  movePacman( game );
  game.ghosts.forEach( ( g ) => {
    if ( g.released ) moveGhost( game, g );
    else idleGhost( g );
  } );

  for ( const g of game.ghosts ) {
    if ( g.returning ) continue; // ojos volviendo: no colisionan
    if ( collides( game.pacman, g ) ) {
      if ( game.frightenedTimer > 0 ) {
        // Fantasma comido: vuelve como ojos, suma al combo y muestra popup.
        const points = 200 * Math.pow( 2, game.comboIndex );
        g.returning = true;
        // Snap a la celda: garantiza alineacion para los pasos de 0.2 de los ojos.
        g.x = Math.round( g.x );
        g.y = Math.round( g.y );
        game.score += points;
        game.comboIndex = Math.min( game.comboIndex + 1, 3 );
        game.popups.push( { x: g.x, y: g.y, text: '' + points, ttl: 60 } );
        continue;
      }
      game.lives--;
      if ( game.lives <= 0 ) {
        game.state = 'lost';
        return;
      }
      resetPositions( game );
      break;
    }
  }

  if ( game.dotsRemaining <= 0 ) game.state = 'won';
}

window.createGame = createGame;
window.update = update;
window.DIRS = DIRS;
