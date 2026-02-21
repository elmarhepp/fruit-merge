'use strict';

// ─── Matter.js Module-Destructuring ─────────────────────────────────────────
const { Engine, Bodies, Body, World, Events } = Matter;

// ─── Konstanten ──────────────────────────────────────────────────────────────
const CANVAS_W  = 400;
const CANVAS_H  = 580;
const WALL_T    = 15;          // Wandstärke
const UI_H      = 90;          // Höhe des Score-Bereichs oben
const DROP_Y    = 55;          // Y-Position der Fall-Vorschau
const DANGER_Y  = UI_H + 10;  // Game-Over-Schwelle (100px)

const INNER_LEFT  = WALL_T;
const INNER_RIGHT = CANVAS_W - WALL_T;

// ─── Canvas Setup ────────────────────────────────────────────────────────────
const canvas = document.getElementById('game-canvas');
const ctx    = canvas.getContext('2d');
canvas.width  = CANVAS_W;
canvas.height = CANVAS_H;

// ─── Physik-Engine ───────────────────────────────────────────────────────────
const engine = Engine.create({ gravity: { y: 2.5 } });
const world  = engine.world;

// ─── Spielzustand ────────────────────────────────────────────────────────────
let score        = 0;
let currentIdx   = randomSmallFruit();
let nextIdx      = randomSmallFruit();
let dropX        = CANVAS_W / 2;
let canDrop      = true;
let dropCooldown = 0;
let gameOverFlag = false;
let mergeQueue   = [];   // [[bodyA, bodyB], ...]
let activeFruits = [];   // [{ body, fruitIdx, frame }]
let frameCount   = 0;

function randomSmallFruit() {
  // Nur die ersten 5 Früchte können zufällig fallen
  return Math.floor(Math.random() * 5);
}

// ─── Wände erstellen ─────────────────────────────────────────────────────────
function initWalls() {
  const opts = { isStatic: true, restitution: 0.2, friction: 0.5, label: 'wall' };
  World.add(world, [
    Bodies.rectangle(WALL_T / 2,             CANVAS_H / 2,          WALL_T,    CANVAS_H, opts), // links
    Bodies.rectangle(CANVAS_W - WALL_T / 2,  CANVAS_H / 2,          WALL_T,    CANVAS_H, opts), // rechts
    Bodies.rectangle(CANVAS_W / 2,           CANVAS_H - WALL_T / 2, CANVAS_W,  WALL_T,   opts), // unten
  ]);
}

// ─── Frucht-Körper erstellen ──────────────────────────────────────────────────
function createFruitBody(x, y, fruitIdx) {
  const { radius } = FRUITS[fruitIdx];
  const body = Bodies.circle(x, y, radius, {
    restitution: 0.3,
    friction:    0.5,
    frictionAir: 0.01,
    label:       'fruit',
  });
  body.fruitIdx  = fruitIdx;
  body.isMerging = false;
  World.add(world, body);
  activeFruits.push({ body, fruitIdx, frame: frameCount });
  return body;
}

// ─── Frucht fallen lassen ────────────────────────────────────────────────────
function dropFruit() {
  if (!canDrop || gameOverFlag) return;

  const r        = FRUITS[currentIdx].radius;
  const clampedX = Math.max(INNER_LEFT + r + 2, Math.min(INNER_RIGHT - r - 2, dropX));

  createFruitBody(clampedX, DROP_Y, currentIdx);

  currentIdx   = nextIdx;
  nextIdx      = randomSmallFruit();
  canDrop      = false;
  dropCooldown = 50; // ~0.8 Sekunden Wartezeit
}

// ─── Kollisionserkennung ─────────────────────────────────────────────────────
Events.on(engine, 'collisionStart', (event) => {
  for (const pair of event.pairs) {
    const { bodyA, bodyB } = pair;
    if (
      bodyA.label === 'fruit' && bodyB.label === 'fruit' &&
      bodyA.fruitIdx === bodyB.fruitIdx &&
      bodyA.fruitIdx < FRUITS.length - 1 &&
      !bodyA.isMerging && !bodyB.isMerging
    ) {
      bodyA.isMerging = true;
      bodyB.isMerging = true;
      mergeQueue.push([bodyA, bodyB]);
    }
  }
});

// ─── Verschmelzungen verarbeiten ─────────────────────────────────────────────
// Wird NACH Engine.update() aufgerufen, um Engine-Konflikte zu vermeiden
function processMerges() {
  if (mergeQueue.length === 0) return;

  const toRemove = new Set();

  for (const [bodyA, bodyB] of mergeQueue) {
    if (toRemove.has(bodyA) || toRemove.has(bodyB)) continue;
    toRemove.add(bodyA);
    toRemove.add(bodyB);

    const newIdx = bodyA.fruitIdx + 1;
    const mx     = (bodyA.position.x + bodyB.position.x) / 2;
    const my     = (bodyA.position.y + bodyB.position.y) / 2;

    World.remove(world, bodyA);
    World.remove(world, bodyB);
    activeFruits = activeFruits.filter(f => f.body !== bodyA && f.body !== bodyB);

    const newBody = createFruitBody(mx, my, newIdx);
    // Leichter Aufwärts-Impuls nach dem Verschmelzen
    Body.setVelocity(newBody, {
      x: (bodyA.velocity.x + bodyB.velocity.x) / 2,
      y: -2.5,
    });

    score += FRUITS[newIdx].score;
  }

  mergeQueue = [];
}

// ─── Game-Over-Prüfung ───────────────────────────────────────────────────────
function checkGameOver() {
  if (gameOverFlag) return;

  for (const { body, fruitIdx, frame } of activeFruits) {
    // Gnadenfrist: neu gefallene Früchte 90 Frames ignorieren
    if (frameCount - frame < 90) continue;

    const topY = body.position.y - FRUITS[fruitIdx].radius;
    if (topY < DANGER_Y) {
      gameOverFlag = true;
      document.getElementById('final-score').textContent = score;
      document.getElementById('game-over').style.display = 'flex';
      return;
    }
  }
}

// ─── Rendering ───────────────────────────────────────────────────────────────
function render() {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // ── Score-Bereich (oben) ──────────────────────────────────────────────────
  ctx.fillStyle = '#FF8F00';
  ctx.fillRect(0, 0, CANVAS_W, UI_H);

  // Score-Label
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px Arial';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('SCORE', 18, 12);

  // Score-Zahl
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 32px Arial';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(score, 18, 30);

  // Nächste-Frucht-Label
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px Arial';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText('NÄCHSTE', CANVAS_W - 18, 12);

  // Vorschau-Kreis für nächste Frucht
  const pFruit  = FRUITS[nextIdx];
  const pRadius = Math.min(pFruit.radius, 26);
  const pX      = CANVAS_W - 18 - pRadius;
  const pY      = UI_H - 14 - pRadius;

  ctx.fillStyle = pFruit.border;
  ctx.beginPath();
  ctx.arc(pX, pY, pRadius + 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pFruit.color;
  ctx.beginPath();
  ctx.arc(pX, pY, pRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `${Math.floor(pRadius * 1.3)}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pFruit.emoji, pX, pY);

  // ── Container-Hintergrund ─────────────────────────────────────────────────
  ctx.fillStyle = '#FFF8E1';
  ctx.fillRect(WALL_T, UI_H, CANVAS_W - 2 * WALL_T, CANVAS_H - UI_H - WALL_T);

  // ── Wände ─────────────────────────────────────────────────────────────────
  ctx.fillStyle = '#8D6E63';
  ctx.fillRect(0,              UI_H,             WALL_T, CANVAS_H - UI_H); // links
  ctx.fillRect(CANVAS_W - WALL_T, UI_H,          WALL_T, CANVAS_H - UI_H); // rechts
  ctx.fillRect(0,              CANVAS_H - WALL_T, CANVAS_W, WALL_T);       // unten

  // ── Game-Over-Linie (gestrichelt) ─────────────────────────────────────────
  ctx.strokeStyle = 'rgba(220, 50, 50, 0.45)';
  ctx.lineWidth   = 1.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(WALL_T,       DANGER_Y);
  ctx.lineTo(INNER_RIGHT,  DANGER_Y);
  ctx.stroke();
  ctx.setLineDash([]);

  // ── Fall-Vorschau ─────────────────────────────────────────────────────────
  if (canDrop && !gameOverFlag) {
    const fruit    = FRUITS[currentIdx];
    const r        = fruit.radius;
    const clampedX = Math.max(INNER_LEFT + r + 2, Math.min(INNER_RIGHT - r - 2, dropX));

    // Vertikale Hilfslinie
    ctx.strokeStyle = 'rgba(100,100,100,0.2)';
    ctx.lineWidth   = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(clampedX, DROP_Y + r);
    ctx.lineTo(clampedX, CANVAS_H - WALL_T);
    ctx.stroke();
    ctx.setLineDash([]);

    // Geist-Frucht (halbtransparent)
    ctx.globalAlpha = 0.55;

    ctx.fillStyle = fruit.border;
    ctx.beginPath();
    ctx.arc(clampedX, DROP_Y, r + 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = fruit.color;
    ctx.beginPath();
    ctx.arc(clampedX, DROP_Y, r, 0, Math.PI * 2);
    ctx.fill();

    const ghostSize = Math.max(14, Math.floor(r * 1.3));
    ctx.font = `${ghostSize}px Arial`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fruit.emoji, clampedX, DROP_Y);

    ctx.globalAlpha = 1.0;
  }

  // ── Früchte ───────────────────────────────────────────────────────────────
  for (const { body, fruitIdx } of activeFruits) {
    const fruit = FRUITS[fruitIdx];
    const { x, y } = body.position;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(body.angle);

    // Rand
    ctx.fillStyle = fruit.border;
    ctx.beginPath();
    ctx.arc(0, 0, fruit.radius + 2, 0, Math.PI * 2);
    ctx.fill();

    // Füllung
    ctx.fillStyle = fruit.color;
    ctx.beginPath();
    ctx.arc(0, 0, fruit.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Emoji immer aufrecht (keine Rotation)
    const emojiSize = Math.max(14, Math.floor(fruit.radius * 1.3));
    ctx.font = `${emojiSize}px Arial`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fruit.emoji, x, y);
  }

  // Kontext-Standardwerte zurücksetzen
  ctx.textBaseline = 'alphabetic';
}

// ─── Eingabe ─────────────────────────────────────────────────────────────────
canvas.addEventListener('mousemove', (e) => {
  const rect  = canvas.getBoundingClientRect();
  const scale = CANVAS_W / rect.width;
  dropX = (e.clientX - rect.left) * scale;
});

canvas.addEventListener('click', dropFruit);

canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const rect  = canvas.getBoundingClientRect();
  const scale = CANVAS_W / rect.width;
  dropX = (e.touches[0].clientX - rect.left) * scale;
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  dropFruit();
}, { passive: false });

// ─── Game Loop ───────────────────────────────────────────────────────────────
function gameLoop() {
  frameCount++;

  // Abklingzeit für nächsten Wurf
  if (!canDrop) {
    dropCooldown--;
    if (dropCooldown <= 0) canDrop = true;
  }

  Engine.update(engine, 1000 / 60);
  processMerges();
  checkGameOver();
  render();

  requestAnimationFrame(gameLoop);
}

// ─── Neustart ────────────────────────────────────────────────────────────────
function restartGame() {
  World.clear(world);
  initWalls();

  score        = 0;
  currentIdx   = randomSmallFruit();
  nextIdx      = randomSmallFruit();
  dropX        = CANVAS_W / 2;
  canDrop      = true;
  dropCooldown = 0;
  gameOverFlag = false;
  mergeQueue   = [];
  activeFruits = [];
  frameCount   = 0;

  document.getElementById('game-over').style.display = 'none';
}

document.getElementById('restart-btn').addEventListener('click', restartGame);

// ─── Start ───────────────────────────────────────────────────────────────────
initWalls();
gameLoop();
