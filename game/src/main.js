// Twinlight Atelier — the twin that lies.
// Two full-bleed painted scenes fill the frame. The right twin lies about a
// handful of props; click a lie in either picture and a relation line is drawn
// across the seam, ring to ring, labelled with how it lied. Vesper the dusk
// moth crosses on a timer to steal seconds. Bank the pot or push deeper.

import { WORLDS, SEASONS, LIGHTS, PROPS, DIFF_KINDS, FEATS, TOTALS, echoesInScene } from './data.js';
import { paintBackdrop, paintProp, rng } from './paint.js';
import { sfx, toggleMute, muted } from './audio.js';

const W = 1280, H = 720, TOP = 46, SCENE_H = 580, PLAN_Y = TOP + SCENE_H, BRICK_Y = 660;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const ROWS = [
  { y: 92, s: 0.78, xs: [78, 208, 338, 468, 578], kinds: ['kite', 'balloon', 'bird', 'lantern', 'owl'] },
  { y: 202, s: 0.88, xs: [70, 192, 320, 450, 574], kinds: ['tree', 'house', 'lamp', 'signpost', 'clock', 'hat'] },
  { y: 318, s: 0.98, xs: [66, 186, 320, 454, 580], kinds: ['umbrella', 'chair', 'barrel', 'book', 'bell', 'candle', 'mushroom'] },
  { y: 438, s: 1.08, xs: [76, 206, 336, 466, 578], kinds: ['boat', 'cat', 'fox', 'teapot', 'kettle', 'frog', 'crab'] },
  { y: 538, s: 1.28, xs: [112, 262, 412, 542], kinds: ['flower', 'pumpkin', 'fish', 'lantern', 'cat', 'mushroom'] },
];
const LIT_KINDS = new Set(['lantern', 'lamp', 'candle', 'bell', 'house']);
const FLIP_KINDS = new Set(['boat', 'cat', 'bird', 'fish', 'fox', 'teapot', 'kettle', 'signpost', 'hat', 'owl']);

const save = loadSave();
function loadSave() {
  const fresh = {
    banked: 0, world: 0, scene: 0, maxWorld: 0, foundTotal: 0, bestStreak: 0,
    noHintClears: 0, swiftClears: 0, visited: [0], feats: [], seenForms: [],
  };
  try { return { ...fresh, ...JSON.parse(localStorage.getItem('twinlight-v1') || '{}') }; }
  catch { return fresh; }
}
function persist() { try { localStorage.setItem('twinlight-v1', JSON.stringify(save)); } catch { /* private mode */ } }

const G = {
  screen: 'play', world: save.world, scene: save.scene,
  props: [], twin: [], diffs: [], found: new Set(), hinted: null,
  score: 0, pot: 0, streak: 0, time: 150, hintsUsed: 0, wrong: 0,
  moth: { t: 24, x: -60, y: 150, dim: 0 }, toast: null, ripples: [],
  season: SEASONS[0], light: LIGHTS[0], formKey: '', message: '',
  mouse: { x: -99, y: -99 }, buttons: [], startedAt: 0, demo: false,
};
let panelL = null, panelR = null;

function formFor(world, scene) {
  const idx = world * 3 + scene;
  return { season: SEASONS[idx % 4], light: LIGHTS[Math.floor(idx / 4) % 3], idx };
}

function buildLevel(world, scene, seedSalt = 0) {
  const { season, light, idx } = formFor(world, scene);
  G.world = world; G.scene = scene; G.season = season; G.light = light;
  G.formKey = `${world}-${season.id}-${light.id}`;
  if (!save.seenForms.includes(G.formKey)) save.seenForms.push(G.formKey);
  if (!save.visited.includes(world)) save.visited.push(world);
  save.maxWorld = Math.max(save.maxWorld, world);
  const R = rng(7919 + world * 104729 + scene * 1299709 + seedSalt * 15485863);
  const props = [];
  ROWS.forEach((row, ri) => {
    const kinds = [...row.kinds];
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    row.xs.forEach((x, xi) => {
      const kind = kinds[xi % kinds.length];
      props.push({
        id: props.length, kind, row: ri,
        x: x + (R() - 0.5) * 22, y: row.y + (R() - 0.5) * 16,
        s: row.s * (0.92 + R() * 0.18), colour: Math.floor(R() * 8),
        flip: R() > 0.5, lit: LIT_KINDS.has(kind), striped: false,
        crowned: false, shadow: true, rot: (R() - 0.5) * 0.07, gone: false, echo: false, extra: false,
      });
    });
  });
  // choose the lies: spread across rows, kinds the prop can actually tell
  const want = echoesInScene(world, scene);
  const order = props.map((p) => p.id).sort(() => R() - 0.5);
  const diffs = [];
  for (const id of order) {
    if (diffs.length >= want) break;
    if (diffs.some((d) => Math.abs(props[d.prop].x - props[id].x) < 70 && props[d.prop].row === props[id].row)) continue;
    const p = props[id];
    const kinds = DIFF_KINDS.map((k) => k.id).filter((k) =>
      (k !== 'unlit' || LIT_KINDS.has(p.kind)) && (k !== 'flipped' || FLIP_KINDS.has(p.kind)));
    const kind = kinds[Math.floor(R() * kinds.length)];
    diffs.push({ prop: id, kind, label: DIFF_KINDS.find((k) => k.id === kind).label });
  }
  const twin = props.map((p) => ({ ...p }));
  for (const d of diffs) {
    const t = twin[d.prop], p = props[d.prop];
    if (d.kind === 'vanished') t.gone = true;
    else if (d.kind === 'recoloured') t.colour = (t.colour + 3) % 8;
    else if (d.kind === 'grown') t.s *= 1.42;
    else if (d.kind === 'flipped') t.flip = !t.flip;
    else if (d.kind === 'shifted') t.x += p.x < 320 ? 38 : -38;
    else if (d.kind === 'striped') t.striped = true;
    else if (d.kind === 'unlit') t.lit = !t.lit;
    else if (d.kind === 'doubled') t.extra = true;
    else if (d.kind === 'tilted') t.rot += 0.34;
    else if (d.kind === 'crowned') t.crowned = true;
    else if (d.kind === 'shadowless') t.shadow = false;
    else if (d.kind === 'echoed') t.echo = true;
    d.x = p.x; d.y = p.y; d.tx = t.x; d.ty = t.y; d.r = Math.max(40, 52 * p.s);
  }
  G.props = props; G.twin = twin; G.diffs = diffs;
  G.found = new Set(); G.hinted = null; G.hintsUsed = 0; G.wrong = 0;
  G.streak = 0; G.time = 150; G.moth = { t: 26, x: -60, y: 140, dim: 0 };
  G.message = `${WORLDS[world].name} — ${season.name} ${light.name.toLowerCase()}. ${want} echoes hide in the twin.`;
  paintPanels();
  persist();
}

function paintPanels() {
  const mk = (list) => {
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = SCENE_H;
    const c = cv.getContext('2d');
    paintBackdrop(c, 640, SCENE_H, WORLDS[G.world], G.season, G.light, 4242 + G.world * 131 + G.scene * 17);
    const sorted = [...list].sort((a, b) => a.y - b.y);
    for (const p of sorted) {
      if (p.gone) continue;
      if (p.echo) {
        c.save(); c.globalAlpha = 0.4; c.translate(p.x + 30, p.y - 16); c.scale(p.s, p.s);
        paintProp(c, { ...p, shadow: false }); c.restore();
      }
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot || 0); c.scale(p.s, p.s);
      paintProp(c, p); c.restore();
      if (p.extra) {
        c.save(); c.translate(p.x + 52 * p.s, p.y + 18 * p.s); c.scale(p.s * 0.62, p.s * 0.62);
        paintProp(c, { ...p, extra: false }); c.restore();
      }
    }
    // vignette so the pair reads as one painted diptych
    const v = c.createRadialGradient(320, 290, 240, 320, 290, 560);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(24,18,48,0.30)');
    c.fillStyle = v; c.fillRect(0, 0, 640, SCENE_H);
    return cv;
  };
  panelL = mk(G.props); panelR = mk(G.twin);
}

// ---- scoring / PLAN -------------------------------------------------------
const streakMult = () => 1 + Math.min(4, Math.floor(G.streak / 3));
const nextFindValue = (hinted = false) => Math.round((100 * streakMult() + Math.min(G.time, 120)) * (hinted ? 0.5 : 1));
const HINT_COST = 150, HINT_TIME = 8;
function planLine() {
  if (G.screen === 'worlds') return 'PLAN: TRAVEL → any visited world restarts at its first scene, pot kept   OR   [ESC] → back to the pair, timer and streak untouched';
  if (G.screen === 'codex') return 'PLAN: STUDY → every prop below can tell all 12 lies   OR   [ESC] → back to the pair and spend the knowledge';
  const left = G.diffs.length - G.found.size;
  if (G.screen === 'choice') {
    return `PLAN: BANK → +${G.pot.toLocaleString()} pts certain, pot safe   OR   PUSH → next scene pays ×2, a timeout halves the ${G.pot.toLocaleString()} pot`;
  }
  const afterHintScore = Math.max(0, G.score - HINT_COST);
  const afterHintTime = Math.max(0, Math.ceil(G.time) - HINT_TIME);
  return `PLAN: HINT [H] → ${afterHintScore.toLocaleString()} pts · ${fmtTime(afterHintTime)} left · streak ×${streakMult()} kept, find pays ${nextFindValue(true)}` +
    `   OR   SEARCH → next find +${nextFindValue()} pts · no cost · ${left} still hiding, Vesper in ${Math.ceil(G.moth.t)}s`;
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

function checkFeats() {
  const stats = [save.foundTotal, save.bestStreak, save.noHintClears, save.visited.length, save.swiftClears, save.banked];
  for (const f of FEATS) {
    if (!save.feats.includes(f.id) && stats[f.family] >= f.need) {
      save.feats.push(f.id);
      G.toast = { text: `FEAT EARNED — ${f.name}: ${f.what} ${f.need}`, t: 4 };
      sfx.feat();
    }
  }
  persist();
}

function findDiff(d, viaHint) {
  G.found.add(d.prop);
  const gained = nextFindValue(viaHint);
  G.score += gained; G.streak += 1;
  save.foundTotal += 1; save.bestStreak = Math.max(save.bestStreak, G.streak);
  G.hinted = null;
  G.message = `Echo ${G.found.size} of ${G.diffs.length}: the ${G.props[d.prop].kind} was ${d.label.toLowerCase()}. +${gained} pts.`;
  statusEl.textContent = G.message;
  sfx.find(G.streak);
  checkFeats();
  if (G.found.size === G.diffs.length) completeScene();
}

function completeScene() {
  const bonus = Math.ceil(G.time) * 5;
  G.score += bonus; G.pot += G.score;
  if (G.hintsUsed === 0) save.noHintClears += 1;
  if (G.time >= 60) save.swiftClears += 1;
  G.message = `Scene cleared with ${fmtTime(Math.ceil(G.time))} to spare: time bonus +${bonus}. Pot ${G.pot.toLocaleString()} — bank it or push?`;
  statusEl.textContent = G.message;
  G.screen = 'choice';
  checkFeats(); persist();
}

function advance(bank) {
  if (bank) { save.banked += G.pot; sfx.bank(); G.pot = 0; }
  let { world, scene } = G;
  scene += 1;
  if (scene >= 3) { scene = 0; world = (world + 1) % WORLDS.length; }
  save.world = world; save.scene = scene;
  G.score = 0; G.screen = 'play';
  buildLevel(world, scene);
  checkFeats();
}

function useHint() {
  const left = G.diffs.filter((d) => !G.found.has(d.prop));
  if (!left.length || G.screen !== 'play') return;
  G.score = Math.max(0, G.score - HINT_COST);
  G.time = Math.max(1, G.time - HINT_TIME);
  G.hintsUsed += 1;
  G.hinted = left[Math.floor(Math.random() * left.length)].prop;
  G.message = `A lantern gutters toward one lie. −${HINT_COST} pts, −${HINT_TIME}s; that find now pays half.`;
  statusEl.textContent = G.message;
  sfx.hint();
}

function clickScene(x, y) {
  // Vesper first: she is small, fast and worth catching.
  if (Math.hypot(x - G.moth.x, y - (TOP + G.moth.y)) < 34 && G.moth.x > 0) {
    G.score += 75; G.moth.t = 30; G.moth.x = -80;
    G.message = 'You shoo Vesper off with a sleeve. +75 pts, and she sulks for 30s.';
    statusEl.textContent = G.message;
    sfx.moth(); return;
  }
  const panel = x < 640 ? 0 : 1;
  const lx = x - panel * 640, ly = y - TOP;
  let best = null, bestD = 1e9;
  for (const d of G.diffs) {
    if (G.found.has(d.prop)) continue;
    const px = panel ? d.tx : d.x, py = panel ? d.ty : d.y;
    const dist = Math.hypot(lx - px, ly - py);
    if (dist < d.r && dist < bestD) { best = d; bestD = dist; }
  }
  if (best) { findDiff(best, G.hinted === best.prop); return; }
  G.wrong += 1; G.streak = 0; G.score = Math.max(0, G.score - 25);
  G.time = Math.max(1, G.time - 3);
  G.ripples.push({ x, y, t: 0 });
  G.message = 'No echo there. −25 pts, −3s, streak broken. Compare, then click.';
  statusEl.textContent = G.message;
  sfx.wrong();
}

// ---- rendering ------------------------------------------------------------
const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
function text(c, str, x, y, size, colour, align = 'left', weight = 700) {
  c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = colour; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(str, x, y);
}
function chip(c, x, y, str, bg, fg = '#fff', size = 14) {
  c.font = `800 ${size}px ${FONT}`;
  const w = c.measureText(str).width + 18;
  c.beginPath(); c.roundRect(x - w / 2, y - 13, w, 26, 13);
  c.fillStyle = bg; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2; c.stroke();
  text(c, str, x, y + 1, size, fg, 'center', 800);
  return w;
}

function drawTopHud(c, t) {
  const g = c.createLinearGradient(0, 0, 0, TOP);
  g.addColorStop(0, '#2b2f5e'); g.addColorStop(1, '#1b1e42');
  c.fillStyle = g; c.fillRect(0, 0, W, TOP);
  text(c, 'TWINLIGHT ATELIER', 16, 15, 19, '#ffd76b', 'left', 900);
  text(c, 'the twin that lies — ring every echo', 16, 35, 12.5, '#c9cdf5', 'left', 600);
  const world = WORLDS[G.world];
  chip(c, 430, 23, `WORLD ${G.world + 1}/${TOTALS.worlds} · ${world.name.toUpperCase()}`, '#3d427e', '#fff', 13.5);
  const left = G.diffs.length - G.found.size;
  chip(c, 782, 23, `FOUND ${G.found.size}/${G.diffs.length} · ${left} STILL HIDING`, left ? '#b83a5e' : '#2e9a62', '#fff', 14.5);
  const urgent = G.time < 30 && G.screen === 'play';
  chip(c, 1006, 23, `⏳ ${fmtTime(Math.ceil(G.time))}`, urgent && Math.sin(t * 8) > 0 ? '#d64545' : '#3d427e', '#fff', 16);
  text(c, `${(G.pot + (G.screen === 'choice' ? 0 : G.score)).toLocaleString()} pts`, 1264, 15, 19, '#fff', 'right', 900);
  text(c, `streak ×${streakMult()} · pot ${G.pot.toLocaleString()} · banked ${save.banked.toLocaleString()}`, 1264, 35, 12.5, '#c9cdf5', 'right', 600);
}

function drawBricks(c) {
  c.fillStyle = '#1b1e42'; c.fillRect(0, BRICK_Y, W, H - BRICK_Y);
  const bricks = [
    [TOTALS.sceneForms, 'SCENE FORMS', `${save.seenForms.length} seen`],
    [TOTALS.diffForms, 'DIFFERENCE FORMS', `${TOTALS.props} props × 12 lies`],
    [TOTALS.echoes, 'CAMPAIGN ECHOES', `${save.foundTotal} found`],
    [TOTALS.feats, 'FEATS', `${save.feats.length} earned`],
    [TOTALS.worlds, 'NAMED WORLDS', `${save.visited.length} visited`],
  ];
  const bw = W / bricks.length;
  bricks.forEach(([n, label, sub], i) => {
    const x = i * bw;
    c.fillStyle = i % 2 ? '#23275a' : '#2b2f66';
    c.beginPath(); c.roundRect(x + 5, BRICK_Y + 5, bw - 10, H - BRICK_Y - 10, 9); c.fill();
    c.strokeStyle = 'rgba(255,215,107,0.5)'; c.lineWidth = 1.6; c.stroke();
    text(c, String(n), x + bw / 2, BRICK_Y + 19, 27, '#ffd76b', 'center', 900);
    text(c, label, x + bw / 2, BRICK_Y + 37, 12.5, '#fff', 'center', 800);
    text(c, sub, x + bw / 2, BRICK_Y + 49, 10.5, '#aab0e8', 'center', 600);
  });
}

function drawPlan(c) {
  c.fillStyle = 'rgba(20,22,52,0.94)'; c.fillRect(0, PLAN_Y, W, BRICK_Y - PLAN_Y);
  c.fillStyle = '#ffd76b'; c.fillRect(0, PLAN_Y, W, 2.5);
  text(c, planLine(), 16, PLAN_Y + 17, 15.5, '#fff7dd', 'left', 700);
}

const LINE_COLOURS = ['#ff5d8f', '#ffd23f', '#3ae0c8', '#ff8c42', '#8ec9ff', '#c39bff', '#7be382', '#ff6b6b', '#4dd0e1', '#f9a8d4', '#a3e635', '#fbbf24'];
function drawScene(c, t) {
  c.drawImage(panelL, 0, TOP);
  c.drawImage(panelR, 640, TOP);
  // centre seam: a stitched spine, like a picture book
  c.fillStyle = 'rgba(27,30,66,0.92)'; c.fillRect(636, TOP, 8, SCENE_H);
  c.strokeStyle = '#ffd76b'; c.lineWidth = 2; c.setLineDash([7, 7]);
  c.beginPath(); c.moveTo(640, TOP); c.lineTo(640, TOP + SCENE_H); c.stroke(); c.setLineDash([]);
  chip(c, 86, TOP + 24, '◀ THE ORIGINAL', 'rgba(27,30,66,0.88)', '#ffd76b', 13.5);
  chip(c, 1194, TOP + 24, 'THE TWIN THAT LIES ▶', 'rgba(140,35,70,0.9)', '#fff', 13.5);
  // relation lines: ring to ring across the seam, numbered and labelled
  let n = 0;
  for (const d of G.diffs) {
    if (!G.found.has(d.prop)) continue;
    n += 1;
    const col = LINE_COLOURS[(n - 1) % LINE_COLOURS.length];
    const x1 = d.x, y1 = TOP + d.y, x2 = 640 + d.tx, y2 = TOP + d.ty;
    c.strokeStyle = col; c.lineWidth = 3.2; c.setLineDash([9, 6]);
    c.beginPath(); c.moveTo(x1, y1);
    c.quadraticCurveTo(640, Math.min(y1, y2) - 46, x2, y2); c.stroke(); c.setLineDash([]);
    for (const [x, y] of [[x1, y1], [x2, y2]]) {
      c.beginPath(); c.arc(x, y, d.r * 0.82, 0, Math.PI * 2);
      c.strokeStyle = col; c.lineWidth = 4.5; c.stroke();
      c.beginPath(); c.arc(x, y, d.r * 0.82 + 5, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.arc(x, y - d.r * 0.82, 13, 0, Math.PI * 2);
      c.fillStyle = col; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.stroke();
      text(c, String(n), x, y - d.r * 0.82 + 1, 15, '#26203a', 'center', 900);
    }
    chip(c, Math.min(1210, Math.max(70, x2)), Math.min(TOP + SCENE_H - 20, y2 + d.r * 0.82 + 20),
      `${n} · ${d.label}`, 'rgba(27,30,66,0.92)', col, 12.5);
  }
  // hinted lie pulses in both pictures
  if (G.hinted !== null) {
    const d = G.diffs.find((k) => k.prop === G.hinted);
    if (d) for (const [x, y] of [[d.x, TOP + d.y], [640 + d.tx, TOP + d.ty]]) {
      const r = d.r * (0.9 + Math.sin(t * 5) * 0.14);
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
      c.strokeStyle = '#ffd76b'; c.lineWidth = 4; c.setLineDash([6, 7]); c.stroke(); c.setLineDash([]);
    }
  }
  // wrong-click ripples
  for (const r of G.ripples) {
    c.beginPath(); c.arc(r.x, r.y, 10 + r.t * 46, 0, Math.PI * 2);
    c.strokeStyle = `rgba(255,90,90,${Math.max(0, 0.9 - r.t)})`; c.lineWidth = 3.4; c.stroke();
    text(c, '✕', r.x, r.y, 24, `rgba(255,90,90,${Math.max(0, 1 - r.t)})`, 'center', 900);
  }
  drawMoth(c, t);
  if (G.moth.dim > 0) { c.fillStyle = `rgba(18,16,48,${Math.min(0.42, G.moth.dim * 0.2)})`; c.fillRect(0, TOP, W, SCENE_H); }
  // keeper's in-scene note, bottom-left of the original
  const world = WORLDS[G.world];
  c.font = `700 13px ${FONT}`;
  const note = `${world.keeper}: “${world.motto}”`;
  const nw = c.measureText(note).width + 22;
  c.beginPath(); c.roundRect(12, TOP + SCENE_H - 42, nw, 30, 9);
  c.fillStyle = 'rgba(255,250,235,0.93)'; c.fill();
  c.strokeStyle = 'rgba(90,70,40,0.5)'; c.lineWidth = 1.6; c.stroke();
  text(c, note, 23, TOP + SCENE_H - 26, 13, '#4a3a20', 'left', 700);
  // magnifier lens follows the mouse over either picture
  if (G.screen === 'play' && G.mouse.y > TOP && G.mouse.y < PLAN_Y) {
    const panel = G.mouse.x < 640 ? panelL : panelR;
    const lx = G.mouse.x - (G.mouse.x < 640 ? 0 : 640), ly = G.mouse.y - TOP, R = 62, zoom = 1.9;
    c.save();
    c.beginPath(); c.arc(G.mouse.x, G.mouse.y, R, 0, Math.PI * 2); c.clip();
    c.drawImage(panel, lx - R / zoom, ly - R / zoom, (2 * R) / zoom, (2 * R) / zoom,
      G.mouse.x - R, G.mouse.y - R, 2 * R, 2 * R);
    c.restore();
    c.beginPath(); c.arc(G.mouse.x, G.mouse.y, R, 0, Math.PI * 2);
    c.strokeStyle = '#ffd76b'; c.lineWidth = 4; c.stroke();
    c.strokeStyle = 'rgba(38,32,54,0.8)'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(G.mouse.x + R * 0.72, G.mouse.y + R * 0.72);
    c.lineTo(G.mouse.x + R * 1.12, G.mouse.y + R * 1.12); c.stroke();
  }
}

function drawMoth(c, t) {
  if (G.screen !== 'play') return;
  const { x, y } = G.moth;
  if (x < -40) return;
  const my = TOP + y + Math.sin(t * 3.1) * 12;
  const flap = Math.sin(t * 26) * 0.55;
  c.save(); c.translate(x, my);
  for (const s of [-1, 1]) {
    c.save(); c.scale(s, 1); c.rotate(-0.5 - flap);
    c.beginPath(); c.ellipse(20, -6, 24, 12, -0.5, 0, Math.PI * 2);
    c.fillStyle = 'rgba(195,155,255,0.92)'; c.fill();
    c.strokeStyle = 'rgba(70,45,120,0.8)'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.ellipse(15, 8, 16, 9, 0.5, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,183,213,0.9)'; c.fill(); c.stroke();
    ellipseEye(c, 24, -10);
    c.restore();
  }
  c.beginPath(); c.ellipse(0, 0, 9, 17, 0, 0, Math.PI * 2);
  c.fillStyle = '#4a3566'; c.fill();
  c.beginPath(); c.arc(0, -17, 8, 0, Math.PI * 2); c.fillStyle = '#5d4480'; c.fill();
  c.fillStyle = '#ffd76b';
  c.beginPath(); c.arc(-3.4, -18, 2.2, 0, Math.PI * 2); c.arc(3.4, -18, 2.2, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#4a3566'; c.lineWidth = 2.2;
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 3, -23); c.quadraticCurveTo(s * 14, -36, s * 20, -32); c.stroke(); }
  c.restore();
  // two-step intent, tied to the moth herself
  const stealIn = Math.max(0, Math.ceil(G.moth.t));
  chip(c, Math.min(1150, Math.max(130, x)), my - 58,
    `VESPER · NEXT steals 8s in ${stealIn}s → THEN dims the lamps · click her +75`,
    'rgba(74,53,102,0.94)', '#ffd7f2', 13);
}
function ellipseEye(c, x, y) {
  c.beginPath(); c.ellipse(x, y, 6, 6, 0, 0, Math.PI * 2); c.fillStyle = '#ffd76b'; c.fill();
  c.beginPath(); c.ellipse(x, y, 3, 3, 0, 0, Math.PI * 2); c.fillStyle = '#4a3566'; c.fill();
}

function drawWorlds(c, t) {
  const g = c.createLinearGradient(0, TOP, 0, PLAN_Y);
  g.addColorStop(0, '#8ec9e8'); g.addColorStop(0.55, '#cdeecf'); g.addColorStop(1, '#7fc98a');
  c.fillStyle = g; c.fillRect(0, TOP, W, SCENE_H);
  const R = rng(99);
  for (let i = 0; i < 60; i++) { // painted hills texture
    c.beginPath(); c.ellipse(R() * W, TOP + R() * SCENE_H, 60 + R() * 130, 22 + R() * 40, 0, 0, Math.PI * 2);
    c.fillStyle = `rgba(${60 + R() * 60},${150 + R() * 60},90,0.16)`; c.fill();
  }
  // winding road through all twelve worlds
  const pts = WORLDS.map((_, i) => ({
    x: 158 + (i % 4) * 322 + (Math.floor(i / 4) % 2 ? 26 : -14),
    y: TOP + 105 + Math.floor(i / 4) * 185,
  }));
  // snake order
  const order = [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11];
  c.strokeStyle = 'rgba(255,250,230,0.95)'; c.lineWidth = 17; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); order.forEach((wi, i) => { const p = pts[wi]; i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); c.stroke();
  c.strokeStyle = '#c98f4e'; c.lineWidth = 3; c.setLineDash([12, 12]);
  c.beginPath(); order.forEach((wi, i) => { const p = pts[wi]; i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); }); c.stroke(); c.setLineDash([]);
  G.buttons = [];
  WORLDS.forEach((world, i) => {
    const p = pts[i], unlocked = i <= save.maxWorld, here = i === G.world;
    const bob = here ? Math.sin(t * 3) * 4 : 0;
    c.beginPath(); c.arc(p.x, p.y + bob, 47, 0, Math.PI * 2);
    const gg = c.createRadialGradient(p.x - 16, p.y - 18 + bob, 8, p.x, p.y + bob, 52);
    gg.addColorStop(0, '#ffffff'); gg.addColorStop(1, unlocked ? world.accent : '#8a90a8');
    c.fillStyle = gg; c.fill();
    c.strokeStyle = here ? '#ffd76b' : 'rgba(38,32,54,0.65)'; c.lineWidth = here ? 6 : 3; c.stroke();
    c.save(); c.translate(p.x, p.y + bob + 4); c.scale(0.72, 0.72);
    paintProp(c, { kind: PROPS[(i * 7) % PROPS.length], colour: i % 8, flip: false, lit: true, striped: false, crowned: here, shadow: false });
    c.restore();
    text(c, String(i + 1), p.x - 38, p.y - 40 + bob, 17, '#26203a', 'center', 900);
    chip(c, p.x, p.y + 66, world.name, unlocked ? 'rgba(27,30,66,0.92)' : 'rgba(90,95,115,0.92)', '#fff', 13.5);
    text(c, unlocked ? `${world.keeper} · 3 scenes · ${[0, 1, 2].reduce((s, si) => s + echoesInScene(i, si), 0)} echoes` : 'locked — clear the world before',
      p.x, p.y + 90, 12, '#33402e', 'center', 700);
    if (unlocked) G.buttons.push({ x: p.x - 52, y: p.y - 52, w: 104, h: 104, action: () => { G.score = 0; G.screen = 'play'; buildLevel(i, 0); } });
  });
  chip(c, 640, TOP + 28, `THE TWELVE WORLDS · ${save.visited.length}/${TOTALS.worlds} VISITED · ${TOTALS.sceneForms} SCENE FORMS (12 × 4 SEASONS × 3 LIGHTS) — CLICK A WORLD TO TRAVEL · [ESC] BACK`,
    'rgba(27,30,66,0.92)', '#ffd76b', 14);
}

function drawCodex(c) {
  const g = c.createLinearGradient(0, TOP, 0, PLAN_Y);
  g.addColorStop(0, '#5b4636'); g.addColorStop(1, '#3d2c20');
  c.fillStyle = g; c.fillRect(0, TOP, W, SCENE_H);
  chip(c, 640, TOP + 26, `THE ATELIER CODEX · ${TOTALS.props} PROP FAMILIES × 12 LIES = ${TOTALS.diffForms} DIFFERENCE FORMS · FEATS ${save.feats.length}/${TOTALS.feats} · [ESC] BACK`,
    'rgba(27,30,66,0.94)', '#ffd76b', 14.5);
  // shelves of every prop the painter knows
  PROPS.forEach((kind, i) => {
    const col = i % 7, row = Math.floor(i / 7);
    const x = 96 + col * 182, y = TOP + 102 + row * 100;
    c.beginPath(); c.roundRect(x - 80, y - 46, 160, 92, 12);
    c.fillStyle = 'rgba(255,248,230,0.96)'; c.fill();
    c.strokeStyle = 'rgba(120,85,45,0.7)'; c.lineWidth = 2.4; c.stroke();
    c.save(); c.translate(x - 36, y + 4); c.scale(0.68, 0.68);
    paintProp(c, { kind, colour: i % 8, flip: false, lit: true, striped: i % 5 === 0, crowned: i % 7 === 0, shadow: true });
    c.restore();
    text(c, kind.toUpperCase(), x + 30, y - 16, 14.5, '#4a3a20', 'center', 900);
    text(c, '12 lies', x + 30, y + 4, 12, '#8a6b45', 'center', 700);
    text(c, DIFF_KINDS[i % 12].label, x + 30, y + 22, 11.5, '#b83a5e', 'center', 800);
  });
  // the twelve lies, as labelled chips along the bottom shelf
  const SHORT = ['gone', 'new colour', 'bigger', 'faces away', 'moved', 'pattern', 'light out', 'two now', 'leans', 'hat on top', 'shadow gone', 'pale echo'];
  DIFF_KINDS.forEach((k, i) => {
    const x = 112 + (i % 6) * 212, y = TOP + 498 + Math.floor(i / 6) * 38;
    chip(c, x, y, `${k.label} · ${SHORT[i]}`, 'rgba(255,248,230,0.95)', '#4a3a20', 12);
  });
  // feat ribbons
  const earned = FEATS.filter((f) => save.feats.includes(f.id)).slice(-6);
  text(c, earned.length ? `Latest feats: ${earned.map((f) => f.name).join(' · ')}` : 'No feats yet — find echoes, keep streaks, bank points.',
    640, TOP + SCENE_H - 12, 13.5, '#ffe9c4', 'center', 700);
}

function drawChoice(c, t) {
  drawScene(c, t);
  c.fillStyle = 'rgba(20,18,48,0.45)'; c.fillRect(0, TOP, W, SCENE_H);
  chip(c, 640, TOP + 52, `SCENE CLEARED · ALL ${G.diffs.length} ECHOES RINGED · POT ${G.pot.toLocaleString()} PTS UNBANKED`,
    'rgba(27,30,66,0.95)', '#ffd76b', 16);
  const cards = [
    { x: 330, title: 'BANK IT  [B]', big: `+${G.pot.toLocaleString()} pts`, sub: 'certain · pot safe · next scene fresh', col: '#2e9a62', action: () => advance(true) },
    { x: 950, title: 'PUSH DEEPER  [P]', big: 'next scene ×2', sub: `a timeout halves the ${G.pot.toLocaleString()} pot`, col: '#b83a5e', action: () => advance(false) },
  ];
  G.buttons = [];
  for (const card of cards) {
    const y = TOP + 300 + Math.sin(t * 2.4 + card.x) * 4;
    c.beginPath(); c.roundRect(card.x - 215, y - 92, 430, 184, 20);
    c.fillStyle = 'rgba(255,250,238,0.97)'; c.fill();
    c.strokeStyle = card.col; c.lineWidth = 6; c.stroke();
    text(c, card.title, card.x, y - 56, 21, card.col, 'center', 900);
    text(c, card.big, card.x, y - 8, 40, '#26203a', 'center', 900);
    text(c, card.sub, card.x, y + 38, 16, '#5a5470', 'center', 700);
    G.buttons.push({ x: card.x - 215, y: y - 92, w: 430, h: 184, action: card.action });
  }
}

function drawToast(c) {
  if (!G.toast) return;
  chip(c, 640, TOP + SCENE_H - 66, `★ ${G.toast.text}`, 'rgba(184,58,94,0.95)', '#fff', 15);
}

function frame(now) {
  const t = now / 1000;
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#14163a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  if (G.screen === 'worlds') drawWorlds(ctx, t);
  else if (G.screen === 'codex') { G.buttons = []; drawCodex(ctx); }
  else if (G.screen === 'choice') drawChoice(ctx, t);
  else { G.buttons = []; drawScene(ctx, t); }
  drawTopHud(ctx, t);
  drawPlan(ctx);
  drawBricks(ctx);
  drawToast(ctx);
  requestAnimationFrame(frame);
}

// ---- simulation -----------------------------------------------------------
let last = performance.now();
setInterval(() => {
  const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (G.toast) { G.toast.t -= dt; if (G.toast.t <= 0) G.toast = null; }
  G.ripples = G.ripples.filter((r) => (r.t += dt) < 1);
  if (G.screen !== 'play' || G.demo) return;
  G.time -= dt;
  G.moth.t -= dt;
  G.moth.x = -60 + (1 - Math.max(0, G.moth.t) / 30) * (W + 120);
  G.moth.y = 130 + Math.sin(now / 900) * 46;
  if (G.moth.dim > 0) G.moth.dim -= dt;
  if (G.moth.t <= 0) {
    G.time = Math.max(1, G.time - 8);
    G.moth.t = 30; G.moth.dim = 3;
    G.message = 'Vesper stole 8 seconds and dimmed the lamps. Click her next crossing (+75).';
    sfx.steal();
  }
  if (G.time <= 0) {
    const lost = Math.floor(G.pot / 2);
    G.pot -= lost; G.score = 0;
    G.message = `Dusk fell. The unbanked pot lost ${lost.toLocaleString()} pts; ${G.pot.toLocaleString()} remains. Try the scene again.`;
    buildLevel(G.world, G.scene, 1);
  }
}, 50);

// ---- input ----------------------------------------------------------------
function toGame(ev) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  return {
    x: (ev.clientX - rect.left - (rect.width - W * scale) / 2) / scale,
    y: (ev.clientY - rect.top - (rect.height - H * scale) / 2) / scale,
  };
}
canvas.addEventListener('pointermove', (ev) => { G.mouse = toGame(ev); });
canvas.addEventListener('pointerdown', (ev) => {
  const { x, y } = toGame(ev);
  for (const b of G.buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { sfx.click(); b.action(); return; }
  }
  if (G.screen === 'play' && y > TOP && y < PLAN_Y) clickScene(x, y);
});
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'h') useHint();
  else if (k === 'm') { toggleMute(); G.message = muted ? 'Sound off.' : 'Sound on.'; }
  else if (k === 'c') G.screen = G.screen === 'codex' ? 'play' : 'codex';
  else if (k === 'w') G.screen = G.screen === 'worlds' ? 'play' : 'worlds';
  else if (k === 'escape') { if (G.screen === 'codex' || G.screen === 'worlds') G.screen = 'play'; }
  else if (k === 'b' && G.screen === 'choice') advance(true);
  else if (k === 'p' && G.screen === 'choice') advance(false);
  else if (k === 'r' && G.screen === 'play') { G.score = 0; buildLevel(G.world, G.scene, 1); }
});
function resize() {
  canvas.width = Math.round(window.innerWidth * Math.min(2, window.devicePixelRatio || 1));
  canvas.height = Math.round(window.innerHeight * Math.min(2, window.devicePixelRatio || 1));
}
window.addEventListener('resize', resize);
resize();

// ---- screenshot staging (?shot=cover|worlds|codex|choice) -----------------
// Stages a real late-game state through the same rules: echoes are found via
// findDiff, so score, streak, lines and labels are what play produces.
function stageShot(name) {
  G.demo = true;
  save.maxWorld = 11; save.visited = WORLDS.map((_, i) => i);
  save.foundTotal = 213; save.banked = 18450; save.bestStreak = 9;
  save.feats = FEATS.slice(0, 19).map((f) => f.id);
  save.seenForms = Array.from({ length: 97 }, (_, i) => `form-${i}`);
  buildLevel(8, 2); // River Festival, third scene: 11 echoes
  G.pot = 3260;
  const findN = name === 'choice' ? G.diffs.length : 7;
  for (let i = 0; i < findN; i++) {
    G.time = 132 - i * 9;
    if (i === findN - 1 && name !== 'choice') G.time = 74;
    findDiff(G.diffs[i], false);
  }
  if (name === 'choice') { G.screen = 'choice'; }
  else {
    G.screen = name === 'worlds' ? 'worlds' : name === 'codex' ? 'codex' : 'play';
    G.time = 74; G.moth.t = 11; G.moth.x = 880; G.moth.y = 128;
    G.mouse = { x: 1178, y: 566 };
  }
  G.toast = null;
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(shot);
else buildLevel(Math.min(save.world, WORLDS.length - 1), save.scene % 3);
statusEl.textContent = G.message;
requestAnimationFrame(frame);
