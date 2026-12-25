// The Winter Larder v1.0.0 — browser presentation.
// Canvas 2D cross-section burrow: sky strip, grass, earth strata,
// authored mole, seed-packet menu over the live burrow. The sim
// lives in physics.js (pure, deterministic); this file owns
// drawing, input, sound and the menu/HUD wiring.
import {
  VERSION, LEVELS, POUCH_CAP, createRun, applyAction, rankFor, cellAt,
} from './physics.js?v=1.0.0';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const ctx = canvas.getContext('2d');

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const TOTAL_BURROWS = 12;
const RULE_LABELS = [
  ['breath', 'Breath', 'VII'],
  ['loose', 'Loose soil', 'VIII'],
  ['frost', 'Frost front', 'IX'],
];

// ---------- settings + progress ----------
const settings = Object.assign(
  { shake: false, flash: false, volume: 70, muted: false },
  JSON.parse(localStorage.getItem('winter-larder-settings') || '{}'),
);
const progress = Object.assign(
  { unlocked: 1, stamps: {} },
  JSON.parse(localStorage.getItem('winter-larder-progress') || '{}'),
);
const params = new URLSearchParams(location.search);
const unlockAll = params.get('unlock') === '1';
function saveSettings() { localStorage.setItem('winter-larder-settings', JSON.stringify(settings)); }
function saveProgress() { localStorage.setItem('winter-larder-progress', JSON.stringify(progress)); }

// ---------- state ----------
let screen = 'menu'; // menu | play | settled | paused
let run = createRun(0);
let levelIndex = 0;
let molePx = null; // animated pixel position {x,y} in cell units
let facing = 1;
let digAnim = 0; // 0..1 lunge timer
let shake = 0;
let hoverCell = null;
const particles = [];
const floaters = []; // rising legibility text (+worm, stored, frost)
const leaves = Array.from({ length: 26 }, (_, i) => ({
  x: (i * 0.618) % 1, y: (i * 0.37) % 0.3, s: 0.5 + (i % 5) * 0.16,
  ph: i * 1.7, hue: ['#c97b3a', '#b04a2a', '#d9a441', '#8c5a2a'][i % 4],
}));

// Deterministic per-cell decoration hash (presentation only).
function hash(x, y, k) {
  let n = (x * 374761393 + y * 668265263 + k * 1442695041) | 0;
  n = (n ^ (n >> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

// ---------- audio ----------
let audioCtx = null;
let audioFailed = false;
function audio() {
  if (audioFailed) throw new Error('audio unavailable');
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (err) {
      audioFailed = true;
      throw err;
    }
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function tone(freq, dur, type = 'sine', gain = 0.16, slide = 0) {
  if (settings.muted || settings.volume <= 0) return;
  try {
    const ac = audio();
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ac.currentTime + dur);
    g.gain.setValueAtTime(gain * settings.volume / 100, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur);
  } catch { /* audio is garnish */ }
}
function noiseBurst(dur = 0.12, gain = 0.2, freq = 700) {
  if (settings.muted || settings.volume <= 0) return;
  try {
    const ac = audio();
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = ac.createGain(); g.gain.value = gain * settings.volume / 100;
    src.connect(f).connect(g).connect(ac.destination);
    src.start();
  } catch { /* garnish */ }
}
const sfx = {
  walk: () => noiseBurst(0.05, 0.05, 500),
  dig: () => { noiseBurst(0.16, 0.28, 900); tone(120, 0.14, 'triangle', 0.12, -50); },
  worm: () => { tone(660, 0.1, 'sine', 0.14); setTimeout(() => tone(880, 0.12, 'sine', 0.14), 70); },
  store: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.15), i * 80)),
  deny: () => tone(160, 0.16, 'square', 0.06, -40),
  win: () => [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.24, 'triangle', 0.16), i * 110)),
  lose: () => [330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.14), i * 160)),
  collapse: () => noiseBurst(0.3, 0.3, 420),
};

// ---------- layout ----------
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.floor(W * DPR);
  canvas.height = Math.floor(H * DPR);
}
window.addEventListener('resize', resize);
resize();

// Board rect: sky strip + grass above, burrow cross-section below.
function boardRect() {
  // M5: the burrow is the hero — side burrow-board on desktop,
  // board fills the rest; menu preview sits right of the packets.
  if (W <= 900 || H > W * 1.25) {
    const top = screen === 'menu' ? H * 0.52 : Math.max(210, H * 0.3);
    const availW = W * 0.94;
    const availH = H - top - 30;
    const cell = Math.min(availW / run.w, availH / run.h);
    const bw = cell * run.w, bh = cell * run.h;
    return { x: (W - bw) / 2, y: top + (availH - bh) / 2, cell, bw, bh };
  }
  const left = screen === 'menu' ? Math.min(712, W * 0.555) : 324;
  const top = Math.max(96, Math.min(140, H * 0.15)) + 14;
  const availW = W - left - 30;
  const availH = H - top - 46;
  const cell = Math.min(availW / run.w, availH / run.h);
  const bw = cell * run.w, bh = cell * run.h;
  return { x: left + (availW - bw) / 2, y: top + (availH - bh) / 2, cell, bw, bh };
}
const skyHeight = () => Math.max(84, Math.min(132, H * 0.15));

// ---------- drawing ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Season chill: light cools burrow by burrow toward first snow
// (0 at Burrow I, 1 at Burrow XII). Palette only — the sim
// never reads it.
const chill = () => Math.min(1, levelIndex / 11);
function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

function drawSky(t) {
  const ch = chill();
  const skyH = skyHeight();
  const g = ctx.createLinearGradient(0, 0, 0, skyH);
  g.addColorStop(0, mixHex('#a8c4d4', '#7e97b4', ch));
  g.addColorStop(0.6, mixHex('#d9dfc4', '#c3cbc0', ch));
  g.addColorStop(1, mixHex('#f0e2bc', '#e6e2d4', ch));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, skyH);
  // low autumn sun
  const sx = W * 0.84, sy = skyH * (0.52 + ch * 0.18); // sun sinks as winter nears
  const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, skyH * 0.85);
  sg.addColorStop(0, 'rgba(255,214,140,.95)');
  sg.addColorStop(0.25, 'rgba(244,190,110,.55)');
  sg.addColorStop(1, 'rgba(244,190,110,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, W, skyH);
  ctx.fillStyle = mixHex('#f7d488', '#e8ddc2', ch);
  ctx.beginPath(); ctx.arc(sx, sy, skyH * (0.17 - ch * 0.04), 0, Math.PI * 2); ctx.fill();
  // distant hedge line
  ctx.fillStyle = mixHex('#7d8f5e', '#5f705c', ch);
  ctx.beginPath();
  ctx.moveTo(0, skyH);
  for (let x = 0; x <= W; x += 26) {
    ctx.lineTo(x, skyH - 12 - hash(x, 3, 1) * 20);
  }
  ctx.lineTo(W, skyH);
  ctx.closePath(); ctx.fill();
  // bare trees
  for (const fx of [0.06, 0.3, 0.62, 0.95]) {
    const tx = W * fx, ty = skyH - 6, th = skyH * (0.55 + hash(fx * 100, 1, 2) * 0.3);
    ctx.strokeStyle = '#4a3826';
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + 4, ty - th); ctx.stroke();
    ctx.lineWidth = 3;
    for (let b = 0; b < 4; b++) {
      const by = ty - th * (0.45 + b * 0.16);
      const dir = b % 2 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(tx + 2, by);
      ctx.quadraticCurveTo(tx + dir * th * 0.24, by - th * 0.1, tx + dir * th * 0.36, by - th * 0.2);
      ctx.stroke();
    }
    // last russet leaves clinging — fewer every burrow
    for (let l = 0; l < Math.round(7 * (1 - ch)); l++) {
      ctx.fillStyle = ['#b04a2a', '#c97b3a', '#d9a441'][l % 3];
      const lx = tx + (hash(fx * 100, l, 3) - 0.5) * th * 0.7;
      const ly = ty - th * (0.55 + hash(fx * 100, l, 4) * 0.45);
      ctx.beginPath(); ctx.ellipse(lx, ly, 5, 3.4, l, 0, Math.PI * 2); ctx.fill();
    }
  }
  // grass band
  const gg = ctx.createLinearGradient(0, skyH - 14, 0, skyH + 16);
  gg.addColorStop(0, mixHex('#7d9a52', '#6d8560', ch));
  gg.addColorStop(1, mixHex('#54683a', '#46543e', ch));
  ctx.fillStyle = gg;
  ctx.fillRect(0, skyH - 12, W, 28);
  ctx.strokeStyle = 'rgba(84,104,58,.9)';
  ctx.lineWidth = 2;
  for (let x = 4; x < W; x += 13) {
    const bh = 7 + hash(x, 9, 5) * 9;
    ctx.beginPath();
    ctx.moveTo(x, skyH - 10);
    ctx.quadraticCurveTo(x + 2, skyH - 10 - bh * 0.7, x + 4 + hash(x, 9, 6) * 4, skyH - 10 - bh);
    ctx.stroke();
  }
  if (ch > 0.4) {
    // frost silvering the grass tips
    ctx.strokeStyle = `rgba(226,238,244,${(ch - 0.4) * 1.1})`;
    ctx.lineWidth = 1.6;
    for (let x = 6; x < W; x += 17) {
      const bh = 7 + hash(x, 9, 5) * 9;
      ctx.beginPath();
      ctx.moveTo(x + 3, skyH - 10 - bh * 0.55);
      ctx.lineTo(x + 4 + hash(x, 9, 6) * 4, skyH - 10 - bh);
      ctx.stroke();
    }
  }
  if (ch > 0.35) {
    // snow settling on the grass — winter shown, not told
    ctx.fillStyle = `rgba(238,245,248,${(ch - 0.35) * 1.15})`;
    ctx.beginPath();
    ctx.moveTo(0, skyH - 8);
    for (let x = 0; x <= W; x += 34) ctx.lineTo(x, skyH - 10 - hash(x, 21, 1) * 7 * ch);
    ctx.lineTo(W, skyH + 4); ctx.lineTo(0, skyH + 4);
    ctx.closePath(); ctx.fill();
  }
  // molehills
  for (const fx of [0.18, 0.48, 0.74]) {
    const mx = W * fx;
    ctx.fillStyle = '#6b4c2e';
    ctx.beginPath(); ctx.ellipse(mx, skyH + 4, 44, 15, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#7d5a38';
    ctx.beginPath(); ctx.ellipse(mx - 8, skyH, 26, 10, 0, Math.PI, 0); ctx.fill();
  }
  if (ch > 0.5 && !settings.flash) {
    // first snowflakes drifting over the late burrows
    ctx.fillStyle = `rgba(245,250,252,${0.35 + ch * 0.5})`;
    for (let i = 0; i < Math.round(46 * ch); i++) {
      const fx = ((hash(i, 31, 1) + t * 0.012 * (0.5 + hash(i, 32, 1))) % 1) * W;
      const fy = ((hash(i, 33, 1) + t * 0.045 * (0.6 + hash(i, 34, 1))) % 1) * H * 0.55;
      ctx.beginPath();
      ctx.arc(fx + Math.sin(t * 1.3 + i) * 9, fy, 1.6 + hash(i, 35, 1) * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // falling leaves — the fall thins as the season turns
  for (const leaf of leaves.slice(0, Math.round(leaves.length * (1 - ch * 0.8)))) {
    const lx = ((leaf.x + t * 0.008 * leaf.s) % 1) * W;
    const ly = ((leaf.y + t * 0.02 * leaf.s) % 0.34) * H;
    ctx.save();
    ctx.translate(lx + Math.sin(t * 1.4 + leaf.ph) * 14, ly);
    ctx.rotate(t * leaf.s + leaf.ph);
    ctx.fillStyle = leaf.hue;
    ctx.beginPath(); ctx.ellipse(0, 0, 6 * leaf.s, 3.6 * leaf.s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

const STRATA = ['#96754a', '#8a683e', '#7d5c34', '#70502c', '#634628', '#573d22', '#4c351e', '#42301c'];
function drawEarth(t) {
  const top = skyHeight() + 8;
  const g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, '#7a5a36');
  g.addColorStop(0.5, '#573d22');
  g.addColorStop(1, '#33241a');
  ctx.fillStyle = g;
  ctx.fillRect(0, top, W, H - top);
  // strata bands
  for (let i = 0; i < 7; i++) {
    const y = top + (H - top) * (i / 7) + Math.sin(i * 2.3) * 6;
    ctx.fillStyle = `rgba(0,0,0,${0.05 + i * 0.02})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y + Math.sin(x * 0.008 + i * 1.7) * 7);
    ctx.lineTo(W, H); ctx.lineTo(0, H);
    ctx.closePath(); ctx.fill();
  }
  // pebbles + root threads scattered in the earth
  for (let i = 0; i < 130; i++) {
    const px = hash(i, 1, 7) * W;
    const py = top + 14 + hash(i, 2, 7) * (H - top - 28);
    ctx.fillStyle = `rgba(${190 + hash(i, 3, 7) * 40},${160 + hash(i, 4, 7) * 30},120,${0.1 + hash(i, 5, 7) * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(px, py, 2 + hash(i, 6, 7) * 5, 1.6 + hash(i, 7, 7) * 3.4, hash(i, 8, 7) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // buried story: old tunnel arcs, big stones, forgotten acorns
  ctx.strokeStyle = 'rgba(24,15,7,.26)';
  ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const ax = hash(i, 41, 1) * W, ay = top + 70 + hash(i, 42, 1) * (H - top - 140);
    ctx.beginPath();
    ctx.arc(ax, ay, 44 + hash(i, 43, 1) * 52, Math.PI * 0.08, Math.PI * 0.92);
    ctx.stroke();
  }
  for (let i = 0; i < 11; i++) {
    const sx2 = hash(i, 51, 1) * W, sy2 = top + 40 + hash(i, 52, 1) * (H - top - 80);
    const sr = 13 + hash(i, 53, 1) * 22;
    const sg2 = ctx.createLinearGradient(sx2, sy2 - sr, sx2, sy2 + sr);
    sg2.addColorStop(0, 'rgba(168,152,128,.5)');
    sg2.addColorStop(1, 'rgba(96,82,64,.5)');
    ctx.fillStyle = sg2;
    ctx.beginPath();
    ctx.ellipse(sx2, sy2, sr, sr * 0.72, hash(i, 54, 1), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const ax = hash(i, 61, 1) * W, ay = top + 50 + hash(i, 62, 1) * (H - top - 100);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(hash(i, 63, 1) * 2 - 1);
    ctx.fillStyle = 'rgba(176,122,62,.55)';
    ctx.beginPath(); ctx.ellipse(0, 3, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(90,62,34,.65)';
    ctx.beginPath(); ctx.ellipse(0, -4, 8, 4.6, 0, Math.PI, 0); ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(214,188,140,.28)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    let px = hash(i, 11, 8) * W;
    let py = top + 4;
    ctx.beginPath(); ctx.moveTo(px, py);
    const segs = 3 + Math.floor(hash(i, 12, 8) * 3);
    for (let s = 0; s < segs; s++) {
      px += (hash(i, 13 + s, 8) - 0.5) * 46;
      py += 26 + hash(i, 20 + s, 8) * 34;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

function drawWorm(cx, cy, s, spoiled, t, seed) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(seed * 7) * 0.5);
  const segs = 6;
  for (let i = segs - 1; i >= 0; i--) {
    const a = (i / (segs - 1)) * Math.PI * 1.15 - 0.4;
    const wx = Math.cos(a) * s * 0.34;
    const wy = Math.sin(a) * s * 0.2 + Math.sin(t * 2.4 + seed + i * 0.8) * s * 0.02;
    ctx.fillStyle = spoiled ? '#a9bfce' : (i % 2 ? '#e58aa5' : '#ef9fb6');
    ctx.strokeStyle = spoiled ? '#7d97a8' : '#c96a86';
    ctx.lineWidth = Math.max(1, s * 0.02);
    ctx.beginPath();
    ctx.arc(wx, wy, s * 0.115, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  // head + eye
  const hx = Math.cos(-0.4) * s * 0.34, hy = Math.sin(-0.4) * s * 0.2;
  ctx.fillStyle = spoiled ? '#c3d4df' : '#f4b3c4';
  ctx.beginPath(); ctx.arc(hx, hy, s * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d2c1c';
  ctx.beginPath(); ctx.arc(hx + s * 0.04, hy - s * 0.03, s * 0.028, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawCell(x, y, px, py, cell, t) {
  const c = cellAt(run, x, y);
  const inset = cell * 0.045;
  const frosted = run.rules.frost && run.frostRow > 0 && y <= run.frostRow;
  if (c === '#') {
    // packed earth: strata block with pebbles
    ctx.fillStyle = STRATA[Math.min(STRATA.length - 1, y + 1)];
    rr(px + inset * 0.4, py + inset * 0.4, cell - inset * 0.8, cell - inset * 0.8, cell * 0.1);
    ctx.fill();
    ctx.strokeStyle = 'rgba(46,32,19,.5)';
    ctx.lineWidth = Math.max(1.2, cell * 0.022);
    rr(px + inset * 0.4, py + inset * 0.4, cell - inset * 0.8, cell - inset * 0.8, cell * 0.1);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,235,200,.13)';
    rr(px + inset * 0.4, py + inset * 0.4, cell - inset * 0.8, cell * 0.3, cell * 0.1);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = `rgba(226,204,164,${0.2 + hash(x, y, i) * 0.24})`;
      ctx.beginPath();
      ctx.ellipse(
        px + cell * (0.2 + hash(x, y, 10 + i) * 0.6),
        py + cell * (0.24 + hash(x, y, 20 + i) * 0.56),
        cell * (0.035 + hash(x, y, 30 + i) * 0.05),
        cell * (0.026 + hash(x, y, 40 + i) * 0.036),
        hash(x, y, 50 + i) * 3, 0, Math.PI * 2,
      );
      ctx.fill();
    }
  } else if (c === 's' || c === 'o' || c === 'W') {
    // soil plug: crumbly, lighter than packed earth; loose is sandy pale
    const base = c === 'o' ? '#c8a468' : '#9a7444';
    const g = ctx.createLinearGradient(px, py, px, py + cell);
    g.addColorStop(0, c === 'o' ? '#dbbc84' : '#ac8350');
    g.addColorStop(1, base);
    ctx.fillStyle = g;
    rr(px + inset, py + inset, cell - inset * 2, cell - inset * 2, cell * 0.16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(61,44,28,.55)';
    ctx.lineWidth = Math.max(1.4, cell * 0.028);
    ctx.setLineDash([cell * 0.09, cell * 0.07]);
    rr(px + inset * 1.7, py + inset * 1.7, cell - inset * 3.4, cell - inset * 3.4, cell * 0.13);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = `rgba(61,44,28,${0.16 + hash(x, y, 60 + i) * 0.2})`;
      ctx.beginPath();
      ctx.arc(px + cell * (0.16 + hash(x, y, 70 + i) * 0.68),
        py + cell * (0.16 + hash(x, y, 80 + i) * 0.68),
        cell * (0.014 + hash(x, y, 90 + i) * 0.022), 0, Math.PI * 2);
      ctx.fill();
    }
    if (c === 'o') {
      // loose grains trickling
      ctx.fillStyle = 'rgba(240,220,175,.8)';
      for (let i = 0; i < 3; i++) {
        const gx = px + cell * (0.3 + i * 0.2);
        const gy = py + cell * (0.75 + ((t * 0.35 + hash(x, y, i)) % 0.22));
        ctx.beginPath(); ctx.arc(gx, gy, cell * 0.02, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (c === 'W') drawWorm(px + cell / 2, py + cell / 2, cell, frosted, t, x * 3 + y * 7);
  } else if (c === 'r' || c === 'R') {
    // settled rubble: slumped sandy mound, two digs to clear;
    // half-dug rubble shows the crack
    const g = ctx.createLinearGradient(px, py, px, py + cell);
    g.addColorStop(0, '#d9ba82');
    g.addColorStop(1, '#b28c54');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(px + inset, py + cell - inset);
    ctx.quadraticCurveTo(px + cell * 0.18, py + cell * 0.3, px + cell * 0.5, py + cell * 0.24);
    ctx.quadraticCurveTo(px + cell * 0.82, py + cell * 0.3, px + cell - inset, py + cell - inset);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(61,44,28,.6)';
    ctx.lineWidth = Math.max(1.4, cell * 0.028);
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = `rgba(90,64,36,${0.35 + hash(x, y, 110 + i) * 0.3})`;
      ctx.beginPath();
      ctx.ellipse(px + cell * (0.22 + hash(x, y, 120 + i) * 0.56),
        py + cell * (0.48 + hash(x, y, 130 + i) * 0.4),
        cell * (0.04 + hash(x, y, 140 + i) * 0.045),
        cell * (0.03 + hash(x, y, 150 + i) * 0.03),
        hash(x, y, 160 + i) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (c === 'R') {
      ctx.strokeStyle = 'rgba(46,32,19,.85)';
      ctx.lineWidth = Math.max(2, cell * 0.04);
      ctx.beginPath();
      ctx.moveTo(px + cell * 0.5, py + cell * 0.26);
      ctx.lineTo(px + cell * 0.42, py + cell * 0.52);
      ctx.lineTo(px + cell * 0.56, py + cell * 0.72);
      ctx.lineTo(px + cell * 0.48, py + cell * 0.94);
      ctx.stroke();
    }
  } else {
    // open tunnel / vent / larder: warm hollow
    const g = ctx.createRadialGradient(
      px + cell / 2, py + cell / 2, cell * 0.1,
      px + cell / 2, py + cell / 2, cell * 0.72,
    );
    g.addColorStop(0, '#33200f');
    g.addColorStop(0.65, '#221407');
    g.addColorStop(1, '#170d04');
    ctx.fillStyle = g;
    rr(px + inset, py + inset, cell - inset * 2, cell - inset * 2, cell * 0.2);
    ctx.fill();
    // warm rim where the tunnel mouth catches the light
    ctx.strokeStyle = 'rgba(232,196,138,.4)';
    ctx.lineWidth = Math.max(1.6, cell * 0.03);
    ctx.beginPath();
    ctx.moveTo(px + cell * 0.16, py + inset * 1.5);
    ctx.quadraticCurveTo(px + cell * 0.5, py + cell * 0.02, px + cell * 0.84, py + inset * 1.5);
    ctx.stroke();
    // tunnel floor
    ctx.fillStyle = 'rgba(190,150,100,.35)';
    ctx.beginPath();
    ctx.ellipse(px + cell / 2, py + cell * 0.86, cell * 0.36, cell * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    if (c === 'v') {
      // air vent: root chimney + rising wisps
      ctx.strokeStyle = 'rgba(214,188,140,.75)';
      ctx.lineWidth = Math.max(2, cell * 0.045);
      ctx.beginPath();
      ctx.moveTo(px + cell * 0.34, py + cell * 0.92);
      ctx.quadraticCurveTo(px + cell * 0.44, py + cell * 0.4, px + cell * 0.4, py + cell * 0.06);
      ctx.moveTo(px + cell * 0.66, py + cell * 0.92);
      ctx.quadraticCurveTo(px + cell * 0.58, py + cell * 0.4, px + cell * 0.62, py + cell * 0.06);
      ctx.stroke();
      ctx.fillStyle = 'rgba(220,238,244,.65)';
      for (let i = 0; i < 3; i++) {
        const wy = py + cell * (0.85 - ((t * 0.3 + i * 0.33 + hash(x, y, i)) % 0.75));
        ctx.beginPath();
        ctx.arc(px + cell * (0.5 + Math.sin(t * 2 + i * 2.1) * 0.06), wy, cell * 0.035, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (c === 'L') {
      // larder chamber: shelf, acorns, stored worm pile
      ctx.fillStyle = 'rgba(243,230,200,.16)';
      rr(px + inset * 1.6, py + inset * 1.6, cell - inset * 3.2, cell - inset * 3.2, cell * 0.16);
      ctx.fill();
      ctx.strokeStyle = '#8a683e';
      ctx.lineWidth = Math.max(2, cell * 0.05);
      ctx.beginPath();
      ctx.moveTo(px + cell * 0.14, py + cell * 0.8);
      ctx.lineTo(px + cell * 0.86, py + cell * 0.8);
      ctx.stroke();
      // acorns on the shelf ends
      for (const fx of [0.2, 0.8]) {
        ctx.fillStyle = '#b07a3e';
        ctx.beginPath(); ctx.ellipse(px + cell * fx, py + cell * 0.73, cell * 0.055, cell * 0.075, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6e4f2e';
        ctx.beginPath(); ctx.ellipse(px + cell * fx, py + cell * 0.67, cell * 0.06, cell * 0.035, 0, Math.PI, 0); ctx.fill();
      }
      // stored worms pile grows with deliveries
      const total = run.delivered + run.deliveredSpoiled;
      for (let i = 0; i < Math.min(total, 12); i++) {
        const col = i % 4, row = Math.floor(i / 4);
        drawWorm(
          px + cell * (0.3 + col * 0.14),
          py + cell * (0.72 - row * 0.16),
          cell * 0.52, i >= run.delivered, t, i * 5 + 1,
        );
      }
      // hanging lantern
      ctx.strokeStyle = 'rgba(61,44,28,.9)';
      ctx.lineWidth = Math.max(1.6, cell * 0.028);
      ctx.beginPath();
      ctx.moveTo(px + cell * 0.82, py + cell * 0.06);
      ctx.lineTo(px + cell * 0.82, py + cell * 0.24);
      ctx.stroke();
      ctx.fillStyle = '#ffd98c';
      ctx.beginPath(); ctx.arc(px + cell * 0.82, py + cell * 0.33, cell * 0.085, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8c5a2a';
      ctx.stroke();
      // lantern glow — the warm heart of the burrow
      const lg = ctx.createRadialGradient(px + cell / 2, py + cell * 0.42, 2, px + cell / 2, py + cell * 0.42, cell * 0.85);
      lg.addColorStop(0, 'rgba(255,205,120,.5)');
      lg.addColorStop(1, 'rgba(255,205,120,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(px - cell * 0.4, py - cell * 0.4, cell * 1.8, cell * 1.8);
    }
  }
  if (frosted) {
    ctx.fillStyle = 'rgba(196,226,242,.42)';
    rr(px + inset * 0.4, py + inset * 0.4, cell - inset * 0.8, cell - inset * 0.8, cell * 0.1);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,250,255,.75)';
    ctx.lineWidth = Math.max(1.2, cell * 0.02);
    for (let i = 0; i < 3; i++) {
      const cxp = px + cell * (0.22 + hash(x, y, 200 + i) * 0.56);
      const cyp = py + cell * (0.2 + hash(x, y, 210 + i) * 0.5);
      const r = cell * (0.05 + hash(x, y, 220 + i) * 0.04);
      ctx.beginPath();
      ctx.moveTo(cxp - r, cyp); ctx.lineTo(cxp + r, cyp);
      ctx.moveTo(cxp, cyp - r); ctx.lineTo(cxp, cyp + r);
      ctx.moveTo(cxp - r * 0.7, cyp - r * 0.7); ctx.lineTo(cxp + r * 0.7, cyp + r * 0.7);
      ctx.stroke();
    }
  }
}

function drawMole(cx, cy, cell, t) {
  const s = cell;
  const bob = Math.sin(t * 3.2) * s * 0.02;
  const lunge = digAnim > 0 ? Math.sin(digAnim * Math.PI) * s * 0.16 : 0;
  ctx.fillStyle = 'rgba(12,7,2,.45)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.4, s * 0.42, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx + facing * lunge, cy + bob);
  ctx.scale(facing, 1);
  // tail
  ctx.strokeStyle = '#c98a9a';
  ctx.lineWidth = s * 0.045; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, s * 0.18);
  ctx.quadraticCurveTo(-s * 0.52, s * 0.3, -s * 0.56, s * 0.12 + Math.sin(t * 4) * s * 0.03);
  ctx.stroke();
  // body
  const bg = ctx.createLinearGradient(0, -s * 0.42, 0, s * 0.42);
  bg.addColorStop(0, '#9c7f66');
  bg.addColorStop(0.55, '#82644c');
  bg.addColorStop(1, '#66503c');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.4, s * 0.34, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(26,17,9,.85)';
  ctx.lineWidth = Math.max(2, s * 0.035);
  ctx.stroke();
  // fur sheen along the back
  ctx.strokeStyle = 'rgba(232,214,182,.35)';
  ctx.lineWidth = Math.max(1.6, s * 0.03);
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.03, s * 0.36, s * 0.3, -0.12, Math.PI * 1.05, Math.PI * 1.62);
  ctx.stroke();
  // cream belly
  ctx.fillStyle = '#e9dcc2';
  ctx.beginPath();
  ctx.ellipse(s * 0.02, s * 0.2, s * 0.22, s * 0.15, -0.1, 0, Math.PI * 2);
  ctx.fill();
  // cheek pouches bulge with the load
  const load = run.carried.length;
  if (load > 0) {
    ctx.fillStyle = '#e5cdb4';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * 0.3, s * 0.1 + side * s * 0.05, s * (0.1 + load * 0.028), s * (0.09 + load * 0.024), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // snout
  ctx.fillStyle = '#93765e';
  ctx.beginPath();
  ctx.ellipse(s * 0.4, -s * 0.04, s * 0.2, s * 0.16, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(26,17,9,.7)';
  ctx.lineWidth = Math.max(1.6, s * 0.028);
  ctx.stroke();
  ctx.fillStyle = '#ef9fb6';
  ctx.beginPath(); ctx.arc(s * 0.58, -s * 0.08, s * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(140,70,90,.8)';
  ctx.lineWidth = Math.max(1.2, s * 0.02);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(61,44,28,.6)';
  ctx.lineWidth = Math.max(1, s * 0.014);
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(s * 0.5, -s * 0.03 + i * s * 0.02);
    ctx.lineTo(s * 0.68, -s * 0.06 + i * s * 0.07);
    ctx.stroke();
  }
  // eye (tiny, mole-true) + ear
  ctx.fillStyle = '#241a12';
  ctx.beginPath(); ctx.arc(s * 0.3, -s * 0.19, s * 0.042, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath(); ctx.arc(s * 0.316, -s * 0.206, s * 0.015, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#59453a';
  ctx.beginPath(); ctx.arc(s * 0.02, -s * 0.3, s * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c98a9a';
  ctx.beginPath(); ctx.arc(s * 0.02, -s * 0.3, s * 0.038, 0, Math.PI * 2); ctx.fill();
  // rust knitted scarf
  ctx.fillStyle = '#b04a2a';
  rr(s * 0.08, -s * 0.2, s * 0.2, s * 0.34, s * 0.07);
  ctx.fill();
  ctx.strokeStyle = 'rgba(251,243,221,.55)';
  ctx.lineWidth = Math.max(1.2, s * 0.02);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(s * 0.1, -s * 0.12 + i * s * 0.1);
    ctx.lineTo(s * 0.26, -s * 0.12 + i * s * 0.1);
    ctx.stroke();
  }
  ctx.fillStyle = '#9c3f22';
  ctx.beginPath();
  ctx.moveTo(s * 0.1, s * 0.12);
  ctx.lineTo(-s * 0.08, s * 0.34 + Math.sin(t * 3.2) * s * 0.02);
  ctx.lineTo(s * 0.04, s * 0.38);
  ctx.lineTo(s * 0.18, s * 0.14);
  ctx.closePath(); ctx.fill();
  // digging claws (big pink mitts)
  const digSwing = digAnim > 0 ? Math.sin(digAnim * Math.PI * 2) * s * 0.1 : 0;
  for (const [fx, fy, ph] of [[0.3, 0.3, 0], [0.08, 0.36, 1]]) {
    const cxp = s * fx + (ph ? -digSwing : digSwing);
    const cyp = s * fy;
    ctx.fillStyle = '#e5a7b4';
    ctx.beginPath(); ctx.ellipse(cxp, cyp, s * 0.13, s * 0.1, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f7e8dc';
    ctx.lineWidth = Math.max(1.6, s * 0.03); ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(cxp + s * 0.08, cyp + i * s * 0.045);
      ctx.lineTo(cxp + s * 0.2, cyp + i * s * 0.075);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function spawnParticles(cx, cy, n, colors, spread = 130) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x: cx, y: cy,
      vx: (Math.random() - 0.5) * spread,
      vy: -Math.random() * spread * 0.9 - 20,
      life: 0.55 + Math.random() * 0.4, age: 0,
      r: 2 + Math.random() * 4,
      color: colors[i % colors.length],
    });
  }
}

function floater(cx, cy, text, color = '#fbf3dd') {
  floaters.push({ x: cx, y: cy, text, color, age: 0, life: 1.15 });
}

function draw(t) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (shake > 0.01 && !settings.shake) {
    ctx.translate((Math.random() - 0.5) * shake * 14, (Math.random() - 0.5) * shake * 10);
  }
  drawSky(t);
  drawEarth(t);
  const b = boardRect();
  // board backing: dug-out chamber wall
  ctx.fillStyle = 'rgba(30,20,10,.55)';
  rr(b.x - b.cell * 0.16, b.y - b.cell * 0.16, b.bw + b.cell * 0.32, b.bh + b.cell * 0.32, b.cell * 0.24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(214,188,140,.4)';
  ctx.lineWidth = 2;
  rr(b.x - b.cell * 0.16, b.y - b.cell * 0.16, b.bw + b.cell * 0.32, b.bh + b.cell * 0.32, b.cell * 0.24);
  ctx.stroke();
  for (let y = 0; y < run.h; y++) {
    for (let x = 0; x < run.w; x++) {
      drawCell(x, y, b.x + x * b.cell, b.y + y * b.cell, b.cell, t);
    }
  }
  // hover / neighbour affordance (where things are, never the answer)
  if (screen === 'play' && hoverCell) {
    const { x, y } = hoverCell;
    const adj = Math.abs(x - run.pos.x) + Math.abs(y - run.pos.y) === 1;
    ctx.strokeStyle = adj ? 'rgba(243,230,200,.9)' : 'rgba(243,230,200,.35)';
    ctx.lineWidth = adj ? 3 : 2;
    rr(b.x + x * b.cell + 3, b.y + y * b.cell + 3, b.cell - 6, b.cell - 6, b.cell * 0.14);
    ctx.stroke();
  }
  // larder sign: a wide hanging board, readable at play size
  {
    const lx = b.x + (run.larder.x + 0.5) * b.cell;
    const ly = b.y + run.larder.y * b.cell;
    const sw = b.cell * 1.72, sh = b.cell * 0.34;
    ctx.strokeStyle = 'rgba(61,44,28,.9)';
    ctx.lineWidth = Math.max(1.6, b.cell * 0.03);
    ctx.beginPath();
    ctx.moveTo(lx - sw * 0.36, ly - b.cell * 0.06); ctx.lineTo(lx - sw * 0.36, ly + sh * 0.12);
    ctx.moveTo(lx + sw * 0.36, ly - b.cell * 0.06); ctx.lineTo(lx + sw * 0.36, ly + sh * 0.12);
    ctx.stroke();
    const sg = ctx.createLinearGradient(0, ly, 0, ly + sh);
    sg.addColorStop(0, '#fbf3dd'); sg.addColorStop(1, '#e7d3a8');
    ctx.fillStyle = sg;
    rr(lx - sw / 2, ly + sh * 0.08, sw, sh, b.cell * 0.07);
    ctx.fill();
    ctx.strokeStyle = '#8c3720';
    ctx.lineWidth = Math.max(2, b.cell * 0.035);
    rr(lx - sw / 2, ly + sh * 0.08, sw, sh, b.cell * 0.07);
    ctx.stroke();
    ctx.fillStyle = '#8c3720';
    ctx.font = `bold ${Math.max(11, b.cell * 0.21)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✦ LARDER ✦', lx, ly + sh * 0.6);
  }
  // frost frontier: the icy line the winter has reached
  if (run.rules.frost && run.frostRow > 0) {
    const fy = b.y + (run.frostRow + 1) * b.cell;
    ctx.strokeStyle = 'rgba(220,242,252,.95)';
    ctx.lineWidth = Math.max(2.5, b.cell * 0.05);
    ctx.beginPath();
    ctx.moveTo(b.x - b.cell * 0.1, fy);
    for (let x = 0; x <= run.w; x++) {
      ctx.lineTo(b.x + x * b.cell, fy + Math.sin(x * 1.7 + t * 0.8) * b.cell * 0.03);
    }
    ctx.stroke();
    ctx.fillStyle = '#dff2fa';
    ctx.font = `bold italic ${Math.max(11, b.cell * 0.2)}px Georgia, serif`;
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.fillText('❄ frost line', b.x + b.bw + b.cell * 0.08, fy - 3);
  }
  // mole (animated position eases toward the sim cell)
  if (!molePx) molePx = { x: run.pos.x, y: run.pos.y };
  molePx.x += (run.pos.x - molePx.x) * 0.22;
  molePx.y += (run.pos.y - molePx.y) * 0.22;
  const moleCx = b.x + (molePx.x + 0.5) * b.cell;
  const moleCy = b.y + (molePx.y + 0.54) * b.cell;
  const mg = ctx.createRadialGradient(moleCx, moleCy, 2, moleCx, moleCy, b.cell * 1.5);
  mg.addColorStop(0, 'rgba(255,222,160,.34)');
  mg.addColorStop(1, 'rgba(255,222,160,0)');
  ctx.fillStyle = mg;
  ctx.fillRect(moleCx - b.cell * 1.5, moleCy - b.cell * 1.5, b.cell * 3, b.cell * 3);
  drawMole(moleCx, moleCy, b.cell * 1.24, t);
  // particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += 1 / 60;
    if (p.age >= p.life) { particles.splice(i, 1); continue; }
    p.x += p.vx / 60; p.y += p.vy / 60; p.vy += 520 / 60;
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.age += 1 / 60;
    if (f.age >= f.life) { floaters.splice(i, 1); continue; }
    const k = f.age / f.life;
    ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    ctx.font = `bold ${Math.max(15, b.cell * 0.34)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(38,24,10,.85)';
    const fy = f.y - k * b.cell * 0.85;
    ctx.strokeText(f.text, f.x, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, fy);
    ctx.globalAlpha = 1;
  }
  // vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vg.addColorStop(0, 'rgba(20,12,4,0)');
  vg.addColorStop(1, 'rgba(20,12,4,.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  if (digAnim > 0) digAnim = Math.max(0, digAnim - 1 / 22);
  shake *= 0.86;
}

let startTime = performance.now();
function frame(now) {
  draw((now - startTime) / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- UI ----------
let toastTimer = null;
function toast(msg, good = false) {
  const el = $('toast');
  el.textContent = msg;
  el.className = 'show' + (good ? ' good' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, good ? 1500 : 2800);
}

function chipsHTML(forMenu = false) {
  return RULE_LABELS.map(([key, label, from], i) => {
    // HUD chips show this burrow's live rules; menu chips show
    // which rule packets the stocked burrows have opened
    const live = forMenu
      ? (unlockAll || progress.unlocked >= 7 + i)
      : run.rules[key];
    return `<span class="chip${live ? ' live' : ''}">${live ? '✦' : '?'} ${label} · ${from}</span>`;
  }).join('');
}

function refreshHUD() {
  const level = LEVELS[levelIndex];
  $('hud-title').textContent = `Burrow ${ROMAN[levelIndex]} — ${level.name}`;
  $('hud-moves').innerHTML =
    `${run.moves} moves · par ${level.par}<br><span class="hud-snow">❄ snow at ${level.budget}</span>`;
  $('hud-pouches').innerHTML = Array.from({ length: POUCH_CAP }, (_, i) => {
    const c = run.carried[i];
    return `<span class="pouch${c ? ' full' + (c === 'spoiled' ? ' spoiled' : '') : ''}">${c ? '🪱' : ''}</span>`;
  }).join('');
  $('hud-larder').textContent =
    `larder ${run.delivered} / ${level.quota}` +
    (run.deliveredSpoiled ? ` · ${run.deliveredSpoiled} frozen` : '');
  $('hud-larder-pips').innerHTML = Array.from({ length: level.quota }, (_, i) =>
    `<span class="larder-pip${i < run.delivered ? ' full' : i < run.delivered + run.deliveredSpoiled ? ' spoiled' : ''}"></span>`).join('');
  $('hud-chips').innerHTML = chipsHTML();
  const breathEl = $('hud-breath');
  if (run.rules.breath) {
    breathEl.hidden = false;
    breathEl.innerHTML = `breath ${run.breath}/${level.breathMax} ` + Array.from({ length: level.breathMax }, (_, i) =>
      `<span class="breath-pip${i < run.breath ? ' full' : ''}"></span>`).join('');
    breathEl.classList.toggle('low', run.breath <= 2);
  } else breathEl.hidden = true;
  const frostEl = $('hud-frost');
  if (run.rules.frost) {
    frostEl.hidden = false;
    const nextIn = level.frostEvery - (run.moves % level.frostEvery);
    frostEl.textContent = `frost row ${run.frostRow} · next row in ${nextIn}`;
  } else frostEl.hidden = true;
  $('hint').textContent = level.hint;
}

function buildMenu() {
  const cards = $('menu-cards');
  cards.innerHTML = '';
  for (let i = 0; i < TOTAL_BURROWS; i++) {
    const btn = document.createElement('button');
    btn.className = 'packet';
    if (i < LEVELS.length && (unlockAll || i < progress.unlocked)) {
      const level = LEVELS[i];
      const stamp = progress.stamps[i];
      btn.innerHTML =
        `<span class="pkt-kicker">Burrow ${ROMAN[i]}</span>` +
        `<span class="pkt-name">${level.name}</span>` +
        `<span class="pkt-meta">quota ${level.quota} · par ${level.par}</span>` +
        (stamp ? `<span class="pkt-stamp">${stamp}</span>` : '');
      btn.addEventListener('click', () => startLevel(i));
    } else {
      btn.classList.add('sealed');
      btn.disabled = true;
      btn.innerHTML =
        `<span class="pkt-kicker">Burrow ${ROMAN[i]}</span>` +
        `<span class="pkt-name">Sealed packet</span>` +
        `<span class="pkt-meta">not yet dug</span>`;
    }
    cards.appendChild(btn);
  }
  $('menu-chips').innerHTML = chipsHTML(true);
  const stocked = Object.keys(progress.stamps).length;
  $('menu-foot').textContent = stocked
    ? `${stocked} burrow${stocked === 1 ? '' : 's'} stocked for winter. The frost is coming down the rows.`
    : 'No burrow stocked yet. The worms are sleeping in the plugs.';
  $('btn-start').textContent = progress.unlocked > 1 ? 'Back to the digging' : 'Take up the claws';
}

function showScreen(next) {
  screen = next;
  $('menu').hidden = next !== 'menu';
  $('hud').hidden = !(next === 'play' || next === 'paused' || next === 'settled');
  $('hint').hidden = next !== 'play';
  $('controls-bar').hidden = next !== 'play';
  $('paused').hidden = next !== 'paused';
  $('settled').hidden = next !== 'settled';
  if (next === 'menu') buildMenu();
}

function startLevel(i) {
  levelIndex = i;
  run = createRun(i);
  molePx = { x: run.pos.x, y: run.pos.y };
  facing = 1;
  particles.length = 0;
  floaters.length = 0;
  refreshHUD();
  showScreen('play');
}

function settleScreen() {
  const level = LEVELS[levelIndex];
  const won = run.status === 'won';
  const rank = rankFor(run);
  const seal = $('settled-seal');
  seal.textContent = won ? rank : '❄';
  seal.className = won ? '' : 'lost';
  $('settled-title').textContent = won ? 'Larder stocked' : 'The snow came first';
  $('settled-line').textContent = won
    ? `${level.name} stocked in ${run.moves} moves (par ${level.par}) — ` +
      `${run.delivered} worms in the larder` +
      (run.deliveredSpoiled ? `, ${run.deliveredSpoiled} frozen solid` : ', every one plump') +
      `. Paw-stamp ${rank}.`
    : `${run.loseReason} ${run.delivered} of ${level.quota} worms made it home. ` +
      'The plugs remember your route — dig it again.';
  $('btn-next').disabled = !won || levelIndex + 1 >= LEVELS.length;
  showScreen('settled');
}

function doAction(action) {
  if (screen !== 'play') return { ok: false, reason: 'not playing' };
  const prevBreath = run.breath;
  const prevFrost = run.frostRow;
  const res = applyAction(run, action);
  const b = boardRect();
  if (!res.ok) {
    toast(res.reason);
    sfx.deny();
    return res;
  }
  const ev = res.event;
  if (action.type === 'move') {
    if (action.dx) facing = action.dx;
    if (ev.type === 'dig') {
      digAnim = 1;
      shake = Math.max(shake, 0.35);
      sfx.dig();
      spawnParticles(
        b.x + (ev.x + 0.5) * b.cell, b.y + (ev.y + 0.5) * b.cell,
        24, ['#9a7444', '#c8a468', '#6e4f2e', '#e7d3a8'], 170,
      );
      if (ev.worm === 'good') {
        sfx.worm();
        floater(b.x + (ev.x + 0.5) * b.cell, b.y + ev.y * b.cell, '+ worm 🪱', '#f4b3c4');
        toast(`Worm pouched (${run.carried.length} of ${POUCH_CAP}).`, true);
      } else if (ev.worm === 'spoiled') {
        floater(b.x + (ev.x + 0.5) * b.cell, b.y + ev.y * b.cell, '❄ spoiled', '#cfe6f2');
        toast('Frozen solid — that worm is spoiled.');
      }
    } else if (ev.type === 'dig-rubble') {
      digAnim = 1;
      shake = Math.max(shake, 0.3);
      sfx.dig();
      spawnParticles(
        b.x + (ev.x + 0.5) * b.cell, b.y + (ev.y + 0.5) * b.cell,
        12, ['#d9ba82', '#b28c54', '#8a683e'],
      );
      toast('Rubble cracks — one more dig to clear it.');
    } else {
      sfx.walk();
    }
  } else if (action.type === 'unload') {
    sfx.store();
    spawnParticles(
      b.x + (run.larder.x + 0.5) * b.cell, b.y + (run.larder.y + 0.4) * b.cell,
      20, ['#e58aa5', '#f3e6c8', '#7d9a52'],
    );
    floater(b.x + (run.larder.x + 0.5) * b.cell, b.y + run.larder.y * b.cell,
      `+${ev.good} stored`, '#b9d18a');
    toast(`Stored ${ev.good} worm${ev.good === 1 ? '' : 's'} in the larder.`, true);
  }
  const frostTook = run.rules.frost && run.frostRow > prevFrost;
  if (ev.collapsed) {
    sfx.collapse();
    shake = Math.max(shake, 0.7);
    floater(b.x + (run.pos.x + 0.5) * b.cell, b.y + run.pos.y * b.cell, 'slump!', '#e7d3a8');
    toast('Loose soil slumped — settled rubble takes two digs.');
  }
  if (frostTook) {
    floater(b.x + b.bw / 2, b.y + (run.frostRow + 0.4) * b.cell, `❄ frost row ${run.frostRow}`, '#dff2fa');
    toast(`Frost took row ${run.frostRow} — worms there freeze solid.`);
  }
  if (run.rules.breath && run.breath === 0 && prevBreath > 0) {
    toast('Out of breath — no digging until you reach air.');
  } else if (!ev.collapsed && !frostTook && run.rules.breath &&
             run.breath === run.level.breathMax &&
             prevBreath < run.level.breathMax && cellAt(run, run.pos.x, run.pos.y) === 'v') {
    toast('Sweet air — breath full.', true);
  }
  refreshHUD();
  if (run.status === 'won') {
    const rank = rankFor(run);
    const prev = progress.stamps[levelIndex];
    const order = { S: 3, A: 2, B: 1 };
    if (!prev || order[rank] > order[prev]) progress.stamps[levelIndex] = rank;
    progress.unlocked = Math.max(progress.unlocked, Math.min(LEVELS.length, levelIndex + 2));
    saveProgress();
    sfx.win();
    setTimeout(settleScreen, 650);
  } else if (run.status === 'lost') {
    sfx.lose();
    setTimeout(settleScreen, 650);
  }
  return res;
}

// Step toward a clicked cell: BFS over walkable + diggable cells,
// take the first step only (the player commits each dig).
function stepToward(tx, ty) {
  const key = (x, y) => y * run.w + x;
  const prev = new Map([[key(run.pos.x, run.pos.y), null]]);
  const queue = [{ x: run.pos.x, y: run.pos.y }];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === tx && cur.y === ty) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= run.w || ny >= run.h) continue;
      if (prev.has(key(nx, ny))) continue;
      if (cellAt(run, nx, ny) === '#') continue;
      prev.set(key(nx, ny), cur);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!prev.has(key(tx, ty))) {
    toast('No burrow route leads there — dig a plug first.');
    sfx.deny();
    return;
  }
  let at = { x: tx, y: ty };
  while (prev.get(key(at.x, at.y)) &&
         !(prev.get(key(at.x, at.y)).x === run.pos.x && prev.get(key(at.x, at.y)).y === run.pos.y)) {
    at = prev.get(key(at.x, at.y));
  }
  doAction({ type: 'move', dx: at.x - run.pos.x, dy: at.y - run.pos.y });
}

canvas.addEventListener('pointermove', (e) => {
  const b = boardRect();
  const x = Math.floor((e.clientX - b.x) / b.cell);
  const y = Math.floor((e.clientY - b.y) / b.cell);
  hoverCell = (x >= 0 && y >= 0 && x < run.w && y < run.h) ? { x, y } : null;
});
canvas.addEventListener('pointerdown', (e) => {
  if (screen !== 'play') return;
  const b = boardRect();
  const x = Math.floor((e.clientX - b.x) / b.cell);
  const y = Math.floor((e.clientY - b.y) / b.cell);
  if (x < 0 || y < 0 || x >= run.w || y >= run.h) return;
  if (x === run.pos.x && y === run.pos.y) {
    if (cellAt(run, x, y) === 'L') doAction({ type: 'unload' });
    return;
  }
  const adj = Math.abs(x - run.pos.x) + Math.abs(y - run.pos.y) === 1;
  if (adj) doAction({ type: 'move', dx: x - run.pos.x, dy: y - run.pos.y });
  else stepToward(x, y);
});

const KEY_MOVES = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
};
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (screen === 'menu') {
    if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); startLevel(Math.min(progress.unlocked - 1, LEVELS.length - 1)); }
    return;
  }
  if (screen === 'paused') {
    if (e.code === 'KeyP' || e.code === 'Escape' || e.code === 'Enter') showScreen('play');
    return;
  }
  if (screen === 'settled') {
    if (e.code === 'Enter' && !$('btn-next').disabled) startLevel(levelIndex + 1);
    else if (e.code === 'KeyR') startLevel(levelIndex);
    else if (e.code === 'Escape') showScreen('menu');
    return;
  }
  // play
  if (KEY_MOVES[e.code]) {
    e.preventDefault();
    const [dx, dy] = KEY_MOVES[e.code];
    doAction({ type: 'move', dx, dy });
  } else if (e.code === 'Enter') {
    doAction({ type: 'unload' });
  } else if (e.code === 'Period') {
    doAction({ type: 'wait' });
  } else if (e.code === 'KeyR') {
    startLevel(levelIndex);
  } else if (e.code === 'KeyP') {
    showScreen('paused');
  } else if (e.code === 'Escape') {
    showScreen('menu');
  }
});

function toggleMute() {
  settings.muted = !settings.muted;
  saveSettings();
  $('btn-mute').textContent = settings.muted ? 'Muted ✕' : 'Sound ♪';
}
$('btn-mute').textContent = settings.muted ? 'Muted ✕' : 'Sound ♪';
$('btn-mute').addEventListener('click', toggleMute);
$('btn-restart').addEventListener('click', () => startLevel(levelIndex));
$('btn-pause').addEventListener('click', () => showScreen('paused'));
$('btn-resume').addEventListener('click', () => showScreen('play'));
$('btn-menu').addEventListener('click', () => showScreen('menu'));
$('btn-start').addEventListener('click', () =>
  startLevel(Math.min(progress.unlocked - 1, LEVELS.length - 1)));
$('btn-next').addEventListener('click', () => startLevel(levelIndex + 1));
$('btn-replay').addEventListener('click', () => startLevel(levelIndex));
$('btn-settled-menu').addEventListener('click', () => showScreen('menu'));

// settings wiring
$('set-shake').checked = settings.shake;
$('set-flash').checked = settings.flash;
$('set-volume').value = settings.volume;
$('set-shake').addEventListener('change', (e) => { settings.shake = e.target.checked; saveSettings(); });
$('set-flash').addEventListener('change', (e) => { settings.flash = e.target.checked; saveSettings(); });
$('set-volume').addEventListener('input', (e) => { settings.volume = Number(e.target.value); saveSettings(); });

// ---------- boot + test hook ----------
const deepLevel = Number(params.get('level'));
if (deepLevel >= 1 && deepLevel <= LEVELS.length) {
  startLevel(deepLevel - 1);
} else {
  showScreen('menu');
}
refreshHUD();

window.__larder = {
  version: VERSION,
  levels: LEVELS.length,
  state: () => ({
    screen,
    level: levelIndex + 1,
    moves: run.moves,
    par: LEVELS[levelIndex].par,
    quota: LEVELS[levelIndex].quota,
    delivered: run.delivered,
    deliveredSpoiled: run.deliveredSpoiled,
    carried: run.carried.slice(),
    status: run.status,
    rank: rankFor(run),
    pos: { ...run.pos },
    rules: { ...run.rules },
    breath: run.breath,
    frostRow: run.frostRow,
  }),
  start: (n) => startLevel(n - 1),
  act: (action) => doAction(action),
  menu: () => showScreen('menu'),
};
