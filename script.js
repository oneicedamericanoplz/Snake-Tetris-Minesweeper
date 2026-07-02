'use strict';
 
/* ============================================================
   NAVIGATION — switching between menu / snake / tetris / mines
   ============================================================ */
 
const panels = {
  menu: document.getElementById('panel-menu'),
  snake: document.getElementById('panel-snake'),
  tetris: document.getElementById('panel-tetris'),
  minesweeper: document.getElementById('panel-minesweeper'),
};
 
const navButtons = document.querySelectorAll('.cab-btn');
 
function showPanel(name) {
  Object.entries(panels).forEach(([key, el]) => {
    el.classList.toggle('active', key === name);
  });
  navButtons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.game === name);
  });
 
  // Pause whichever game is running when navigating away
  Snake.stopLoop();
  Tetris.stopLoop();
  Minesweeper.stopTimer();
 
  if (name === 'snake') Snake.onEnter();
  if (name === 'tetris') Tetris.onEnter();
  if (name === 'minesweeper') Minesweeper.onEnter();
}
 
navButtons.forEach(btn => {
  btn.addEventListener('click', () => showPanel(btn.dataset.game));
});
 
document.querySelectorAll('.cartridge').forEach(btn => {
  btn.addEventListener('click', () => showPanel(btn.dataset.game));
});
 
document.querySelectorAll('[data-back]').forEach(btn => {
  btn.addEventListener('click', () => showPanel('menu'));
});
 
/* ============================================================
   SNAKE
   ============================================================ */
 
const Snake = (() => {
  const canvas = document.getElementById('snakeCanvas');
  const ctx = canvas.getContext('2d');
  const cell = 20;
  const cols = canvas.width / cell;
  const rows = canvas.height / cell;
 
  const scoreEl = document.getElementById('snakeScore');
  const bestEl = document.getElementById('snakeBest');
  const overlay = document.getElementById('snakeOverlay');
  const overlayMsg = document.getElementById('snakeOverlayMsg');
  const startBtn = document.getElementById('snakeStartBtn');
  const pauseBtn = document.getElementById('snakePause');
 
  let snake, dir, nextDir, food, score, best = 0;
  let loopId = null;
  let speed = 130; // ms per tick
  let running = false;
  let paused = false;
 
  function reset() {
    snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    score = 0;
    speed = 130;
    scoreEl.textContent = score;
    placeFood();
    draw();
  }
 
  function placeFood() {
    let valid = false;
    while (!valid) {
      food = {
        x: Math.floor(Math.random() * cols),
        y: Math.floor(Math.random() * rows),
      };
      valid = !snake.some(s => s.x === food.x && s.y === food.y);
    }
  }
 
  function draw() {
    ctx.fillStyle = '#060812';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
 
    // grid dots
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        ctx.fillRect(x * cell, y * cell, 1, 1);
      }
    }
 
    // food
    ctx.fillStyle = '#ff3fa4';
    ctx.shadowColor = '#ff3fa4';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(food.x * cell + cell / 2, food.y * cell + cell / 2, cell / 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
 
    // snake
    snake.forEach((seg, i) => {
      ctx.fillStyle = i === 0 ? '#6dff8f' : '#33c26a';
      ctx.fillRect(seg.x * cell + 1, seg.y * cell + 1, cell - 2, cell - 2);
    });
  }
 
  function tick() {
    if (paused) return;
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
 
    // wall wrap
    if (head.x < 0) head.x = cols - 1;
    if (head.x >= cols) head.x = 0;
    if (head.y < 0) head.y = rows - 1;
    if (head.y >= rows) head.y = 0;
 
    // self collision
    if (snake.some(s => s.x === head.x && s.y === head.y)) {
      gameOver();
      return;
    }
 
    snake.unshift(head);
 
    if (head.x === food.x && head.y === food.y) {
      score += 10;
      scoreEl.textContent = score;
      placeFood();
      if (speed > 60) speed -= 2;
      restartLoop();
    } else {
      snake.pop();
    }
 
    draw();
  }
 
  function restartLoop() {
    stopLoop();
    loopId = setInterval(tick, speed);
  }
 
  function stopLoop() {
    if (loopId) { clearInterval(loopId); loopId = null; }
  }
 
  function gameOver() {
    stopLoop();
    running = false;
    if (score > best) { best = score; bestEl.textContent = best; }
    overlayMsg.textContent = `Game Over — Score ${score}`;
    startBtn.textContent = 'RETRY';
    overlay.classList.add('show');
  }
 
  function start() {
    reset();
    running = true;
    paused = false;
    overlay.classList.remove('show');
    pauseBtn.textContent = 'PAUSE';
    restartLoop();
  }
 
  function togglePause() {
    if (!running) return;
    paused = !paused;
    pauseBtn.textContent = paused ? 'RESUME' : 'PAUSE';
  }
 
  function setDir(x, y) {
    // prevent reversing directly into self
    if (dir.x === -x && dir.y === -y) return;
    nextDir = { x, y };
  }
 
  startBtn.addEventListener('click', start);
  pauseBtn.addEventListener('click', togglePause);
 
  document.querySelectorAll('#snakeTouch [data-dir]').forEach(btn => {
    btn.addEventListener('click', () => {
      const map = {
        up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0],
      };
      const [x, y] = map[btn.dataset.dir];
      setDir(x, y);
    });
  });
 
  function onKey(e) {
    if (panels.snake.classList.contains('active') === false) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'w'].includes(k)) setDir(0, -1);
    else if (['arrowdown', 's'].includes(k)) setDir(0, 1);
    else if (['arrowleft', 'a'].includes(k)) setDir(-1, 0);
    else if (['arrowright', 'd'].includes(k)) setDir(1, 0);
    else if (k === ' ') { e.preventDefault(); togglePause(); }
    else return;
    e.preventDefault();
  }
  document.addEventListener('keydown', onKey);
 
  function onEnter() {
    if (!running) {
      reset();
      overlayMsg.textContent = 'Press START to play';
      startBtn.textContent = 'START';
      overlay.classList.add('show');
    }
  }
 
  return { onEnter, stopLoop };
})();
 
/* ============================================================
   TETRIS
   ============================================================ */
 
const Tetris = (() => {
  const canvas = document.getElementById('tetrisCanvas');
  const ctx = canvas.getContext('2d');
  const nextCanvas = document.getElementById('tetrisNext');
  const nctx = nextCanvas.getContext('2d');
 
  const COLS = 10, ROWS = 20, CELL = canvas.width / COLS; // 30
 
  const scoreEl = document.getElementById('tetrisScore');
  const linesEl = document.getElementById('tetrisLines');
  const levelEl = document.getElementById('tetrisLevel');
  const overlay = document.getElementById('tetrisOverlay');
  const overlayMsg = document.getElementById('tetrisOverlayMsg');
  const startBtn = document.getElementById('tetrisStartBtn');
  const pauseBtn = document.getElementById('tetrisPause');
 
  const COLORS = {
    I: '#4cf5ff', O: '#ffc94c', T: '#b48bff', S: '#6dff8f',
    Z: '#ff5c5c', J: '#6dc8ff', L: '#ff9a3f',
  };
 
  const SHAPES = {
    I: [[0,1],[1,1],[2,1],[3,1]],
    O: [[1,0],[2,0],[1,1],[2,1]],
    T: [[1,0],[0,1],[1,1],[2,1]],
    S: [[1,0],[2,0],[0,1],[1,1]],
    Z: [[0,0],[1,0],[1,1],[2,1]],
    J: [[0,0],[0,1],[1,1],[2,1]],
    L: [[2,0],[0,1],[1,1],[2,1]],
  };
 
  let grid, current, next, score, lines, level, dropInterval, dropTimer;
  let running = false, paused = false, loopId = null, lastTime = 0, acc = 0;
 
  function emptyGrid() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  }
 
  function randPiece() {
    const keys = Object.keys(SHAPES);
    const type = keys[Math.floor(Math.random() * keys.length)];
    return {
      type,
      cells: SHAPES[type].map(([x, y]) => ({ x, y })),
      x: 3, y: -1,
      color: COLORS[type],
    };
  }
 
  function reset() {
    grid = emptyGrid();
    score = 0; lines = 0; level = 1;
    dropInterval = 800;
    scoreEl.textContent = score;
    linesEl.textContent = lines;
    levelEl.textContent = level;
    current = randPiece();
    next = randPiece();
    drawNext();
    draw();
  }
 
  function collides(piece, ox, oy, cells = piece.cells) {
    return cells.some(c => {
      const x = piece.x + c.x + ox;
      const y = piece.y + c.y + oy;
      if (x < 0 || x >= COLS || y >= ROWS) return true;
      if (y < 0) return false;
      if (grid[y][x]) return true;
      return false;
    });
  }
 
  function merge() {
    current.cells.forEach(c => {
      const x = current.x + c.x, y = current.y + c.y;
      if (y >= 0) grid[y][x] = current.color;
    });
  }
 
  function clearLines() {
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (grid[y].every(v => v)) {
        grid.splice(y, 1);
        grid.unshift(Array(COLS).fill(null));
        cleared++;
        y++;
      }
    }
    if (cleared > 0) {
      const points = [0, 100, 300, 500, 800][cleared] * level;
      score += points;
      lines += cleared;
      level = 1 + Math.floor(lines / 10);
      dropInterval = Math.max(120, 800 - (level - 1) * 70);
      scoreEl.textContent = score;
      linesEl.textContent = lines;
      levelEl.textContent = level;
    }
  }
 
  function spawnNext() {
    current = next;
    current.x = 3; current.y = -1;
    next = randPiece();
    drawNext();
    if (collides(current, 0, 0)) gameOver();
  }
 
  function rotate() {
    if (current.type === 'O') return;
    const pivot = current.cells[1] || current.cells[0];
    const rotated = current.cells.map(c => ({
      x: pivot.x - (c.y - pivot.y),
      y: pivot.y + (c.x - pivot.x),
    }));
    // wall-kick attempts
    for (const kick of [0, -1, 1, -2, 2]) {
      if (!collides(current, kick, 0, rotated)) {
        current.cells = rotated;
        current.x += kick;
        return;
      }
    }
  }
 
  function move(dx) {
    if (!collides(current, dx, 0)) current.x += dx;
  }
 
  function softDrop() {
    if (!collides(current, 0, 1)) {
      current.y += 1;
      score += 1;
      scoreEl.textContent = score;
    } else {
      lockPiece();
    }
  }
 
  function hardDrop() {
    let dist = 0;
    while (!collides(current, 0, dist + 1)) dist++;
    current.y += dist;
    score += dist * 2;
    scoreEl.textContent = score;
    lockPiece();
  }
 
  function lockPiece() {
    merge();
    clearLines();
    spawnNext();
    draw();
  }
 
  function draw() {
    ctx.fillStyle = '#060812';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
 
    // settled blocks
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (grid[y][x]) drawCell(ctx, x, y, grid[y][x]);
      }
    }
 
    // ghost piece
    let ghostY = 0;
    while (!collides(current, 0, ghostY + 1)) ghostY++;
    ctx.globalAlpha = 0.25;
    current.cells.forEach(c => {
      const y = current.y + c.y + ghostY;
      if (y >= 0) drawCell(ctx, current.x + c.x, y, current.color);
    });
    ctx.globalAlpha = 1;
 
    // active piece
    current.cells.forEach(c => {
      const y = current.y + c.y;
      if (y >= 0) drawCell(ctx, current.x + c.x, y, current.color);
    });
 
    // grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, canvas.height); ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(canvas.width, y * CELL); ctx.stroke();
    }
  }
 
  function drawCell(context, x, y, color) {
    context.fillStyle = color;
    context.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
    context.fillStyle = 'rgba(255,255,255,0.18)';
    context.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, 4);
  }
 
  function drawNext() {
    nctx.fillStyle = '#060812';
    nctx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    const size = 24;
    const xs = next.cells.map(c => c.x), ys = next.cells.map(c => c.y);
    const minX = Math.min(...xs), minY = Math.min(...ys);
    const offX = (nextCanvas.width - (Math.max(...xs) - minX + 1) * size) / 2;
    const offY = (nextCanvas.height - (Math.max(...ys) - minY + 1) * size) / 2;
    next.cells.forEach(c => {
      nctx.fillStyle = next.color;
      nctx.fillRect(offX + (c.x - minX) * size + 1, offY + (c.y - minY) * size + 1, size - 2, size - 2);
    });
  }
 
  function gameOver() {
    stopLoop();
    running = false;
    overlayMsg.textContent = `Game Over — Score ${score}`;
    startBtn.textContent = 'RETRY';
    overlay.classList.add('show');
  }
 
  function loop(time = 0) {
    if (!running || paused) return;
    const delta = time - lastTime;
    lastTime = time;
    acc += delta;
    if (acc > dropInterval) {
      acc = 0;
      if (!collides(current, 0, 1)) current.y += 1;
      else lockPiece();
    }
    draw();
    loopId = requestAnimationFrame(loop);
  }
 
  function stopLoop() {
    if (loopId) { cancelAnimationFrame(loopId); loopId = null; }
  }
 
  function start() {
    reset();
    running = true;
    paused = false;
    lastTime = 0; acc = 0;
    overlay.classList.remove('show');
    pauseBtn.textContent = 'PAUSE';
    stopLoop();
    loopId = requestAnimationFrame(loop);
  }
 
  function togglePause() {
    if (!running) return;
    paused = !paused;
    pauseBtn.textContent = paused ? 'RESUME' : 'PAUSE';
    if (!paused) { lastTime = performance.now(); loopId = requestAnimationFrame(loop); }
  }
 
  startBtn.addEventListener('click', start);
  pauseBtn.addEventListener('click', togglePause);
 
  document.querySelectorAll('#tetrisTouch [data-taction]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!running || paused) return;
      const a = btn.dataset.taction;
      if (a === 'left') move(-1);
      else if (a === 'right') move(1);
      else if (a === 'rotate') rotate();
      else if (a === 'down') softDrop();
      else if (a === 'drop') hardDrop();
      draw();
    });
  });
 
  function onKey(e) {
    if (!panels.tetris.classList.contains('active')) return;
    if (!running || paused) {
      if (e.key === ' ') e.preventDefault();
      return;
    }
    const k = e.key.toLowerCase();
    if (['arrowleft', 'a'].includes(k)) move(-1);
    else if (['arrowright', 'd'].includes(k)) move(1);
    else if (['arrowup', 'x', 'w'].includes(k)) rotate();
    else if (['arrowdown', 's'].includes(k)) softDrop();
    else if (k === ' ') { e.preventDefault(); hardDrop(); }
    else return;
    e.preventDefault();
    draw();
  }
  document.addEventListener('keydown', onKey);
 
  function onEnter() {
    if (!running) {
      reset();
      overlayMsg.textContent = 'Press START to play';
      startBtn.textContent = 'START';
      overlay.classList.add('show');
    }
  }
 
  return { onEnter, stopLoop };
})();
 
/* ============================================================
   MINESWEEPER
   ============================================================ */
 
const Minesweeper = (() => {
  const gridEl = document.getElementById('minesGrid');
  const minesCountEl = document.getElementById('minesCount');
  const timerEl = document.getElementById('minesTimer');
  const overlay = document.getElementById('minesOverlay');
  const overlayTitle = document.getElementById('minesOverlayTitle');
  const overlayMsg = document.getElementById('minesOverlayMsg');
  const startBtn = document.getElementById('minesStartBtn');
  const resetBtn = document.getElementById('minesReset');
  const diffButtons = document.querySelectorAll('.diff-btn');
 
  const DIFFICULTIES = {
    easy: { rows: 9, cols: 9, mines: 10 },
    medium: { rows: 12, cols: 12, mines: 24 },
    hard: { rows: 14, cols: 14, mines: 40 },
  };
 
  let diff = 'easy';
  let rows, cols, mineCount;
  let board = []; // {mine, revealed, flagged, count}
  let firstClick = true;
  let flagsUsed = 0;
  let timer = 0, timerId = null;
  let gameActive = false;
 
  function buildBoard() {
    const cfg = DIFFICULTIES[diff];
    rows = cfg.rows; cols = cfg.cols; mineCount = cfg.mines;
    board = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => ({ mine: false, revealed: false, flagged: false, count: 0 }))
    );
    flagsUsed = 0;
    minesCountEl.textContent = mineCount;
  }
 
  function placeMines(excludeR, excludeC) {
    let placed = 0;
    while (placed < mineCount) {
      const r = Math.floor(Math.random() * rows);
      const c = Math.floor(Math.random() * cols);
      const nearExclude = Math.abs(r - excludeR) <= 1 && Math.abs(c - excludeC) <= 1;
      if (board[r][c].mine || nearExclude) continue;
      board[r][c].mine = true;
      placed++;
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (board[r][c].mine) continue;
        let count = 0;
        forEachNeighbor(r, c, (nr, nc) => { if (board[nr][nc].mine) count++; });
        board[r][c].count = count;
      }
    }
  }
 
  function forEachNeighbor(r, c, fn) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) fn(nr, nc);
      }
    }
  }
 
  function render() {
    gridEl.innerHTML = '';
    gridEl.style.gridTemplateColumns = `repeat(${cols}, 28px)`;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cellData = board[r][c];
        const div = document.createElement('div');
        div.className = 'mine-cell';
        div.dataset.r = r;
        div.dataset.c = c;
        updateCellEl(div, cellData);
        gridEl.appendChild(div);
      }
    }
  }
 
  function updateCellEl(div, cellData) {
    div.className = 'mine-cell';
    if (cellData.revealed) {
      div.classList.add('revealed');
      if (cellData.mine) {
        div.classList.add('mine');
        div.textContent = '✹';
      } else if (cellData.count > 0) {
        div.classList.add('n' + cellData.count);
        div.textContent = cellData.count;
      } else {
        div.textContent = '';
      }
    } else {
      div.classList.add('hidden-cell');
      div.textContent = cellData.flagged ? '⚑' : '';
    }
  }
 
  function updateAllCells() {
    Array.from(gridEl.children).forEach(div => {
      const r = +div.dataset.r, c = +div.dataset.c;
      updateCellEl(div, board[r][c]);
    });
  }
 
  function reveal(r, c) {
    if (!gameActive) return;
    const cellData = board[r][c];
    if (cellData.revealed || cellData.flagged) return;
 
    if (firstClick) {
      placeMines(r, c);
      firstClick = false;
      startTimer();
    }
 
    if (cellData.mine) {
      cellData.revealed = true;
      loseGame(r, c);
      return;
    }
 
    floodReveal(r, c);
    updateAllCells();
    checkWin();
  }
 
  function floodReveal(r, c) {
    const stack = [[r, c]];
    while (stack.length) {
      const [cr, cc] = stack.pop();
      const cellData = board[cr][cc];
      if (cellData.revealed || cellData.flagged) continue;
      cellData.revealed = true;
      if (cellData.count === 0) {
        forEachNeighbor(cr, cc, (nr, nc) => {
          if (!board[nr][nc].revealed && !board[nr][nc].mine) stack.push([nr, nc]);
        });
      }
    }
  }
 
  function toggleFlag(r, c) {
    if (!gameActive) return;
    const cellData = board[r][c];
    if (cellData.revealed) return;
    cellData.flagged = !cellData.flagged;
    flagsUsed += cellData.flagged ? 1 : -1;
    minesCountEl.textContent = mineCount - flagsUsed;
    updateAllCells();
  }
 
  function loseGame(hitR, hitC) {
    gameActive = false;
    stopTimer();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (board[r][c].mine) board[r][c].revealed = true;
      }
    }
    updateAllCells();
    const hitDiv = gridEl.children[hitR * cols + hitC];
    if (hitDiv) hitDiv.classList.add('mine-hit');
    overlayTitle.textContent = 'BOOM';
    overlayMsg.textContent = 'You hit a mine — try again';
    startBtn.textContent = 'RETRY';
    overlay.classList.add('show');
  }
 
  function checkWin() {
    let revealedSafe = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (board[r][c].revealed && !board[r][c].mine) revealedSafe++;
      }
    }
    if (revealedSafe === rows * cols - mineCount) {
      gameActive = false;
      stopTimer();
      overlayTitle.textContent = 'CLEARED!';
      overlayMsg.textContent = `Board cleared in ${timer}s`;
      startBtn.textContent = 'PLAY AGAIN';
      overlay.classList.add('show');
    }
  }
 
  function startTimer() {
    stopTimer();
    timer = 0;
    timerEl.textContent = String(timer).padStart(3, '0');
    timerId = setInterval(() => {
      timer++;
      timerEl.textContent = String(Math.min(timer, 999)).padStart(3, '0');
    }, 1000);
  }
  function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = null; }
  }
 
  gridEl.addEventListener('click', e => {
    const div = e.target.closest('.mine-cell');
    if (!div) return;
    reveal(+div.dataset.r, +div.dataset.c);
  });
 
  gridEl.addEventListener('contextmenu', e => {
    e.preventDefault();
    const div = e.target.closest('.mine-cell');
    if (!div) return;
    toggleFlag(+div.dataset.r, +div.dataset.c);
  });
 
  // long-press flag for touch devices
  let pressTimer = null;
  gridEl.addEventListener('touchstart', e => {
    const div = e.target.closest('.mine-cell');
    if (!div) return;
    pressTimer = setTimeout(() => {
      toggleFlag(+div.dataset.r, +div.dataset.c);
      pressTimer = null;
    }, 450);
  }, { passive: true });
  gridEl.addEventListener('touchend', () => {
    if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; }
  });
 
  function newGame() {
    buildBoard();
    firstClick = true;
    gameActive = true;
    timer = 0;
    timerEl.textContent = '000';
    stopTimer();
    render();
    overlay.classList.remove('show');
  }
 
  startBtn.addEventListener('click', newGame);
  resetBtn.addEventListener('click', newGame);
 
  diffButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      diffButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      diff = btn.dataset.diff;
      newGame();
    });
  });
 
  function onEnter() {
    if (!gridEl.children.length) {
      buildBoard();
      render();
      overlayTitle.textContent = 'MINESWEEPER';
      overlayMsg.textContent = 'Left-click to reveal, right-click to flag';
      startBtn.textContent = 'START';
      overlay.classList.add('show');
      gameActive = false;
    }
  }
 
  return { onEnter, stopTimer };
})();
 
/* ============================================================
   INITIAL STATE
   ============================================================ */
 
showPanel('menu');