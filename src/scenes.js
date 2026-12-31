// Scenery for levels 24 onward. levels.js imports this file, so its helpers are
// only touched inside functions, never while the module loads.
import {
  rng, mix, gradient, rect, ell, disc, line, poly, ridge, hills,
  foliage, tree, pine, peak, bayer, Paint, glow,
} from './pixel.js';
import {
  VIEW_H, WORLD_W, GROUND, FEET, LEAF, BARK, SKYC, layer, grass, flowers, foreground,
  Drift, cloudSet, shimmer, bare, towers,
} from './levels.js';

const FONT = {
  A: '25755', B: '65656', E: '74647', F: '74644', H: '55755', I: '72227', K: '55655', M: '57755', P: '65644',
  R: '65655', S: '34216', T: '72222', V: '55552', W: '55775', D: '65556', O: '25552', G: '34553', L: '44447', X: '55255', ' ': '00000',
};
function text(g, s, x, y, c, z = 1) {
  [...s].forEach((d, i) => [...FONT[d]].forEach((row, j) => {
    for (let k = 0; k < 3; k++) if (row & (4 >> k)) rect(g, x + (i * 4 + k) * z, y + j * z, z, z, c);
  }));
}

// Dithered floor in three tones, light to dark.
function floor(g, y0, cols, depth = 60) {
  for (let x = 0; x < WORLD_W; x++) for (let y = y0; y < VIEW_H; y++) {
    const n = bayer(x, y) * 0.5 + (y - y0) / depth;
    rect(g, x, y, 1, 1, cols[n < 0.3 ? 0 : n < 0.62 ? 1 : 2]);
  }
}

function speckle(g, r, n, y0, y1, cols, w = 2) {
  for (let i = 0; i < n; i++) rect(g, r() * WORLD_W, y0 + r() * (y1 - y0), w, 1, cols[Math.floor(r() * cols.length)]);
}

function stars(g, r, n, y) {
  for (let i = 0; i < n; i++) rect(g, r() * WORLD_W, r() * y, 1, 1, r() < 0.3 ? '#ffffff' : '#8f96d0');
}

// Scalloped awning with alternating stripes.
function awning(g, x, y, w, h, a, b) {
  for (let u = 0; u < w; u++) rect(g, x + u, y, 1, h + (u % 8 > 1 && u % 8 < 6 ? 2 : 0), Math.floor(u / 8) % 2 ? a : b);
}

const SPARKS = ['#ff6f91', '#ffd45e', '#6ff3ff', '#a5e86a', '#d59bff'];
function fireworks(g, w, t, n) {
  for (let i = 0; i < n; i++) {
    const T = t * 0.45 + i * 0.29;
    const id = Math.floor(T) * 7 + i;
    const k = T % 1;
    const x = (0.08 + 0.84 * Math.abs(Math.sin(id * 12.9))) * w;
    const y = 24 + 60 * Math.abs(Math.sin(id * 7.7));
    if (k < 0.2) { rect(g, x, 160 - (160 - y) * (k / 0.2), 1, 5, '#ffe9b0'); continue; }
    const q = (k - 0.2) / 0.8;
    const R = 38 * (1 - (1 - q) ** 3);
    g.globalAlpha = Math.max(0, 1 - q * 1.05);
    for (let j = 0; j < 32; j++) {
      const a = j * 2.4;
      const d = R * (j % 3 ? 1 : 0.55);
      rect(g, x + Math.cos(a) * d, y + Math.sin(a) * d + 14 * q * q, q < 0.5 ? 2 : 1, q < 0.5 ? 2 : 1, q < 0.12 ? '#ffffff' : SPARKS[(id + (j % 3 ? 0 : 2)) % 5]);
    }
  }
  g.globalAlpha = 1;
}

export const MORE = [
  function market() {
    const r = rng(24);
    const sky = layer();
    gradient(sky, ['#3a4f8f', '#7f86c0', '#e8a8a0', '#ffd8a8'], 0, 180, 18);
    const far = layer();
    towers(far, 190, 50, 110, 22, ['#5a5a94', '#7672ac'], ['#ffe0a0', '#c4d8f4'], 241, 0.35);
    const mid = layer();
    rect(mid, 0, 112, WORLD_W, 90, '#5a4048');
    rect(mid, 0, 108, WORLD_W, 5, '#8a6a68');
    for (let x = 6; x < WORLD_W; x += 26) { rect(mid, x, 120, 18, 22, '#ffd98a'); rect(mid, x + 8, 120, 2, 22, '#4a3440'); rect(mid, x, 130, 18, 1, '#4a3440'); }
    // the big neon sign and its clock
    [176, 330].forEach((x) => rect(mid, x, 78, 3, 32, '#3a2a38'));
    rect(mid, 160, 48, 190, 32, '#2a1a2c');
    rect(mid, 160, 48, 190, 1, '#ff6a5a');
    rect(mid, 160, 79, 190, 1, '#ff6a5a');
    text(mid, 'MARKET', 172, 54, '#ff5a4a', 4);
    text(mid, 'MARKET', 171, 53, '#ffb0a0', 4);
    disc(mid, 310, 64, 13, '#ff6a5a');
    disc(mid, 310, 64, 11, '#fff5e0');
    line(mid, 310, 64, 310, 56, '#2a1a2c');
    line(mid, 310, 64, 316, 67, '#2a1a2c');
    const near = layer();
    // brick street
    floor(near, 184, ['#b87a62', '#a0644f', '#824d42']);
    for (let y = 186, k = 0; y < VIEW_H; y += 5, k++) { rect(near, 0, y, WORLD_W, 1, '#74443c'); for (let x = (k % 2) * 6; x < WORLD_W; x += 12) rect(near, x, y, 1, 5, '#74443c'); }
    // stalls: flowers, fish on ice, fruit
    [[20, 0], [150, 1], [286, 2], [420, 0], [540, 1]].forEach(([x, kind]) => {
      [x, x + 93].forEach((p) => rect(near, p, 118, 3, 68, '#4a3040'));
      awning(near, x - 5, 112, 106, 12, '#fff5e6', ['#d8403a', '#2f8a6a', '#3f7fd0'][kind]);
      rect(near, x, 160, 96, 26, '#7a5240');
      rect(near, x, 160, 96, 2, '#a87858');
      for (let k = 0; k < 96; k += 12) rect(near, x + k, 162, 1, 24, '#5a3a30');
      if (kind === 0) for (let k = 0; k < 60; k++) { const u = x + 4 + r() * 88; const y = 146 + r() * 12; rect(near, u, y, 1, 14 - (y - 146), '#3f8a4a'); disc(near, u, y, 2, ['#ff6f91', '#ffd45e', '#ffffff', '#b98bff', '#ff9d3d'][k % 5]); }
      else if (kind === 1) { rect(near, x + 2, 152, 92, 9, '#e4f4ff'); for (let k = 0; k < 7; k++) { ell(near, x + 10 + k * 13, 154 + (k % 2) * 3, 5, 2, k % 3 ? '#e8736a' : '#8fa4bc'); poly(near, [[x + 5 + k * 13, 154 + (k % 2) * 3], [x + 1 + k * 13, 151 + (k % 2) * 3], [x + 1 + k * 13, 158 + (k % 2) * 3]], '#c9505a'); } text(near, 'FISH', x + 34, 168, '#fff5e6', 2); }
      else for (let k = 0; k < 33; k++) disc(near, x + 6 + (k % 11) * 8.4, 158 - Math.floor(k / 11) * 5, 3, ['#e8453c', '#ff9d2e', '#8fc84a'][Math.floor((k % 11) / 4)]);
    });
    return {
      layers: [[sky, 0], 'clouds', [far, 0.2], [mid, 0.5], 'fx', [near, 1]], cl: cloudSet(['#8f86b8', '#f0b8b0', '#ffe4c4'], [14, 34, 6]),
      fx(g, cam, w, t) { g.globalAlpha = 0.07 + 0.03 * Math.sin(t * 5); glow(g, 255 - cam * 0.5, 64, 108, 28, '#ff6a5a'); g.globalAlpha = 1; },
      motes: new Drift(16, { vy: -3, vx: 5, sway: 8, colors: ['#ffe9c0'], alpha: 0.6, twinkle: 1 }), tint: ['#ffb090', 0.07, '#ffe6c8'], music: [3, 'major'],
    };
  },

  function ferry() {
    const r = rng(25);
    const sky = layer();
    gradient(sky, ['#3f8fd0', '#8cc6ea', '#dff0ee', '#f4f0dc'], 0, 176, 18);
    const sea = new Paint(WORLD_W, 130);
    ridge(251, WORLD_W, 24, 8, 60).forEach((y, x) => rect(sea, x, y, 1, 40 - y, y < 20 ? '#7fa4bc' : '#6a94a8'));
    towers({ canvas: sea.canvas, set fillStyle(c) { sea.fillStyle = c; }, fillRect: (x, y, w, h) => { if (y < 38) sea.fillRect(x, y, w, Math.min(h, 38 - y)); } }, 36, 8, 26, 10, ['#8fa8c0', '#aac0d2'], ['#e4f0f6'], 252, 0.4, [180, 330]);
    for (let x = 0; x < WORLD_W; x++) for (let y = 38; y < 130; y++) rect(sea, x, y, 1, 1, ['#4aa0b8', '#358aa8', '#256f92', '#1d5a7c'][Math.min(3, Math.floor((y - 38) / 22 + bayer(x, y) * 0.9))]);
    const water = sea.toCanvas();
    const near = layer();
    // deck, rail, cabin
    floor(near, 180, ['#6fa08a', '#5a8a78', '#467264']);
    for (let x = 0; x < WORLD_W; x += 40) line(near, x, 180, x - 16, VIEW_H, '#3f6658');
    rect(near, 0, 178, WORLD_W, 3, '#f4f4ee');
    [150, 158, 166].forEach((y) => rect(near, 0, y, WORLD_W, y === 150 ? 3 : 1, '#ffffff'));
    for (let x = 0; x < WORLD_W; x += 24) rect(near, x, 150, 2, 30, '#e0e6e6');
    [[0, 92], [552, 92]].forEach(([x, w]) => {
      rect(near, x, 70, w, 112, '#f4f4ee');
      rect(near, x, 66, w, 6, '#2f7a62');
      rect(near, x, 128, w, 4, '#2f7a62');
      for (let k = 8; k < w - 12; k += 22) { rect(near, x + k, 86, 15, 26, '#35607c'); rect(near, x + k, 86, 15, 8, '#7fb0cc'); }
      rect(near, x + 34, 140, 20, 42, '#cfd8d8');
      disc(near, x + 44, 150, 5, '#35607c');
    });
    [[190, 0], [440, 1]].forEach(([x]) => { for (let a = 0; a < 6.283; a += 0.05) disc(near, x + Math.cos(a) * 9, 165 + Math.sin(a) * 9, 2, Math.floor(a / 0.785) % 2 ? '#ffffff' : '#ff6a3a'); });
    rect(near, 270, 166, 92, 4, '#c4834f');
    rect(near, 270, 158, 92, 3, '#a8683c');
    [276, 354].forEach((x) => rect(near, x, 158, 3, 26, '#4a4a55'));
    return {
      layers: [[sky, 0], 'clouds', 'fx', [near, 1]], cl: cloudSet(SKYC, [16, 44, 28], 5),
      // The horizon tips as the boat rolls. Same swing as the slide in game.js.
      fx(g, cam, w, t) {
        const tip = this.calm ? 0 : Math.sin(t * 0.9) * 0.05;
        const o = Math.round(cam * 0.15);
        for (let x = 0; x < w; x += 8) g.drawImage(water, x + o, 0, 8, 130, x, Math.round(100 + (x - w / 2) * tip), 8, 130);
        shimmer(g, -o, 146, 180, w, t, '#e9ffff', 4);
      },
      motes: new Drift(26, { vy: 5, vx: -26, sway: 10, colors: ['#ffffff', '#d4f0f8'], alpha: 0.6 }), tint: ['#c4e8ff', 0.05, null], music: [2, 'major'],
    };
  },

  function falls() {
    const r = rng(26);
    const sky = layer();
    gradient(sky, ['#7fa4bc', '#b4ccd4', '#dfe8e0', '#e8ecdc'], 0, 170, 16);
    const far = layer();
    for (let i = 0; i < 70; i++) pine(far, r() * WORLD_W, 78 + r() * 8, 26 + r() * 24, ['#4a7468', '#5c8874', '#76a084'], r);
    const mid = layer();
    // basalt bowl around the falls
    for (let x = 0; x < WORLD_W; x++) {
      const u = Math.abs(x - 256);
      const top = Math.round(60 - Math.min(18, Math.max(0, u - 34) * 0.35) + 2.5 * Math.sin(x * 0.11) + 1.5 * Math.sin(x * 0.37));
      for (let y = top; y < 200; y++) {
        const n = bayer(x, y);
        const v = Math.sin(x * 0.06 + Math.sin(y * 0.06) * 1.3) + 0.8 * Math.sin(x * 0.15 - y * 0.12) + 0.6 * Math.sin(x * 0.29 + y * 0.17) + 0.4 * Math.sin(x * 0.61 - y * 0.31) + (n - 0.5) * 0.5 - Math.max(0, 40 - u) * 0.02;
        const ledge = Math.sin(y * 0.24 + Math.sin(x * 0.05) * 2.2) > 0.86 && Math.sin(x * 0.07 + y * 0.1) + 0.6 * Math.sin(x * 0.23) > 0.1;
        rect(mid, x, y, 1, 1, y < top + 3 ? '#6a9a58' : ledge ? (v > 0 ? '#7a9a62' : '#53744c') : v > 1.1 ? '#94948c' : v > 0.2 ? '#777a76' : v > -0.8 ? '#5e6363' : '#474d50');
      }
    }
    rect(mid, 316, 40, 70, 18, '#d8ccb8');
    poly(mid, [[308, 42], [326, 26], [376, 26], [394, 42]], '#6a4a44');
    for (let x = 322; x < 382; x += 10) rect(mid, x, 46, 5, 8, '#ffd98a');
    for (let x = 150; x < 370; x += 12) if (Math.abs(x - 256) > 40) foliage(mid, x, 176 + r() * 6, 14, 12, LEAF, r, 10);
    const near = layer();
    grass(near, GROUND - 3, ['#6aa455', '#508848', '#3a6c3e', '#295236'], r, ['#8a8478', '#a49e90', '#6e685e']);
    [[36, 120], [92, 90], [540, 112], [606, 130]].forEach(([x, h]) => pine(near, x, GROUND + 2, h, ['#173f34', '#235440', '#3a7450'], r));
    for (let y = 164; y < 188; y += 8) rect(near, 0, y, WORLD_W, 2, y === 164 ? '#94704e' : '#6b4a34');
    for (let x = 6; x < WORLD_W; x += 34) rect(near, x, 160, 4, 28, '#7a563c');
    return {
      layers: [[sky, 0], [far, 0.2], [mid, 0.4], 'fx', [near, 1]],
      fx(g, cam, w, t) {
        const x0 = Math.round(230 - cam * 0.4);
        for (let y = 0; y < 126; y += 3) {
          const a = 3 * Math.sin(y * 0.21) - y * 0.07;
          rect(g, x0 + a, 57 + y, 52 - a + 2.5 * Math.sin(y * 0.17 + 2) + y * 0.07, 3, y < 5 ? '#f4fcff' : '#cfe6f0');
        }
        for (let i = 0; i < 64; i++) {
          const y = (t * (105 + (i * 37) % 70) + i * 61) % 112;
          rect(g, x0 + 1 + ((i * 29) % 49) + ((i * 29) % 49 - 25) * y * 0.0028, 59 + y, 1 + (i % 4 ? 0 : 1), 8 + (i * 7) % 13, i % 3 ? '#ffffff' : '#a4cadc');
        }
        g.globalAlpha = 0.3;
        for (let i = 0; i < 9; i++) glow(g, x0 + 26 + Math.sin(i * 2.4 + t * 0.6) * 44, 174 + Math.cos(i * 1.7 + t) * 7, 12 + (i % 3) * 4, 8 + (i % 3) * 2, '#f4fcff');
        g.globalAlpha = 1;
      },
      // Banks of spray roll through and hide whatever is behind them.
      front(g, cam, w, t) {
        for (let i = 0; i < 6; i++) {
          const x = ((t * 26 + i * 130) % (w + 260)) - 130;
          g.globalAlpha = 0.085 + 0.045 * Math.sin(t * 0.6 + i);
          const y = 92 + (i % 3) * 32;
          for (let k = 0; k < 4; k++) { glow(g, x, y, 80 - k * 14, 32 - k * 6, '#f4fcff'); glow(g, x + 44, y + 10, 58 - k * 11, 24 - k * 5, '#f4fcff'); }
        }
        g.globalAlpha = 1;
      },
      fg: foreground('#16321f', r), motes: new Drift(60, { vy: 10, vx: 14, sway: 12, colors: ['#ffffff', '#e4f4fa'], alpha: 0.6 }), tint: ['#c4dce4', 0.1, '#f4fcff'], music: [-3, 'major'],
    };
  },

  function tulips() {
    const r = rng(27);
    const sky = layer();
    gradient(sky, ['#4f9fe0', '#9fd0f0', '#e8f2ea', '#fdf0d4'], 0, 150, 18);
    const far = layer();
    peak(far, 236, 66, 150, 1.6, { lit: '#8aa4c4', shade: '#7088ac', snow: '#ffffff', snowShade: '#ccdaf0', haze: '#d4e2ea' }, 40, r);
    hills(far, ridge(271, WORLD_W, 138, 6, 60), 160, '#7fa8a0', '#b8d0b8', '#94bcac');
    const mid = layer();
    // colour bands narrowing toward the horizon
    const ROW = ['#e8453c', '#ffcf3f', '#ff8ab8', '#8a4fc0', '#ff8a3a', '#ffffff'];
    for (let y = 144; y < 200; y++) {
      const z = (y - 142) / 58;
      for (let x = 0; x < WORLD_W; x++) {
        const u = (x - 260) / (0.12 + z) / 58 + 40;
        const k = Math.floor(u);
        const c = u - k > 0.82 ? '#4f8a45' : ROW[k % 6];
        rect(mid, x, y, 1, 1, bayer(x, y) > 0.78 && c !== '#4f8a45' ? mix(c, '#3f7a3f', 0.45) : c);
      }
    }
    // windmill
    poly(mid, [[334, 96], [358, 96], [366, 158], [326, 158]], '#f0e4d0');
    poly(mid, [[348, 96], [358, 96], [366, 158], [350, 158]], '#cdbba6');
    poly(mid, [[330, 97], [346, 82], [362, 97]], '#8a4a3c');
    rect(mid, 341, 138, 10, 20, '#6b4438');
    rect(mid, 342, 110, 7, 8, '#5a7a94');
    const near = layer();
    grass(near, GROUND, ['#8ac04f', '#6aa446', '#4f863e', '#3a6838'], r, ['#b08a5c', '#c8a678', '#8e6c46']);
    for (let i = 0; i < 330; i++) {
      const x = r() * WORLD_W;
      const y = GROUND - 14 + r() * 12;
      const c = ROW[Math.floor(x / 54) % 6];
      rect(near, x, y, 1, GROUND + 4 - y, '#3f8a45');
      rect(near, x - 1, y - 4, 4, 4, c);
      rect(near, x - 1, y - 5, 1, 1, c);
      rect(near, x + 2, y - 5, 1, 1, c);
      rect(near, x - 1, y - 4, 1, 3, mix(c, '#ffffff', 0.4));
    }
    return {
      layers: [[sky, 0], 'clouds', [far, 0.12], [mid, 0.45], 'fx', [near, 1]], cl: cloudSet(SKYC, [14, 40, 26, 56], 16),
      fx(g, cam, w, t) { const x = 346 - cam * 0.45; for (let i = 0; i < 4; i++) { const a = t * 1.6 + i * 1.571; line(g, x, 98, x + Math.cos(a) * 34, 98 + Math.sin(a) * 34, '#7a5240', 2); line(g, x + Math.cos(a + 0.12) * 14, 98 + Math.sin(a + 0.12) * 14, x + Math.cos(a + 0.12) * 33, 98 + Math.sin(a + 0.12) * 33, '#fff5e4', 4); } },
      fg: foreground('#2f5f30', r), motes: new Drift(40, { vy: 8, vx: 70, sway: 14, colors: ['#ff8ab8', '#ffcf3f', '#ffffff'], alpha: 0.85, flat: 1 }), tint: ['#fff0c0', 0.05, null], music: [0, 'major'],
    };
  },

  function village() {
    const r = rng(28);
    const sky = layer();
    gradient(sky, ['#141c48', '#2f3f80', '#6a70b0', '#c8a0c0'], 0, 180, 20);
    stars(sky, r, 110, 90);
    const far = layer();
    [[90, 48, 1.1], [250, 30, 1.2], [420, 52, 1.1]].forEach(([x, y, s]) => peak(far, x, y, 176, s, { lit: '#5f74a8', shade: '#485a90', snow: '#dfe8fc', snowShade: '#9fb0dc', haze: '#7f88bc' }, 60, r));
    const mid = layer();
    rect(mid, 0, 168, WORLD_W, 30, '#c4d2f0');
    for (let i = 0; i < 34; i++) pine(mid, r() * WORLD_W, 172, 26 + r() * 22, ['#24465c', '#30586a', '#487484'], r, ['#e4ecfc', '#b0c0e4']);
    const near = layer();
    // timbered shops with snowy roofs and strings of lights
    const lights = [];
    for (let x = 4, i = 0; x < WORLD_W - 60; x += 106, i++) {
      const h = 58 + (i % 3) * 8;
      const y = 186 - h;
      rect(near, x, y, 88, h, ['#f4e4c8', '#e8c8a8', '#f0d8c8'][i % 3]);
      rect(near, x, y + 26, 88, 3, '#6b4030');
      [0, 28, 57, 85].forEach((k) => rect(near, x + k, y, 3, h, '#6b4030'));
      line(near, x + 3, y + 25, x + 27, y, '#6b4030', 2);
      line(near, x + 84, y + 25, x + 60, y, '#6b4030', 2);
      [[33, 6], [8, 36], [64, 36]].forEach(([u, v]) => { rect(near, x + u, y + v, 18, 14, '#ffd277'); rect(near, x + u + 8, y + v, 2, 14, '#6b4030'); rect(near, x + u - 1, y + v + 14, 20, 3, '#a8382c'); });
      rect(near, x + 35, 186 - 24, 17, 24, ['#a8382c', '#2f7a52', '#3f5f9a'][i % 3]);
      poly(near, [[x - 8, y + 2], [x + 44, y - 34], [x + 96, y + 2]], '#7a4438');
      poly(near, [[x - 9, y + 1], [x + 44, y - 38], [x + 97, y + 1], [x + 90, y + 1], [x + 44, y - 28], [x - 2, y + 1]], '#ffffff');
      for (let k = 0; k < 90; k += 7) lights.push([x + k, y + 4 + Math.round(3 * Math.sin(k * 0.24)), (k / 7) % 4]);
    }
    lights.forEach(([x, y, c]) => rect(near, x, y, 2, 2, ['#ffe9a0', '#ff6a6a', '#8fe8a0', '#8fd0ff'][c]));
    floor(near, 184, ['#ffffff', '#dbe6fa', '#b4c6ea']);
    for (let x = 0; x < WORLD_W; x++) for (let y = FEET - 3; y < FEET + 9; y++) if (bayer(x, y) > 0.12) rect(near, x, y, 1, 1, Math.sin(x * 0.12 + y * 1.4) > 0.85 ? '#ffffff' : y < FEET + 2 ? '#a4c8f0' : '#8ab4e4');
    [[100, 1], [524, 1]].forEach(([x]) => { pine(near, x, 190, 74, ['#1c4a3c', '#2a6448', '#3f7f55'], r); for (let i = 0; i < 26; i++) { const k = r(); rect(near, x + (r() - 0.5) * k * 34, 118 + k * 62, 2, 2, SPARKS[i % 5]); } poly(near, [[x, 106], [x + 3, 113], [x + 9, 113], [x + 4, 117], [x + 6, 123], [x, 119], [x - 6, 123], [x - 4, 117], [x - 9, 113], [x - 3, 113]], '#ffe07a'); });
    return {
      layers: [[sky, 0], [far, 0.15], [mid, 0.45], [near, 1], 'weed'],
      weed(g, cam, w, t) { lights.forEach(([x, y, c], i) => { if (x > cam && x < cam + w && Math.sin(t * 3 + i * 1.7) > 0.5) rect(g, x - cam, y, 2, 2, c ? '#ffffff' : '#fffbe0'); }); },
      motes: new Drift(120, { vy: 28, vx: -9, sway: 14, colors: ['#ffffff', '#dfe8ff'], alpha: 0.95, big: 1 }), tint: ['#8fa0e8', 0.1, '#ffe2c0'], music: [5, 'major'],
    };
  },

  function july() {
    const r = rng(29);
    const sky = layer();
    gradient(sky, ['#0f1640', '#2c2f74', '#7a4f94', '#f08a70'], 0, 180, 20);
    stars(sky, r, 90, 90);
    const far = layer();
    hills(far, ridge(291, WORLD_W, 152, 8, 50), 195, '#2c2f5c', '#5a4a78', '#3f3f70');
    const mid = layer();
    for (let x = -10; x < WORLD_W; x += 24) foliage(mid, x, 160 + r() * 6, 19, 18, ['#1f3a44', '#2c5250', '#3f6c58', '#6a9468'], r, 13);
    rect(mid, 0, 172, WORLD_W, 26, '#2c5250');
    rect(mid, 214, 112, 104, 64, '#dfe4f0');
    for (let y = 115; y < 176; y += 4) rect(mid, 214, y, 104, 1, '#b4bcd4');
    poly(mid, [[204, 114], [236, 84], [296, 84], [328, 114]], '#5a4a68');
    [[224, 126], [292, 126]].forEach(([x, y]) => { rect(mid, x, y, 16, 20, '#ffd277'); rect(mid, x + 7, y, 2, 20, '#5a4a68'); });
    rect(mid, 256, 134, 20, 42, '#b8433c');
    for (let u = 0; u < 104; u += 13) { ell(mid, 220 + u, 114, 6, 4, '#ffffff'); ell(mid, 220 + u, 113, 4, 2, u % 26 ? '#d8403a' : '#3f6fc0'); }
    const near = layer();
    grass(near, GROUND - 4, ['#5a9a58', '#457f4c', '#336442', '#244b38'], r, ['#8a7058', '#a48a6e', '#6e5844']);
    for (let x = 0; x < WORLD_W; x += 13) { poly(near, [[x, 152], [x + 6, 146], [x + 11, 152]], '#f0ece4'); rect(near, x, 152, 11, 32, '#f0ece4'); rect(near, x + 9, 152, 2, 32, '#c0bcc4'); }
    [158, 174].forEach((y) => rect(near, 0, y, WORLD_W, 2, '#d4d0d4'));
    for (let u = 0; u < WORLD_W; u++) { const y = 104 + 12 * Math.sin(((u % 128) / 128) * Math.PI); rect(near, u, y, 1, 1, '#f0ece4'); if (u % 16 === 4) poly(near, [[u, y], [u + 9, y], [u + 4.5, y + 10]], ['#d8403a', '#ffffff', '#3f6fc0'][Math.floor(u / 16) % 3]); }
    for (let x = 0; x < WORLD_W; x += 128) rect(near, x, 102, 3, 84, '#7a5a48');
    // grill and picnic table
    ell(near, 170, 166, 17, 9, '#2c2c38');
    ell(near, 170, 160, 17, 3, '#ff8a3a');
    rect(near, 153, 158, 35, 1, '#8a8a98');
    [162, 168, 174].forEach((x) => rect(near, x, 155, 5, 3, '#b8502c'));
    line(near, 162, 172, 156, 190, '#4a4a58', 2);
    line(near, 178, 172, 184, 190, '#4a4a58', 2);
    for (let u = 0; u < 116; u += 8) for (let v = 0; v < 12; v += 4) rect(near, 380 + u, 164 + v, 8, 4, (u / 8 + v / 4) % 2 ? '#ffffff' : '#d8403a');
    [392, 482].forEach((x) => line(near, x, 176, x - 5, 192, '#7a5240', 3));
    ell(near, 410, 160, 10, 5, '#3f9a4a');
    ell(near, 412, 161, 7, 4, '#ff5a5a');
    rect(near, 446, 154, 9, 10, '#ffe07a');
    ell(near, 474, 161, 9, 3, '#e8b468');
    return {
      layers: [[sky, 0], 'fx', [far, 0.2], [mid, 0.5], [near, 1], 'weed'],
      fx(g, cam, w, t) { fireworks(g, w, t, 4); },
      weed(g, cam, w, t) { for (let i = 0; i < 5; i++) { const k = (t * 0.4 + i / 5) % 1; g.globalAlpha = 0.25 * (1 - k); glow(g, 170 - cam + Math.sin(k * 6 + i) * 4, 150 - k * 34, 3 + Math.floor(k * 5), 2 + Math.floor(k * 4), '#e4e0f0'); } g.globalAlpha = 1; },
      motes: new Drift(26, { vy: -3, vx: 3, sway: 14, colors: ['#e8ff8a'], alpha: 0.9, twinkle: 1 }), tint: ['#8a80d0', 0.1, '#ffd0b0'], music: [7, 'major'],
    };
  },

  function diwali() {
    const r = rng(30);
    const sky = layer();
    gradient(sky, ['#120c30', '#2f1a58', '#6a2c68', '#d0704a'], 0, 186, 20);
    stars(sky, r, 110, 100);
    const far = layer();
    towers(far, 190, 30, 60, 30, ['#3a2050', '#543068'], ['#ffb84a', '#ffd98a'], 301, 0.4);
    const mid = layer();
    // courtyard house: arches below, balcony above
    rect(mid, 70, 66, 400, 130, '#d88a4a');
    rect(mid, 70, 62, 400, 6, '#f4b46a');
    rect(mid, 70, 112, 400, 6, '#a85a34');
    for (let x = 82; x < 460; x += 48) {
      rect(mid, x, 78, 26, 34, '#5a2038');
      ell(mid, x + 12.5, 78, 12, 9, '#5a2038');
      rect(mid, x + 5, 84, 16, 28, '#ffc45e');
      rect(mid, x, 128, 28, 60, '#4a1a30');
      ell(mid, x + 13.5, 128, 13, 12, '#4a1a30');
      rect(mid, x + 4, 140, 20, 48, '#f09a3a');
      rect(mid, x - 11, 118, 6, 70, '#f4b46a');
      rect(mid, x - 11, 118, 2, 70, '#ffd8a0');
      for (let k = 0; k < 9; k++) disc(mid, x + 1 + k * 3.2, 122 + 5 * Math.sin(k * 0.39), 1.5, k % 2 ? '#ff9d2e' : '#ffcf3f');
    }
    for (let x = 72; x < 470; x += 6) rect(mid, x, 104, 2, 8, '#ffd8a0');
    rect(mid, 70, 103, 400, 2, '#ffd8a0');
    const near = layer();
    floor(near, 184, ['#c07a5a', '#a4604c', '#844842']);
    rect(near, 0, 182, WORLD_W, 3, '#f4b46a');
    for (let x = 0; x < WORLD_W; x += 32) line(near, x, 185, x - 14, VIEW_H, '#7a4038');
    [[90, '#ff5fa0'], [320, '#ffcf3f'], [550, '#4fd0c0']].forEach(([x, c]) => {
      [52, 40, 28, 14].forEach((q, k) => ell(near, x, 210, q, q * 0.22, [c, '#ffffff', '#e8453c', '#ffe07a'][k]));
      for (let a = 0; a < 6.283; a += 0.393) { ell(near, x + Math.cos(a) * 46, 210 + Math.sin(a) * 10, 3, 1, '#7a4fe0'); ell(near, x + Math.cos(a) * 34, 210 + Math.sin(a) * 7, 2, 1, '#ff9d2e'); }
    });
    // tulsi planter, lanterns
    rect(near, 306, 160, 28, 26, '#e8d0b0');
    rect(near, 302, 156, 36, 5, '#c0563a');
    foliage(near, 320, 146, 13, 12, ['#2c6b3c', '#46974a', '#74bf55', '#b4e070'], r, 14);
    const lamps = Array.from({ length: 27 }, (_, i) => 8 + i * 24);
    lamps.forEach((x) => { ell(near, x, 183, 4, 1.5, '#b0532e'); rect(near, x - 4, 182, 9, 1, '#e08a4a'); });
    const sky2 = Array.from({ length: 7 }, (_, i) => [i * 92 + 20, 40 + (i * 37) % 50, i]);
    return {
      layers: [[sky, 0], 'fx', [far, 0.2], [mid, 0.45], [near, 1], 'weed'],
      fx(g, cam, w, t) { fireworks(g, w, t, 2); },
      weed(g, cam, w, t) {
        for (const [x, y, i] of sky2) {
          const sx = x - cam;
          if (sx < -20 || sx > w + 20) continue;
          const yy = y + Math.round(2 * Math.sin(t + i));
          rect(g, sx, 0, 1, yy, '#3a2040');
          g.globalAlpha = 0.18;
          glow(g, sx, yy + 7, 14, 13, SPARKS[i % 5]);
          g.globalAlpha = 1;
          poly(g, [[sx, yy], [sx + 7, yy + 7], [sx, yy + 14], [sx - 6, yy + 7]], SPARKS[i % 5]);
          rect(g, sx - 1, yy + 4, 3, 6, '#fff3b0');
          for (let k = -4; k <= 4; k += 4) rect(g, sx + k, yy + 14, 1, 6, SPARKS[(i + 1) % 5]);
        }
        for (const u of lamps) { const x = Math.round(u - cam); if (x < -8 || x > w + 8) continue; const f = Math.sin(t * 7 + u) > 0 ? 1 : 0; g.globalAlpha = 0.2; glow(g, x, 179, 7, 7, '#ffb84a'); g.globalAlpha = 1; rect(g, x - 1, 179, 3, 3, '#ff9d2e'); rect(g, x, 177 - f, 1, 4 + f, '#fff3b0'); }
      },
      motes: new Drift(28, { vy: -9, vx: 3, sway: 8, colors: ['#ffd45e', '#ff9d2e'], alpha: 0.85, twinkle: 1 }), tint: ['#c06050', 0.09, '#ffd9a0'], music: [2, 'minor'],
    };
  },

  function newyear() {
    const r = rng(31);
    const sky = layer();
    gradient(sky, ['#060a24', '#121c50', '#2f3580', '#6a4a94'], 0, 190, 20);
    stars(sky, r, 130, 110);
    const far = layer();
    towers(far, 196, 50, 120, 22, ['#1f2858', '#323e78'], ['#ffd98a', '#8fd0f4', '#ff9ac0'], 311, 0.45);
    const mid = layer();
    towers(mid, 200, 40, 74, 38, ['#141a40', '#26305e'], ['#ffd98a', '#ffeab8'], 312, 0.45, [0, 210], [312, WORLD_W]);
    // clock tower
    rect(mid, 232, 60, 56, 140, '#5a4a78');
    rect(mid, 232, 60, 8, 140, '#7f6ca0');
    rect(mid, 226, 54, 68, 7, '#8f7cb0');
    rect(mid, 226, 108, 68, 4, '#8f7cb0');
    poly(mid, [[230, 54], [260, 18], [290, 54]], '#3a2f5c');
    rect(mid, 260, 6, 1, 14, '#ffe07a');
    for (let y = 120; y < 184; y += 16) [244, 257, 270].forEach((x) => rect(mid, x, y, 6, 9, '#ffd98a'));
    disc(mid, 260, 84, 21, '#ffe07a');
    disc(mid, 260, 84, 18, '#fff8e4');
    for (let k = 0; k < 12; k++) rect(mid, 260 + Math.cos(k * 0.5236) * 15, 84 + Math.sin(k * 0.5236) * 15, k % 3 ? 1 : 2, k % 3 ? 1 : 2, '#2a2048');
    const near = layer();
    floor(near, 182, ['#5a5a80', '#4a4a70', '#38385a']);
    rect(near, 0, 180, WORLD_W, 3, '#9a9ac0');
    speckle(near, r, 420, 183, VIEW_H, SPARKS);
    // crowd in paper hats along the barrier
    for (let x = 4; x < WORLD_W; x += 13) {
      const y = 156 + Math.floor(r() * 7);
      rect(near, x, y + 8, 10, 24, mix(['#c94f5a', '#4f7fc9', '#d9a83f', '#5aa86a', '#a86ac0'][Math.floor(r() * 5)], '#1a1838', 0.35));
      disc(near, x + 4.5, y + 4, 3, mix(['#f0c4a0', '#c98e64', '#8a5a40'][Math.floor(r() * 3)], '#1a1838', 0.25));
      if (r() < 0.6) poly(near, [[x + 1, y + 1], [x + 5, y - 9], [x + 9, y + 1]], SPARKS[Math.floor(r() * 5)]);
    }
    rect(near, 0, 172, WORLD_W, 2, '#c4c8e0');
    for (let x = 0; x < WORLD_W; x += 10) rect(near, x, 172, 1, 12, '#a4a8c4');
    return {
      layers: [[sky, 0], 'fx', [far, 0.2], [mid, 0.45], 'weed', [near, 1]],
      // The sky fills up as the clock runs down, and again when you win.
      fx(g, cam, w, t) { fireworks(g, w, t, this.party ? 9 : this.left < 0.25 ? 6 : this.left < 0.6 ? 2 : 1); },
      weed(g, cam, w) {
        const x = Math.round(260 - cam * 0.45);
        const a = -Math.PI / 2 - (this.party ? 0 : this.left ?? 1) * 1.6;
        line(g, x, 84, x + Math.cos(a) * 14, 84 + Math.sin(a) * 14, '#2a2048', 1);
        line(g, x, 84, x + Math.cos(-Math.PI / 2 - (this.party ? 0 : this.left ?? 1) * 0.13) * 9, 76, '#c03a4a', 2);
      },
      motes: new Drift(70, { vy: 22, vx: 5, sway: 18, colors: SPARKS, alpha: 0.9, flat: 1 }), tint: ['#6a70d0', 0.12, '#ffe0c0'], music: [4, 'major'],
    };
  },

  function holi() {
    const r = rng(32);
    const sky = layer();
    gradient(sky, ['#4aa0e4', '#94d0f0', '#fbe8c8', '#ffd0a0'], 0, 170, 18);
    disc(sky, 300, 44, 15, '#fff4c4');
    const far = layer();
    for (let x = -4; x < WORLD_W;) { const w = 30 + r() * 26; const y = 122 + r() * 26; const c = ['#e89a7a', '#8fc0c8', '#f0c070', '#d49ac0'][Math.floor(r() * 4)]; rect(far, x, y, w, 80, c); rect(far, x, y, w, 3, mix(c, '#ffffff', 0.4)); for (let k = 6; k < w - 8; k += 11) for (let v = 9; v < 40; v += 14) rect(far, x + k, y + v, 6, 8, mix(c, '#4a3050', 0.6)); x += w; }
    const mid = layer();
    [[60, '#f07a9a', 100], [168, '#5fc0b8', 84], [276, '#f4b03f', 106], [384, '#9a7ae0', 90], [492, '#f08a5a', 98]].forEach(([x, c, h]) => {
      const y = 186 - h;
      rect(mid, x, y, 100, h + 10, c);
      rect(mid, x, y, 100, 4, mix(c, '#ffffff', 0.5));
      rect(mid, x + 88, y + 4, 12, h, mix(c, '#4a3050', 0.25));
      [14, 60].forEach((u) => { rect(mid, x + u, y + 14, 20, 24, '#fff5e0'); rect(mid, x + u + 2, y + 16, 16, 22, mix(c, '#2a2048', 0.65)); rect(mid, x + u - 2, y + 38, 24, 3, '#fff5e0'); });
      rect(mid, x + 36, 146, 24, 40, '#fff5e0');
      ell(mid, x + 47.5, 146, 11, 8, '#fff5e0');
      rect(mid, x + 39, 148, 18, 38, mix(c, '#2a2048', 0.6));
      for (let u = 0; u < 100; u += 5) disc(mid, x + u, y + 6 + 4 * Math.sin(u * 0.13), 1.5, u % 10 ? '#ff9d2e' : '#ffe07a');
    });
    const near = layer();
    floor(near, 184, ['#f0dcc0', '#dcc4a4', '#bea284']);
    rect(near, 0, 182, WORLD_W, 3, '#fff5e0');
    // heaps of powder on brass plates
    const HUES = ['#ff3f8a', '#ffc81f', '#2fc0e8', '#6ad03f', '#a04fe8', '#ff7a1f'];
    [30, 124, 218, 410, 504, 598].forEach((x, i) => { ell(near, x, 188, 20, 3, '#b8842f'); ell(near, x, 187, 18, 2, '#f0c860'); for (let k = 0; k < 13; k++) rect(near, x - 15 + k * 1.2, 186 - k, 31 - k * 2.4, 1, k < 6 ? HUES[i] : mix(HUES[i], '#ffffff', 0.25)); });
    return {
      layers: [[sky, 0], 'clouds', [far, 0.2], [mid, 0.5], [near, 1]], cl: cloudSet(SKYC, [16, 44, 28]),
      motes: new Drift(60, { vy: -7, vx: 9, sway: 18, colors: HUES, alpha: 0.7 }), tint: ['#ffe0c0', 0.04, null], music: [0, 'major'],
    };
  },

  function dogpark() {
    const r = rng(33);
    const sky = layer();
    gradient(sky, ['#4aa4ea', '#94d2f4', '#e0f2e8', '#fdf4d8'], 0, 170, 18);
    const far = layer();
    hills(far, ridge(331, WORLD_W, 136, 12, 54), 190, '#79b08c', '#c4dcae', '#93c49c');
    const mid = layer();
    for (let x = -8; x < WORLD_W; x += 19) foliage(mid, x, 158 + r() * 6, 17, 16, LEAF, r, 13);
    rect(mid, 0, 170, WORLD_W, 24, '#6bb04f');
    for (let x = 0; x < WORLD_W; x += 4) for (let y = 142 + (x % 8) / 2; y < 172; y += 4) rect(mid, x, y, 1, 1, '#dfe6e4');
    rect(mid, 0, 140, WORLD_W, 2, '#c4ccd0');
    for (let x = 0; x < WORLD_W; x += 40) rect(mid, x, 138, 2, 36, '#a4acb4');
    const near = layer();
    grass(near, GROUND - 8, ['#94d455', '#76bf4c', '#58a245', '#40823f'], r, ['#d0aa78', '#e4c494', '#b08a5c']);
    [[24, 116], [604, 122]].forEach(([x, h]) => tree(near, x, GROUND + 1, h, LEAF, BARK, r));
    // agility gear: tunnel, hoop, ramp, weave poles, hydrant
    for (let k = 0; k < 62; k++) { const c = Math.floor(k / 8) % 2 ? '#ffd45e' : '#3f7fd0'; rect(near, 92 + k, 164 + Math.round(2 * Math.sin(k * 0.4)), 1, 24, c); }
    ell(near, 92, 176, 7, 11, '#1d2a48');
    [[206, 1]].forEach(([x]) => { rect(near, x, 140, 3, 50, '#e8453c'); rect(near, x + 36, 140, 3, 50, '#e8453c'); for (let a = 0; a < 6.283; a += 0.06) disc(near, x + 19 + Math.cos(a) * 14, 156 + Math.sin(a) * 14, 1, Math.floor(a * 3) % 2 ? '#ffffff' : '#e8453c'); });
    poly(near, [[380, 188], [420, 156], [448, 156], [488, 188]], '#3f7fd0');
    poly(near, [[380, 188], [420, 156], [422, 160], [388, 188]], '#ffd45e');
    poly(near, [[488, 188], [448, 156], [446, 160], [480, 188]], '#ffd45e');
    [520, 532, 544, 556].forEach((x) => { for (let y = 154; y < 190; y++) rect(near, x, y, 3, 1, Math.floor(y / 6) % 2 ? '#ffffff' : '#ff7a3a'); });
    rect(near, 306, 168, 13, 21, '#e8453c');
    rect(near, 306, 168, 4, 21, '#ff8a7a');
    ell(near, 312, 167, 6, 5, '#e8453c');
    rect(near, 302, 175, 21, 5, '#c23530');
    rect(near, 304, 188, 17, 3, '#a82a2a');
    flowers(near, r, 40, ['#ffffff', '#ffd45e', '#ff8ab8'], GROUND - 2);
    return {
      layers: [[sky, 0], 'clouds', [far, 0.2], [mid, 0.5], [near, 1]], cl: cloudSet(SKYC, [18, 48, 32, 62]),
      fg: foreground('#24603a', r), motes: new Drift(20, { vy: -3, vx: 5, sway: 7, colors: ['#ffffff'], alpha: 0.7, twinkle: 1 }), tint: ['#fff0c0', 0.05, null], music: [5, 'major'],
    };
  },

  function bath() {
    const r = rng(34);
    const sky = layer();
    for (let y = 0; y < VIEW_H; y++) for (let x = 0; x < WORLD_W; x++) rect(sky, x, y, 1, 1, x % 20 === 0 || y % 20 === 0 ? '#d4ecf0' : (Math.floor(x / 20) + Math.floor(y / 20)) % 5 === 0 ? '#8fd0dc' : bayer(x, y) > 0.3 + y / 400 ? '#b4e0e8' : '#a4d6e0');
    const mid = layer();
    // window, mirror, shelf
    rect(mid, 60, 40, 74, 62, '#ffffff');
    gradient({ canvas: { width: 66 }, set fillStyle(c) { mid.fillStyle = c; }, fillRect: (x, y, w, h) => mid.fillRect(x + 64, y, w, h) }, ['#6fc0f0', '#dff4fa'], 44, 98, 8);
    rect(mid, 96, 44, 3, 54, '#ffffff');
    rect(mid, 64, 70, 66, 3, '#ffffff');
    ell(mid, 262, 74, 32, 36, '#f0c860');
    ell(mid, 262, 74, 28, 32, '#dff4fa');
    [[250, 60], [256, 60], [262, 60]].forEach(([x, y], i) => line(mid, x, y + i * 5, x + 16, y - 16 + i * 5, '#ffffff', 2));
    rect(mid, 356, 92, 90, 4, '#c4834f');
    [[362, '#ff8ab8', 16], [376, '#8fd06a', 12], [390, '#ffd45e', 18], [406, '#b98bff', 14], [424, '#ff9d3d', 11]].forEach(([x, c, h]) => { rect(mid, x, 92 - h, 9, h, c); rect(mid, x, 92 - h, 3, h, mix(c, '#ffffff', 0.4)); rect(mid, x + 2, 88 - h, 5, 4, '#ffffff'); });
    const near = layer();
    for (let x = 0; x < WORLD_W; x++) for (let y = 184; y < VIEW_H; y++) { const v = (y - 184) / 41; const u = Math.floor((x - 320) / (18 + v * 12) + 40); rect(near, x, y, 1, 1, (u + Math.floor(v * 3.5)) % 2 ? '#ffffff' : '#7fb8d0'); }
    rect(near, 0, 180, WORLD_W, 5, '#ffffff');
    rect(near, 0, 184, WORLD_W, 1, '#9fc4d0');
    // clawfoot tub overflowing with foam
    for (let y = 0; y < 46; y++) { const w = 74 - y * y * 0.012; rect(near, 320 - w, 138 + y, w * 2, 1, y < 4 ? '#ffffff' : '#f0f4f8'); rect(near, 320 + w * 0.5, 138 + y, w * 0.5, 1, '#cfdce8'); }
    [262, 378].forEach((x) => { disc(near, x, 186, 5, '#f0c860'); disc(near, x - 1, 185, 2, '#fff0b0'); });
    for (let i = 0; i < 60; i++) { const x = 252 + r() * 136; const q = 4 + r() * 7; disc(near, x, 136 - r() * 14 * Math.sin(((x - 252) / 136) * 3.14), q, '#d4ecfa'); }
    for (let i = 0; i < 60; i++) { const x = 252 + r() * 136; disc(near, x - 1, 132 - r() * 16 * Math.sin(((x - 252) / 136) * 3.14), 3 + r() * 5, '#ffffff'); }
    rect(near, 398, 92, 4, 52, '#c4d0dc');
    rect(near, 384, 92, 16, 4, '#c4d0dc');
    ell(near, 384, 98, 9, 3, '#8f9cac');
    // stool, towel rail, mat
    rect(near, 160, 160, 40, 5, '#c4834f');
    [164, 192].forEach((x) => rect(near, x, 165, 3, 22, '#a8683c'));
    [['#ff8ab8', 148], ['#ffd45e', 154]].forEach(([c, y]) => { rect(near, 163, y, 34, 6, c); rect(near, 163, y, 34, 1, '#ffffff'); });
    rect(near, 500, 112, 70, 3, '#c4d0dc');
    rect(near, 508, 114, 34, 50, '#ff8a7a');
    rect(near, 508, 154, 34, 4, '#ffffff');
    [[60, 210], [220, 216], [470, 208], [590, 214]].forEach(([x, y]) => { for (let k = 0; k < 8; k++) disc(near, x + (r() - 0.5) * 34, y + (r() - 0.5) * 6, 2 + r() * 3, '#f4fbff'); });
    return {
      layers: [[sky, 0.3], [mid, 0.5], [near, 1]], motes: new Drift(70, { vy: -22, vx: 0, sway: 12, colors: ['#ffffff', '#e4f8ff', '#ffd4ec'], alpha: 0.9, ring: 1 }), tint: ['#c4f0ff', 0.06, null], music: [7, 'major'],
    };
  },

  function vet() {
    const r = rng(35);
    const sky = layer();
    rect(sky, 0, 0, WORLD_W, VIEW_H, '#cfe8dc');
    for (let x = 0; x < WORLD_W; x += 16) rect(sky, x, 0, 7, VIEW_H, '#c4e0d4');
    rect(sky, 0, 124, WORLD_W, 80, '#7fbcae');
    rect(sky, 0, 120, WORLD_W, 5, '#ffffff');
    const mid = layer();
    // sign, posters, cabinet
    rect(mid, 206, 28, 108, 42, '#2f8a7a');
    rect(mid, 208, 30, 104, 38, '#ffffff');
    text(mid, 'VET', 252, 38, '#2f8a7a', 4);
    disc(mid, 230, 52, 8, '#e8453c');
    [[220, 42], [227, 38], [234, 38], [241, 42]].forEach(([x, y]) => disc(mid, x, y, 3, '#e8453c'));
    rect(mid, 84, 40, 52, 66, '#fff8e8');
    rect(mid, 84, 40, 52, 3, '#e8b468');
    ell(mid, 110, 70, 15, 9, '#b8784a');
    disc(mid, 126, 62, 6, '#b8784a');
    [101, 118].forEach((x) => rect(mid, x, 76, 4, 14, '#b8784a'));
    for (let y = 94; y < 102; y += 3) rect(mid, 92, y, 36, 1, '#a4b0b4');
    rect(mid, 356, 44, 92, 60, '#ffffff');
    rect(mid, 401, 44, 1, 60, '#b4c8c8');
    rect(mid, 360, 72, 84, 2, '#b4c8c8');
    for (let i = 0; i < 12; i++) { const x = 362 + (i % 6) * 14; const y = i < 6 ? 58 : 88; const c = ['#ff9d3d', '#5fb0e0', '#e86a8a', '#8fc84a'][i % 4]; rect(mid, x, y, 8, 14, c); rect(mid, x + 1, y - 3, 6, 3, '#ffffff'); rect(mid, x + 1, y + 5, 6, 4, '#fff8e8'); }
    const near = layer();
    floor(near, 184, ['#eef2f0', '#dae2e2', '#c0ccd0']);
    for (let x = 0; x < WORLD_W; x += 40) line(near, x, 184, x + (x - 320) * 0.12, VIEW_H, '#b4c0c6');
    [194, 208].forEach((y) => rect(near, 0, y, WORLD_W, 1, '#b4c0c6'));
    rect(near, 0, 180, WORLD_W, 4, '#5a9a8c');
    // exam table and scale, waiting chairs, reception desk
    rect(near, 262, 146, 116, 6, '#dfe6ec');
    rect(near, 262, 146, 116, 2, '#ffffff');
    rect(near, 310, 152, 20, 34, '#a4b0bc');
    rect(near, 294, 184, 52, 5, '#8a96a4');
    rect(near, 276, 134, 26, 12, '#5fb0e0');
    rect(near, 286, 137, 6, 6, '#ffffff');
    [40, 76, 112].forEach((x, i) => { rect(near, x, 138, 28, 24, ['#ff9d3d', '#5fb0e0', '#e86a8a'][i]); rect(near, x - 1, 162, 30, 6, mix(['#ff9d3d', '#5fb0e0', '#e86a8a'][i], '#2a3040', 0.2)); [x + 1, x + 25].forEach((u) => rect(near, u, 168, 2, 19, '#6a7684')); });
    rect(near, 480, 146, 124, 42, '#c4834f');
    rect(near, 474, 140, 136, 7, '#e8b48a');
    for (let x = 484; x < 600; x += 24) rect(near, x, 152, 18, 30, '#a8683c');
    rect(near, 500, 116, 30, 21, '#3a4454');
    rect(near, 502, 118, 26, 17, '#8fd8e8');
    rect(near, 512, 137, 6, 4, '#3a4454');
    ell(near, 570, 133, 12, 7, '#e4f4fa');
    [562, 569, 576].forEach((x) => rect(near, x, 130, 5, 3, '#c8904a'));
    return {
      layers: [[sky, 0.3], [mid, 0.5], [near, 1]], motes: new Drift(12, { vy: -2, vx: 3, sway: 6, colors: ['#ffffff'], alpha: 0.6, twinkle: 1 }), tint: ['#e4fff4', 0.04, null], music: [-1, 'major'],
    };
  },

  function dream() {
    const r = rng(36);
    const sky = layer();
    gradient(sky, ['#1c1650', '#4a3a9a', '#a070d0', '#ffb8dc'], 0, VIEW_H, 22);
    stars(sky, r, 170, 130);
    disc(sky, 86, 52, 25, '#ffe9a8');
    disc(sky, 96, 46, 21, '#30267a');
    const far = layer();
    const puff = (g, x, y, w, c) => { for (let k = -w; k <= w; k += 9) { const q = 8 + 9 * Math.cos((k / w) * 1.5) + r() * 4; disc(g, x + k, y - q * 0.4, q, c[0]); } for (let k = -w; k <= w; k += 9) { const q = 6 + 7 * Math.cos((k / w) * 1.5) + r() * 3; disc(g, x + k - 1, y - q * 0.4 - 4, q, c[1]); } for (let k = -w * 0.8; k <= w * 0.8; k += 12) disc(g, x + k - 2, y - 12 * Math.cos((k / w) * 1.5), 4 + r() * 3, c[2]); };
    // bone-shaped constellation
    const pts = [[330, 34], [338, 46], [352, 50], [420, 74], [434, 72], [442, 84], [430, 92], [420, 88], [350, 64], [336, 66], [326, 56], [332, 48]];
    pts.forEach(([x, y], i) => { line(far, x, y, ...pts[(i + 1) % 12], '#7a68c4'); disc(far, x, y, 1, '#fff6d0'); });
    for (let i = 0; i < 7; i++) puff(far, i * 100 + r() * 40, 172 + r() * 12, 44, ['#8a68c4', '#a884d8', '#c4a4e8']);
    const mid = layer();
    [['#ff8a9a', 0], ['#ffc07a', 4], ['#fff09a', 8], ['#a4ecb0', 12], ['#94c8ff', 16], ['#c8a0ff', 20]].forEach(([c, o]) => { for (let a = 3.14; a < 6.283; a += 0.004) rect(mid, 330 + Math.cos(a) * (128 - o), 190 + Math.sin(a) * (128 - o), 3, 3, c); });
    puff(mid, 230, 128, 42, ['#c898dc', '#e8c0f0', '#ffe4f8']);
    for (let i = 0; i < 8; i++) puff(mid, i * 92, 194, 48, ['#b888d8', '#d8b0ec', '#f4d8f8']);
    const near = layer();
    for (let x = 0; x < WORLD_W; x++) { const y = Math.round(192 - 5 * Math.abs(Math.sin(x * 0.075)) - 3 * Math.abs(Math.sin(x * 0.031 + 1))); for (let j = y; j < VIEW_H; j++) { const t = (j - y) / 38 + bayer(x, j) * 0.3; rect(near, x, j, 1, 1, j < y + 2 ? '#ffffff' : t < 0.4 ? '#fff0fa' : t < 0.8 ? '#f4d4ee' : '#dcb0e0'); } }
    return {
      layers: [[sky, 0], [far, 0.15], [mid, 0.45], [near, 1]], sleeper: [230, 116, 0.45],
      motes: new Drift(60, { vy: -7, vx: 3, sway: 12, colors: ['#fff6d0', '#ffffff', '#ffd0f0'], alpha: 0.9, twinkle: 1 }), tint: ['#c090ff', 0.12, '#fff0ff'], music: [-5, 'major'],
    };
  },

  function train() {
    const r = rng(37);
    const sky = layer();
    gradient(sky, ['#3f7fc4', '#8fc0e4', '#ffe0b0', '#ffc890'], 0, 180, 18);
    // Whole waves across the picture, so it can loop as the train moves.
    const wave = (seed, base, amp) => { const q = rng(seed); const p = [2, 3, 5, 9].map((n) => [n, q() * 6]); return Array.from({ length: WORLD_W }, (_, x) => Math.round(base - amp * p.reduce((s, [n, o]) => s + Math.sin((x / WORLD_W) * 6.283 * n + o) / n, 0))); };
    const far = layer();
    hills(far, wave(371, 116, 34), 190, '#a88a9c', '#f0c4a0', '#c4a4ac');
    const mid = layer();
    const hs = wave(372, 146, 22);
    hills(mid, hs, 200, '#7a9a58', '#c0b870', '#a0b868');
    for (let i = 0; i < 40; i++) { const x = 14 + r() * (WORLD_W - 28); pine(mid, x, hs[Math.floor(x)] + 3, 14 + r() * 12, ['#2f5a48', '#3f6e50', '#5a8a5a'], r); }
    const bed = new Paint(WORLD_W, 60);
    rect(bed, 0, 0, WORLD_W, 60, '#6a5a50');
    for (let i = 0; i < 1300; i++) rect(bed, r() * WORLD_W, r() * 60, 3, 1, ['#8a7868', '#524440', '#a08c78'][i % 3]);
    for (let x = 0; x < WORLD_W; x += 16) rect(bed, x, 34, 9, 12, '#4a342c');
    [32, 46].forEach((y) => { rect(bed, 0, y, WORLD_W, 3, '#c4ccd4'); rect(bed, 0, y + 2, WORLD_W, 1, '#6a7480'); });
    const roll = [far, mid, bed].map((p) => p.toCanvas());
    const near = layer();
    // three carriages; the gaps match `gaps` in LEVELS
    [[0, 196, '#b8382f'], [236, 404, '#2f6f5a'], [444, 640, '#b8382f']].forEach(([a, b, c]) => {
      rect(near, a, 190, b - a, 35, c);
      rect(near, a, 186, b - a, 7, '#c4b8a8');
      rect(near, a, 186, b - a, 2, '#f0e8dc');
      rect(near, a, 193, b - a, 14, '#8f8478');
      rect(near, a, 205, b - a, 3, '#5a5048');
      for (let x = a + 8; x < b - 4; x += 12) rect(near, x, 193, 1, 12, '#766c62');
      rect(near, a, 208, b - a, 2, '#ffd45e');
      for (let x = a + 12; x < b - 18; x += 26) { rect(near, x, 213, 16, 12, '#ffe6a8'); rect(near, x + 7, 213, 2, 12, '#5a3a30'); }
      [a + 50, b - 54].forEach((x) => { rect(near, x, 178, 16, 9, '#9a8e80'); rect(near, x, 176, 16, 3, '#dcd0c0'); });
    });
    rect(near, 316, 164, 12, 23, '#4a4650');
    rect(near, 312, 160, 20, 5, '#6a6670');
    const loop = (g, img, o, y, w) => { const x = -Math.round(((o % WORLD_W) + WORLD_W) % WORLD_W); g.drawImage(img, x, y); if (x + WORLD_W < w) g.drawImage(img, x + WORLD_W, y); };
    return {
      layers: [[sky, 0], 'clouds', 'fx', [near, 1], 'weed'], cl: cloudSet(['#e0b8b0', '#fbe0c8', '#fffaf0'], [14, 40, 26], -20),
      fx(g, cam, w, t) {
        loop(g, roll[0], t * 22 + cam * 0.1, 0, w);
        loop(g, roll[1], t * 80 + cam * 0.4, 0, w);
        loop(g, roll[2], t * 330 + cam, 176, w);
      },
      weed(g, cam, w, t) { for (let i = 0; i < 7; i++) { const k = (t * 0.7 + i / 7) % 1; g.globalAlpha = 0.45 * (1 - k); glow(g, 322 - cam - k * 150, 154 - k * 34 + Math.sin(i * 2) * 4, 4 + Math.floor(k * 14), 3 + Math.floor(k * 9), '#f4f0ec'); } g.globalAlpha = 1; },
      motes: new Drift(30, { vy: 3, vx: -190, sway: 6, colors: ['#ffffff', '#ffe0b0'], alpha: 0.5, flat: 1 }), tint: ['#ffd0a0', 0.07, null], music: [2, 'minor'],
    };
  },

  function campsite() {
    const r = rng(38);
    const sky = layer();
    gradient(sky, ['#0c1434', '#1c2a58', '#34487a', '#5a6a90'], 0, 180, 18);
    stars(sky, r, 200, 130);
    const far = layer();
    for (let i = 0; i < 60; i++) pine(far, r() * WORLD_W, 176, 50 + r() * 34, ['#24385c', '#2c4468', '#3a5478'], r);
    const mid = layer();
    for (let i = 0; i < 30; i++) pine(mid, r() * WORLD_W, 182, 60 + r() * 50, ['#1c3444', '#26444e', '#37605c'], r);
    rect(mid, 0, 178, WORLD_W, 20, '#26444e');
    const near = layer();
    grass(near, GROUND - 3, ['#5a8a5a', '#46704e', '#345842', '#244236'], r, ['#7a6a5a', '#948270', '#5e5044']);
    [[60, 128], [560, 134]].forEach(([x, h]) => tree(near, x, GROUND, h, ['#24503f', '#346a48', '#4f8a55', '#7fb068'], BARK, r));
    // tent, log seat, cooler, hollow trunk
    poly(near, [[214, 188], [256, 136], [300, 188]], '#e8803a');
    poly(near, [[256, 136], [300, 188], [326, 182], [280, 134]], '#b85a28');
    poly(near, [[242, 188], [256, 152], [270, 188]], '#4a2a24');
    line(near, 256, 136, 256, 188, '#ffb06a');
    rect(near, 384, 176, 50, 11, '#7a5240');
    ell(near, 434, 181, 4, 5, '#c49a6c');
    rect(near, 384, 176, 50, 2, '#a47a58');
    rect(near, 150, 172, 30, 16, '#3f7fd0');
    rect(near, 149, 169, 32, 5, '#ffffff');
    for (let i = 0; i < 12; i++) { const x = r() * WORLD_W; rect(near, x, GROUND + 1, 2, 4, '#e8dcc8'); ell(near, x + 0.5, GROUND, 3, 1.6, '#c8584a'); }
    return {
      layers: [[sky, 0], [far, 0.2], [mid, 0.5], [near, 1]], fg: foreground('#0c1a1c', r),
      motes: new Drift(14, { vy: -2, vx: 3, sway: 8, colors: ['#c4d4ff'], alpha: 0.5, twinkle: 1 }), tint: ['#8090d0', 0.08, '#fff4c8'], music: [-7, 'minor'],
    };
  },

  function oak() {
    const r = rng(39);
    const sky = layer();
    gradient(sky, ['#e0704a', '#f4a45a', '#ffd48a', '#fff0c0'], 0, 180, 20);
    disc(sky, 90, 96, 30, '#fff4c8');
    const far = layer();
    hills(far, ridge(391, WORLD_W, 138, 14, 58), 190, '#c4785a', '#f0b880', '#d8906a');
    const mid = layer();
    for (let i = 0; i < 12; i++) bare(mid, i * 54 + r() * 20, 184, 90 + r() * 30, '#8a4a3c', r, 4);
    for (let x = -8; x < WORLD_W; x += 20) foliage(mid, x, 172 + r() * 6, 16, 13, ['#8a3a28', '#b8542f', '#dc7f3a', '#f4b25a'], r, 11);
    const near = layer();
    // the squirrel's oak: one trunk, and a branch right across the clearing
    for (let y = 40; y < 192; y++) { const f = Math.max(0, y - 160) * 0.7 + Math.max(0, 74 - y) * 0.3; rect(near, 296 - f, y, 48 + f * 2, 1, '#6a4232'); rect(near, 296 - f, y, 13, 1, '#96644a'); rect(near, 330, y, 14 + f, 1, '#452a28'); for (let k = 0; k < 4; k++) if ((y + k * 13) % 37 < 26) rect(near, 306 + k * 8 + 2 * Math.sin(y * 0.1 + k), y, 1, 1, '#4f3028'); }
    ell(near, 319, 122, 10, 13, '#2a1618');
    for (let x = 0; x < WORLD_W; x++) { const y = 70 + 3 * Math.sin(x * 0.02); const h = 6 + 5 * Math.max(0, 1 - Math.abs(x - 320) / 130); rect(near, x, y, 1, h, '#6a4232'); rect(near, x, y, 1, 2, '#96644a'); rect(near, x, y + h - 2, 1, 2, '#452a28'); }
    for (let x = -10; x < WORLD_W + 10; x += 21) foliage(near, x, 14 + r() * 16, 24, 20, ['#9a3a24', '#c8582c', '#ea8a3a', '#ffc46a'], r, 15);
    grass(near, GROUND - 2, ['#c0a04a', '#a08440', '#7e6a38', '#5c5030'], r, ['#8a6248', '#a47c5c', '#6e4c3a']);
    speckle(near, r, 420, GROUND - 1, VIEW_H, ['#ea8a3a', '#c8582c', '#ffc46a']);
    // heap of stolen balls and bones
    [[470, 190], [482, 192], [494, 190], [476, 183], [488, 183], [482, 176]].forEach(([x, y], i) => { disc(near, x, y, 5, i % 3 ? '#cfe83e' : '#e8453c'); disc(near, x - 1, y - 1, 2, i % 3 ? '#f6ffab' : '#ff9a8a'); });
    return {
      layers: [[sky, 0], [far, 0.2], [mid, 0.5], [near, 1]], fg: foreground('#5a3322', r),
      motes: new Drift(44, { vy: 24, vx: -10, sway: 22, colors: ['#ea8a3a', '#ffc46a', '#c8582c'], alpha: 0.95, flat: 1 }), tint: ['#ffa860', 0.1, null], music: [-2, 'minor'],
    };
  },
];
