// Ember Ledger — a card duel with the Keeper of the Ledger.
// Spend ember on Flame/Tide/Stone/Gale cards, read the Keeper's face-up hand
// and his declared intent, chain two cards of one suit for a combo bonus,
// and settle the ledger: his life to zero before yours.

import { byId, buildDeck, INTENTS } from './cards.js';
import { drawTable, drawCard, drawLife, drawEmber, drawButton, drawSuit, text, rr, W, H } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Number(params.get('seed') ?? 7) >>> 0;
function rng() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

const S = {
  screen: 'title', // title | table | win | loss
  round: 1, turn: 'you', busy: false,
  you: { life: 26, max: 26, shield: 0 },
  keeper: { life: 30, max: 30, shield: 0 },
  ember: 3, maxEmber: 3,
  deck: [], hand: [], discard: [], played: [],
  keeperHand: [], intent: INTENTS[0],
  suitsThisTurn: {}, selected: 0, hover: -1,
  log: [], floats: [], particles: [], shake: 0, flash: 0,
  score: 0, cardsPlayed: 0, combos: 0, startedAt: 0,
};

function logLine(s) { S.log.push(s); if (S.log.length > 4) S.log.shift(); }
function floatText(s, x, y, color) { S.floats.push({ s, x, y, color, born: performance.now() }); }
function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, v = 60 + rng() * 190;
    S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, color, born: performance.now(), life: 620 + rng() * 380 });
  }
}

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (!S.deck.length) { S.deck = S.discard.splice(0); for (let j = S.deck.length - 1; j > 0; j--) { const k = Math.floor(rng() * (j + 1)); [S.deck[j], S.deck[k]] = [S.deck[k], S.deck[j]]; } }
    if (S.deck.length && S.hand.length < 7) S.hand.push(S.deck.pop());
  }
}

function newGame() {
  S.screen = 'table'; S.round = 1; S.turn = 'you'; S.busy = false;
  S.you = { life: 26, max: 26, shield: 0 };
  S.keeper = { life: 30, max: 30, shield: 0 };
  S.deck = buildDeck(rng); S.hand = []; S.discard = []; S.played = [];
  S.maxEmber = 3; S.ember = 3; S.suitsThisTurn = {}; S.selected = 0;
  S.log = []; S.floats = []; S.particles = []; S.score = 0; S.cardsPlayed = 0; S.combos = 0;
  S.startedAt = performance.now();
  drawCards(5);
  dealKeeper();
  logLine('The Keeper opens the ledger. His intent is face-up — answer it.');
  sfx.deal();
}

function dealKeeper() {
  const ids = Object.keys(byId);
  S.keeperHand = Array.from({ length: 4 }, () => ids[Math.floor(rng() * ids.length)]);
  const pool = INTENTS.slice(0, Math.min(INTENTS.length, 2 + S.round));
  S.intent = pool[Math.floor(rng() * pool.length)];
}

function damage(target, amount, x, y) {
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const through = amount - blocked;
  target.life -= through;
  if (blocked) floatText(`-${blocked} shield`, x, y - 34, '#9fd8e8');
  if (through) { floatText(`-${through} LIFE`, x, y, '#ff7a5c'); burst(x, y, '#e4572e'); S.shake = 7; sfx.hit(); }
  return through;
}

function playCard(index) {
  if (S.screen !== 'table' || S.turn !== 'you' || S.busy) return;
  const id = S.hand[index];
  if (!id) return;
  const card = byId[id];
  if (card.cost > S.ember) { floatText('Not enough ember', W / 2, 452, '#ffd34d'); return; }
  S.hand.splice(index, 1);
  S.ember -= card.cost;
  S.played.push(id);
  S.cardsPlayed++;
  const chained = (S.suitsThisTurn[card.suit] ?? 0) >= 1;
  S.suitsThisTurn[card.suit] = (S.suitsThisTurn[card.suit] ?? 0) + 1;
  const bonus = chained ? 2 : 0;
  if (chained) { S.combos++; sfx.combo(); floatText(`COMBO +2 ${card.suit.toUpperCase()}`, W / 2, 300, '#ffd34d'); }
  sfx.play();
  const kx = 172, ky = 118, yx = 172, yy = 452;
  if (card.kind === 'hit') {
    const dealt = damage(S.keeper, card.value + bonus, kx, ky);
    S.score += dealt * 10 + (chained ? 25 : 0);
    logLine(`You play ${card.name}: ${card.value + bonus} to the Keeper.`);
  } else if (card.kind === 'guard') {
    S.you.shield += card.value + bonus; sfx.guard();
    floatText(`+${card.value + bonus} SHIELD`, yx, yy - 70, '#9fd8e8');
    logLine(`You play ${card.name}: shield ${S.you.shield}.`);
  } else if (card.kind === 'mend') {
    const healed = Math.min(S.you.max - S.you.life, card.value + bonus);
    S.you.life += healed; sfx.mend();
    floatText(`+${healed} LIFE`, yx, yy - 70, '#8fe3a8');
    logLine(`You play ${card.name}: heal ${healed}.`);
  } else if (card.kind === 'draw') {
    drawCards(card.value + (chained ? 1 : 0)); sfx.deal();
    logLine(`You play ${card.name}: draw ${card.value + (chained ? 1 : 0)}.`);
  } else if (card.kind === 'ember') {
    S.ember += card.value + bonus;
    floatText(`+${card.value + bonus} EMBER`, W / 2, 452, '#ffb84d');
    logLine(`You play ${card.name}: ember ${S.ember}.`);
  }
  if (card.heal) S.you.life = Math.min(S.you.max, S.you.life + card.heal);
  if (card.guard) S.you.shield += card.guard;
  if (card.ember) S.ember += card.ember;
  if (card.draw) drawCards(card.draw);
  S.selected = Math.min(S.selected, Math.max(0, S.hand.length - 1));
  checkEnd();
}

function endTurn() {
  if (S.screen !== 'table' || S.turn !== 'you' || S.busy) return;
  S.turn = 'keeper'; S.busy = true;
  logLine(`Keeper acts: ${S.intent.name}.`);
  sfx.toll();
  setTimeout(() => {
    const it = S.intent;
    if (it.kind === 'hit') damage(S.you, it.value, 194, 470);
    else if (it.kind === 'guard') { S.keeper.shield += it.value; floatText(`+${it.value} SHIELD`, 172, 60, '#9fd8e8'); sfx.guard(); }
    else if (it.kind === 'mend') { S.keeper.life = Math.min(S.keeper.max, S.keeper.life + it.value); floatText(`+${it.value} LIFE`, 172, 60, '#8fe3a8'); sfx.mend(); }
    if (it.heal) S.keeper.life = Math.min(S.keeper.max, S.keeper.life + it.heal);
    if (checkEnd()) return;
    S.discard.push(...S.played); S.played = [];
    S.round++;
    S.maxEmber = Math.min(6, 2 + S.round);
    S.ember = S.maxEmber;
    S.suitsThisTurn = {};
    drawCards(2);
    dealKeeper();
    S.turn = 'you'; S.busy = false; S.selected = 0;
    logLine(`Round ${S.round}. Ember ${S.ember}. Intent: ${S.intent.text}.`);
    sfx.deal();
  }, shot ? 0 : 850);
}

function checkEnd() {
  if (S.keeper.life <= 0) {
    S.screen = 'win';
    S.score += 500 + S.you.life * 20 + Math.max(0, 12 - S.round) * 40;
    sfx.win(); burst(W / 2, 300, '#ffd34d', 60); burst(W / 2 - 220, 380, '#e4572e', 34); burst(W / 2 + 220, 380, '#4c956c', 34);
    return true;
  }
  if (S.you.life <= 0) { S.screen = 'loss'; sfx.lose(); return true; }
  return false;
}

// ---------- layout ----------
const CARD_W = 146, CARD_H = 204;
function handPos(i, n) {
  const gap = Math.min(158, (760) / Math.max(1, n));
  const total = gap * (n - 1) + CARD_W;
  return { x: W / 2 - total / 2 + i * gap, y: 452 };
}
const END_BTN = { x: 1024, y: 560, w: 196, h: 62 };
const START_BTN = { x: W / 2 - 150, y: 520, w: 300, h: 68 };

function drawKeeperHand() {
  text(ctx, "KEEPER'S HAND — FACE-UP", W / 2, 66, 18, '#f3e2b8');
  S.keeperHand.forEach((id, i) => {
    const x = W / 2 - 2 * 104 + i * 104 - 44;
    drawCard(ctx, id, x, 82, 88, 126, { angle: (i - 1.5) * 0.045 });
  });
}

function drawIntent() {
  const x = 836, y = 82, w = 250, h = 126;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(20,10,6,0.78)'; ctx.fill();
  ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '⚠ KEEPER INTENT', x + w / 2, y + 24, 18, '#ffb84d');
  text(ctx, S.intent.name, x + w / 2, y + 56, 25, '#ffffff');
  text(ctx, S.intent.text, x + w / 2, y + 90, 19, '#f3e2b8');
}

function drawPlayed() {
  if (!S.played.length) {
    text(ctx, '— the table is clear —', W / 2, 330, 19, 'rgba(243,226,184,0.55)', 'center', 'normal');
    return;
  }
  text(ctx, 'PLAYED THIS TURN', W / 2, 246, 16, 'rgba(243,226,184,0.8)');
  S.played.slice(-5).forEach((id, i, arr) => {
    drawCard(ctx, id, W / 2 - arr.length * 52 + i * 104 - 44, 262, 88, 126, { angle: (i - (arr.length - 1) / 2) * 0.06 });
  });
}

function drawTableScreen(t) {
  drawKeeperHand();
  drawIntent();
  drawLife(ctx, 'THE KEEPER', S.keeper.life, S.keeper.max, S.keeper.shield, 172, 118, '#e4572e');
  drawLife(ctx, 'YOU', S.you.life, S.you.max, S.you.shield, 172, 452, '#4c956c');
  text(ctx, `ROUND ${S.round}`, 172, 300, 26, '#f3e2b8');
  text(ctx, `SCORE ${S.score}`, 172, 336, 20, '#ffd34d');
  text(ctx, `DECK ${S.deck.length} · DISCARD ${S.discard.length}`, 172, 368, 16, '#d8c49a');
  drawPlayed();
  // log
  rr(ctx, 836, 252, 384, 132, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.fill();
  ctx.strokeStyle = 'rgba(201,164,92,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, 'LEDGER', 856, 274, 16, '#ffd34d', 'left');
  S.log.forEach((line, i) => text(ctx, line, 856, 302 + i * 22, 15.5, '#f3e2b8', 'left', 'normal'));
  // combo hint
  const suits = Object.entries(S.suitsThisTurn).filter(([, n]) => n >= 1).map(([s]) => s.toUpperCase());
  if (suits.length) text(ctx, `Chain another ${suits.join(' / ')} card for COMBO +2`, W / 2, 428, 19, '#ffd34d');
  else text(ctx, 'Play cards, then END TURN. Two of one suit = COMBO +2.', W / 2, 428, 18, 'rgba(243,226,184,0.85)');
  S.hand.forEach((id, i) => {
    const { x, y } = handPos(i, S.hand.length);
    const card = byId[id];
    drawCard(ctx, id, x, y, CARD_W, CARD_H, {
      lift: S.hover === i ? 26 : S.selected === i ? 14 : 0,
      selected: S.selected === i,
      dim: card.cost > S.ember,
    });
    text(ctx, String(i + 1), x + CARD_W / 2, y + CARD_H + 16 - (S.hover === i ? 26 : 0), 17, '#ffd34d');
  });
  drawEmber(ctx, S.ember, S.maxEmber, 1086, 452);
  drawButton(ctx, S.turn === 'you' ? 'END TURN ▸' : 'KEEPER…', END_BTN.x, END_BTN.y, END_BTN.w, END_BTN.h, S.turn === 'you');
  text(ctx, 'E end turn · R new duel · M mute', 1122, 650, 14, 'rgba(243,226,184,0.75)');
}

function drawTitle(t) {
  // a fan of the four suits behind the title
  ['flame', 'tide', 'stone', 'gale'].forEach((suit, i) => {
    const sample = { flame: 'pyre', tide: 'flood', stone: 'wall', gale: 'cyclone' }[suit];
    drawCard(ctx, sample, W / 2 - 330 + i * 172, 300 + Math.sin(t / 600 + i) * 6, 150, 215, { angle: (i - 1.5) * 0.09 });
  });
  text(ctx, 'EMBER LEDGER', W / 2, 138, 88, '#ffd34d');
  text(ctx, 'a card duel with the Keeper of the Ledger', W / 2, 196, 27, '#f3e2b8', 'center', 'normal');
  text(ctx, 'His hand is face-up. His intent is declared. Your ember is short.', W / 2, 240, 21, '#d8c49a', 'center', 'normal');
  text(ctx, 'Chain two cards of one suit for COMBO +2 — settle his 30 life before he settles your 26.', W / 2, 540, 20, '#f3e2b8', 'center', 'normal');
  drawButton(ctx, '▶  OPEN THE LEDGER', START_BTN.x, 564, START_BTN.w, 62, true);
  text(ctx, 'Mouse: click cards · Keyboard: 1–7 play, ←/→ choose, Enter play, E end turn, R restart, M mute', W / 2, 662, 17, 'rgba(243,226,184,0.8)', 'center', 'normal');
}

function drawEnd(win) {
  drawTableScreen(0);
  ctx.fillStyle = win ? 'rgba(24,40,18,0.72)' : 'rgba(40,10,8,0.76)';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  if (win) { drawSuit(ctx, 'flame', cx, 168, 54, '#ffd34d'); }
  text(ctx, win ? 'LEDGER SETTLED — YOU WIN' : 'THE LEDGER CLOSES — YOU LOSE', cx, win ? 268 : 218, 58, win ? '#ffd34d' : '#ff7a5c');
  text(ctx, win ? `The Keeper bows over his own book. His 30 life, settled in ${S.round} rounds.` : `The Keeper writes your name in ash after ${S.round} rounds.`, cx, win ? 324 : 274, 24, '#f3e2b8', 'center', 'normal');
  text(ctx, `FINAL SCORE ${S.score}`, cx, win ? 382 : 332, 40, '#ffffff');
  text(ctx, `Cards played ${S.cardsPlayed} · Combos ${S.combos} · Your life ${Math.max(0, S.you.life)}/${S.you.max} · Keeper life ${Math.max(0, S.keeper.life)}/${S.keeper.max}`, cx, win ? 430 : 380, 21, '#d8c49a', 'center', 'normal');
  drawButton(ctx, '↻  DUEL AGAIN (R)', cx - 150, win ? 472 : 422, 300, 64, true);
}

function frame(now) {
  const t = shot ? 1200 : now;
  ctx.save();
  if (S.shake > 0 && !shot) { ctx.translate((rng() - 0.5) * S.shake, (rng() - 0.5) * S.shake); S.shake *= 0.82; if (S.shake < 0.4) S.shake = 0; }
  drawTable(ctx, t);
  if (S.screen === 'title') drawTitle(t);
  else if (S.screen === 'table') drawTableScreen(t);
  else drawEnd(S.screen === 'win');
  // particles + floats
  for (const p of S.particles) {
    const age = (shot ? 200 : now - p.born);
    if (age > p.life) continue;
    ctx.globalAlpha = 1 - age / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * age / 1000, p.y + p.vy * age / 1000 + age * age / 4200, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  S.particles = S.particles.filter((p) => shot || now - p.born < p.life);
  for (const f of S.floats) {
    const age = shot ? 260 : now - f.born;
    if (age > 1300) continue;
    ctx.globalAlpha = Math.max(0, 1 - age / 1300);
    text(ctx, f.s, f.x, f.y - age / 22, 27, f.color);
  }
  ctx.globalAlpha = 1;
  S.floats = S.floats.filter((f) => shot || now - f.born < 1300);
  ctx.restore();
  if (!shot) requestAnimationFrame(frame);
}

// ---------- input ----------
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
canvas.addEventListener('mousemove', (ev) => {
  const { x, y } = canvasPos(ev);
  S.hover = -1;
  S.hand.forEach((_, i) => { const p = handPos(i, S.hand.length); if (x >= p.x && x <= p.x + CARD_W && y >= p.y - 30 && y <= p.y + CARD_H) S.hover = i; });
});
canvas.addEventListener('click', (ev) => {
  const { x, y } = canvasPos(ev);
  if (S.screen === 'title') { newGame(); return; }
  if (S.screen === 'win' || S.screen === 'loss') { newGame(); return; }
  if (x >= END_BTN.x && x <= END_BTN.x + END_BTN.w && y >= END_BTN.y && y <= END_BTN.y + END_BTN.h) { endTurn(); return; }
  S.hand.forEach((_, i) => { const p = handPos(i, S.hand.length); if (x >= p.x && x <= p.x + CARD_W && y >= p.y - 30 && y <= p.y + CARD_H) playCard(i); });
});
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'm') { setMuted(!isMuted()); return; }
  if (k === 'r') { newGame(); return; }
  if (S.screen !== 'table') { if (k === 'enter' || k === ' ') newGame(); return; }
  if (k >= '1' && k <= '7') playCard(Number(k) - 1);
  else if (k === 'arrowleft') S.selected = Math.max(0, S.selected - 1);
  else if (k === 'arrowright') S.selected = Math.min(S.hand.length - 1, S.selected + 1);
  else if (k === 'enter' || k === ' ') playCard(S.selected);
  else if (k === 'e') endTurn();
});

// ---------- deterministic screenshot scenes (real states, driven) ----------
function shotScene(name) {
  newGame();
  if (name === 'title') { S.screen = 'title'; return; }
  // a rich mid-duel: round 4, both hands face-up, combo live, intent declared
  S.round = 4; S.maxEmber = 6; S.ember = 3;
  S.you = { life: 19, max: 26, shield: 5 };
  S.keeper = { life: 14, max: 30, shield: 4 };
  S.hand = ['pyre', 'brand', 'wall', 'tailwind', 'flood'];
  S.keeperHand = ['anvil', 'pool', 'gust', 'mist'];
  S.intent = INTENTS[2]; // Iron Reckoning 11
  S.played = ['cinder', 'spark'];
  S.suitsThisTurn = { flame: 2 };
  S.selected = 0; S.score = 340; S.cardsPlayed = 11; S.combos = 3;
  S.log = ['Round 4. Ember 6. Intent: Keeper deals 11.', 'You play Cinder Jab: 4 to the Keeper.', 'COMBO — Spark Tithe chains Flame for +2.', 'Shield 5 up. Pyre Verdict would settle 11.'];
  S.deck = S.deck.slice(0, 16);
  S.discard = ['gust', 'pool', 'oath', 'cinder', 'mist', 'brand', 'feather', 'wall', 'current'];
  floatText('COMBO +2 FLAME', W / 2, 404, '#ffd34d');
  burst(172, 118, '#e4572e', 18);
  if (name === 'win') {
    S.keeper.life = 0; S.keeper.shield = 0; S.you.life = 12; S.score = 1180; S.round = 7; S.cardsPlayed = 23; S.combos = 6;
    S.floats = []; S.particles = [];
    S.log = ['Round 7. Pyre Verdict chains Flame.', 'COMBO +2 — 13 to the Keeper.', 'Keeper life 0. The ledger settles.'];
    S.screen = 'win';
    burst(W / 2, 300, '#ffd34d', 40);
  }
  if (name === 'loss') {
    S.you.life = 0; S.you.shield = 0; S.keeper.life = 9; S.score = 460; S.round = 8; S.cardsPlayed = 25; S.combos = 4;
    S.floats = []; S.particles = [];
    S.log = ['Round 8. Iron Reckoning falls.', 'Shield spent. 11 through.', 'Your life 0. The ledger closes.'];
    S.screen = 'loss';
  }
}

if (shot) { shotScene(shot); frame(1200); }
else requestAnimationFrame(frame);
