const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const GRAVITY = 0.5;
const TILE = 32;

// --- Level map: 0 empty, 1 ground, 2 brick, 3 question block, 4 flag ---
const level = [
"........................................................",
"........................................................",
"........................................................",
"........................................................",
".................223....................................",
"........................................................",
"........................................................",
"...........................................4.............",
"...........................................4.............",
"111111111.......111111.............1111....4444..111111.",
"111111111.......111111.............1111....4444..111111."
];

const levelWidth = level[0].length * TILE;
const levelHeight = level.length * TILE;

function tileAt(col, row) {
  if (row < 0 || row >= level.length || col < 0 || col >= level[0].length) return ".";
  return level[row][col];
}

// --- Player: Zip the Fox ---
const player = {
  x: 60, y: 200, w: 26, h: 28,
  vx: 0, vy: 0,
  onGround: false,
  facing: 1,
  lives: 3,
  invincible: 0
};

let gems = 0;
let timeLeft = 300;
let camX = 0;
let gameOver = false;
let win = false;
let frame = 0;

// --- Enemies ---
let enemies = [
  { x: 520, y: 288-24, w: 26, h: 24, vx: -1.2, alive: true, type: "slime" },
  { x: 570, y: 288-24, w: 26, h: 24, vx: -1.2, alive: true, type: "slime" }
];

// --- Gems (collectibles) ---
let gemList = [
  { x: 340, y: 288-100, w: 16, h: 16, taken: false },
  { x: 372, y: 288-100, w: 16, h: 16, taken: false },
  { x: 404, y: 288-100, w: 16, h: 16, taken: false }
];

// --- Input ---
const keys = {};
window.addEventListener("keydown", e => {
  keys[e.code] = true;
  if (["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code)) e.preventDefault();
});
window.addEventListener("keyup", e => keys[e.code] = false);

function solidTile(c) { return c === "1" || c === "2" || c === "3"; }

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function moveAndCollide(entity) {
  // horizontal
  entity.x += entity.vx;
  let col1 = Math.floor(entity.x / TILE);
  let col2 = Math.floor((entity.x + entity.w) / TILE);
  let row1 = Math.floor(entity.y / TILE);
  let row2 = Math.floor((entity.y + entity.h - 1) / TILE);
  for (let r = row1; r <= row2; r++) {
    if (entity.vx > 0 && solidTile(tileAt(col2, r))) {
      entity.x = col2 * TILE - entity.w;
      entity.vx = entity.bounce ? -entity.vx : 0;
    } else if (entity.vx < 0 && solidTile(tileAt(col1, r))) {
      entity.x = (col1 + 1) * TILE;
      entity.vx = entity.bounce ? -entity.vx : 0;
    }
  }

  // vertical
  entity.vy += GRAVITY;
  if (entity.vy > 12) entity.vy = 12;
  entity.y += entity.vy;
  entity.onGround = false;
  col1 = Math.floor(entity.x / TILE);
  col2 = Math.floor((entity.x + entity.w) / TILE);
  row1 = Math.floor(entity.y / TILE);
  row2 = Math.floor((entity.y + entity.h) / TILE);
  for (let c = col1; c <= col2; c++) {
    if (entity.vy > 0 && solidTile(tileAt(c, row2))) {
      entity.y = row2 * TILE - entity.h;
      entity.vy = 0;
      entity.onGround = true;
    } else if (entity.vy < 0 && solidTile(tileAt(c, row1))) {
      entity.y = (row1 + 1) * TILE;
      entity.vy = 0;
    }
  }
}

function update() {
  if (gameOver) return;
  frame++;
  if (frame % 60 === 0) {
    timeLeft--;
    if (timeLeft <= 0) endGame(false, "ពេលវេលាអស់ហើយ!");
  }

  // player input
  player.vx = 0;
  if (keys["ArrowLeft"]) { player.vx = -3; player.facing = -1; }
  if (keys["ArrowRight"]) { player.vx = 3; player.facing = 1; }
  if ((keys["Space"] || keys["ArrowUp"]) && player.onGround) {
    player.vy = -10.5;
    player.onGround = false;
  }

  moveAndCollide(player);
  if (player.invincible > 0) player.invincible--;

  if (player.y > H + 100) {
    loseLife();
  }

  // camera
  camX = player.x - W / 2 + player.w / 2;
  if (camX < 0) camX = 0;
  if (camX > levelWidth - W) camX = levelWidth - W;

  // enemies
  enemies.forEach(en => {
    if (!en.alive) return;
    en.bounce = true;
    moveAndCollide(en);
    if (rectsOverlap(player, en)) {
      if (player.vy > 0 && player.y + player.h - en.y < 14) {
        en.alive = false;
        player.vy = -7;
      } else if (player.invincible === 0) {
        loseLife();
      }
    }
  });

  // gems
  gemList.forEach(g => {
    if (!g.taken && rectsOverlap(player, g)) {
      g.taken = true;
      gems++;
      document.getElementById("gems").textContent = gems;
    }
  });

  // win condition: reach flag column
  const flagCol = level[7].indexOf("4");
  if (flagCol !== -1 && player.x > flagCol * TILE) {
    endGame(true, `ល្អណាស់! អ្នកប្រមូលបានផ្លុក ${gems} គ្រាប់`);
  }

  document.getElementById("time").textContent = timeLeft;
}

function loseLife() {
  player.lives--;
  document.getElementById("lives").textContent = "♥".repeat(Math.max(player.lives,0));
  if (player.lives <= 0) {
    endGame(false, "អ្នកបានចាញ់! សាកល្បងម្តងទៀត");
    return;
  }
  player.x = 60; player.y = 200; player.vx = 0; player.vy = 0;
  player.invincible = 90;
}

function endGame(didWin, msg) {
  gameOver = true;
  win = didWin;
  document.getElementById("overlay").classList.remove("hidden");
  document.getElementById("overlay-title").textContent = didWin ? "ឈ្នះហើយ!" : "ចប់ហ្គេម";
  document.getElementById("overlay-msg").textContent = msg;
}

function drawTile(ch, x, y) {
  if (ch === "1") {
    ctx.fillStyle = "#c05a2f";
    ctx.fillRect(x, y, TILE, TILE);
    ctx.strokeStyle = "#8a3e1f";
    ctx.strokeRect(x, y, TILE, TILE);
  } else if (ch === "2") {
    ctx.fillStyle = "#a8481f";
    ctx.fillRect(x, y, TILE, TILE);
    ctx.strokeStyle = "#732f14";
    ctx.strokeRect(x, y, TILE, TILE);
    ctx.strokeRect(x, y + TILE/2, TILE, 0);
  } else if (ch === "3") {
    ctx.fillStyle = "#ffb703";
    ctx.fillRect(x, y, TILE, TILE);
    ctx.strokeStyle = "#c9860a";
    ctx.strokeRect(x, y, TILE, TILE);
    ctx.fillStyle = "#7a4d00";
    ctx.font = "bold 18px monospace";
    ctx.fillText("?", x + 10, y + 22);
  } else if (ch === "4") {
    ctx.fillStyle = "#8d6e63";
    ctx.fillRect(x + TILE/2 - 3, y, 6, TILE);
    ctx.fillStyle = "#ef476f";
    ctx.beginPath();
    ctx.moveTo(x + TILE/2 + 3, y);
    ctx.lineTo(x + TILE/2 + 26, y + 8);
    ctx.lineTo(x + TILE/2 + 3, y + 16);
    ctx.fill();
  }
}

function drawFox(x, y, facing, blink) {
  ctx.save();
  ctx.translate(x + player.w/2, y);
  ctx.scale(facing, 1);
  ctx.translate(-player.w/2, 0);
  if (blink) ctx.globalAlpha = 0.5;
  // body
  ctx.fillStyle = "#f4801f";
  ctx.fillRect(2, 8, 22, 18);
  // head
  ctx.fillStyle = "#f4801f";
  ctx.fillRect(4, 0, 18, 12);
  // ear
  ctx.fillStyle = "#f4801f";
  ctx.beginPath();
  ctx.moveTo(4, 2); ctx.lineTo(2, -6); ctx.lineTo(10, 2); ctx.fill();
  // white muzzle
  ctx.fillStyle = "#fff3e0";
  ctx.fillRect(14, 4, 8, 7);
  // eye
  ctx.fillStyle = "#222";
  ctx.fillRect(16, 4, 2, 2);
  // legs
  ctx.fillStyle = "#c9601a";
  ctx.fillRect(4, 24, 6, 4);
  ctx.fillRect(16, 24, 6, 4);
  ctx.restore();
}

function drawEnemy(en) {
  ctx.fillStyle = "#8a5cf6";
  ctx.beginPath();
  ctx.ellipse(en.x + en.w/2, en.y + en.h/2, en.w/2, en.h/2, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.fillRect(en.x + 6, en.y + 6, 4, 4);
  ctx.fillRect(en.x + 16, en.y + 6, 4, 4);
}

function drawGem(g) {
  ctx.fillStyle = "#4cc9f0";
  ctx.beginPath();
  ctx.moveTo(g.x + g.w/2, g.y);
  ctx.lineTo(g.x + g.w, g.y + g.h/2);
  ctx.lineTo(g.x + g.w/2, g.y + g.h);
  ctx.lineTo(g.x, g.y + g.h/2);
  ctx.closePath();
  ctx.fill();
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(-camX, 0);

  // clouds
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  [[80,50],[420,40],[600,70]].forEach(([cx,cy]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI*2);
    ctx.arc(cx+18, cy+4, 20, 0, Math.PI*2);
    ctx.arc(cx+36, cy, 16, 0, Math.PI*2);
    ctx.fill();
  });

  // tiles
  for (let r = 0; r < level.length; r++) {
    for (let c = 0; c < level[r].length; c++) {
      const ch = level[r][c];
      if (ch !== ".") drawTile(ch, c*TILE, r*TILE);
    }
  }

  gemList.forEach(g => { if (!g.taken) drawGem(g); });
  enemies.forEach(en => { if (en.alive) drawEnemy(en); });

  const blink = player.invincible > 0 && frame % 10 < 5;
  drawFox(player.x, player.y, player.facing, blink);

  ctx.restore();
}

function loop() {
  update();
  draw();
  if (!gameOver) requestAnimationFrame(loop);
}

document.getElementById("restart-btn").addEventListener("click", () => {
  window.location.reload();
});

loop();