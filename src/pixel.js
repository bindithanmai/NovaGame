// Pixel-art painting primitives. Everything is plotted on whole pixels so the
// scenery matches the resolution of Nova's sprite sheet.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return g;
}

// Colours as the 32-bit values ImageData uses (little-endian ABGR).
const packed = new Map();
function pack(c) {
  let v = packed.get(c);
  if (v === undefined) {
    const n = parseInt(c.slice(1), 16);
    v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
    packed.set(c, v);
  }
  return v;
}

// Stand-in for a 2D context that plots opaque rectangles straight into memory.
// Scenery is tens of thousands of single pixels, which is far quicker this way
// than one canvas call each. Colours must be #rrggbb.
export class Paint {
  constructor(w, h) {
    this.canvas = { width: w, height: h };
    this.data = new Uint32Array(w * h);
    this.ink = 0;
  }

  // Like a real context, a missing colour leaves the last one in place.
  set fillStyle(c) { if (c) this.ink = pack(c); }

  fillRect(x, y, w, h) { this.plot(x, y, w, h, this.ink); }

  clearRect(x, y, w, h) { this.plot(x, y, w, h, 0); }

  plot(x, y, w, h, v) {
    const { width: W, height: H } = this.canvas;
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    const x1 = Math.min(W, Math.round(x + w));
    const y1 = Math.min(H, Math.round(y + h));
    x = Math.max(0, Math.round(x));
    y = Math.max(0, Math.round(y));
    if (!(x < x1)) return;
    for (let j = y; j < y1; j++) {
      if (x1 - x < 12) for (let i = j * W + x, e = j * W + x1; i < e; i++) this.data[i] = v;
      else this.data.fill(v, j * W + x, j * W + x1);
    }
  }

  // Copy another Paint's visible pixels in.
  stamp(p, x, y) {
    const { width: W, height: H } = this.canvas;
    const { width: w, height: h } = p.canvas;
    for (let j = Math.max(0, -y); j < h && y + j < H; j++) {
      for (let i = Math.max(0, -x); i < w && x + i < W; i++) if (p.data[j * w + i]) this.data[(y + j) * W + x + i] = p.data[j * w + i];
    }
  }

  show(g) {
    const { width: w, height: h } = this.canvas;
    g.putImageData(new ImageData(new Uint8ClampedArray(this.data.buffer), w, h), 0, 0);
  }

  toCanvas() {
    const g = canvas(this.canvas.width, this.canvas.height);
    this.show(g);
    return g.canvas;
  }
}

// Ellipses that are redrawn every frame (glows, mist) are painted once and reused.
const stamps = new Map();
export function glow(g, x, y, rx, ry, c) {
  const key = `${c}${rx},${ry}`;
  let s = stamps.get(key);
  const w = Math.ceil(rx) + 1;
  const h = Math.ceil(ry) + 1;
  if (!s) {
    const p = new Paint(w * 2 + 1, h * 2 + 1);
    ell(p, w, h, rx, ry, c);
    s = p.toCanvas();
    stamps.set(key, s);
  }
  g.drawImage(s, Math.round(x) - w, Math.round(y) - h);
}

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixes = new Map();
export function mix(a, b, t) {
  const key = a + b + t;
  let c = mixes.get(key);
  if (!c) {
    const B = rgb(b);
    c = '#' + rgb(a).map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
    mixes.set(key, c);
  }
  return c;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

// Vertical gradient through several colours, dithered between a few steps.
export function gradient(g, stops, y0, y1, steps = 14) {
  const ramp = [];
  for (let i = 0; i < steps; i++) {
    const p = (i / (steps - 1)) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(p));
    ramp.push(mix(stops[k], stops[k + 1], p - k));
  }
  const w = g.canvas.width;
  for (let y = 0; y < y1 - y0; y++) {
    const p = (y / (y1 - y0 - 1)) * (steps - 1);
    const k = Math.floor(p);
    for (let x = 0; x < w; x++) {
      g.fillStyle = ramp[Math.min(steps - 1, k + (p - k > bayer(x, y) ? 1 : 0))];
      g.fillRect(x, y0 + y, 1, 1);
    }
  }
}

export function rect(g, x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function ell(g, cx, cy, rx, ry, c) {
  g.fillStyle = c;
  cx = Math.round(cx);
  cy = Math.round(cy);
  for (let y = -Math.floor(ry); y <= ry; y++) {
    const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.35) * (ry + 0.35)))) + 0.3);
    g.fillRect(cx - w, cy + y, w * 2 + 1, 1);
  }
}
export const disc = (g, x, y, r, c) => ell(g, x, y, r, r, c);

export function line(g, x0, y0, x1, y1, c, w = 1) {
  g.fillStyle = c;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = y0 + ((y1 - y0) * i) / n;
    g.fillRect(Math.round(x - (w - 1) / 2), Math.round(y - (w - 1) / 2), w, w);
  }
}

export function poly(g, pts, c) {
  g.fillStyle = c;
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs = [];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      if (a[1] <= y !== b[1] <= y) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    });
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const l = Math.round(xs[i]);
      g.fillRect(l, y, Math.max(1, Math.round(xs[i + 1]) - l), 1);
    }
  }
}

// One-pixel outline around whatever is already drawn on a Paint.
export function outline(g, color) {
  const { width: w, height: h } = g.canvas;
  const d = g.data.slice();
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[y * w + x] !== 0;
  g.fillStyle = color;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
    }
  }
}

// Rolling skyline of heights, one per column.
export function ridge(seed, w, base, amp, scale) {
  const r = rng(seed);
  const p = [r() * 9, r() * 9, r() * 9, r() * 9];
  return Array.from({ length: w }, (_, x) => {
    const u = x / scale;
    return Math.round(base - amp * (0.55 * Math.sin(u + p[0]) + 0.28 * Math.sin(u * 2.3 + p[1]) + 0.14 * Math.sin(u * 5.1 + p[2]) + 0.05 * Math.sin(u * 13 + p[3])));
  });
}

// Fill a ridge, fading into haze toward the bottom.
export function hills(g, hs, bottom, c, haze, rim) {
  const fade = [0, 1, 2, 3].map((i) => mix(c, haze, i / 3));
  hs.forEach((y0, x) => {
    for (let y = y0; y < bottom; y++) {
      const t = (y - y0) / (bottom - y0);
      const step = Math.min(3, Math.floor(t * 3 + bayer(x, y)));
      g.fillStyle = y === y0 && rim ? rim : fade[step];
      g.fillRect(x, y, 1, 1);
    }
  });
}

// Clumped leaves lit from the upper left. pal = [dark, mid, light, highlight]
export function foliage(g, x, y, rx, ry, pal, r, n = 26) {
  const clumps = Array.from({ length: n }, () => {
    const a = r() * 6.283;
    const d = Math.sqrt(r());
    return [Math.cos(a) * d, Math.sin(a) * d, 0.2 + r() * 0.16];
  }).sort((a, b) => b[1] - a[1]);
  const m = Math.min(rx, ry);
  ell(g, x, y + 1, rx * 0.86, ry * 0.86, pal[0]);
  ell(g, x - 1, y - ry * 0.08, rx * 0.74, ry * 0.7, pal[1]);
  clumps.forEach(([u, v, s]) => disc(g, x + u * rx, y + v * ry + 1, m * s + 1, pal[0]));
  clumps.forEach(([u, v, s]) => {
    const cx = x + u * rx;
    const cy = y + v * ry;
    const lit = -u * 0.5 - v;
    disc(g, cx, cy, m * s, lit > -0.45 ? pal[1] : pal[0]);
    if (lit > 0) disc(g, cx - 1, cy - 1, m * s * 0.62, pal[2]);
    if (lit > 0.55) disc(g, cx - 2, cy - 2, m * s * 0.28, pal[3]);
  });
  for (let i = 0; i < n * 2; i++) {
    const a = r() * 6.283;
    const d = Math.sqrt(r());
    const v = Math.sin(a) * d;
    rect(g, x + Math.cos(a) * d * rx * 0.82, y + v * ry * 0.82, 2, 1, v < 0 ? pal[3] : pal[1]);
  }
}

export function tree(g, x, base, h, pal, trunk, r) {
  const tw = Math.max(2, Math.round(h * 0.07));
  rect(g, x - tw / 2, base - h * 0.55, tw, h * 0.55, trunk[0]);
  rect(g, x - tw / 2, base - h * 0.55, Math.max(1, tw / 3), h * 0.55, trunk[1]);
  line(g, x, base - h * 0.4, x + h * 0.16, base - h * 0.58, trunk[0], Math.max(1, tw >> 1));
  line(g, x, base - h * 0.35, x - h * 0.16, base - h * 0.56, trunk[0], Math.max(1, tw >> 1));
  foliage(g, x, base - h * 0.68, h * 0.34, h * 0.29, pal, r, 30);
}

export function pine(g, x, base, h, pal, r, snow) {
  const top = base - h;
  const tier = Math.max(5, h / 6);
  rect(g, x - 1, base - h * 0.12, 3, h * 0.12, '#3a2a26');
  for (let y = 0; y < h * 0.92; y++) {
    const k = (y % tier) / tier;
    const w = (y / h) * h * 0.24 + k * tier * 0.42 + r() * 1.6;
    const row = Math.round(top + y);
    rect(g, x - w, row, w * 2 + 1, 1, pal[0]);
    rect(g, x - w, row, w * 1.1, 1, pal[1]);
    if (k > 0.55) rect(g, x - w, row, w * 0.45, 1, pal[2]);
    if (snow && k < 0.5) {
      rect(g, x - w, row, w * 1.3, 1, snow[0]);
      rect(g, x + w * 0.3, row, w * 0.6, 1, snow[1]);
    }
  }
}

export function palm(g, x, base, h, lean, pal) {
  let tx = x;
  for (let i = 0; i <= h; i++) {
    const t = i / h;
    tx = x + lean * t * t;
    rect(g, tx - 1, base - i, t > 0.7 ? 2 : 3, 1, i % 4 === 0 ? '#5d4030' : '#8a6243');
    rect(g, tx - 1, base - i, 1, 1, '#b98a5c');
  }
  const cy = base - h;
  [-2.95, -2.5, -2.0, -1.15, -0.65, -0.2, 0.15, 3.0].forEach((a, i) => {
    const L = h * (0.42 + (i % 3) * 0.05);
    for (let s = 0; s <= 1; s += 1 / L) {
      const px = tx + Math.cos(a) * L * s;
      const py = cy + Math.sin(a) * L * 0.7 * s + L * 0.62 * s * s;
      const leaf = 1 + Math.sin(s * 3) * h * 0.09;
      line(g, px, py, px - Math.cos(a) * 2, py + leaf, pal[i % 2]);
      rect(g, px, py, 1, 1, pal[2]);
    }
  });
  disc(g, tx - 2, cy + 3, 2, '#6b4429');
  disc(g, tx + 2, cy + 3, 2, '#7d5232');
}

// Mountain with a lit and a shaded face, and a ragged snow cap.
export function peak(g, px, py, base, slope, c, snowDepth, r) {
  let l = px;
  let e = px;
  let mid = px;
  for (let y = py; y < base; y++) {
    l -= slope * (0.5 + r());
    e += slope * (0.5 + r());
    mid += (r() - 0.42) * 2.4;
    for (let x = Math.round(l); x <= e; x++) {
      const s = y < py + snowDepth + 7 * Math.sin(x * 0.45 + px) + 5 * Math.sin(x * 0.19);
      const lit = x < mid + 3 * Math.sin(y * 0.3);
      const haze = (y - py) / (base - py) - 0.45 > bayer(x, y) * 0.75;
      g.fillStyle = haze ? c.haze : s ? (lit ? c.snow : c.snowShade) : lit ? c.lit : c.shade;
      g.fillRect(x, y, 1, 1);
    }
  }
}

export function cloud(w, h, pal, seed) {
  const g = new Paint(w, h);
  const r = rng(seed);
  const n = Math.round(w / 7);
  const puffs = Array.from({ length: n }, (_, i) => {
    const u = (i + 0.5) / n;
    const rad = h * (0.2 + 0.28 * Math.sin(u * Math.PI) * (0.6 + r() * 0.5));
    return [6 + u * (w - 12), h - rad * 0.8 - r() * h * 0.3 * Math.sin(u * Math.PI), rad];
  });
  puffs.forEach(([x, y, q]) => disc(g, x, y, q, pal[0]));
  puffs.forEach(([x, y, q]) => disc(g, x - 1, y - q * 0.22, q * 0.84, pal[1]));
  puffs.forEach(([x, y, q]) => disc(g, x - q * 0.2, y - q * 0.42, q * 0.55, pal[2]));
  return g.toCanvas();
}
