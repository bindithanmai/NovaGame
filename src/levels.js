// Level rules, scenery painting and weather.
// Scenery layers are painted once per level; anything that moves is drawn live.
import {
  rng, canvas, mix, gradient, rect, ell, disc, line, poly, ridge, hills,
  foliage, tree, pine, palm, peak, cloud, bayer, Paint, glow,
} from './pixel.js';

export const VIEW_H = 225;
export const WORLD_W = 640;
export const GROUND = 186; // top edge of the ground
export const FEET = 203; // where Nova stands

// g: gravity scale, grip: 1 normal / low is icy, wind: px per s^2 on falling things
export const LEVELS = [
  { name: 'Sunny Park', quota: 15, time: 35, every: 0.85, max: 3, speed: 1.0, special: 'butterfly',
    mix: { ball: 5, frisbee: 2, butterfly: 2, bird: 1 }, tip: 'Catch things before they get away!' },
  { name: 'Windy Beach', quota: 18, time: 35, every: 0.8, max: 3, speed: 1.05, special: 'starfish', wind: 26,
    mix: { ball: 3, frisbee: 4, starfish: 3, bird: 2 }, tip: 'The sea breeze pushes everything around.' },
  { name: 'Misty Forest', quota: 20, time: 36, every: 0.72, max: 4, speed: 1.1, special: 'pinecone', hazard: 'bee',
    mix: { ball: 3, pinecone: 4, frisbee: 2, bird: 2 }, tip: 'Dodge the bees!' },
  { name: 'Thunderstorm', quota: 23, time: 36, every: 0.7, max: 4, speed: 1.15, special: 'umbrella', hazard: 'bolt', wind: -30,
    mix: { ball: 4, umbrella: 4, duck: 3 }, tip: 'Get clear when the ground glows!' },
  { name: 'Golden Farm', quota: 27, time: 36, every: 0.62, max: 4, speed: 1.2, special: 'egg', hazard: 'bee',
    mix: { egg: 5, ball: 3, duck: 2, bird: 2 }, tip: "Eggs don't bounce." },
  { name: 'City Rooftop', quota: 30, time: 36, every: 0.6, max: 5, speed: 1.25, special: 'newspaper', hazard: 'pot',
    mix: { newspaper: 4, ball: 4, frisbee: 3 }, tip: 'Watch for falling flowerpots.' },
  { name: 'Snowy Mountain', quota: 32, time: 38, every: 0.56, max: 5, speed: 1.3, special: 'snowball', hazard: 'icicle', grip: 0.22,
    mix: { snowball: 5, ball: 3, frisbee: 2, bird: 1 }, tip: "It's slippery up here!" },
  { name: 'Jungle Falls', quota: 36, time: 38, every: 0.52, max: 5, speed: 1.38, special: 'coconut', hazard: 'bee',
    mix: { coconut: 5, ball: 3, butterfly: 2, bird: 2 }, tip: 'Coconuts drop fast.' },
  { name: 'Coral Reef', quota: 38, time: 38, every: 0.5, max: 6, speed: 1.35, special: 'fish', hazard: 'jelly', g: 0.5,
    mix: { fish: 5, starfish: 3, ball: 2 }, tip: 'Float! Jumps go much higher.' },
  { name: 'Moon Base', quota: 45, time: 38, every: 0.44, max: 6, speed: 1.45, special: 'orb', hazard: 'meteor', g: 0.42,
    mix: { orb: 5, frisbee: 3, ball: 3 }, tip: 'One giant leap for dogkind.' },
  { name: 'Cherry Blossom Garden', quota: 40, time: 38, every: 0.46, max: 5, speed: 1.42, special: 'kite', hazard: 'bee', wind: -22,
    mix: { kite: 5, ball: 3, butterfly: 3, bird: 2 }, tip: 'Jump for the kites!' },
  { name: 'Desert Canyon', quota: 42, time: 38, every: 0.44, max: 6, speed: 1.48, special: 'hat', hazard: 'tumbleweed', wind: 20,
    mix: { hat: 4, ball: 4, frisbee: 3 }, tip: 'Leap over the tumbleweeds!' },
  { name: 'Night Carnival', quota: 44, time: 38, every: 0.42, max: 6, speed: 1.52, special: 'balloon', hazard: 'weight',
    mix: { balloon: 6, ball: 4, frisbee: 2 }, tip: 'Grab the balloons before they float away!' },
  { name: 'Volcano', quota: 46, time: 38, every: 0.4, max: 6, speed: 1.6, special: 'gem', hazard: 'meteor',
    mix: { gem: 6, ball: 3, frisbee: 2 }, tip: 'Look out for lava rocks!' },
  { name: 'Festival of Lights', quota: 50, time: 40, every: 0.37, max: 7, speed: 1.6, special: 'idli', hazard: 'cracker',
    mix: { idli: 7, kite: 2, ball: 3, balloon: 2 }, tip: 'Fourteen levels of waiting for these idlis!' },
];

const LEAF = ['#2c6b3c', '#46974a', '#74bf55', '#b4e070'];
const BARK = ['#5a3b2c', '#8a6044'];
const layer = () => new Paint(WORLD_W, VIEW_H);

function grass(g, y, pal, r, dirt) {
  for (let x = 0; x < WORLD_W; x++) {
    for (let j = y; j < VIEW_H; j++) {
      const t = (j - y) / (VIEW_H - y);
      const k = Math.min(pal.length - 1, Math.floor(t * pal.length + bayer(x, j) * 0.9));
      g.fillStyle = pal[k];
      g.fillRect(x, j, 1, 1);
    }
  }
  for (let i = 0; i < 520; i++) {
    const x = r() * WORLD_W;
    const j = y + r() * r() * (VIEW_H - y);
    rect(g, x, j - 2, 1, 2 + r() * 2, r() < 0.5 ? mix(pal[0], '#ffffff', 0.2) : pal[pal.length - 1]);
  }
  for (let x = 0; x < WORLD_W; x += 1 + Math.floor(r() * 3)) rect(g, x, y - 1 - r() * 3, 1, 4, pal[0]);
  if (dirt) {
    for (let x = 0; x < WORLD_W; x++) {
      const a = Math.round(FEET - 4 + 2 * Math.sin(x * 0.03));
      for (let j = a; j < a + 11; j++) {
        const edge = j === a || j === a + 10;
        if (edge && bayer(x, j) > 0.5) continue;
        rect(g, x, j, 1, 1, bayer(x * 3, j) > 0.86 ? dirt[2] : j < a + 3 ? dirt[1] : dirt[0]);
      }
    }
  }
}

function flowers(g, r, n, cols, y0 = GROUND) {
  for (let i = 0; i < n; i++) {
    const x = r() * WORLD_W;
    const y = y0 + r() * 8;
    rect(g, x, y, 1, 3, '#2f7a3a');
    rect(g, x - 1, y - 1, 3, 1, cols[Math.floor(r() * cols.length)]);
    rect(g, x, y - 2, 1, 3, cols[Math.floor(r() * cols.length)]);
    rect(g, x, y - 1, 1, 1, '#ffe98a');
  }
}

// Dark blurred-looking foreground that slides past faster than the world.
function foreground(c, r, kind) {
  const g = new Paint(860, 40);
  for (let x = 0; x < 860; x += 2 + Math.floor(r() * 3)) {
    const clump = Math.max(0, Math.sin(x * 0.021) + Math.sin(x * 0.047 + 2) - 0.5);
    const h = 3 + clump * 11 + r() * 4;
    if (kind === 'rock') rect(g, x, 40 - h * 0.55, 5, h, c);
    else line(g, x, 40, x + (r() - 0.5) * 7, 40 - h, c, clump > 0.8 ? 2 : 1);
  }
  return g.toCanvas();
}

// ── Weather ───────────────────────────────────────────────────────────────

// Rain in three depths. Drops keep constant angle, near ones are longer, faster
// and brighter, and each one ends in a splash where it meets the ground.
class Rain {
  constructor() {
    this.streaks = new Map();
    this.drops = [];
    this.splashes = [];
    for (let i = 0; i < 330; i++) {
      const z = i < 150 ? 0 : i < 260 ? 1 : 2;
      this.drops.push({ x: Math.random() * 560, y: Math.random() * 220, z, end: this.floor(z), v: 0.85 + Math.random() * 0.3 });
    }
    this.gust = 0;
  }

  floor(z) {
    return z === 0 ? GROUND - 4 + Math.random() * 8 : z === 1 ? GROUND + 4 + Math.random() * 16 : GROUND + 20 + Math.random() * 25;
  }

  step(dt, t) {
    this.gust = 0.24 + 0.09 * Math.sin(t * 0.6) + 0.05 * Math.sin(t * 1.7);
    for (const d of this.drops) {
      const v = [300, 420, 560][d.z] * d.v;
      d.y += v * dt;
      d.x -= v * this.gust * dt;
      if (d.y >= d.end) {
        if (d.z && Math.random() < 0.8) this.splashes.push({ x: d.x, y: d.end, z: d.z, t: 0 });
        d.y = -10 - Math.random() * 40;
        d.x = Math.random() * 620;
        d.end = this.floor(d.z);
      }
    }
    for (const s of this.splashes) s.t += dt;
    this.splashes = this.splashes.filter((s) => s.t < 0.24);
  }

  // Tapered: the tail fades out, the head is brightest.
  streak(z) {
    const slant = Math.round(this.gust * 50);
    const key = z * 100 + slant;
    let s = this.streaks.get(key);
    if (!s) {
      const len = [5, 10, 17][z];
      const c = canvas(10, len + 3);
      c.fillStyle = ['#8fa6c0', '#b4cbe2', '#dcebfa'][z];
      for (let i = 0; i < len; i += 3) {
        c.globalAlpha = [0.2, 0.34, 0.42][z] * (1 - i / (len * 1.25));
        c.fillRect(Math.round((i * slant) / 50), len - i, 1, 3);
      }
      s = c.canvas;
      this.streaks.set(key, s);
    }
    return s;
  }

  draw(g, z, cam, w) {
    const img = this.streak(z);
    const len = img.height - 3;
    g.fillStyle = ['#8fa6c0', '#b4cbe2', '#dcebfa'][z];
    const par = [0.4, 1, 1.25][z];
    for (const d of this.drops) {
      if (d.z !== z) continue;
      const x = (((d.x - cam * par) % 560) + 560) % 560;
      if (x > w + 6) continue;
      g.drawImage(img, Math.round(x), Math.round(d.y) - len);
    }
    for (const s of this.splashes) {
      if (s.z !== z) continue;
      const x = Math.round((((s.x - cam * par) % 560) + 560) % 560);
      const y = Math.round(s.y);
      const k = s.t / 0.24;
      g.globalAlpha = 0.6 * (1 - k);
      const q = Math.round(1 + k * 3);
      g.fillRect(x - q, y - Math.round(Math.sin(k * 3.1) * 3), 1, 1);
      g.fillRect(x + q, y - Math.round(Math.sin(k * 3.1) * 3), 1, 1);
      g.fillRect(x - q + 1, y, q * 2 - 1, 1);
    }
    g.globalAlpha = 1;
  }
}

class Drift {
  // Snow, leaves, motes, bubbles: slow particles with a sideways sway.
  constructor(n, o) {
    this.o = o;
    this.p = Array.from({ length: n }, () => ({
      x: Math.random() * 560, y: Math.random() * VIEW_H, z: Math.random(), s: Math.random() * 6.28,
      c: o.colors[Math.floor(Math.random() * o.colors.length)],
    }));
  }

  step(dt, t) {
    const { vy, vx, sway } = this.o;
    for (const p of this.p) {
      const k = 0.45 + p.z;
      p.y += vy * k * dt;
      p.x += (vx * k + Math.sin(t * 1.4 + p.s) * sway) * dt;
      if (p.y > VIEW_H + 4) p.y = -4;
      if (p.y < -4) p.y = VIEW_H + 4;
    }
  }

  draw(g, near, cam, w, t) {
    for (const p of this.p) {
      if (p.z > 0.6 !== near) continue;
      const x = Math.round((((p.x - cam * (0.4 + p.z)) % 560) + 560) % 560);
      if (x > w + 4) continue;
      const y = Math.round(p.y);
      g.fillStyle = p.c;
      g.globalAlpha = this.o.alpha * (this.o.twinkle ? 0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + p.s)) : 0.5 + p.z * 0.5);
      if (this.o.ring && p.z > 0.4) {
        g.fillRect(x, y - 1, 2, 1);
        g.fillRect(x, y + 2, 2, 1);
        g.fillRect(x - 1, y, 1, 2);
        g.fillRect(x + 2, y, 1, 2);
      } else {
        const s = p.z > 0.8 && this.o.big ? 3 : p.z > 0.45 ? 2 : 1;
        g.fillRect(x, y, s, this.o.flat ? 1 : s);
      }
    }
    g.globalAlpha = 1;
  }
}

function drawClouds(g, cl, cam, w, t) {
  for (const c of cl) {
    const span = 640 + c.img.width;
    const x = (((c.x + t * c.v - cam * c.p) % span) + span) % span - c.img.width;
    if (x < w) g.drawImage(c.img, Math.round(x), c.y);
  }
}

const SKYC = ['#b9d3ea', '#e8f3fb', '#ffffff'];
const cloudSet = (pal, ys, v = 3, p = 0.12) => ys.map((y, i) => ({
  img: cloud(70 + ((i * 37) % 60), 22 + ((i * 7) % 12), pal, 11 + i * 5), x: i * 173, y, v: v * (1 + (i % 3) * 0.4), p: p + (i % 2) * 0.06,
}));

function shimmer(g, x0, y0, y1, w, t, color, density = 5) {
  g.fillStyle = color;
  for (let y = y0; y < y1; y += 2) {
    const near = (y - y0) / (y1 - y0);
    for (let i = 0; i < density; i++) {
      const s = Math.sin(t * (0.8 + (i % 3) * 0.3) + y * 1.7 + i * 2.4);
      if (s < 0.25) continue;
      const x = (((y * 53 + i * 97 + x0) % (w + 40)) + w + 40) % (w + 40) - 20;
      g.globalAlpha = 0.5 * s;
      g.fillRect(Math.round(x), y, Math.round(2 + near * 9 * s), 1);
    }
  }
  g.globalAlpha = 1;
}

// ── Scenes ────────────────────────────────────────────────────────────────
// Each returns { layers: [[canvas, parallax]], back(g..), front(g..), step }

const SCENES = [
  function park() {
    const r = rng(1);
    const sky = layer();
    gradient(sky, ['#3f9be6', '#83c8f2', '#d9f0ee', '#fdf0cf'], 0, 170, 18);
    disc(sky, 470, 38, 22, '#cfe9f0');
    disc(sky, 470, 38, 17, '#fdf3c4');
    disc(sky, 470, 38, 13, '#fffbe2');
    const far = layer();
    hills(far, ridge(3, WORLD_W, 124, 15, 60), 190, '#7db7b4', '#cfe6cf', '#93c8be');
    hills(far, ridge(8, WORLD_W, 142, 11, 38), 190, '#5fa588', '#b9dcab', '#7cbd95');
    const mid = layer();
    for (let x = -10; x < WORLD_W + 20; x += 17) foliage(mid, x, 164 + r() * 5, 16, 13 + r() * 6, ['#2f7a52', '#469a5c', '#6bb869', '#98d47c'], r, 14);
    rect(mid, 0, 172, WORLD_W, 20, '#58a453');
    const near = layer();
    grass(near, GROUND - 8, ['#8ad04f', '#6dbb48', '#4f9f43', '#3a7f3d'], r, ['#c79a66', '#e0bb85', '#a87c4f']);
    [[50, 112], [205, 88], [372, 124], [560, 104]].forEach(([x, h]) => {
      ell(near, x + 6, GROUND + 1, h * 0.3, 3, '#3f8a40');
      tree(near, x, GROUND + 1, h, LEAF, BARK, r);
    });
    // bench and lamp
    rect(near, 268, 170, 40, 3, '#a8683c');
    rect(near, 268, 163, 40, 2, '#a8683c');
    rect(near, 268, 166, 40, 2, '#c4834f');
    [271, 303].forEach((x) => rect(near, x, 163, 2, 22, '#4a4a55'));
    [130, 470].forEach((x) => {
      rect(near, x, 124, 2, 62, '#3d4654');
      rect(near, x - 3, 118, 8, 7, '#fff2b8');
      rect(near, x - 4, 116, 10, 2, '#3d4654');
    });
    flowers(near, r, 60, ['#ff7aa8', '#ffffff', '#ffb13d', '#b98bff'], GROUND - 3);
    const cl = cloudSet(SKYC, [18, 52, 30, 66]);
    return {
      layers: [[sky, 0], 'clouds', [far, 0.2], [mid, 0.5], [near, 1]], cl,
      fg: foreground('#24603a', r), motes: new Drift(26, { vy: -3, vx: 5, sway: 7, colors: ['#fff8d0'], alpha: 0.7, twinkle: 1 }),
      tint: ['#ffe7b0', 0.06, null], music: [0, 'major'],
    };
  },

  function beach() {
    const r = rng(2);
    const sky = layer();
    gradient(sky, ['#2f8fdc', '#6fc6ee', '#c9eef0', '#fff0d2'], 0, 126, 18);
    disc(sky, 120, 34, 16, '#fff6cf');
    disc(sky, 120, 34, 12, '#ffffff');
    const sea = layer();
    hills(sea, ridge(6, WORLD_W, 119, 7, 34).map((v, x) => (x > 330 && x < 560 ? Math.min(126, v + Math.abs(x - 445) * 0.09) : 127)), 128, '#6a9fb0', '#a9cfd2', '#86b9ba');
    const water = new Paint(WORLD_W, 60);
    gradient(water, ['#2a86bd', '#2ba3c8', '#4cc9cf', '#a3e8d8'], 0, 60, 14);
    sea.stamp(water, 0, 126);
    // sailboat
    poly(sea, [[236, 137], [264, 137], [259, 143], [241, 143]], '#8d4a34');
    poly(sea, [[249, 106], [249, 135], [234, 135]], '#ffffff');
    poly(sea, [[252, 111], [252, 135], [264, 135]], '#ffd9c2');
    rect(sea, 250, 104, 1, 33, '#5a3b2c');
    const near = layer();
    const shore = ridge(12, WORLD_W, GROUND - 4, 3, 40);
    shore.forEach((y, x) => {
      for (let j = y; j < VIEW_H; j++) {
        const t = (j - y) / (VIEW_H - y);
        const n = bayer(x, j);
        near.fillStyle = t < 0.1 ? '#c8a877' : t + n * 0.3 < 0.45 ? '#f0d79e' : t + n * 0.3 < 0.85 ? '#e6c587' : '#d2aa6d';
        near.fillRect(x, j, 1, 1);
      }
    });
    for (let i = 0; i < 260; i++) rect(near, r() * WORLD_W, GROUND + 4 + r() * 34, 2, 1, r() < 0.5 ? '#fff0c4' : '#c89f66');
    palm(near, 40, GROUND + 6, 104, 26, ['#1f7a4a', '#2f9a55', '#8fd660']);
    palm(near, 585, GROUND + 5, 116, -34, ['#1f7a4a', '#2f9a55', '#8fd660']);
    palm(near, 612, GROUND + 6, 78, 14, ['#1f7a4a', '#2f9a55', '#8fd660']);
    // parasol and towel
    line(near, 300, 128, 306, 192, '#f5efe2', 2);
    for (let i = 0; i < 11; i++) {
      const w = Math.sqrt(1 - ((11 - i) / 12) ** 2) * 29;
      for (let x = -w; x <= w; x++) rect(near, 300 + x, 122 + i, 1, 1, Math.floor((x / (w + 1)) * 3 + 9) % 2 ? '#f25a4b' : '#fff5e6');
    }
    poly(near, [[318, 192], [352, 192], [360, 199], [322, 199]], '#3d8fd1');
    poly(near, [[326, 192], [331, 192], [335, 199], [330, 199]], '#ffffff');
    [[180, 200], [430, 207], [500, 198]].forEach(([x, y]) => { ell(near, x, y, 3, 2, '#fbe9dc'); rect(near, x - 2, y, 5, 1, '#d99a8a'); });
    const cl = cloudSet(SKYC, [12, 40, 26, 58], 8);
    return {
      layers: [[sky, 0], 'clouds', [sea, 0.3], 'fx', [near, 1]], cl,
      fx(g, cam, w, t) {
        shimmer(g, -cam * 0.3, 130, 180, w, t, '#e9ffff', 5);
        for (let k = 0; k < 2; k++) {
          const ph = (t * 0.22 + k * 0.5) % 1;
          g.globalAlpha = Math.sin(ph * Math.PI) * 0.9;
          g.fillStyle = '#f4ffff';
          let from = 0;
          let y = null;
          for (let x = 0; x <= w + 1; x += 2) {
            const next = x > w ? null : Math.round(164 + ph * 20 + Math.sin((x + cam) * 0.05 + k * 3) * 3);
            if (next === y) continue;
            if (y !== null) g.fillRect(from, y, x - from, k ? 1 : 2);
            from = x;
            y = next;
          }
        }
        g.globalAlpha = 1;
      },
      tint: ['#ffe2ad', 0.07, null], music: [2, 'major'],
    };
  },

  function forest() {
    const r = rng(3);
    const sky = layer();
    gradient(sky, ['#5f9a86', '#a7cfa0', '#e8eeb8', '#d8e4ae'], 0, 200, 16);
    const mk = (n, c, w, seed) => {
      const g = layer();
      const q = rng(seed);
      for (let i = 0; i < n; i++) {
        const x = (i + 0.2 + q() * 0.6) * (WORLD_W / n);
        const tw = w * (0.7 + q() * 0.6);
        for (let y = 0; y < 196; y++) {
          const flare = Math.max(0, y - 170) * 0.16;
          rect(g, x - tw / 2 - flare + Math.sin(y * 0.03 + i) * 1.5, y, tw + flare * 2, 1, c[0]);
          rect(g, x - tw / 2 - flare + Math.sin(y * 0.03 + i) * 1.5, y, tw * 0.3, 1, c[1]);
          if (w > 9 && q() < 0.3) rect(g, x - tw * 0.1 + q() * tw * 0.4, y, 2, 1, c[2]);
        }
        if (w > 9) for (let k = 0; k < 34; k++) { const u = q(); rect(g, x - tw / 2 - u * 2 + q() * tw * 0.55, 186 - u * u * 60, 2, 1, u < 0.4 ? '#7fb04e' : '#567f42'); }
      }
      return g;
    };
    const far = mk(24, ['#8fb795', '#a5c8a2'], 7, 31);
    const mid = mk(13, ['#527a62', '#6d9a72'], 11, 32);
    for (let x = 0; x < WORLD_W; x += 22) foliage(mid, x, 6 + r() * 12, 26, 20, ['#3f7152', '#568c5c', '#76aa66', '#a3cb77'], r, 14);
    for (let x = 0; x < WORLD_W; x += 15) foliage(mid, x, 184, 13, 10 + r() * 7, ['#3c6b4c', '#4f8655', '#6aa05c', '#8dbd68'], r, 10);
    const near = mk(5, ['#4a342b', '#7b5a42', '#33231f'], 24, 33);
    for (let x = -8; x < WORLD_W; x += 27) foliage(near, x, -4 + r() * 8, 30, 20, ['#1f4a33', '#2f6b3e', '#4c9148', '#86bd58'], r, 18);
    grass(near, GROUND, ['#6ea548', '#4f873f', '#3b6c38', '#2a5030'], r, ['#7a5a3f', '#927050', '#5e432f']);
    for (let i = 0; i < 26; i++) {
      const x = r() * WORLD_W;
      for (let a = -1.25; a <= 1.25; a += 0.36) {
        const L = 9 + r() * 8;
        for (let s = 0; s < 1; s += 0.1) rect(near, x + Math.sin(a) * L * s * 1.2, GROUND + 3 - Math.cos(a) * L * s + L * 0.4 * s * s, 2, 1, s > 0.6 ? '#8fca5a' : '#3d7d42');
      }
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * WORLD_W;
      const y = GROUND + 2 + r() * 7;
      rect(near, x, y - 4, 2, 4, '#f3e6cf');
      ell(near, x + 0.5, y - 5, 4, 1.6, '#d8432f');
      rect(near, x - 1, y - 6, 1, 1, '#ffffff');
      rect(near, x + 2, y - 5, 1, 1, '#ffffff');
    }
    return {
      layers: [[sky, 0], [far, 0.2], 'fx', [mid, 0.5], 'fx', [near, 1]],
      fx(g, cam, w, t) {
        for (let i = 0; i < 5; i++) {
          const x = i * 105 - cam * 0.4 + 40;
          g.fillStyle = '#fdf7bd';
          g.globalAlpha = 0.07 + 0.035 * Math.sin(t * 0.5 + i * 1.9);
          g.beginPath();
          g.moveTo(x, 0); g.lineTo(x + 34, 0); g.lineTo(x - 36, 200); g.lineTo(x - 96, 200);
          g.fill();
        }
        g.globalAlpha = 1;
      },
      fg: foreground('#16321f', r), motes: new Drift(38, { vy: 9, vx: -5, sway: 10, colors: ['#ffe98a', '#d98c3a', '#fdf7bd'], alpha: 0.85, flat: 1 }),
      tint: ['#d7f0a0', 0.07, '#e9d9a8'], music: [-3, 'minor'],
    };
  },

  function storm() {
    const r = rng(4);
    const sky = layer();
    gradient(sky, ['#161c2b', '#28344a', '#475a70', '#7c8c96'], 0, 176, 18);
    const far = layer();
    hills(far, ridge(14, WORLD_W, 134, 17, 55), 190, '#33445a', '#5d6f7f', '#435771');
    const mid = layer();
    hills(mid, ridge(17, WORLD_W, 157, 9, 44), 196, '#26343f', '#3a4b52', '#34464f');
    for (let i = 0; i < 24; i++) pine(mid, r() * WORLD_W, 176, 26 + r() * 22, ['#1b2932', '#22343c', '#2c424a'], r);
    // farmhouse with lit windows
    rect(mid, 330, 142, 42, 28, '#2b2f3a');
    poly(mid, [[324, 142], [351, 124], [378, 142]], '#1b1e28');
    rect(mid, 362, 124, 5, 12, '#1b1e28');
    [[337, 149], [356, 149]].forEach(([x, y]) => { rect(mid, x, y, 8, 9, '#ffc861'); rect(mid, x + 3, y, 1, 9, '#7a5230'); rect(mid, x, y + 4, 8, 1, '#7a5230'); });
    const near = layer();
    grass(near, GROUND - 3, ['#4a6350', '#3a5146', '#2c3f3b', '#1f2e30'], r, ['#39424a', '#4b555c', '#2b333b']);
    const wet = ['#1d3530', '#274840', '#35604d', '#4b7d5c'];
    [[60, 116], [250, 92], [545, 124]].forEach(([x, h]) => tree(near, x, GROUND, h, wet, ['#2a2329', '#453a3f'], r));
    for (let x = 90; x < 230; x += 20) { rect(near, x, 168, 3, 20, '#4a4148'); rect(near, x, 168, 1, 20, '#6b6066'); }
    rect(near, 90, 172, 142, 2, '#564c53');
    rect(near, 90, 179, 142, 2, '#4a4148');
    [[415, 196]].forEach(([x]) => { rect(near, x, 122, 2, 66, '#20242e'); rect(near, x - 9, 121, 12, 2, '#20242e'); rect(near, x - 11, 123, 7, 5, '#ffd98a'); });
    const dark = ['#1c2333', '#2a3447', '#3b4860'];
    const cl = [...cloudSet(dark, [-14, 2, -8, 10, -12, 6], 13, 0.1)];
    cl.forEach((c, i) => { c.img = cloud(170, 46, dark, 40 + i); c.x = i * 135; });
    const puddles = [[150, 209, 44], [310, 214, 60], [470, 208, 38], [590, 215, 40]];
    return {
      layers: [[sky, 0], 'clouds', [far, 0.2], 'rain0', [mid, 0.5], [near, 1], 'fx'], cl, puddles,
      fx(g, cam, w, t) {
        // warm pools of light from the lamp
        g.fillStyle = '#ffcf7a';
        for (let i = 0; i < 4; i++) {
          g.globalAlpha = 0.05;
          g.beginPath();
          g.moveTo(408 - cam - 2, 128); g.lineTo(408 - cam + 2, 128);
          g.lineTo(408 - cam + 14 + i * 7, 206); g.lineTo(408 - cam - 14 - i * 7, 206);
          g.fill();
        }
        g.globalAlpha = 1;
      },
      rain: new Rain(), fg: foreground('#10191f', r), tint: ['#3a5684', 0.2, '#9fb4cc'], music: [-5, 'minor'],
    };
  },

  function farm() {
    const r = rng(5);
    const sky = layer();
    gradient(sky, ['#5a78c4', '#c79ac0', '#ffb98a', '#ffe0a0'], 0, 160, 20);
    disc(sky, 200, 116, 27, '#ffd693');
    disc(sky, 200, 116, 21, '#ffeab0');
    disc(sky, 200, 116, 16, '#fff8da');
    const far = layer();
    hills(far, ridge(21, WORLD_W, 134, 11, 70), 190, '#a97f93', '#e0ae8f', '#c496a0');
    const mid = layer();
    hills(mid, ridge(24, WORLD_W, 156, 6, 80), 200, '#c79a45', '#e9c063', '#f3d27a');
    for (let i = 0; i < 1500; i++) { const y = 160 + r() * 26; rect(mid, r() * WORLD_W, y, 1, 3, r() < 0.5 ? '#f7dc8a' : '#a87a34'); }
    // barn
    rect(mid, 384, 122, 62, 50, '#a4362c');
    poly(mid, [[378, 123], [390, 104], [415, 94], [440, 104], [452, 123]], '#5a2a30');
    poly(mid, [[384, 124], [394, 108], [415, 99], [436, 108], [446, 124]], '#b8402f');
    for (let x = 387; x < 446; x += 5) rect(mid, x, 124, 1, 48, '#872a26');
    rect(mid, 403, 142, 24, 30, '#f6ead2');
    rect(mid, 405, 144, 20, 28, '#8d2f28');
    line(mid, 405, 144, 424, 171, '#f6ead2', 2);
    line(mid, 424, 144, 405, 171, '#f6ead2', 2);
    rect(mid, 410, 110, 10, 9, '#f6ead2');
    rect(mid, 412, 112, 6, 7, '#40202a');
    rect(mid, 458, 104, 20, 68, '#b9b4b8');
    rect(mid, 458, 104, 7, 68, '#dcd4cf');
    ell(mid, 467.5, 104, 9.6, 8, '#8d8a96');
    rect(mid, 458, 105, 20, 1, '#77747f');
    // windmill mast
    for (let y = 92; y < 172; y++) { const s = (y - 92) * 0.09; rect(mid, 96 - s, y, 1, 1, '#5b4650'); rect(mid, 98 + s, y, 1, 1, '#5b4650'); if (y % 12 === 0) rect(mid, 96 - s, y, 2 + s * 2, 1, '#5b4650'); }
    const near = layer();
    grass(near, GROUND - 2, ['#a9b548', '#86993f', '#667c38', '#4b6030'], r, ['#a36f43', '#c48e58', '#84552f']);
    [[60, 1], [330, 1.15], [575, 0.95]].forEach(([x, s]) => {
      ell(near, x + 2, GROUND + 4, 19 * s, 3, '#5f6f33');
      disc(near, x, GROUND - 10 * s, 14 * s, '#c08a35');
      disc(near, x - 1, GROUND - 11 * s, 11 * s, '#e0ae4c');
      [9, 6, 3].forEach((q, i) => { disc(near, x - 1, GROUND - 11 * s, q * s, i % 2 ? '#e8bd60' : '#b98430'); });
    });
    for (let x = 0; x < WORLD_W; x += 26) { rect(near, x, 170, 3, 17, '#f2e6d3'); rect(near, x + 2, 170, 1, 17, '#bfa795'); }
    rect(near, 0, 173, WORLD_W, 2, '#f2e6d3');
    rect(near, 0, 179, WORLD_W, 2, '#dccbb7');
    flowers(near, r, 40, ['#ffd23e', '#ff9d3d', '#ffffff']);
    return {
      layers: [[sky, 0], 'clouds', [far, 0.2], [mid, 0.5], 'fx', [near, 1]],
      cl: cloudSet(['#c98fa8', '#f3b59b', '#ffe0b8'], [20, 48, 34, 70]),
      fx(g, cam, w, t) {
        const x = 97 - cam * 0.5;
        for (let i = 0; i < 8; i++) {
          const a = t * 1.1 + (i * Math.PI) / 4;
          line(g, x, 90, x + Math.cos(a) * 17, 90 + Math.sin(a) * 17, i % 2 ? '#f6ead2' : '#d9c2b0', 2);
        }
        disc(g, x, 90, 2, '#5b4650');
      },
      fg: foreground('#4d4a24', r), motes: new Drift(30, { vy: -2, vx: 9, sway: 8, colors: ['#fff0b0'], alpha: 0.75, twinkle: 1 }),
      tint: ['#ffb066', 0.12, null], music: [0, 'major'],
    };
  },

  function city() {
    const r = rng(6);
    const sky = layer();
    gradient(sky, ['#0b1030', '#222058', '#5a3478', '#c2607e'], 0, 186, 20);
    for (let i = 0; i < 120; i++) rect(sky, r() * WORLD_W, r() * 90, 1, 1, r() < 0.3 ? '#ffffff' : '#7f86c4');
    disc(sky, 330, 40, 17, '#3b3a72');
    disc(sky, 330, 40, 14, '#fdf3d0');
    [[326, 36, 3], [335, 43, 2], [331, 47, 1.4]].forEach(([x, y, q]) => disc(sky, x, y, q, '#e2d3b0'));
    const block = (base, lo, hi, wMin, col, lit, seed) => {
      const g = layer();
      const q = rng(seed);
      for (let x = -6; x < WORLD_W;) {
        const w = wMin + q() * wMin;
        const h = lo + q() * (hi - lo);
        const y = base - h;
        rect(g, x, y, w, VIEW_H, col[0]);
        rect(g, x, y, 2, VIEW_H, col[1]);
        rect(g, x, y, w, 1, col[1]);
        if (q() < 0.35) { rect(g, x + w * 0.5, y - 14, 1, 14, col[0]); rect(g, x + w * 0.5, y - 15, 1, 1, '#ff5a5a'); }
        else if (q() < 0.5) rect(g, x + w * 0.25, y - 5, w * 0.4, 5, col[0]);
        for (let wy = y + 5; wy < base + 40; wy += 6) for (let wx = x + 5; wx < x + w - 4; wx += 5) if (q() < 0.42) rect(g, wx, wy, 2, 3, lit[Math.floor(q() * lit.length)]);
        x += w + (q() < 0.3 ? 4 : 0);
      }
      return g;
    };
    const far = block(196, 60, 135, 20, ['#3a2f66', '#4c3b7a'], ['#a9739a', '#d99a8f'], 61);
    const mid = block(210, 46, 108, 34, ['#1d1d42', '#2c2b59'], ['#ffd37a', '#ffeab0', '#7fd6e8'], 62);
    // neon bone sign
    rect(mid, 268, 96, 62, 26, '#120f2a');
    rect(mid, 268, 96, 62, 1, '#ff5fa8');
    rect(mid, 268, 121, 62, 1, '#ff5fa8');
    rect(mid, 288, 107, 22, 4, '#6ff3ff');
    [[287, 106], [287, 111], [311, 106], [311, 111]].forEach(([x, y]) => disc(mid, x, y, 3, '#6ff3ff'));
    const near = layer();
    // rooftop
    rect(near, 0, GROUND - 14, WORLD_W, 14, '#6a4a5a');
    rect(near, 0, GROUND - 16, WORLD_W, 3, '#93697a');
    for (let y = 0; y < 3; y++) for (let x = (y % 2) * 6; x < WORLD_W; x += 12) rect(near, x, GROUND - 12 + y * 4, 1, 4, '#4c3445');
    for (let y = 1; y < 3; y++) rect(near, 0, GROUND - 13 + y * 4, WORLD_W, 1, '#4c3445');
    for (let x = 0; x < WORLD_W; x++) for (let y = GROUND; y < VIEW_H; y++) {
      const n = bayer(x, y) * 0.5 + (y - GROUND) / 60;
      rect(near, x, y, 1, 1, n < 0.3 ? '#56516e' : n < 0.62 ? '#4a4562' : '#3c3852');
    }
    for (let x = 30; x < WORLD_W; x += 80) line(near, x, GROUND, x - 12, VIEW_H, '#322f48');
    rect(near, 0, GROUND, WORLD_W, 1, '#2c2840');
    // water tower, AC units
    [[90, 1]].forEach(([x]) => {
      [-15, 14].forEach((d) => rect(near, x + d, 120, 2, 54, '#2a2238'));
      line(near, x - 14, 128, x + 15, 168, '#2a2238');
      line(near, x + 15, 128, x - 14, 168, '#2a2238');
      rect(near, x - 18, 86, 37, 36, '#7a4f45');
      for (let k = 0; k < 37; k += 5) rect(near, x - 18 + k, 86, 1, 36, '#583630');
      rect(near, x - 18, 86, 6, 36, '#a06d58');
      [94, 112].forEach((y) => rect(near, x - 18, y, 37, 1, '#3a2630'));
      poly(near, [[x - 21, 86], [x, 70], [x + 21, 86]], '#3a2a40');
    });
    [[390, 30], [540, 38]].forEach(([x, w]) => { rect(near, x, 160, w, 22, '#8b8ba3'); rect(near, x, 160, w, 2, '#b7b7cb'); for (let k = 3; k < w - 3; k += 3) rect(near, x + k, 166, 1, 11, '#55556c'); });
    for (let u = 0; u < WORLD_W; u++) rect(near, u, 131 + 11 * Math.sin(((u % 128) / 128) * Math.PI), 1, 1, '#1b1830');
    for (let x = 0; x <= 640; x += 128) rect(near, x - 1, 128, 2, 46, '#1b1830');
    return {
      layers: [[sky, 0], [far, 0.2], [mid, 0.5], [near, 1], 'fx'],
      fx(g, cam, w, t) {
        // festoon lights
        for (let i = 0; i <= 40; i++) {
          const u = i * 16;
          const x = Math.round(u - cam);
          if (x < -4 || x > w + 4) continue;
          const y = Math.round(132 + 11 * Math.sin((u % 128) / 128 * Math.PI));
          g.globalAlpha = 0.16 + 0.05 * Math.sin(t * 2 + i);
          glow(g, x, y + 2, 5, 5, '#ffcf7a');
          g.globalAlpha = 1;
          g.fillStyle = '#fff0bd';
          g.fillRect(x - 1, y + 1, 2, 3);
        }
      },
      tint: ['#6a4ab0', 0.14, '#ffc58a'], music: [-2, 'minor'],
    };
  },

  function snow() {
    const r = rng(7);
    const sky = layer();
    gradient(sky, ['#4a7fc0', '#8fbce4', '#dbeaf5', '#fbe9e4'], 0, 180, 18);
    const far = layer();
    const cold = { lit: '#8ea8cc', shade: '#6482ad', snow: '#ffffff', snowShade: '#b9cfea', haze: '#d3e2f1' };
    [[90, 58, 1.05], [235, 34, 1.0], [400, 52, 1.1], [540, 40, 1.0]].forEach(([x, y, s]) => peak(far, x, y, 178, s, cold, 44, r));
    const mid = layer();
    hills(mid, ridge(33, WORLD_W, 154, 9, 60), 200, '#dfeafa', '#c4d8f0', '#ffffff');
    for (let i = 0; i < 40; i++) pine(mid, r() * WORLD_W, 168 + r() * 8, 24 + r() * 18, ['#2f5a6c', '#3f7280', '#5b909a'], r, ['#f4faff', '#c3d7ee']);
    const near = layer();
    ridge(35, WORLD_W, GROUND - 4, 3, 40).forEach((y, x) => {
      for (let j = y; j < VIEW_H; j++) {
        const t = (j - y) / 38 + bayer(x, j) * 0.3;
        rect(near, x, j, 1, 1, j < y + 2 ? '#ffffff' : t < 0.5 ? '#eef5fd' : t < 0.85 ? '#d3e3f6' : '#b3cae8');
      }
    });
    // icy path
    for (let x = 0; x < WORLD_W; x++) for (let y = FEET - 2; y < FEET + 8; y++) if (bayer(x, y) > 0.12) rect(near, x, y, 1, 1, Math.sin(x * 0.12 + y * 1.4) > 0.85 ? '#ffffff' : y < FEET + 1 ? '#a9d4f0' : '#8fc2e6');
    [[46, 92], [150, 66], [455, 104], [600, 78]].forEach(([x, h]) => pine(near, x, GROUND + 2, h, ['#1f4654', '#2f6070', '#4a8590'], r, ['#ffffff', '#bcd3ee']));
    // cabin
    rect(near, 288, 146, 56, 38, '#6b4433');
    for (let y = 148; y < 184; y += 5) rect(near, 288, y, 56, 1, '#4a2d25');
    poly(near, [[280, 147], [316, 122], [352, 147]], '#4a2d25');
    poly(near, [[278, 144], [316, 116], [354, 144], [350, 146], [316, 123], [282, 146]], '#ffffff');
    rect(near, 296, 156, 13, 11, '#ffd277');
    rect(near, 302, 156, 1, 11, '#4a2d25');
    rect(near, 322, 156, 13, 28, '#3a2420');
    return {
      layers: [[sky, 0], 'clouds', [far, 0.15], 'motes0', [mid, 0.5], [near, 1]], cl: cloudSet(SKYC, [16, 36, 8]),
      motes: new Drift(130, { vy: 34, vx: -16, sway: 14, colors: ['#ffffff', '#eaf3ff'], alpha: 0.95, big: 1 }),
      tint: ['#9fc4f0', 0.1, null], music: [5, 'major'],
    };
  },

  function jungle() {
    const r = rng(8);
    const sky = layer();
    gradient(sky, ['#4fa08f', '#8fcf9f', '#dcefb0', '#bfe39b'], 0, 200, 16);
    const far = layer();
    for (let x = -10; x < WORLD_W + 20; x += 20) foliage(far, x, 118 + r() * 34, 26, 30, ['#5b9d80', '#74b48a', '#92c993', '#b9de9f'], r, 16);
    rect(far, 0, 150, WORLD_W, 50, '#5b9d80');
    const mid = layer();
    // cliff for the waterfall
    for (let y = 44; y < 190; y++) {
      const a = 250 - (y - 44) * 0.12 + 2 * Math.sin(y * 0.11) + r() * 3;
      const b = 372 + (y - 44) * 0.14 + 2 * Math.sin(y * 0.13) + r() * 3;
      rect(mid, a, y, b - a, 1, '#4e5f5c');
      rect(mid, a, y, 20 + 6 * Math.sin(y * 0.5), 1, '#6f8279');
      for (let k = 0; k < 5; k++) if (r() < 0.4) rect(mid, a + 4 + r() * (b - a - 18), y, 4 + r() * 9, 1, r() < 0.65 ? '#3f5051' : '#5f716b');
    }
    for (let x = 0; x < WORLD_W; x += 24) {
      if (x > 268 && x < 356) continue;
      foliage(mid, x, 150 + r() * 18, 24, 24, ['#1f5a40', '#2f7a48', '#4c9d50', '#84c75e'], r, 16);
    }
    for (let x = 236; x < 400; x += 18) if (x < 282 || x > 342) foliage(mid, x, 46 + r() * 6, 16, 13, ['#1f5a40', '#2f7a48', '#4c9d50', '#84c75e'], r, 12);
    const near = layer();
    for (let x = -10; x < WORLD_W + 10; x += 30) foliage(near, x, -6 + r() * 9, 32, 20, ['#0f3a2a', '#1b5636', '#2f7a3e', '#66ad4b'], r, 18);
    for (let i = 0; i < 16; i++) {
      const x = r() * WORLD_W;
      const L = 40 + r() * 60;
      for (let y = 8; y < L; y++) {
        rect(near, x + Math.sin(y * 0.09 + i) * 3, y, 1, 1, '#2f7a3e');
        if (y % 7 === 0) rect(near, x + Math.sin(y * 0.09 + i) * 3 - 2, y, 4, 2, '#58a34a');
      }
    }
    palm(near, 70, GROUND + 4, 122, 24, ['#17603f', '#27854a', '#8ad05c']);
    palm(near, 520, GROUND + 4, 128, -26, ['#17603f', '#27854a', '#8ad05c']);
    grass(near, GROUND - 1, ['#5fae45', '#3f8a40', '#2b6a38', '#1c4a2e'], r, ['#6e5238', '#8a6947', '#523a28']);
    for (let i = 0; i < 18; i++) {
      const x = r() * WORLD_W;
      [-1.1, -0.45, 0.2, 0.85].forEach((a, k) => {
        const L = 12 + r() * 9;
        const ex = x + Math.sin(a) * L;
        const ey = GROUND + 3 - Math.cos(a) * L;
        poly(near, [[x, GROUND + 4], [(x + ex) / 2 - 3, (GROUND + ey) / 2 - 2], [ex, ey], [(x + ex) / 2 + 4, (GROUND + ey) / 2 + 2]], k % 2 ? '#2f8a48' : '#1f6b3c');
        line(near, x, GROUND + 3, ex, ey, '#7ccc5e');
      });
    }
    flowers(near, r, 26, ['#ff5f7f', '#ff9d3d', '#e07bff']);
    const water = new Paint(44, 138);
    for (let x = 0; x < 44; x++) rect(water, x, 0, 1, 138, x % 7 < 2 ? '#d8f6ff' : '#9fdcee');
    const fall = water.toCanvas();
    return {
      layers: [[sky, 0], [far, 0.2], [mid, 0.5], 'fx', [near, 1]],
      fx(g, cam, w, t) {
        const x0 = Math.round(290 - cam * 0.5);
        if (x0 > w + 20 || x0 < -80) return;
        g.drawImage(fall, x0, 46);
        for (let x = 0; x < 44; x++) {
          const s = 70 + ((x * 37) % 50);
          for (let k = 0; k < 4; k++) {
            const y = ((t * s * 1.6 + x * 61 + k * 36) % 138) + 46;
            g.fillStyle = k % 2 ? '#ffffff' : '#6fbfdc';
            g.fillRect(x0 + x, Math.round(y), 1, Math.min(13, 184 - y));
          }
        }
        for (let i = 0; i < 12; i++) {
          g.globalAlpha = 0.28;
          glow(g, x0 + 22 + Math.sin(i * 2.4 + t * 0.7) * 30, 178 + Math.cos(i * 1.7 + t) * 5, 6 + (i % 4), 6 + (i % 4), '#eefcff');
        }
        g.globalAlpha = 1;
      },
      fg: foreground('#0b2a1f', r), motes: new Drift(24, { vy: -4, vx: 3, sway: 12, colors: ['#eaff9a'], alpha: 0.8, twinkle: 1 }),
      tint: ['#9fe08a', 0.08, '#e6d8a0'], music: [3, 'major'],
    };
  },

  function reef() {
    const r = rng(9);
    const sky = layer();
    gradient(sky, ['#7fe3e6', '#2fa9cf', '#1873ad', '#0f4a86'], 0, VIEW_H, 20);
    const far = layer();
    hills(far, ridge(41, WORLD_W, 136, 20, 36), 200, '#1a6aa0', '#1f78a8', '#3790bd');
    const mid = layer();
    hills(mid, ridge(44, WORLD_W, 164, 13, 28), 210, '#125080', '#1a6390', '#2f86ab');
    const coral = (g, x, y, h, c, hi) => {
      const grow = (px, py, a, L, w) => {
        if (L < 4) return;
        const ex = px + Math.sin(a) * L;
        const ey = py - Math.cos(a) * L;
        line(g, px, py, ex, ey, c, w);
        line(g, px - w / 3, py, ex - w / 3, ey, hi);
        disc(g, ex, ey, w * 0.7, hi);
        grow(ex, ey, a - 0.3 - r() * 0.35, L * 0.72, Math.max(1, w - 1));
        grow(ex, ey, a + 0.3 + r() * 0.35, L * 0.72, Math.max(1, w - 1));
      };
      grow(x, y, 0, h * 0.4, 4);
    };
    for (let i = 0; i < 12; i++) coral(mid, r() * WORLD_W, 178, 22 + r() * 16, '#3a5f9f', '#5a86bd');
    const near = layer();
    ridge(47, WORLD_W, GROUND - 2, 3, 36).forEach((y, x) => {
      for (let j = y; j < VIEW_H; j++) {
        const t = (j - y) / 38 + bayer(x, j) * 0.3;
        rect(near, x, j, 1, 1, j === y ? '#f4e6b8' : t < 0.45 ? '#d9cb9c' : t < 0.85 ? '#b0ae92' : '#7f9490');
      }
    });
    const cols = [['#e2486b', '#ff8fa0'], ['#f08a35', '#ffc47a'], ['#8a55d0', '#c79bff'], ['#e65fb8', '#ffa8e0']];
    for (let i = 0; i < 17; i++) {
      const x = 15 + i * 38 + r() * 14;
      const c = cols[i % 4];
      if (i % 3 === 2) {
        ell(near, x, GROUND - 1, 14, 9, mix(c[0], '#102a4a', 0.25));
        ell(near, x - 1, GROUND - 3, 11, 6, c[0]);
        for (let k = 0; k < 26; k++) rect(near, x - 10 + r() * 20, GROUND - 8 + r() * 9, 2, 1, c[1]);
      } else coral(near, x, GROUND + 3, 30 + r() * 28, c[0], c[1]);
    }
    const weeds = Array.from({ length: 24 }, () => ({ x: r() * WORLD_W, h: 28 + r() * 46, s: r() * 6 }));
    const school = Array.from({ length: 16 }, () => ({ x: r() * 60, y: r() * 34, s: r() * 6 }));
    return {
      layers: [[sky, 0], 'fx', [far, 0.2], [mid, 0.5], 'weed', [near, 1]],
      fx(g, cam, w, t) {
        for (let i = 0; i < 7; i++) {
          const x = i * 74 - cam * 0.1 + Math.sin(t * 0.3 + i) * 14;
          g.globalAlpha = 0.07 + 0.05 * Math.sin(t * 0.7 + i * 2.1);
          g.fillStyle = '#e8ffff';
          g.beginPath();
          g.moveTo(x, 0); g.lineTo(x + 20 + (i % 3) * 8, 0); g.lineTo(x - 20, 190); g.lineTo(x - 66, 190);
          g.fill();
        }
        g.globalAlpha = 0.75;
        const cx = ((t * 14) % (w + 140)) - 90;
        for (const f of school) {
          const x = Math.round(cx + f.x);
          const y = Math.round(58 + f.y + Math.sin(t * 2 + f.s) * 3);
          g.fillStyle = '#bff3f0';
          g.fillRect(x, y, 5, 2);
          g.fillRect(x - 2, y - 1, 2, 1);
          g.fillRect(x - 2, y + 2, 2, 1);
        }
        g.globalAlpha = 1;
      },
      weed(g, cam, w, t) {
        for (const q of weeds) {
          const x = q.x - cam;
          if (x < -12 || x > w + 12) continue;
          for (let y = 0; y < q.h; y += 3) {
            const dx = Math.sin(t * 1.3 + q.s + (y + 1) * 0.07) * (y + 1) * 0.13;
            const light = y % 6 < 3;
            g.fillStyle = light ? '#2f9a72' : '#1f7560';
            g.fillRect(Math.round(x + dx - (light ? 1 : 0)), GROUND + 2 - y, 3, 3);
          }
        }
      },
      motes: new Drift(46, { vy: -26, vx: 0, sway: 9, colors: ['#d9fbff', '#a9ecf5'], alpha: 0.7, ring: 1 }),
      tint: ['#1f7fc0', 0.16, '#c9f4ff'], music: [-4, 'major'],
    };
  },

  function moon() {
    const r = rng(10);
    const sky = layer();
    gradient(sky, ['#05050f', '#0d0b24', '#1c1440', '#33205a'], 0, 200, 18);
    // nebula from layered sine noise, dithered into the sky
    for (let y = 0; y < 190; y++) for (let x = 0; x < WORLD_W; x++) {
      const n = Math.sin(x * 0.013 + Math.sin(y * 0.021) * 2.4) + Math.sin(y * 0.034 + x * 0.008 + Math.sin(x * 0.027) * 1.3) + 0.5 * Math.sin(x * 0.06 + y * 0.05) + 0.3 * Math.sin(x * 0.13 - y * 0.11);
      if (n > 1 + bayer(x, y) * 1.1) rect(sky, x, y, 1, 1, n > 1.9 + bayer(x, y) * 0.6 ? '#b04f9f' : '#5a2f86');
      else if (n < -1.2 - bayer(x, y)) rect(sky, x, y, 1, 1, '#1d4a7a');
    }
    for (let i = 0; i < 330; i++) rect(sky, r() * WORLD_W, r() * 190, 1, 1, ['#ffffff', '#9fb0ff', '#ffd9b0'][Math.floor(r() * 3)]);
    for (let i = 0; i < 14; i++) { const x = r() * WORLD_W; const y = r() * 150; rect(sky, x - 2, y, 5, 1, '#8fa0ee'); rect(sky, x, y - 2, 1, 5, '#8fa0ee'); rect(sky, x, y, 1, 1, '#ffffff'); }
    const far = layer();
    // Earth
    disc(far, 130, 62, 31, '#16306a');
    for (let y = -29; y <= 29; y++) for (let x = -29; x <= 29; x++) {
      if (x * x + y * y > 29 * 29) continue;
      const land = Math.sin(x * 0.17 + 1) + Math.sin(y * 0.21 + x * 0.09) + 0.5 * Math.sin(x * 0.4 - y * 0.3) > 0.55;
      const cl = Math.sin(y * 0.34 + x * 0.07) + Math.sin(x * 0.19 - y * 0.11 + 2) + 0.5 * Math.sin(x * 0.45 + y * 0.6) > 1.25;
      const night = x * 0.8 + y * 0.6 > 12 + bayer(x + 64, y + 64) * 9;
      const c = cl ? '#ffffff' : land ? '#5fb35c' : '#3f8fe0';
      rect(far, 130 + x, 62 + y, 1, 1, night ? mix(c, '#0a0f2c', 0.78) : c);
    }
    // ringed planet
    const ring = (front) => { for (let a = 0; a < 6.283; a += 0.008) { if (Math.sin(a) > 0 !== front) continue; [30, 32, 35, 36].forEach((q, i) => rect(far, 455 + Math.cos(a) * q, 50 + Math.sin(a) * q * 0.24 + Math.cos(a) * 5, 1, 1, i % 2 ? '#f5d9a8' : '#c99a86')); } };
    ring(false);
    disc(far, 455, 50, 19, '#8d4a55');
    for (let y = -18; y <= 18; y++) { const w = Math.sqrt(18 * 18 - y * y); rect(far, 455 - w, 50 + y, w * 2, 1, ['#e79a6b', '#d9805e', '#f0b584', '#c96a58'][Math.floor((y + 20) / 4) % 4]); rect(far, 455 + w * 0.35, 50 + y, w * 0.65, 1, '#9a4f56'); }
    ring(true);
    const mid = layer();
    hills(mid, ridge(51, WORLD_W, 156, 13, 48), 200, '#4a4766', '#6b6684', '#8d88a8');
    // lander and dome
    const near = layer();
    ridge(53, WORLD_W, GROUND - 4, 3, 44).forEach((y, x) => {
      for (let j = y; j < VIEW_H; j++) {
        const t = (j - y) / 38 + bayer(x, j) * 0.35;
        rect(near, x, j, 1, 1, j === y ? '#f1eef7' : t < 0.4 ? '#c1bccf' : t < 0.85 ? '#9b96ae' : '#736e8a');
      }
    });
    [[70, 214, 24], [215, 194, 14], [340, 217, 28], [480, 193, 16], [590, 212, 22]].forEach(([x, y, w]) => { ell(near, x, y, w, w * 0.2, '#e2deeb'); ell(near, x + 1, y + 1, w - 2, w * 0.16, '#6d6885'); ell(near, x + 3, y + 2, w - 6, w * 0.1, '#8b86a0'); });
    for (let y = 0; y < 34; y++) { const w = Math.sqrt(34 * 34 - (34 - y) ** 2); rect(near, 300 - w, 152 + y, w * 2, 1, '#3d5f8f'); rect(near, 300 - w, 152 + y, w * 0.5, 1, '#79b5e0'); }
    for (let k = -2; k <= 2; k++) for (let y = 0; y < 34; y++) { const w = Math.sqrt(34 * 34 - (34 - y) ** 2); rect(near, 300 + (w * k) / 2.5, 152 + y, 1, 1, '#cfd8ea'); }
    rect(near, 266, 169, 69, 1, '#cfd8ea');
    rect(near, 262, 184, 77, 4, '#dfe3ee');
    rect(near, 292, 170, 17, 15, '#2a2f4a');
    rect(near, 294, 172, 13, 13, '#ffd277');
    // flag with a paw print
    rect(near, 420, 138, 2, 49, '#e9ecf5');
    rect(near, 422, 138, 27, 17, '#d8453b');
    disc(near, 435, 148, 3, '#ffffff');
    [[431, 143], [435, 142], [439, 143]].forEach(([x, y]) => rect(near, x, y, 2, 2, '#ffffff'));
    return {
      layers: [[sky, 0.04], 'fx', [far, 0.12], [mid, 0.45], [near, 1]],
      fx(g, cam, w, t) {
        const k = (t % 5) / 0.7;
        if (k < 1) for (let i = 0; i < 16; i++) { g.globalAlpha = (1 - i / 16) * (1 - k); g.fillStyle = '#ffffff'; g.fillRect(Math.round(w * 0.9 - k * 170 + i * 2 - ((t / 5) | 0) * 47 % 90), Math.round(14 + k * 60 - i), 2, 1); }
        g.globalAlpha = 1;
      },
      motes: new Drift(26, { vy: -3, vx: 2, sway: 4, colors: ['#ffffff', '#b8c4ff'], alpha: 0.8, twinkle: 1 }),
      tint: ['#8a7fe0', 0.12, '#dcd6ff'], music: [-7, 'major'],
    };
  },

  function garden() {
    const r = rng(11);
    const sky = layer();
    gradient(sky, ['#7fa8dc', '#c3c4ea', '#f7cfdc', '#fff0e2'], 0, 170, 18);
    const far = layer();
    peak(far, 330, 44, 176, 1.35, { lit: '#8fa3cf', shade: '#7488b8', snow: '#ffffff', snowShade: '#d5dcf2', haze: '#ecd3e2' }, 30, r);
    hills(far, ridge(61, WORLD_W, 148, 9, 52), 190, '#9db3c4', '#dccbd8', '#b3c4cf');
    const mid = layer();
    hills(mid, ridge(63, WORLD_W, 164, 6, 46), 200, '#7fae7c', '#a9c98f', '#9cc48a');
    // pagoda
    for (let i = 0; i < 4; i++) {
      const y = 160 - i * 20;
      const w = 23 - i * 4;
      rect(mid, 180 - w, y - 12, w * 2, 14, '#a63a35');
      rect(mid, 180 - w, y - 12, 3, 14, '#cf5a48');
      for (let x = -w + 5; x < w - 3; x += 7) rect(mid, 180 + x, y - 8, 3, 7, '#ffe2a0');
      poly(mid, [[180 - w - 10, y - 11], [180 - w + 1, y - 18], [180 + w - 1, y - 18], [180 + w + 10, y - 11]], '#3c4260');
      rect(mid, 180 - w - 11, y - 13, 3, 2, '#59618a');
      rect(mid, 180 + w + 8, y - 13, 3, 2, '#59618a');
    }
    rect(mid, 180, 70, 1, 13, '#e0b84c');
    const PINK = ['#c2658f', '#e58bb0', '#f7b3cb', '#ffe0ea'];
    for (let x = 0; x < WORLD_W; x += 21) if (x < 130 || x > 225) foliage(mid, x, 168 + r() * 5, 15, 11 + r() * 5, r() < 0.65 ? PINK : ['#4c8a58', '#66a566', '#8cc37a', '#b5dc95'], r, 13);
    const near = layer();
    grass(near, GROUND - 5, ['#a6d374', '#82bd62', '#61a055', '#467f49'], r, ['#cfc4b8', '#e8dfd2', '#aca093']);
    // torii gate
    [288, 352].forEach((x) => { rect(near, x, 118, 6, 70, '#d2402f'); rect(near, x, 118, 2, 70, '#f06a4e'); rect(near, x - 1, 183, 8, 6, '#3a3444'); });
    rect(near, 281, 128, 84, 5, '#c23a2c');
    poly(near, [[272, 108], [374, 108], [368, 117], [278, 117]], '#d2402f');
    rect(near, 270, 105, 106, 4, '#3a3444');
    [[24, 118], [128, 88], [470, 124], [590, 100]].forEach(([x, h]) => {
      ell(near, x + 4, GROUND + 1, h * 0.3, 3, '#e9a9c0');
      tree(near, x, GROUND + 1, h, PINK, ['#4a3340', '#75525a'], r);
    });
    // stone lanterns
    [222, 412].forEach((x) => { rect(near, x - 2, 172, 5, 14, '#8d8b99'); rect(near, x - 5, 163, 11, 9, '#a9a7b5'); rect(near, x - 2, 165, 5, 5, '#ffe2a0'); poly(near, [[x - 9, 163], [x, 156], [x + 10, 163]], '#6d6b7c'); rect(near, x - 5, 184, 11, 3, '#6d6b7c'); });
    for (let i = 0; i < 220; i++) rect(near, r() * WORLD_W, GROUND + r() * 36, 2, 1, r() < 0.5 ? '#ffd3e0' : '#f4a3c0');
    return {
      layers: [[sky, 0], 'clouds', [far, 0.15], [mid, 0.5], [near, 1]], cl: cloudSet(['#dcb9d6', '#fbe3ec', '#ffffff'], [16, 44, 28, 60]),
      fg: foreground('#3f6b45', r), motes: new Drift(80, { vy: 20, vx: -22, sway: 20, colors: ['#ffd3e0', '#f7a8c4', '#ffffff'], alpha: 0.95, flat: 1 }),
      tint: ['#ffc4d8', 0.07, null], music: [2, 'minor'],
    };
  },

  function desert() {
    const r = rng(12);
    const sky = layer();
    gradient(sky, ['#2f86b8', '#74bcc4', '#f5d7a0', '#ffb877'], 0, 176, 20);
    disc(sky, 420, 44, 19, '#f9e6b4');
    disc(sky, 420, 44, 14, '#fffbe6');
    const mesa = (g, x, y, w, base, c, haze) => {
      const jag = ridge(Math.round(x + 70), Math.round(w * 2) + 80, 0, 2, 5);
      for (let j = y; j < base; j++) {
        const t = (j - y) / (base - y);
        const half = w / 2 + (t > 0.55 ? (t - 0.55) * w * 0.9 : 0) + jag[j % jag.length];
        const band = c[[0, 0, 1, 0, 2, 2, 0, 1][Math.floor((j - y) / 4) % 8]];
        rect(g, x - half, j, half * 2, 1, mix(band, haze, t * 0.45));
        rect(g, x + half * 0.25 + 3 * Math.sin(j * 0.4), j, half * 0.75 - 3 * Math.sin(j * 0.4), 1, mix(c[3], haze, t * 0.4));
      }
      rect(g, x - w / 2, y, w, 1, c[1]);
    };
    const far = layer();
    [[70, 106, 90], [250, 92, 64], [430, 112, 120], [575, 98, 56]].forEach(([x, y, w]) => mesa(far, x, y, w, 182, ['#cf8d7c', '#e8ae93', '#bd7a72', '#a96c74'], '#f3c79e'));
    const mid = layer();
    [[150, 118, 34], [185, 134, 20], [365, 104, 46], [540, 126, 60]].forEach(([x, y, w]) => mesa(mid, x, y, w, 194, ['#c65f38', '#e88950', '#aa4a30', '#8a3c33'], '#dd9a5c'));
    hills(mid, ridge(71, WORLD_W, 170, 5, 60), 200, '#d98c4c', '#ecb36c', '#f2c07c');
    const near = layer();
    ridge(73, WORLD_W, GROUND - 4, 3, 48).forEach((y, x) => {
      for (let j = y; j < VIEW_H; j++) {
        const t = (j - y) / 38 + bayer(x, j) * 0.3 + 0.07 * Math.sin(j * 1.1 + x * 0.05);
        rect(near, x, j, 1, 1, j === y ? '#ffe0a0' : t < 0.42 ? '#f2bd74' : t < 0.8 ? '#dd9c56' : '#bd7a42');
      }
    });
    const cactus = (x, h) => {
      const arm = (ax, y0, y1) => {
        const s = Math.sign(ax);
        rect(near, Math.min(x, x + ax), y0, Math.abs(ax) + 3, 5, '#3f7f4a');
        rect(near, x + ax - 2, y1, 6, y0 - y1 + 5, '#3f7f4a');
        rect(near, x + ax - 2, y1 + 1, 2, y0 - y1 + 2, '#6db35c');
        rect(near, x + ax - 1, y1 - 1, 4, 1, '#3f7f4a');
        if (s > 0) rect(near, x + ax + 3, y1 + 1, 1, y0 - y1 + 3, '#2b5f3e');
      };
      arm(-13, GROUND - h * 0.4, GROUND - h * 0.75);
      arm(14, GROUND - h * 0.52, GROUND - h * 0.88);
      ell(near, x + 4, GROUND + 3, 15, 2, '#b97a44');
      rect(near, x - 4, GROUND - h, 9, h + 2, '#3f7f4a');
      rect(near, x - 3, GROUND - h - 1, 7, 1, '#3f7f4a');
      rect(near, x - 4, GROUND - h, 3, h + 2, '#6db35c');
      rect(near, x + 3, GROUND - h, 2, h + 2, '#2b5f3e');
      for (let y = GROUND - h + 3; y < GROUND; y += 5) rect(near, x, y, 1, 2, '#c9e79a');
      rect(near, x - 1, GROUND - h - 3, 3, 2, '#ff6f91');
    };
    [[48, 70], [214, 46], [318, 84], [488, 56], [606, 76]].forEach(([x, h]) => cactus(x, h));
    // sun-bleached skull and rocks
    ell(near, 402, 190, 7, 4, '#f7ecd6');
    rect(near, 398, 193, 8, 4, '#f7ecd6');
    rect(near, 398, 189, 2, 2, '#5a3b3b');
    rect(near, 404, 189, 2, 2, '#5a3b3b');
    line(near, 394, 188, 388, 183, '#e0cfae', 2);
    line(near, 410, 188, 416, 183, '#e0cfae', 2);
    for (let i = 0; i < 15; i++) { const x = r() * WORLD_W; const y = GROUND + 5 + r() * 28; ell(near, x, y, 3 + r() * 3, 2, '#a5643c'); ell(near, x - 1, y - 1, 2, 1, '#d99561'); }
    return {
      layers: [[sky, 0], 'clouds', [far, 0.2], [mid, 0.5], [near, 1]], cl: cloudSet(['#e0b99a', '#fbe4c0', '#fffaf0'], [22, 56], 4),
      fg: foreground('#7a4528', r, 'rock'), motes: new Drift(46, { vy: 2, vx: 60, sway: 6, colors: ['#ffe3ad', '#e8b271'], alpha: 0.7, flat: 1 }),
      tint: ['#ffb45e', 0.1, null], music: [-3, 'minor'],
    };
  },

  function carnival() {
    const r = rng(13);
    const sky = layer();
    gradient(sky, ['#0d1238', '#2c1f66', '#6a2f86', '#e0668c'], 0, 190, 20);
    for (let i = 0; i < 130; i++) rect(sky, r() * WORLD_W, r() * 100, 1, 1, r() < 0.3 ? '#ffffff' : '#8f8ad0');
    const far = layer();
    hills(far, ridge(81, WORLD_W, 156, 8, 50), 195, '#3a2668', '#7a3f80', '#54357c');
    // roller coaster track
    for (let x = 0; x < WORLD_W; x++) {
      const y = Math.round(124 + 20 * Math.sin(x * 0.024) + 12 * Math.sin(x * 0.053 + 1));
      rect(far, x, y, 1, 2, '#ff8a6a');
      if (x % 12 === 0) rect(far, x, y + 2, 1, 190 - y, '#5a3a82');
      if (x % 24 === 0) line(far, x, y + 6, x + 12, 186, '#4d3278');
    }
    const mid = layer();
    rect(mid, 0, 178, WORLD_W, 20, '#2a1c4c');
    const tent = (g, x, y, w, base, a, b) => {
      for (let j = y; j < base; j++) {
        const top = j < y + (base - y) * 0.52;
        const half = top ? ((j - y) / ((base - y) * 0.52)) ** 1.35 * w * 0.5 + 1 : w * 0.45;
        for (let u = -Math.round(half); u <= half; u++) {
          const s = Math.floor(((u / half) * 0.5 + 0.5) * 7.99);
          const c = s % 2 ? a : b;
          rect(g, x + u, j, 1, 1, u > half * 0.45 ? mix(c, '#2a1c4c', 0.35) : top ? c : mix(c, '#2a1c4c', 0.16));
        }
      }
      const e = Math.round(y + (base - y) * 0.52);
      for (let u = -w / 2; u < w / 2; u += 6) ell(g, x + u + 3, e, 3, 3, '#ffd45e');
      poly(g, [[x, base - (base - e) * 0.85], [x - 9, base], [x + 9, base]], '#241340');
      rect(g, x, y - 12, 1, 13, '#e9e0f2');
      poly(g, [[x + 1, y - 12], [x + 11, y - 8], [x + 1, y - 5]], '#6ff3ff');
    };
    tent(mid, 80, 112, 96, 184, '#f3e9dc', '#3f8fd0');
    tent(mid, 420, 104, 112, 184, '#fff1dd', '#8a4fd0');
    const near = layer();
    for (let x = 0; x < WORLD_W; x++) for (let y = GROUND - 2; y < VIEW_H; y++) {
      const n = bayer(x, y) * 0.5 + (y - GROUND) / 60;
      rect(near, x, y, 1, 1, y < GROUND ? '#a8764f' : n < 0.3 ? '#7f5548' : n < 0.62 ? '#6a4543' : '#523540');
    }
    for (let i = 0; i < 90; i++) rect(near, r() * WORLD_W, GROUND + 2 + r() * 34, 2, 1, ['#ff7ad1', '#ffd45e', '#6ff3ff', '#a5e86a'][Math.floor(r() * 4)]);
    tent(near, 40, 92, 100, GROUND + 1, '#fff1dd', '#e0453c');
    tent(near, 600, 98, 92, GROUND + 1, '#fff1dd', '#2fa58a');
    // popcorn cart
    rect(near, 250, 150, 38, 26, '#d8403a');
    rect(near, 253, 134, 32, 17, '#ffe9ad');
    for (let i = 0; i < 46; i++) rect(near, 254 + r() * 28, 142 + r() * 8, 2, 2, r() < 0.5 ? '#ffffff' : '#ffcf6a');
    for (let u = 0; u < 44; u++) rect(near, 247 + u, 126, 1, 8 + (u % 8 > 1 && u % 8 < 6 ? 2 : 0), Math.floor(u / 8) % 2 ? '#fff1dd' : '#e0453c');
    rect(near, 254, 156, 30, 2, '#ffd45e');
    [258, 280].forEach((x) => { disc(near, x, 180, 7, '#ffd45e'); disc(near, x, 180, 5, '#4a2a3a'); disc(near, x, 180, 1.5, '#ffd45e'); });
    // game booth
    rect(near, 440, 128, 74, 58, '#4b2f7a');
    rect(near, 446, 140, 62, 26, '#2a1746');
    rect(near, 438, 166, 78, 20, '#7b4fc0');
    for (let u = 0; u < 82; u++) rect(near, 436 + u, 124, 1, 10 + (u % 10 > 2 && u % 10 < 7 ? 2 : 0), Math.floor(u / 10) % 2 ? '#fff1dd' : '#ff9d2e');
    [454, 470, 486, 500].forEach((x, i) => { disc(near, x, 160, 4, ['#ff7ad1', '#6ff3ff', '#ffd45e', '#a5e86a'][i]); disc(near, x, 153, 3, ['#ff7ad1', '#6ff3ff', '#ffd45e', '#a5e86a'][i]); });
    for (let u = 0; u < WORLD_W; u++) rect(near, u, 100 + 15 * Math.sin(((u % 160) / 160) * Math.PI), 1, 1, '#1a1030');
    // The wheel turns about 13 px a second at the rim, so 30 repaints a second is plenty.
    const R = 58;
    const C = 72;
    const frame = new Paint(C * 2, 162);
    line(frame, C, C, C - 26, C + 86, '#7a5ab0', 3);
    line(frame, C, C, C + 26, C + 86, '#7a5ab0', 3);
    for (let a = 0; a < 6.283; a += 0.016) rect(frame, C + Math.cos(a) * R, C + Math.sin(a) * R, 1, 2, '#b394e8');
    const turning = new Paint(C * 2, 162);
    const wheel = canvas(C * 2, 162);
    let painted = -1;
    return {
      layers: [[sky, 0], [far, 0.2], 'fx', [mid, 0.5], [near, 1], 'weed'],
      // Ferris wheel
      fx(g, cam, w, t) {
        const tick = Math.floor(t * 30);
        if (tick !== painted) {
          painted = tick;
          const p = turning;
          p.data.set(frame.data);
          for (let i = 0; i < 12; i++) {
            const a = t * 0.22 + (i * Math.PI) / 6;
            const x = C + Math.cos(a) * R;
            const y = C + Math.sin(a) * R;
            line(p, C, C, x, y, '#6a4aa0');
            for (let k = 1; k < 5; k++) rect(p, C + Math.cos(a) * R * k * 0.2, C + Math.sin(a) * R * k * 0.2, 1, 1, (i + k + Math.floor(t * 2)) % 3 ? '#ffd45e' : '#ff7ad1');
            const c = ['#ff6f6f', '#6ff3ff', '#ffd45e', '#a5e86a'][i % 4];
            rect(p, x - 4, y + 2, 9, 2, c);
            rect(p, x - 3, y + 4, 1, 3, '#e9e0f2');
            rect(p, x + 3, y + 4, 1, 3, '#e9e0f2');
            rect(p, x - 4, y + 7, 9, 4, c);
          }
          disc(p, C, C, 5, '#ffd45e');
          disc(p, C, C, 2, '#e0453c');
          p.show(wheel);
        }
        g.drawImage(wheel.canvas, Math.round(262 - cam * 0.35) - C, 96 - C);
      },
      // bunting lights over the midway
      weed(g, cam, w, t) {
        for (let u = 7; u < WORLD_W; u += 14) {
          const x = u - cam;
          if (x < -6 || x > w + 6) continue;
          const y = Math.round(100 + 15 * Math.sin(((u % 160) / 160) * Math.PI));
          const c = ['#ffd45e', '#ff7ad1', '#6ff3ff'][Math.floor(u / 14) % 3];
          g.globalAlpha = 0.16 + 0.06 * Math.sin(t * 2.2 + u);
          glow(g, x, y + 3, 5, 5, c);
          g.globalAlpha = 1;
          rect(g, x - 1, y + 1, 3, 3, c);
        }
      },
      motes: new Drift(34, { vy: 16, vx: 6, sway: 16, colors: ['#ff7ad1', '#ffd45e', '#6ff3ff', '#a5e86a'], alpha: 0.9, flat: 1 }),
      tint: ['#b05ac0', 0.12, '#ffd9a0'], music: [5, 'major'],
    };
  },

  function volcano() {
    const r = rng(14);
    const sky = layer();
    gradient(sky, ['#160c18', '#3d1522', '#8a2b26', '#f07a35'], 0, 184, 20);
    const far = layer();
    const rock = { lit: '#5a3440', shade: '#38202e', snow: '#5a3440', snowShade: '#38202e', haze: '#8a3a30' };
    peak(far, 110, 92, 182, 0.95, rock, 0, r);
    peak(far, 560, 84, 182, 0.95, rock, 0, r);
    const mid = layer();
    // the crater, with its top cut open
    peak(mid, 330, 36, 190, 0.98, { ...rock, lit: '#4a2a36', shade: '#2a1724', haze: '#6a2a2a' }, 0, r);
    mid.clearRect(290, 30, 80, 28);
    ell(mid, 330, 58, 23, 4, '#ff8a2a');
    ell(mid, 330, 58, 17, 2, '#ffe36b');
    const streams = [[324, 0.32], [334, -0.18], [342, -0.5]].map(([x, s], i) => {
      const pts = [];
      let cx = x;
      for (let y = 60; y < 186; y++) { cx += -s * 0.8 + Math.sin(y * 0.17 + i * 2) * 0.7; pts.push([cx, y]); }
      return pts;
    });
    hills(mid, ridge(93, WORLD_W, 172, 8, 26), 200, '#2a1622', '#1d0f19', '#5a2a2e');
    const near = layer();
    // basalt columns
    for (let x = 0; x < WORLD_W; x += 9) {
      const h = Math.max(0, Math.sin(x * 0.019 + 0.6) * 60 + Math.sin(x * 0.07) * 14 - 22) + r() * 7;
      const y = GROUND - h;
      rect(near, x, y, 9, VIEW_H, '#33222f');
      rect(near, x, y, 3, VIEW_H, '#4a3341');
      rect(near, x + 8, y, 1, VIEW_H, '#1b1019');
      rect(near, x, y, 9, 2, '#6a4a55');
    }
    for (let x = 0; x < WORLD_W; x++) for (let y = GROUND; y < VIEW_H; y++) {
      const n = bayer(x, y) * 0.4 + (y - GROUND) / 60;
      rect(near, x, y, 1, 1, y === GROUND ? '#7a5660' : n < 0.3 ? '#51394a' : n < 0.6 ? '#40293a' : '#2c1b29');
    }
    const HOT = ['#ffe36b', '#ff9a2e', '#f0602a'];
    const lava = streams.map((pts) => {
      const left = Math.floor(Math.min(...pts.map((p) => p[0]))) - 5;
      const wide = Math.ceil(Math.max(...pts.map((p) => p[0]))) + 6 - left;
      return { left, wide, img: HOT.map((c) => {
        const p = new Paint(wide, 126);
        pts.forEach(([x, y]) => {
          const q = 2 + Math.round((y - 60) / 45);
          rect(p, x - left - q / 2 - 1, y - 60, q + 2, 1, '#b5301c');
          rect(p, x - left - q / 2, y - 60, q, 1, c);
        });
        return p.toCanvas();
      }) };
    });
    const cracks = [];
    for (let i = 0; i < 22; i++) {
      let x = r() * WORLD_W;
      let y = GROUND + 14 + r() * 20;
      for (let k = 0; k < 8; k++) {
        const nx = x + 3 + r() * 5;
        const ny = Math.min(VIEW_H - 1, Math.max(GROUND + 5, y + (r() - 0.5) * 7));
        cracks.push([x, y, nx, ny, i]);
        line(near, x, y + 1, nx, ny + 1, '#1b1019', 2);
        x = nx;
        y = ny;
      }
    }
    const veins = Array.from({ length: 22 }, (_, i) => {
      const own = cracks.filter((c) => c[4] === i);
      const left = Math.floor(own[0][0]) - 1;
      const wide = Math.ceil(own.at(-1)[2]) + 2 - left;
      return { left, wide, img: ['#ff9a2e', '#e85a24'].map((c) => {
        const p = new Paint(wide, VIEW_H - GROUND);
        own.forEach(([x, y, nx, ny]) => line(p, x - left, y - GROUND, nx - left, ny - GROUND, c));
        return p.toCanvas();
      }) };
    });
    const smoke = ['#2a1822', '#40242c', '#5e3232'];
    const cl = cloudSet(smoke, [4, 22, -8, 14, 32], 9, 0.1);
    return {
      layers: [[sky, 0], 'clouds', [far, 0.2], [mid, 0.4], 'fx', [near, 1], 'weed'], cl,
      fx(g, cam, w, t) {
        const o = -Math.round(cam * 0.4);
        // glow above the crater, then lava running down the slopes
        for (let i = 0; i < 5; i++) { g.globalAlpha = 0.07 + 0.015 * Math.sin(t * 2 + i); glow(g, 330 + o, 54, 20 + i * 9, 10 + i * 7, '#ff9a3a'); }
        g.globalAlpha = 1;
        lava.forEach(({ left, wide, img }, i) => {
          let from = 0;
          let hot = -1;
          for (let y = 0; y <= 126; y++) {
            const k = Math.sin((y + 60) * 0.24 - t * 3.2 + i * 2);
            const next = y === 126 ? -1 : k > 0.35 ? 0 : k > -0.3 ? 1 : 2;
            if (next === hot) continue;
            if (hot >= 0) g.drawImage(img[hot], 0, from, wide, y - from, left + o, 60 + from, wide, y - from);
            from = y;
            hot = next;
          }
        });
        // lava fountain
        for (let i = 0; i < 26; i++) {
          const p = (t * 0.55 + i * 0.137) % 1;
          const vx = Math.sin(i * 7.3) * 34;
          const s = p < 0.4 ? 2 : 1;
          rect(g, 330 + o + vx * p, 56 - 92 * p + 104 * p * p, s, s, p < 0.35 ? '#ffe36b' : p < 0.7 ? '#ff9a2e' : '#d8431f');
        }
      },
      weed(g, cam, w, t) {
        veins.forEach(({ left, wide, img }, i) => {
          if (left + wide > cam && left - cam < w) g.drawImage(img[Math.sin(t * 1.8 + i * 1.3) > 0 ? 0 : 1], left - cam, GROUND);
        });
      },
      motes: new Drift(70, { vy: -30, vx: 10, sway: 14, colors: ['#ff9a2e', '#ffe36b', '#e8502a'], alpha: 0.95, twinkle: 1 }),
      tint: ['#ff6a2a', 0.13, '#ffc07a'], music: [-6, 'minor'],
    };
  },

  function festival() {
    const r = rng(15);
    const sky = layer();
    gradient(sky, ['#0a0d2c', '#1f1650', '#54206a', '#c04a6e'], 0, 190, 20);
    for (let i = 0; i < 140; i++) rect(sky, r() * WORLD_W, r() * 120, 1, 1, r() < 0.3 ? '#ffffff' : '#9a8fe0');
    const far = layer();
    // rooftops with lamps along every ledge
    for (let x = -4; x < WORLD_W;) {
      const w = 26 + r() * 30;
      const y = 138 + r() * 24;
      rect(far, x, y, w, 60, '#3c2560');
      rect(far, x, y, w, 2, '#5b3a80');
      for (let k = 3; k < w - 2; k += 5) rect(far, x + k, y - 1, 1, 1, '#ffd45e');
      for (let wy = y + 8; wy < 184; wy += 11) for (let k = 5; k < w - 6; k += 10) rect(far, x + k, wy, 4, 5, r() < 0.7 ? '#ffb84a' : '#55357a');
      x += w;
    }
    const mid = layer();
    // temple towers
    const tower = (x, h, w) => {
      const tiers = 7;
      for (let i = 0; i < tiers; i++) {
        const y = 184 - ((i + 1) * h) / tiers;
        const hw = (w / 2) * (1 - i * 0.105);
        const th = h / tiers;
        rect(mid, x - hw, y, hw * 2, th + 1, ['#c9793f', '#b8623c'][i % 2]);
        rect(mid, x + hw * 0.4, y, hw * 0.6, th + 1, ['#94502f', '#86432e'][i % 2]);
        rect(mid, x - hw - 2, y, hw * 2 + 4, 2, '#ffcf6a');
        for (let k = -hw + 3; k < hw - 3; k += 7) { rect(mid, x + k, y + 5, 3, th - 6, ['#4fc0b0', '#e85a7a', '#5a8fe0'][Math.floor(r() * 3)]); rect(mid, x + k, y + 4, 3, 1, '#fff0c0'); }
        for (let k = -hw; k <= hw; k += 4) rect(mid, x + k, y - 1, 1, 1, '#fff3b0');
      }
      const top = 184 - h;
      const hw = w * 0.17;
      ell(mid, x, top - 1, hw, 6, '#c9793f');
      [-0.6, 0, 0.6].forEach((k) => { rect(mid, x + k * hw, top - 12, 1, 6, '#ffcf6a'); disc(mid, x + k * hw, top - 8, 1.5, '#ffe89a'); });
      rect(mid, x - 7, 164, 15, 21, '#2a1230');
      rect(mid, x - 5, 167, 11, 18, '#ffb84a');
    };
    tower(230, 104, 82);
    tower(60, 66, 54);
    tower(420, 72, 56);
    const near = layer();
    for (let x = 0; x < WORLD_W; x++) for (let y = GROUND - 3; y < VIEW_H; y++) {
      const n = bayer(x, y) * 0.45 + (y - GROUND) / 60;
      rect(near, x, y, 1, 1, y < GROUND - 1 ? '#c98a6a' : n < 0.3 ? '#8a5a62' : n < 0.62 ? '#74485a' : '#5a374c');
    }
    for (let x = 16; x < WORLD_W; x += 40) line(near, x, GROUND, x - 16, VIEW_H, '#4a2c42');
    // rangoli
    [[120, '#ff7ad1'], [330, '#ffd45e'], [540, '#6ff3ff']].forEach(([x, c], i) => {
      [30, 23, 15, 7].forEach((q, k) => ell(near, x, 215, q, q * 0.24, [c, '#ffffff', ['#e8453c', '#7a4fe0', '#f0702a'][i], '#fff3b0'][k]));
      for (let a = 0; a < 6.283; a += 0.524) ell(near, x + Math.cos(a) * 34, 215 + Math.sin(a) * 8, 2, 1, i % 2 ? '#ff7ad1' : '#ffd45e');
    });
    // banana leaves on the posts, marigold garlands between them
    const posts = [20, 140, 260, 380, 500, 620];
    posts.forEach((x) => {
      rect(near, x, 112, 4, 74, '#5a3040');
      rect(near, x, 112, 1, 74, '#8a5058');
      [-1, 1].forEach((s) => { poly(near, [[x + 2, 116], [x + 2 + s * 12, 102], [x + 2 + s * 19, 114], [x + 2 + s * 15, 136], [x + 2 + s * 8, 120]], s < 0 ? '#3f9a4a' : '#2f7a3f'); line(near, x + 2, 116, x + 2 + s * 16, 118, '#9fdc6a'); });
    });
    for (let u = 22; u < 622; u += 3) {
      const y = 118 + 17 * Math.sin((((u - 22) % 120) / 120) * Math.PI);
      disc(near, u, y, 2, (u / 3) % 2 < 1 ? '#ff9d2e' : '#ffcf3f');
      rect(near, u - 1, y - 1, 1, 1, '#fff0a0');
      if (u % 24 === 22) for (let k = 0; k < 4; k++) disc(near, u, y + 4 + k * 3, 1, k === 3 ? '#e8453c' : '#ffb52e');
    }
    const lamps = Array.from({ length: 32 }, (_, i) => 10 + i * 20);
    lamps.forEach((x) => { ell(near, x, GROUND + 1, 4, 1.5, '#b0532e'); rect(near, x - 4, GROUND, 9, 1, '#e08a4a'); });
    const COLS = ['#ff6f91', '#ffd45e', '#6ff3ff', '#a5e86a', '#d59bff'];
    return {
      layers: [[sky, 0], 'fx', [far, 0.2], [mid, 0.45], [near, 1], 'weed'],
      fx(g, cam, w, t) {
        for (let i = 0; i < 4; i++) {
          const T = t * 0.42 + i * 0.27;
          const n = Math.floor(T) * 4 + i;
          const k = T % 1;
          const x = (0.12 + 0.76 * Math.abs(Math.sin(n * 12.9))) * w;
          const y = 30 + 50 * Math.abs(Math.sin(n * 7.7));
          if (k < 0.25) { for (let j = 0; j < 5; j++) rect(g, x, 150 - (150 - y) * (k / 0.25) + j * 3, 1, 2, j ? '#c98a5a' : '#fff3b0'); continue; }
          const q = (k - 0.25) / 0.75;
          const R = 40 * (1 - (1 - q) ** 3);
          for (let j = 0; j < 40; j++) {
            const a = j * 2.4;
            const d = R * (j % 3 === 0 ? 0.55 : 1);
            g.globalAlpha = Math.max(0, 1 - q * 1.05);
            const s = q < 0.5 ? 2 : 1;
            rect(g, x + Math.cos(a) * d, y + Math.sin(a) * d + 14 * q * q, s, s, q < 0.15 ? '#ffffff' : COLS[(n + (j % 3 === 0 ? 2 : 0)) % 5]);
          }
          g.globalAlpha = 1;
        }
      },
      weed(g, cam, w, t) {
        for (const u of lamps) {
          const x = Math.round(u - cam);
          if (x < -8 || x > w + 8) continue;
          const f = Math.sin(t * 7 + u) > 0 ? 1 : 0;
          g.globalAlpha = 0.17 + 0.03 * f;
          glow(g, x, GROUND - 3, 7, 7, '#ffb84a');
          g.globalAlpha = 1;
          rect(g, x - 1, GROUND - 3, 3, 3, '#ff9d2e');
          rect(g, x, GROUND - 5 - f, 1, 4 + f, '#fff3b0');
        }
      },
      motes: new Drift(30, { vy: -9, vx: 3, sway: 8, colors: ['#ffd45e', '#ff9d2e'], alpha: 0.85, twinkle: 1 }),
      tint: ['#b05070', 0.1, '#ffd9a0'], music: [0, 'major'],
    };
  },
];

export function buildScene(i) {
  const s = SCENES[i]();
  s.layers = s.layers.map((l) => (Array.isArray(l) ? [l[0].toCanvas(), l[1]] : l));
  return s;
}

export function drawScene(g, s, cam, w, t) {
  for (const l of s.layers) {
    if (l === 'clouds') drawClouds(g, s.cl, cam, w, t);
    else if (l === 'rain0') s.rain.draw(g, 0, cam, w);
    else if (l === 'motes0') s.motes.draw(g, false, cam, w, t);
    else if (l === 'fx' || l === 'weed') s[l](g, cam, w, t);
    else g.drawImage(l[0], -Math.round(cam * l[1]), 0);
  }
  if (s.motes && !s.layers.includes('motes0')) s.motes.draw(g, false, cam, w, t);
}

// Mirror of the scene in standing water, broken up by ripples.
const MIRROR_Y = 110;
let mirror = null;
export function drawPuddles(g, s, cam, w, t) {
  if (!s.puddles?.some(([px, , pw]) => px - cam >= -pw && px - cam <= w + pw)) return;
  // Copy the reflected strip once; reading the live canvas for every row is slow.
  if (mirror?.canvas.width !== w) mirror = canvas(w, FEET - MIRROR_Y);
  mirror.drawImage(g.canvas, 0, MIRROR_Y, w, FEET - MIRROR_Y, 0, 0, w, FEET - MIRROR_Y);
  for (const [px, py, pw] of s.puddles) {
    const cx = px - cam;
    if (cx < -pw || cx > w + pw) continue;
    const ry = Math.round(pw * 0.13);
    for (let y = -ry; y <= ry; y++) {
      const hw = Math.floor(pw * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
      const x0 = Math.max(0, Math.round(cx - hw));
      const x1 = Math.min(w, Math.round(cx + hw));
      if (x1 <= x0) continue;
      const wob = Math.round(Math.sin(t * 5 + y * 1.3) * 1.2);
      const src = Math.max(0, Math.round(FEET - 8 - (y + ry) * 4.5));
      g.globalAlpha = 0.62;
      g.drawImage(mirror.canvas, Math.max(0, x0 + wob), src - MIRROR_Y, x1 - x0, 1, x0, py + y, x1 - x0, 1);
      g.globalAlpha = 0.25;
      g.fillStyle = '#9fb9d6';
      g.fillRect(x0, py + y, x1 - x0, 1);
    }
    g.globalAlpha = 0.5;
    g.fillStyle = '#cfe2f5';
    for (let i = 0; i < 3; i++) {
      const k = (t * 1.6 + i * 0.37 + px) % 1;
      const q = Math.round(2 + k * 8);
      const rx = Math.round(cx + Math.sin(Math.floor(t * 1.6 + i * 0.37 + px) * 12.9 + i * 4) * pw * 0.55);
      g.globalAlpha = 0.55 * (1 - k);
      g.fillRect(rx - q, py, 2, 1);
      g.fillRect(rx + q - 1, py, 2, 1);
      g.fillRect(rx - (q >> 1), py - 1, q, 1);
      g.fillRect(rx - (q >> 1), py + 1, q, 1);
    }
    g.globalAlpha = 1;
  }
}

export function drawFront(g, s, cam, w, t) {
  if (s.rain) {
    s.rain.draw(g, 1, cam, w);
    s.rain.draw(g, 2, cam, w);
  }
  if (s.motes) s.motes.draw(g, true, cam, w, t);
  if (s.fg) g.drawImage(s.fg, -Math.round(cam * 1.35), VIEW_H - 27);
}
