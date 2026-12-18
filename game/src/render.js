// Painting the candlelit table: felt, wood rim, suit shapes, readable cards,
// life totals you can read across the room. Canvas 2D, no images.

import { SUITS, byId } from './cards.js';

export const W = 1280;
export const H = 720;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function drawTable(ctx, t) {
  const wood = ctx.createLinearGradient(0, 0, 0, H);
  wood.addColorStop(0, '#4a2c17');
  wood.addColorStop(0.5, '#5d3a1e');
  wood.addColorStop(1, '#3c2312');
  ctx.fillStyle = wood;
  ctx.fillRect(0, 0, W, H);
  // wood grain
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = 14 + i * 28 + Math.sin(i * 7.3) * 5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= W; x += 80) ctx.lineTo(x, y + Math.sin(x / 140 + i) * 4);
    ctx.stroke();
  }
  // felt
  const felt = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 760);
  felt.addColorStop(0, '#27624a');
  felt.addColorStop(0.65, '#1b4a37');
  felt.addColorStop(1, '#123527');
  rr(ctx, 46, 34, W - 92, H - 68, 54);
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, 62, 50, W - 124, H - 100, 44);
  ctx.strokeStyle = 'rgba(201,164,92,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // candle glows in the corners, breathing slowly
  for (const [cx, cy] of [[76, 76], [W - 76, 76], [76, H - 76], [W - 76, H - 76]]) {
    const flick = 1 + Math.sin(t / 310 + cx) * 0.06;
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 150 * flick);
    glow.addColorStop(0, 'rgba(255,190,90,0.5)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 150 * flick, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7e3b0';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 5, 11 * flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(cx - 7, cy + 10, 14, 26);
  }
}

// One suit, one shape: flame teardrop, tide wave, stone diamond, gale spiral.
export function drawSuit(ctx, suit, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (suit === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.75, -s * 0.25, s * 0.62, s * 0.55, 0, s * 0.85);
    ctx.bezierCurveTo(-s * 0.62, s * 0.55, -s * 0.75, -s * 0.25, 0, -s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,220,150,0.9)';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.38, s * 0.28, s * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (suit === 'tide') {
    ctx.lineWidth = s * 0.34;
    ctx.lineCap = 'round';
    for (const dy of [-s * 0.42, s * 0.18]) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.9, dy);
      ctx.bezierCurveTo(-s * 0.4, dy - s * 0.55, s * 0.1, dy + s * 0.55, s * 0.55, dy);
      ctx.bezierCurveTo(s * 0.78, dy - s * 0.3, s * 0.92, dy - s * 0.2, s * 0.95, dy - s * 0.45);
      ctx.stroke();
    }
  } else if (suit === 'stone') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.8, 0);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.8, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.lineWidth = s * 0.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.72, Math.PI * 0.15, Math.PI * 1.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * 0.12, s * 0.05, s * 0.38, Math.PI * 1.1, Math.PI * 2.6);
    ctx.stroke();
  }
  ctx.restore();
}

// A full readable card. opts: {lift, dim, selected, small}
export function drawCard(ctx, cardId, x, y, w, h, opts = {}) {
  const card = byId[cardId];
  const suit = SUITS[card.suit];
  const lift = opts.lift ?? 0;
  y -= lift;
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 14 + lift;
  ctx.shadowOffsetY = 6 + lift / 2;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = suit.paper;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = opts.selected ? '#ffd34d' : suit.deep;
  ctx.lineWidth = opts.selected ? 5 : 3;
  ctx.stroke();
  // suit band across the top
  ctx.save();
  rr(ctx, x, y, w, h, 14);
  ctx.clip();
  ctx.fillStyle = suit.color;
  ctx.fillRect(x, y, w, h * 0.2);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x, y + h * 0.2, w, 4);
  ctx.restore();
  // cost ember, top-left, impossible to miss
  ctx.beginPath();
  ctx.arc(x + w * 0.19, y + h * 0.1, w * 0.145, 0, Math.PI * 2);
  ctx.fillStyle = '#2b1a0e';
  ctx.fill();
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(ctx, String(card.cost), x + w * 0.19, y + h * 0.105, w * 0.2, '#ffd34d');
  text(ctx, suit.name, x + w * 0.6, y + h * 0.1, w * 0.13, '#ffffff');
  // huge value + suit shape in the middle
  text(ctx, String(card.value), x + w * 0.36, y + h * 0.47, w * 0.52, suit.deep);
  drawSuit(ctx, card.suit, x + w * 0.74, y + h * 0.47, w * 0.17, suit.color);
  // name and rules
  text(ctx, card.name, x + w / 2, y + h * 0.74, Math.min(w * 0.145, 21), '#2b1a0e');
  ctx.fillStyle = '#4a3826';
  ctx.font = `${Math.min(w * 0.105, 16)}px Georgia, serif`;
  ctx.textAlign = 'center';
  wrapText(ctx, card.text, x + w / 2, y + h * 0.845, w * 0.88, h * 0.085);
  if (opts.dim) {
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = 'rgba(20,14,8,0.55)';
    ctx.fill();
    text(ctx, 'NO EMBER', x + w / 2, y + h * 0.47, w * 0.16, '#ffd34d');
  }
  ctx.restore();
}

function wrapText(ctx, s, x, y, maxW, lineH) {
  const words = s.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineH;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, yy);
}

// Big life total with shield pips and a draining bar.
export function drawLife(ctx, label, life, maxLife, shield, x, y, color) {
  text(ctx, label, x, y - 34, 21, '#f3e2b8');
  ctx.beginPath();
  ctx.arc(x, y + 8, 40, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.stroke();
  text(ctx, String(Math.max(0, life)), x, y + 10, 46, '#ffffff');
  text(ctx, 'LIFE', x, y + 58, 15, '#d8c49a');
  // bar
  const bw = 170;
  rr(ctx, x - bw / 2, y + 72, bw, 13, 7);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fill();
  rr(ctx, x - bw / 2, y + 72, bw * Math.max(0, Math.min(1, life / maxLife)), 13, 7);
  ctx.fillStyle = color;
  ctx.fill();
  if (shield > 0) {
    text(ctx, `🛡 ${shield} SHIELD`, x, y + 104, 19, '#9fd8e8');
  }
}

export function drawEmber(ctx, ember, maxEmber, x, y) {
  text(ctx, 'EMBER', x, y - 26, 17, '#f3e2b8');
  for (let i = 0; i < maxEmber; i++) {
    const cx = x + (i - (maxEmber - 1) / 2) * 34;
    ctx.beginPath();
    ctx.arc(cx, y + 6, 14, 0, Math.PI * 2);
    ctx.fillStyle = i < ember ? '#ff9d2e' : 'rgba(0,0,0,0.45)';
    ctx.fill();
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (i < ember) drawSuit(ctx, 'flame', cx, y + 6, 8, '#7c2410');
  }
  text(ctx, `${ember} / ${maxEmber}`, x, y + 38, 18, '#ffd34d');
}

export function drawButton(ctx, label, x, y, w, h, hot) {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = hot ? '#e4572e' : '#7c3a16';
  ctx.fill();
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 24, '#fff6e0');
}

export { text, rr };
