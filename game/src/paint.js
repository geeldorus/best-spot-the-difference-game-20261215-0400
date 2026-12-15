// The painter: layered, textured, full-bleed scenes drawn with canvas paths.
// A scene is painted into an offscreen panel once; the twin panel is the same
// painting with the lying props altered, so every difference is a real prop.

import { PALETTE } from './data.js';

export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const INK = 'rgba(38,32,54,0.55)';
function grad(c, x, y, r, inner, outer) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r * 1.25);
  g.addColorStop(0, inner); g.addColorStop(1, outer);
  return g;
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}
function body(c, hex, r) { return grad(c, 0, 0, r, shade(hex, 1.35), shade(hex, 0.72)); }
function outline(c, w = 2.2) { c.strokeStyle = INK; c.lineWidth = w; c.stroke(); }
function ellipse(c, x, y, rx, ry, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function tri(c, x1, y1, x2, y2, x3, y3, fill) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function rrect(c, x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function glow(c, x, y, r, colour) {
  const g = c.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, colour); g.addColorStop(1, 'rgba(255,200,80,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}

// ---- backdrop -------------------------------------------------------------
export function paintBackdrop(c, W, H, world, season, light, seed) {
  const R = rng(seed);
  const sky = c.createLinearGradient(0, 0, 0, H * 0.72);
  sky.addColorStop(0, light.sky[2]); sky.addColorStop(0.55, light.sky[1]); sky.addColorStop(1, light.sky[0]);
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  // sun / moon with halo
  const sx = W * 0.78, sy = H * light.sunY;
  glow(c, sx, sy, 120, light.id === 'dusk' ? 'rgba(255,160,90,0.55)' : 'rgba(255,240,180,0.6)');
  ellipse(c, sx, sy, 34, 34, grad(c, sx, sy, 34, '#fffdf2', light.sun));
  if (light.id === 'dusk') { ellipse(c, sx - 16, sy - 8, 30, 30, 'rgba(70,60,130,0.35)'); }
  // clouds: layered puffs with warm underbellies
  for (let i = 0; i < 7; i++) {
    const cx = R() * W, cy = 26 + R() * H * 0.3, s = 0.6 + R() * 1.1;
    c.fillStyle = light.id === 'dusk' ? 'rgba(255,190,200,0.75)' : 'rgba(255,255,255,0.88)';
    for (const [dx, dy, r] of [[0, 0, 30], [-30, 8, 22], [30, 8, 24], [-12, -12, 20], [16, -10, 18]]) {
      ellipse(c, cx + dx * s, cy + dy * s, r * s, r * 0.62 * s, c.fillStyle);
    }
    c.fillStyle = 'rgba(255,170,150,0.35)';
    ellipse(c, cx, cy + 14 * s, 44 * s, 10 * s, c.fillStyle);
  }
  // distant birds
  c.strokeStyle = 'rgba(40,40,70,0.6)'; c.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const bx = R() * W, by = 40 + R() * 130, s = 5 + R() * 5;
    c.beginPath(); c.moveTo(bx - s, by); c.quadraticCurveTo(bx - s / 2, by - s * 0.8, bx, by);
    c.quadraticCurveTo(bx + s / 2, by - s * 0.8, bx + s, by); c.stroke();
  }
  const horizon = H * 0.60;
  paintFar(c, W, horizon, world, light, R);
  paintGround(c, W, H, horizon, world, season, light, R);
  // painterly brush strokes over everything
  c.globalAlpha = 0.05;
  for (let i = 0; i < 260; i++) {
    c.strokeStyle = R() > 0.5 ? '#ffffff' : '#2a2450';
    c.lineWidth = 2 + R() * 5;
    const x = R() * W, y = R() * H, len = 14 + R() * 42;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y + (R() - 0.5) * 7); c.stroke();
  }
  c.globalAlpha = 1;
  c.fillStyle = season.tint; c.fillRect(0, 0, W, H);
  c.fillStyle = light.shade; c.fillRect(0, 0, W, H);
}

function paintFar(c, W, horizon, world, light, R) {
  const dusk = light.id === 'dusk';
  if (world.far === 'town') {
    let x = -10;
    while (x < W + 20) {
      const bw = 52 + R() * 62, bh = 90 + R() * 150;
      const wall = dusk ? shade(world.wall, 0.55) : world.wall;
      rrect(c, x, horizon - bh, bw, bh + 8, 3, grad(c, x + bw / 2, horizon - bh / 2, bw, shade(world.wall, dusk ? 0.75 : 1.12), wall));
      tri(c, x - 6, horizon - bh, x + bw / 2, horizon - bh - 30 - R() * 22, x + bw + 6, horizon - bh,
        grad(c, x + bw / 2, horizon - bh, bw * 0.7, shade(world.roof, 1.25), shade(world.roof, 0.7)));
      // windows, some lit
      for (let wy = horizon - bh + 18; wy < horizon - 16; wy += 30) {
        for (let wx = x + 10; wx < x + bw - 12; wx += 24) {
          const lit = R() > (dusk ? 0.35 : 0.8);
          rrect(c, wx, wy, 13, 17, 5, lit ? '#ffd76b' : 'rgba(70,90,130,0.75)');
          if (lit) glow(c, wx + 6, wy + 8, 20, 'rgba(255,205,90,0.5)');
        }
      }
      x += bw + 4 + R() * 14;
    }
  } else if (world.far === 'pines' || world.far === 'peaks' || world.far === 'cliffs') {
    for (let layer = 0; layer < 2; layer++) {
      const base = horizon + layer * 16, amp = (world.far === 'pines' ? 90 : 170) - layer * 40;
      const col = world.far === 'pines'
        ? (layer ? '#2e6b4f' : '#5b9a78')
        : (layer ? '#6b7fae' : '#a9bde0');
      c.beginPath(); c.moveTo(0, base);
      let x = 0;
      while (x < W) {
        const step = 60 + R() * 90, peak = base - amp * (0.45 + R() * 0.75);
        c.lineTo(x + step / 2, peak); c.lineTo(x + step, base - R() * 26);
        if (world.far !== 'pines' && layer === 0) {
          tri(c, x + step / 2 - 16, peak + 26, x + step / 2, peak, x + step / 2 + 16, peak + 26, 'rgba(255,255,255,0.9)');
        }
        x += step;
      }
      c.lineTo(W, base + 30); c.lineTo(0, base + 30); c.closePath();
      c.fillStyle = grad(c, W / 2, base - amp / 2, W * 0.7, shade(col.startsWith('#') ? col : '#6b7fae', 1.25), col);
      c.fill();
    }
    if (world.far === 'pines') {
      for (let i = 0; i < 26; i++) {
        const x = R() * W, y = horizon - 6 - R() * 40, s = 0.7 + R();
        pine(c, x, y, s, dusk ? '#1f4d38' : '#2e7a55');
      }
    }
  } else if (world.far === 'dunes') {
    for (let layer = 0; layer < 3; layer++) {
      c.beginPath(); c.moveTo(0, horizon + layer * 22);
      for (let x = 0; x <= W; x += 40) {
        c.lineTo(x, horizon + layer * 22 - Math.sin(x / 130 + layer * 2.1) * (34 - layer * 8) - R() * 6);
      }
      c.lineTo(W, horizon + 90); c.lineTo(0, horizon + 90); c.closePath();
      c.fillStyle = ['#f2c184', '#e8a860', '#d98e42'][layer]; c.fill();
    }
  } else { // hills
    for (let layer = 0; layer < 2; layer++) {
      c.beginPath(); c.moveTo(0, horizon + layer * 26);
      for (let x = 0; x <= W; x += 36) {
        c.lineTo(x, horizon + layer * 26 - 46 - Math.sin(x / 110 + layer * 1.7) * 40 - R() * 8);
      }
      c.lineTo(W, horizon + 90); c.lineTo(0, horizon + 90); c.closePath();
      c.fillStyle = grad(c, W / 2, horizon, W * 0.7, layer ? '#79c98a' : '#a8dcb0', layer ? '#3f8f5f' : '#6db584');
      c.fill();
    }
  }
}

function pine(c, x, y, s, col) {
  c.fillStyle = '#5b4636'; c.fillRect(x - 3 * s, y - 14 * s, 6 * s, 14 * s);
  for (let i = 0; i < 3; i++) {
    tri(c, x - (26 - i * 6) * s, y - 12 * s - i * 20 * s, x, y - 52 * s - i * 20 * s,
      x + (26 - i * 6) * s, y - 12 * s - i * 20 * s, shade(col, 1 + i * 0.14));
  }
}

function paintGround(c, W, H, horizon, world, season, light, R) {
  const top = horizon + 6;
  const palettes = {
    water: ['#7fd4e8', '#2e7ab8'], grass: ['#8fd694', '#3f9a58'],
    sand: ['#f7d9a0', '#e0a458'], snow: ['#ffffff', '#c9dcf2'], stone: ['#d8c8b0', '#9a8468'],
  };
  const [a, b] = palettes[world.ground];
  const g = c.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, light.id === 'dusk' ? shade(a, 0.72) : a);
  g.addColorStop(1, light.id === 'dusk' ? shade(b, 0.66) : b);
  c.fillStyle = g; c.fillRect(0, top, W, H - top);
  if (world.ground === 'water') {
    for (let i = 0; i < 90; i++) {
      const y = top + 8 + R() * (H - top - 16), x = R() * W, len = 16 + R() * 54;
      c.strokeStyle = R() > 0.72 ? 'rgba(255,230,160,0.75)' : 'rgba(255,255,255,0.5)';
      c.lineWidth = 2 + R() * 2;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + len / 2, y - 3, x + len, y); c.stroke();
    }
  } else if (world.ground === 'stone') {
    c.strokeStyle = 'rgba(90,70,50,0.35)'; c.lineWidth = 2;
    for (let y = top + 26; y < H; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y + 6); c.stroke(); }
    for (let i = 0; i < 40; i++) {
      const x = R() * W, y = top + R() * (H - top);
      ellipse(c, x, y, 18 + R() * 26, 7 + R() * 7, 'rgba(255,255,255,0.16)');
    }
  } else {
    for (let i = 0; i < 130; i++) {
      const x = R() * W, y = top + 6 + R() * (H - top - 10);
      if (world.ground === 'grass') {
        c.strokeStyle = R() > 0.5 ? 'rgba(30,110,55,0.65)' : 'rgba(190,255,190,0.6)';
        c.lineWidth = 2;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 3, y - 11, x + 7, y - 15); c.stroke();
        if (R() > 0.86) ellipse(c, x + 7, y - 16, 4, 4, PALETTE[Math.floor(R() * PALETTE.length)]);
      } else {
        ellipse(c, x, y, 12 + R() * 30, 4 + R() * 6, 'rgba(255,255,255,0.28)');
      }
    }
  }
  // season particles drifting in the air
  c.fillStyle = season.particle;
  for (let i = 0; i < 46; i++) {
    c.globalAlpha = 0.35 + R() * 0.55;
    ellipse(c, R() * W, R() * H * 0.85, 2.4 + R() * 3.4, 2 + R() * 2.6, season.particle);
  }
  c.globalAlpha = 1;
}

// ---- props ----------------------------------------------------------------
// Each prop is drawn centred on (0,0) at unit size ~64px, scaled by p.s.
// p: {kind, colour (palette index), flip, lit, striped, crowned, shadow}
export function paintProp(c, p) {
  const col = PALETTE[p.colour % PALETTE.length];
  const col2 = PALETTE[(p.colour + 3) % PALETTE.length];
  c.save();
  if (p.flip) c.scale(-1, 1);
  if (p.shadow !== false) ellipse(c, 0, 30, 30, 8, 'rgba(30,30,60,0.28)');
  const draw = PROPS_DRAW[p.kind] || PROPS_DRAW.lantern;
  draw(c, col, col2, p);
  if (p.striped) {
    c.save();
    c.beginPath(); c.rect(-34, -40, 68, 76); c.clip();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 7;
    for (let i = -3; i < 4; i++) {
      c.beginPath(); c.moveTo(i * 18 - 20, 38); c.lineTo(i * 18 + 14, -40); c.stroke();
    }
    c.restore();
  }
  if (p.crowned) {
    tri(c, -16, -38, -16, -56, -6, -44, '#ffd23f');
    tri(c, -6, -44, 0, -60, 7, -44, '#ffd23f');
    tri(c, 7, -44, 16, -56, 16, -38, '#ffd23f');
    rrect(c, -16, -40, 32, 7, 2, '#f0a818'); outline(c, 1.6);
    ellipse(c, 0, -36, 4, 4, '#ff5d8f');
  }
  c.restore();
}

function eyes(c, x, y, gap = 9) {
  ellipse(c, x - gap, y, 3.4, 4.4, '#26203a');
  ellipse(c, x + gap, y, 3.4, 4.4, '#26203a');
  ellipse(c, x - gap + 1.2, y - 1.6, 1.3, 1.6, '#fff');
  ellipse(c, x + gap + 1.2, y - 1.6, 1.3, 1.6, '#fff');
}
function cheeks(c, x, y, gap = 17) {
  ellipse(c, x - gap, y, 6, 4, 'rgba(255,120,150,0.55)');
  ellipse(c, x + gap, y, 6, 4, 'rgba(255,120,150,0.55)');
}

const PROPS_DRAW = {
  lantern(c, col, col2, p) {
    if (p.lit) glow(c, 0, 0, 62, 'rgba(255,205,90,0.75)');
    c.strokeStyle = '#4a3a5a'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, -46); c.lineTo(0, -30); c.stroke();
    ellipse(c, 0, 0, 24, 30, body(c, col, 30)); outline(c);
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2.4;
    for (const dx of [-14, 0, 14]) {
      c.beginPath(); c.moveTo(dx, -27); c.quadraticCurveTo(dx * 1.5, 0, dx, 27); c.stroke();
    }
    rrect(c, -13, -36, 26, 9, 3, '#4a3a5a'); rrect(c, -13, 27, 26, 9, 3, '#4a3a5a');
    ellipse(c, 0, 0, 8, 12, p.lit ? '#fff3b0' : shade(col2, 0.8));
    c.strokeStyle = col2; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, 36); c.lineTo(0, 48); c.stroke();
    ellipse(c, 0, 50, 4, 6, col2);
  },
  boat(c, col, col2) {
    c.strokeStyle = '#6b4a2e'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(0, 8); c.lineTo(0, -44); c.stroke();
    tri(c, 3, -44, 3, 4, 34, 4, body(c, col, 30)); outline(c);
    tri(c, -3, -38, -3, 4, -28, 4, body(c, '#ffffff', 26)); outline(c);
    tri(c, 0, -44, 16, -50, 0, -54, col2);
    c.beginPath(); c.moveTo(-40, 10); c.lineTo(40, 10); c.lineTo(28, 30); c.lineTo(-28, 30); c.closePath();
    c.fillStyle = body(c, col2, 34); c.fill(); outline(c);
    rrect(c, -40, 6, 80, 8, 3, '#8c5a2e');
    ellipse(c, -14, 20, 6, 6, '#fff'); ellipse(c, 10, 20, 6, 6, '#fff');
    ellipse(c, -14, 20, 3, 3, '#26203a'); ellipse(c, 10, 20, 3, 3, '#26203a');
  },
  cat(c, col, col2) {
    c.strokeStyle = shade(col, 0.85); c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(22, 24); c.quadraticCurveTo(46, 10, 40, -16); c.stroke();
    ellipse(c, 0, 14, 26, 20, body(c, col, 28)); outline(c);
    tri(c, -22, -18, -26, -40, -6, -28, body(c, col, 20)); outline(c);
    tri(c, 22, -18, 26, -40, 6, -28, body(c, col, 20)); outline(c);
    tri(c, -20, -24, -22, -35, -11, -27, '#ffb7c5'); tri(c, 20, -24, 22, -35, 11, -27, '#ffb7c5');
    ellipse(c, 0, -12, 25, 22, body(c, col, 26)); outline(c);
    eyes(c, 0, -14); cheeks(c, 0, -4);
    tri(c, -4, -6, 4, -6, 0, -1, '#ff7a9c');
    c.strokeStyle = 'rgba(38,32,54,0.6)'; c.lineWidth = 1.8;
    for (const s of [-1, 1]) for (const dy of [-4, 1]) {
      c.beginPath(); c.moveTo(s * 14, dy - 2); c.lineTo(s * 34, dy - 5); c.stroke();
    }
    ellipse(c, -14, 32, 10, 6, shade(col, 1.15)); ellipse(c, 14, 32, 10, 6, shade(col, 1.15));
    ellipse(c, 0, 8, 7, 7, '#ffd23f'); // bell
  },
  teapot(c, col, col2) {
    ellipse(c, 0, 8, 32, 25, body(c, col, 32)); outline(c);
    c.beginPath(); c.moveTo(-28, 2); c.quadraticCurveTo(-52, -8, -46, -24);
    c.quadraticCurveTo(-34, -16, -26, -10); c.closePath();
    c.fillStyle = body(c, col, 24); c.fill(); outline(c);
    c.strokeStyle = shade(col, 0.8); c.lineWidth = 8;
    c.beginPath(); c.arc(34, 6, 15, -1.2, 1.2); c.stroke();
    ellipse(c, 0, -16, 17, 8, shade(col, 1.2)); outline(c);
    ellipse(c, 0, -26, 7, 7, col2); outline(c, 1.8);
    c.fillStyle = 'rgba(255,255,255,0.75)';
    for (const dx of [-16, 0, 16]) ellipse(c, dx, 12, 5, 5, 'rgba(255,255,255,0.8)');
    rrect(c, -22, 30, 44, 6, 3, shade(col, 0.7));
  },
  tree(c, col, col2) {
    c.fillStyle = '#6b4a2e';
    c.beginPath(); c.moveTo(-7, 34); c.quadraticCurveTo(-4, 4, -12, -8);
    c.lineTo(12, -8); c.quadraticCurveTo(4, 6, 7, 34); c.closePath(); c.fill(); outline(c, 1.8);
    for (const [x, y, r] of [[0, -34, 30], [-26, -14, 22], [26, -14, 22], [0, -8, 26]]) {
      ellipse(c, x, y, r, r * 0.92, body(c, col, r));
    }
    outline(c);
    for (const [x, y] of [[-18, -30], [14, -42], [24, -10], [-6, -14], [4, -26], [-28, -6]]) {
      ellipse(c, x, y, 6, 6, col2); ellipse(c, x - 2, y - 2, 2, 2, '#fff');
    }
  },
  umbrella(c, col, col2) {
    c.strokeStyle = '#4a3a5a'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(0, -6); c.lineTo(0, 34); c.quadraticCurveTo(0, 46, 13, 42); c.stroke();
    for (let i = 0; i < 6; i++) {
      const a0 = Math.PI + (i * Math.PI) / 6, a1 = Math.PI + ((i + 1) * Math.PI) / 6;
      c.beginPath(); c.moveTo(0, -8);
      c.arc(0, -8, 44, a0, a1); c.closePath();
      c.fillStyle = body(c, i % 2 ? col2 : col, 40); c.fill(); outline(c, 1.6);
    }
    ellipse(c, 0, -54, 5, 8, col2);
  },
  kite(c, col, col2) {
    tri(c, 0, -46, 30, -8, 0, 26, body(c, col, 34)); outline(c);
    tri(c, 0, -46, -30, -8, 0, 26, body(c, col2, 34)); outline(c);
    tri(c, 0, -46, 30, -8, -30, -8, 'rgba(255,255,255,0.35)');
    eyes(c, 0, -16, 8); cheeks(c, 0, -6, 15);
    c.strokeStyle = 'rgba(38,32,54,0.65)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, 26); c.quadraticCurveTo(-16, 44, 2, 58); c.stroke();
    for (const [x, y] of [[-7, 38], [0, 50]]) {
      tri(c, x - 8, y - 5, x + 8, y - 5, x, y + 4, col);
      tri(c, x - 8, y + 5, x + 8, y + 5, x, y - 4, col2);
    }
  },
  balloon(c, col, col2) {
    for (const [dx, dy, cc] of [[-20, -14, col2], [20, -18, col], [0, -34, PALETTE[2]]]) {
      ellipse(c, dx, dy, 19, 24, body(c, cc, 24)); outline(c, 1.8);
      ellipse(c, dx - 7, dy - 9, 5, 8, 'rgba(255,255,255,0.65)');
      c.strokeStyle = 'rgba(38,32,54,0.6)'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(dx, dy + 24); c.quadraticCurveTo(dx / 2, 26, 0, 40); c.stroke();
    }
    rrect(c, -7, 38, 14, 10, 3, col2);
  },
  bird(c, col, col2) {
    ellipse(c, 0, 6, 27, 21, body(c, col, 28)); outline(c);
    ellipse(c, 6, 14, 17, 12, 'rgba(255,255,255,0.85)');
    ellipse(c, -16, 2, 15, 10, body(c, col2, 16)); outline(c, 1.8);
    tri(c, -24, 8, -44, 16, -22, 20, shade(col2, 0.9)); outline(c, 1.6);
    ellipse(c, 20, -12, 15, 14, body(c, col, 16)); outline(c);
    tri(c, 33, -12, 48, -7, 33, -3, '#ffb020'); outline(c, 1.6);
    ellipse(c, 24, -15, 3.4, 4.4, '#26203a'); ellipse(c, 25.2, -16.6, 1.3, 1.6, '#fff');
    cheeks(c, 18, -4, 0);
    c.strokeStyle = '#e08a2e'; c.lineWidth = 3;
    for (const dx of [-6, 8]) { c.beginPath(); c.moveTo(dx, 26); c.lineTo(dx, 36); c.stroke(); }
    tri(c, 14, -26, 22, -38, 26, -24, col2);
  },
  fish(c, col, col2) {
    c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(-6, -30, 26, -8);
    c.quadraticCurveTo(38, 0, 26, 8); c.quadraticCurveTo(-6, 30, -34, 0); c.closePath();
    c.fillStyle = body(c, col, 34); c.fill(); outline(c);
    tri(c, -30, 0, -52, -20, -48, 0, body(c, col2, 22)); outline(c, 1.8);
    tri(c, -30, 0, -52, 20, -48, 0, body(c, col2, 22)); outline(c, 1.8);
    tri(c, -4, -20, 10, -36, 16, -14, col2); outline(c, 1.6);
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 3;
    for (const dx of [-14, 0]) { c.beginPath(); c.arc(dx, 0, 15, -1.1, 1.1); c.stroke(); }
    ellipse(c, 20, -5, 4.4, 5.4, '#26203a'); ellipse(c, 21.5, -7, 1.6, 2, '#fff');
    cheeks(c, 14, 7, 0);
    for (const [x, y, r] of [[38, -26, 5], [48, -38, 7], [34, -44, 4]]) {
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(160,225,255,0.9)'; c.lineWidth = 2.2; c.stroke();
    }
  },
  flower(c, col, col2) {
    c.strokeStyle = '#2e8f5b'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(0, 40); c.quadraticCurveTo(4, 12, 0, -6); c.stroke();
    ellipse(c, -13, 24, 14, 7, body(c, '#3fae6a', 14));
    ellipse(c, 14, 16, 14, 7, body(c, '#57c47e', 14));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ellipse(c, Math.cos(a) * 20, -22 + Math.sin(a) * 20, 13, 13, body(c, i % 2 ? col2 : col, 14));
      outline(c, 1.4);
    }
    ellipse(c, 0, -22, 14, 14, body(c, '#ffd23f', 15)); outline(c);
    eyes(c, 0, -24, 5.5); cheeks(c, 0, -16, 9);
  },
  mushroom(c, col, col2) {
    rrect(c, -14, -2, 28, 38, 10, body(c, '#fff3e0', 24)); outline(c);
    c.beginPath(); c.arc(0, -2, 38, Math.PI, 0); c.quadraticCurveTo(0, 12, -38, -2); c.closePath();
    c.fillStyle = body(c, col, 38); c.fill(); outline(c);
    for (const [x, y, r] of [[-20, -22, 7], [6, -34, 9], [24, -16, 6], [-2, -14, 5]]) {
      ellipse(c, x, y, r, r * 0.8, 'rgba(255,255,255,0.92)');
    }
    eyes(c, 0, 14, 7); cheeks(c, 0, 22, 13);
    ellipse(c, -24, 36, 12, 6, col2); ellipse(c, 26, 38, 10, 5, col2);
  },
  clock(c, col, col2) {
    ellipse(c, 0, 0, 36, 36, body(c, col, 36)); outline(c, 3);
    ellipse(c, 0, 0, 29, 29, body(c, '#fffaf0', 30));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ellipse(c, Math.cos(a) * 24, Math.sin(a) * 24, i % 3 ? 2 : 3.4, i % 3 ? 2 : 3.4, col2);
    }
    c.strokeStyle = '#26203a'; c.lineCap = 'round';
    c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(10, -14); c.stroke();
    c.lineWidth = 3.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(-18, 6); c.stroke();
    ellipse(c, 0, 0, 5, 5, col2);
    ellipse(c, -24, -34, 10, 10, body(c, col2, 11)); outline(c, 1.8);
    ellipse(c, 24, -34, 10, 10, body(c, col2, 11)); outline(c, 1.8);
    c.strokeStyle = shade(col, 0.8); c.lineWidth = 5;
    for (const dx of [-18, 18]) { c.beginPath(); c.moveTo(dx, 32); c.lineTo(dx * 1.3, 44); c.stroke(); }
  },
  signpost(c, col, col2) {
    rrect(c, -4, -34, 9, 74, 3, '#8c5a2e'); outline(c, 1.6);
    c.save(); c.rotate(-0.06); rrect(c, -6, -40, 52, 17, 4, body(c, col, 26)); outline(c);
    tri(c, 46, -40, 58, -31, 46, -23, shade(col, 0.9)); c.restore();
    c.save(); c.rotate(0.05); rrect(c, -50, -16, 52, 17, 4, body(c, col2, 26)); outline(c);
    tri(c, -50, -16, -62, -7, -50, 1, shade(col2, 0.9)); c.restore();
    c.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 4; i++) ellipse(c, 8 + i * 10, -31, 3, 3, 'rgba(255,255,255,0.9)');
    for (let i = 0; i < 4; i++) ellipse(c, -40 + i * 10, -7, 3, 3, 'rgba(255,255,255,0.9)');
    ellipse(c, 0, -44, 7, 7, '#ffd23f'); outline(c, 1.6);
  },
  barrel(c, col, col2) {
    c.beginPath(); c.moveTo(-24, -30); c.quadraticCurveTo(-34, 0, -24, 32);
    c.lineTo(24, 32); c.quadraticCurveTo(34, 0, 24, -30); c.closePath();
    c.fillStyle = body(c, col, 34); c.fill(); outline(c);
    ellipse(c, 0, -30, 24, 8, shade(col, 1.3)); outline(c, 1.8);
    c.strokeStyle = 'rgba(90,55,25,0.55)'; c.lineWidth = 3;
    for (const dx of [-14, 0, 14]) { c.beginPath(); c.moveTo(dx, -28); c.quadraticCurveTo(dx * 1.35, 0, dx, 30); c.stroke(); }
    for (const y of [-14, 16]) { c.strokeStyle = col2; c.lineWidth = 6;
      c.beginPath(); c.moveTo(-30, y); c.quadraticCurveTo(0, y + 7, 30, y); c.stroke(); }
    ellipse(c, -8, -36, 9, 9, col2); ellipse(c, 8, -38, 10, 10, shade(col2, 1.2)); ellipse(c, 0, -44, 8, 8, col2);
  },
  chair(c, col, col2) {
    rrect(c, -24, -42, 48, 34, 9, body(c, col, 30)); outline(c);
    rrect(c, -16, -34, 32, 18, 6, 'rgba(255,255,255,0.4)');
    rrect(c, -28, -6, 56, 15, 6, body(c, col2, 28)); outline(c);
    c.fillStyle = '#6b4a2e';
    for (const dx of [-22, 16]) c.fillRect(dx, 9, 7, 30);
    ellipse(c, 0, 2, 12, 7, 'rgba(255,255,255,0.55)');
    ellipse(c, -24, -44, 6, 6, '#ffd23f'); ellipse(c, 24, -44, 6, 6, '#ffd23f');
  },
  lamp(c, col, col2, p) {
    if (p.lit) glow(c, 0, -30, 66, 'rgba(255,215,110,0.8)');
    rrect(c, -3.5, -14, 7, 52, 3, '#3d3654');
    ellipse(c, 0, 40, 16, 6, '#3d3654');
    tri(c, -20, -40, 0, -58, 20, -40, body(c, col, 24)); outline(c);
    rrect(c, -15, -40, 30, 30, 6, p.lit ? body(c, '#ffe9a3', 20) : body(c, '#8fa3bf', 20)); outline(c);
    c.strokeStyle = '#3d3654'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, -40); c.lineTo(0, -10); c.moveTo(-15, -25); c.lineTo(15, -25); c.stroke();
    ellipse(c, 0, -25, 6, 8, p.lit ? '#fff8d6' : '#5a6b85');
    tri(c, 16, -46, 34, -40, 16, -34, col2);
  },
  owl(c, col, col2) {
    ellipse(c, 0, 4, 28, 34, body(c, col, 34)); outline(c);
    ellipse(c, 0, 16, 18, 20, 'rgba(255,248,230,0.92)');
    tri(c, -24, -24, -30, -44, -8, -32, body(c, col, 18)); outline(c, 1.6);
    tri(c, 24, -24, 30, -44, 8, -32, body(c, col, 18)); outline(c, 1.6);
    ellipse(c, -12, -14, 11, 11, '#fff'); ellipse(c, 12, -14, 11, 11, '#fff');
    ellipse(c, -12, -14, 5.4, 6.4, '#26203a'); ellipse(c, 12, -14, 5.4, 6.4, '#26203a');
    ellipse(c, -10.4, -16.4, 1.8, 2.2, '#fff'); ellipse(c, 13.6, -16.4, 1.8, 2.2, '#fff');
    tri(c, -5, -4, 5, -4, 0, 3, '#ffb020');
    ellipse(c, -28, 10, 10, 20, body(c, col2, 18)); ellipse(c, 28, 10, 10, 20, body(c, col2, 18));
    c.strokeStyle = '#e08a2e'; c.lineWidth = 3.4;
    for (const dx of [-10, 10]) { c.beginPath(); c.moveTo(dx, 36); c.lineTo(dx, 43); c.stroke(); }
  },
  fox(c, col, col2) {
    c.strokeStyle = shade(col, 0.9); c.lineWidth = 15; c.lineCap = 'round';
    c.beginPath(); c.moveTo(20, 26); c.quadraticCurveTo(52, 22, 48, -8); c.stroke();
    c.strokeStyle = '#fff6ea'; c.lineWidth = 13;
    c.beginPath(); c.moveTo(48, -8); c.quadraticCurveTo(46, -18, 40, -22); c.stroke();
    ellipse(c, 0, 16, 27, 20, body(c, col, 28)); outline(c);
    ellipse(c, 2, 22, 16, 12, 'rgba(255,246,234,0.95)');
    tri(c, -22, -16, -28, -44, -4, -28, body(c, col, 20)); outline(c);
    tri(c, 22, -16, 28, -44, 4, -28, body(c, col, 20)); outline(c);
    tri(c, -20, -24, -23, -38, -10, -27, '#3d2b3a'); tri(c, 20, -24, 23, -38, 10, -27, '#3d2b3a');
    ellipse(c, 0, -10, 26, 23, body(c, col, 27)); outline(c);
    ellipse(c, 0, 0, 17, 12, 'rgba(255,246,234,0.97)');
    eyes(c, 0, -14); cheeks(c, 0, -3, 18);
    ellipse(c, 0, -4, 5, 4, '#26203a');
    ellipse(c, -15, 34, 10, 6, '#3d2b3a'); ellipse(c, 15, 34, 10, 6, '#3d2b3a');
  },
  kettle(c, col, col2) {
    c.beginPath(); c.moveTo(-26, 30); c.quadraticCurveTo(-34, -6, -16, -22);
    c.lineTo(16, -22); c.quadraticCurveTo(34, -6, 26, 30); c.closePath();
    c.fillStyle = body(c, col, 32); c.fill(); outline(c);
    c.strokeStyle = shade(col, 0.75); c.lineWidth = 7;
    c.beginPath(); c.arc(0, -20, 22, Math.PI, 0); c.stroke();
    tri(c, -24, -8, -50, -28, -40, 2, body(c, col, 22)); outline(c, 1.8);
    ellipse(c, 0, -24, 15, 7, shade(col, 1.25)); outline(c, 1.8);
    ellipse(c, 0, -32, 6, 6, col2);
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3.4;
    for (const dx of [-46, -36]) {
      c.beginPath(); c.moveTo(dx, -34); c.quadraticCurveTo(dx - 5, -46, dx, -56); c.stroke();
    }
    ellipse(c, 0, 8, 13, 10, 'rgba(255,255,255,0.45)');
  },
  book(c, col, col2) {
    c.save(); c.rotate(-0.08);
    rrect(c, -30, -38, 60, 76, 6, body(c, col, 36)); outline(c, 2.6);
    rrect(c, -22, -30, 44, 60, 4, 'rgba(255,250,238,0.95)');
    ellipse(c, 0, -12, 13, 13, body(c, col2, 14)); outline(c, 1.6);
    tri(c, 0, -22, 4, -12, 0, -4, '#fff'); tri(c, 0, -22, -4, -12, 0, -4, 'rgba(255,255,255,0.7)');
    c.strokeStyle = 'rgba(90,80,110,0.65)'; c.lineWidth = 3;
    for (const y of [8, 18, 28]) { c.beginPath(); c.moveTo(-15, y); c.lineTo(15, y); c.stroke(); }
    rrect(c, 14, 30, 9, 20, 2, col2);
    c.restore();
  },
  hat(c, col, col2) {
    ellipse(c, 0, 22, 44, 13, body(c, col, 40)); outline(c);
    c.beginPath(); c.moveTo(-26, 20); c.quadraticCurveTo(-24, -34, 0, -40);
    c.quadraticCurveTo(26, -34, 26, 20); c.closePath();
    c.fillStyle = body(c, col, 34); c.fill(); outline(c);
    rrect(c, -27, 6, 54, 15, 5, col2); outline(c, 1.6);
    ellipse(c, 18, 12, 8, 8, '#ffd23f'); ellipse(c, 18, 12, 3.4, 3.4, '#ff5d8f');
    tri(c, -18, -34, -34, -52, -6, -44, col2); outline(c, 1.6);
  },
  bell(c, col, col2, p) {
    if (p.lit) glow(c, 0, 0, 56, 'rgba(255,215,110,0.65)');
    c.beginPath(); c.moveTo(-26, 24); c.quadraticCurveTo(-26, -26, 0, -34);
    c.quadraticCurveTo(26, -26, 26, 24); c.closePath();
    c.fillStyle = body(c, col, 34); c.fill(); outline(c);
    rrect(c, -30, 22, 60, 10, 5, shade(col, 0.82)); outline(c, 1.8);
    ellipse(c, 0, 40, 8, 8, col2); outline(c, 1.6);
    ellipse(c, 0, -40, 9, 9, body(c, col2, 10)); outline(c, 1.8);
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(-15, -18); c.quadraticCurveTo(-19, 4, -16, 18); c.stroke();
    tri(c, -6, -8, 6, -8, 0, 6, 'rgba(255,255,255,0.8)');
  },
  candle(c, col, col2, p) {
    if (p.lit) glow(c, 0, -34, 58, 'rgba(255,205,90,0.8)');
    rrect(c, -15, -16, 30, 52, 7, body(c, col, 28)); outline(c);
    c.fillStyle = 'rgba(255,255,255,0.75)';
    ellipse(c, -9, -12, 6, 12, 'rgba(255,255,255,0.8)');
    ellipse(c, 8, -14, 5, 9, 'rgba(255,255,255,0.8)');
    ellipse(c, 0, -16, 15, 6, shade(col, 1.3));
    if (p.lit) {
      c.beginPath(); c.moveTo(0, -52); c.quadraticCurveTo(11, -34, 0, -24);
      c.quadraticCurveTo(-11, -34, 0, -52); c.closePath();
      c.fillStyle = body(c, '#ffb020', 16); c.fill();
      ellipse(c, 0, -33, 4.6, 7, '#fff3b0');
    } else {
      c.strokeStyle = 'rgba(90,90,120,0.8)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, -20); c.quadraticCurveTo(8, -34, -2, -46); c.stroke();
    }
    ellipse(c, 0, 38, 26, 7, body(c, col2, 24)); outline(c, 1.8);
    eyes(c, 0, 12, 7); cheeks(c, 0, 20, 12);
  },
  pumpkin(c, col, col2) {
    for (const [dx, rx] of [[-22, 20], [22, 20], [0, 27]]) {
      ellipse(c, dx, 6, rx, 30, body(c, col, 30));
    }
    outline(c);
    c.strokeStyle = 'rgba(150,70,20,0.5)'; c.lineWidth = 3;
    for (const dx of [-14, 14]) { c.beginPath(); c.moveTo(dx, -20); c.quadraticCurveTo(dx * 1.5, 6, dx, 32); c.stroke(); }
    c.strokeStyle = '#2e8f5b'; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -22); c.quadraticCurveTo(4, -38, 16, -42); c.stroke();
    ellipse(c, 24, -36, 13, 7, body(c, '#3fae6a', 13));
    tri(c, -16, -4, -5, -4, -10, 5, '#4a2c14'); tri(c, 5, -4, 16, -4, 10, 5, '#4a2c14');
    c.beginPath(); c.moveTo(-16, 14); c.quadraticCurveTo(0, 26, 16, 14);
    c.quadraticCurveTo(0, 19, -16, 14); c.closePath(); c.fillStyle = '#4a2c14'; c.fill();
    ellipse(c, -20, 10, 6, 4, 'rgba(255,150,120,0.6)'); ellipse(c, 20, 10, 6, 4, 'rgba(255,150,120,0.6)');
  },
  crab(c, col, col2) {
    c.strokeStyle = shade(col, 0.85); c.lineWidth = 6; c.lineCap = 'round';
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      c.beginPath(); c.moveTo(s * 24, 10 + i * 6);
      c.quadraticCurveTo(s * 44, 14 + i * 8, s * 50, 30 + i * 4); c.stroke();
    }
    for (const s of [-1, 1]) {
      ellipse(c, s * 40, -22, 15, 12, body(c, col, 16)); outline(c, 1.8);
      tri(c, s * 40, -32, s * 56, -44, s * 48, -24, body(c, col2, 14)); outline(c, 1.6);
    }
    ellipse(c, 0, 6, 32, 24, body(c, col, 32)); outline(c);
    ellipse(c, 0, 14, 20, 13, 'rgba(255,240,220,0.85)');
    for (const dx of [-11, 11]) {
      c.strokeStyle = shade(col, 0.8); c.lineWidth = 4;
      c.beginPath(); c.moveTo(dx, -14); c.lineTo(dx, -28); c.stroke();
      ellipse(c, dx, -32, 7, 7, '#fff'); outline(c, 1.6);
      ellipse(c, dx, -32, 3.4, 4, '#26203a');
    }
    cheeks(c, 0, 6, 20);
  },
  frog(c, col, col2) {
    ellipse(c, -24, 28, 16, 9, body(c, shade(col, 0.9), 16));
    ellipse(c, 24, 28, 16, 9, body(c, shade(col, 0.9), 16));
    ellipse(c, 0, 8, 30, 27, body(c, col, 30)); outline(c);
    ellipse(c, 0, 18, 19, 15, 'rgba(255,252,225,0.95)');
    for (const dx of [-15, 15]) {
      ellipse(c, dx, -20, 11, 11, body(c, col, 12)); outline(c, 1.8);
      ellipse(c, dx, -21, 6.4, 6.4, '#fff');
      ellipse(c, dx, -21, 3.4, 4.2, '#26203a');
      ellipse(c, dx + 1.4, -23, 1.4, 1.8, '#fff');
    }
    c.strokeStyle = '#26203a'; c.lineWidth = 2.6;
    c.beginPath(); c.arc(0, 0, 13, 0.25, Math.PI - 0.25); c.stroke();
    cheeks(c, 0, 4, 21);
    ellipse(c, 0, -34, 12, 5, body(c, col2, 12)); // lily pad hat
    ellipse(c, 8, -38, 5, 5, '#ff8fb5');
  },
  house(c, col, col2, p) {
    rrect(c, -30, -8, 60, 44, 4, body(c, '#fff3dc', 34)); outline(c);
    tri(c, -40, -8, 0, -44, 40, -8, body(c, col, 38)); outline(c);
    rrect(c, 18, -40, 11, 20, 2, shade(col, 0.8));
    ellipse(c, 24, -48, 7, 6, 'rgba(255,255,255,0.85)');
    ellipse(c, 30, -58, 9, 7, 'rgba(255,255,255,0.7)');
    rrect(c, -9, 8, 18, 28, 8, body(c, col2, 16)); outline(c, 1.8);
    ellipse(c, 5, 23, 2.6, 2.6, '#ffd23f');
    for (const dx of [-21, 21]) {
      rrect(c, dx - 8, 2, 16, 16, 4, p.lit ? '#ffd76b' : '#9fc6e8'); outline(c, 1.8);
      if (p.lit) glow(c, dx, 10, 24, 'rgba(255,205,90,0.55)');
      c.strokeStyle = 'rgba(70,55,40,0.7)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(dx, 2); c.lineTo(dx, 18); c.moveTo(dx - 8, 10); c.lineTo(dx + 8, 10); c.stroke();
    }
    ellipse(c, 0, -24, 8, 8, p.lit ? '#ffe9a3' : '#cfe6ff'); outline(c, 1.8);
  },
};
