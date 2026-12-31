// Level rules, scenery painting and weather.
// Scenery layers are painted once per level; anything that moves is drawn live.
import {
  rng, canvas, mix, gradient, rect, ell, disc, line, poly, ridge, hills,
  foliage, tree, pine, palm, peak, cloud, bayer, Paint, glow, outline,
} from './pixel.js';
import { MORE } from './scenes.js';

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
  { name: 'Thanksgiving', quota: 46, time: 38, every: 0.4, max: 6, speed: 1.5, special: 'pie', hazard: 'turkey',
    mix: { pie: 6, ball: 3, frisbee: 2, duck: 1 }, tip: 'Leap over the runaway turkeys!' },
  { name: 'Circus', quota: 47, time: 38, every: 0.39, max: 6, speed: 1.54, special: 'pin', hazard: 'cannonball',
    mix: { pin: 6, ball: 4, balloon: 2 }, tip: 'Keep the juggling pins off the floor!' },
  { name: 'Rainier National Park', quota: 48, time: 38, every: 0.38, max: 6, speed: 1.56, special: 'berry', hazard: 'boulder',
    mix: { berry: 6, ball: 3, butterfly: 2, bird: 2 }, tip: 'Huckleberry season! Jump the rolling rocks.' },
  { name: 'Lumen Stadium', quota: 49, time: 38, every: 0.38, max: 6, speed: 1.58, special: 'football', hazard: 'flag',
    mix: { football: 7, ball: 2, frisbee: 2 }, tip: "Go long! Don't touch the yellow flags." },
  { name: 'Space Needle', quota: 50, time: 39, every: 0.37, max: 6, speed: 1.6, special: 'salmon', hazard: 'gull', wind: 24,
    mix: { salmon: 6, ball: 3, kite: 2, frisbee: 1 }, tip: 'Flying fish! Watch out for the gulls.' },
  { name: 'Bellevue Road Parade', quota: 51, time: 39, every: 0.37, max: 7, speed: 1.6, special: 'candycane', hazard: 'drum',
    mix: { candycane: 6, ball: 3, balloon: 3 }, tip: 'Runaway drums! Jump!' },
  { name: 'Lake 22', quota: 52, time: 40, every: 0.35, max: 7, speed: 1.6, special: 'dragonfly', hazard: 'mosquito',
    mix: { dragonfly: 4, pinecone: 5, ball: 3, duck: 2 }, tip: 'Worth the hike. Mind the mosquitoes.' },
  { name: 'Halloween', quota: 55, time: 42, every: 0.34, max: 7, speed: 1.65, special: 'candy', hazard: 'ghost',
    mix: { candy: 8, ball: 3, balloon: 2 }, tip: 'Trick or treat! Steer clear of the ghosts.' },
  // Special rules: tilt (rolling deck), gaps (holes to jump), rivals (a raccoon
  // and an otter that steal), paint (catches colour the scene), dark (flashlight), boss (squirrel).
  { name: 'Pike Place Market', quota: 48, time: 38, every: 0.38, max: 6, speed: 1.56, special: 'crab', hazard: 'cart',
    mix: { salmon: 5, crab: 4, ball: 2, newspaper: 1 }, tip: 'Catch the fish! Jump the runaway carts.' },
  { name: 'Ferry Ride', quota: 46, time: 38, every: 0.38, max: 6, speed: 1.5, special: 'fries', hazard: 'gull', tilt: 80, grip: 0.6,
    mix: { fries: 6, ball: 3, frisbee: 2 }, tip: 'The deck is rolling! Lean against it.' },
  { name: 'Snoqualmie Falls', quota: 46, time: 38, every: 0.38, max: 6, speed: 1.5, special: 'leaf', hazard: 'log',
    mix: { leaf: 4, salmon: 4, ball: 3, bird: 1 }, tip: 'Watch the shadows through the mist.' },
  { name: 'Tulip Fields', quota: 48, time: 38, every: 0.37, max: 6, speed: 1.55, special: 'tulip', hazard: 'bee', wind: 46,
    mix: { tulip: 6, butterfly: 2, kite: 2, ball: 3 }, tip: 'Hold on to your petals, big gusts!' },
  { name: 'Leavenworth Christmas', quota: 48, time: 39, every: 0.37, max: 6, speed: 1.55, special: 'gingerbread', hazard: 'icicle', grip: 0.28,
    mix: { gingerbread: 6, snowball: 3, candycane: 2, ball: 2 }, tip: 'Icy street! Start stopping early.' },
  { name: 'Fourth of July', quota: 50, time: 39, every: 0.36, max: 6, speed: 1.6, special: 'hotdog', hazard: 'cracker',
    mix: { hotdog: 7, frisbee: 2, ball: 3 }, tip: 'Hot dogs, coming in hot!' },
  { name: 'Diwali', quota: 52, time: 40, every: 0.35, max: 7, speed: 1.6, special: 'laddoo', hazard: 'chakra',
    mix: { laddoo: 8, kite: 1, ball: 3 }, tip: 'Laddoos for everyone! Hop over the spinning chakras.' },
  { name: "New Year's Eve", quota: 52, time: 40, every: 0.35, max: 7, speed: 1.6, special: 'partyhat', hazard: 'cork',
    mix: { partyhat: 6, balloon: 3, ball: 3 }, tip: 'Finish before the clock strikes midnight!' },
  { name: 'Holi', quota: 50, time: 40, every: 0.35, max: 7, speed: 1.6, special: 'powder', hazard: 'waterballoon', paint: true,
    mix: { powder: 8, ball: 3 }, tip: 'Every catch brings the colour back!' },
  { name: 'Dog Park', quota: 54, time: 42, every: 0.36, max: 6, speed: 1.5, special: 'stick', rivals: true,
    mix: { stick: 5, ball: 5, frisbee: 3 }, tip: 'Beat Jimothy the raccoon and the otter to it!' },
  { name: 'Bath Time', quota: 48, time: 40, every: 0.36, max: 7, speed: 1.5, special: 'duckie', hazard: 'shampoo', grip: 0.2,
    mix: { duckie: 6, bubble: 4, ball: 2 }, tip: 'Soapy floor! Mind the shampoo.' },
  { name: "Vet's Office", quota: 50, time: 40, every: 0.36, max: 7, speed: 1.6, special: 'treat', hazard: 'cone',
    mix: { treat: 8, ball: 3, duckie: 1 }, tip: 'Good dogs get treats. Avoid the cone of shame!' },
  { name: 'Dream World', quota: 50, time: 40, every: 0.36, max: 7, speed: 1.5, special: 'dreambone', hazard: 'vacuum', g: 0.36,
    mix: { dreambone: 7, butterfly: 2, orb: 3 }, tip: 'Giant bones! And... the vacuum cleaner.' },
  { name: 'Train Top', quota: 46, time: 42, every: 0.36, max: 7, speed: 1.55, special: 'mail', hazard: 'meteor', gaps: [[196, 236], [404, 444]],
    mix: { mail: 6, hat: 3, ball: 3 }, tip: 'Jump the gaps between the carriages!' },
  { name: 'Flashlight Night', quota: 46, time: 42, every: 0.36, max: 7, speed: 1.45, special: 'firefly', hazard: 'skunk', dark: true,
    mix: { firefly: 5, ball: 4, pinecone: 3 }, tip: 'Your light points where you run.' },
  { name: 'Squirrel Showdown', quota: 70, time: 45, every: 0.46, max: 5, speed: 1.6, special: 'acorn', hazard: 'burr', boss: true,
    mix: { acorn: 1 }, tip: 'Catch the acorns to tire out the squirrel!' },
];

export const LEAF = ['#2c6b3c', '#46974a', '#74bf55', '#b4e070'];
export const BARK = ['#5a3b2c', '#8a6044'];
export const layer = () => new Paint(WORLD_W, VIEW_H);

export function grass(g, y, pal, r, dirt) {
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

export function flowers(g, r, n, cols, y0 = GROUND) {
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
export function foreground(c, r, kind) {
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

export class Drift {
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

export const SKYC = ['#b9d3ea', '#e8f3fb', '#ffffff'];
export const cloudSet = (pal, ys, v = 3, p = 0.12) => ys.map((y, i) => ({
  img: cloud(70 + ((i * 37) % 60), 22 + ((i * 7) % 12), pal, 11 + i * 5), x: i * 173, y, v: v * (1 + (i % 3) * 0.4), p: p + (i % 2) * 0.06,
}));

export function shimmer(g, x0, y0, y1, w, t, color, density = 5) {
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

// ── Set pieces shared by several scenes ───────────────────────────────────

function pumpkin(g, x, y, s, lit) {
  ell(g, x, y, s * 1.3, s, '#a8481a');
  ell(g, x - s * 0.55, y, s * 0.6, s * 0.92, '#e07a28');
  ell(g, x + s * 0.5, y, s * 0.55, s * 0.92, '#cc6420');
  ell(g, x, y, s * 0.42, s, '#f0923a');
  rect(g, x - 1, y - s - 3, 3, 4, '#5a7a3a');
  if (!lit) return;
  const e = Math.max(2, s * 0.4);
  [-1, 1].forEach((k) => poly(g, [[x + k * s * 0.5 - e / 2, y - 1], [x + k * s * 0.5 + e / 2 + 1, y - 1], [x + k * s * 0.5 + 0.5, y - 1 - e]], '#ffe36b'));
  for (let u = -s * 0.75; u <= s * 0.75; u++) rect(g, x + u, y + s * 0.5 - (u / s) ** 2 * s * 0.45, 1, Math.floor(u + 40) % 4 === 0 ? 1 : 2, '#ffe36b');
}

// Leafless tree: each branch splits in two.
export function bare(g, x, y, h, c, r, w) {
  const grow = (px, py, a, L, q) => {
    if (L < 3) return;
    const ex = px + Math.sin(a) * L;
    const ey = py - Math.cos(a) * L;
    line(g, px, py, ex, ey, c, Math.max(1, Math.round(q)));
    grow(ex, ey, a - 0.25 - r() * 0.45, L * (0.62 + r() * 0.14), q * 0.62);
    grow(ex, ey, a + 0.25 + r() * 0.45, L * (0.62 + r() * 0.14), q * 0.62);
  };
  grow(x, y, (r() - 0.5) * 0.2, h * 0.36, w);
}

// Seated spectators, row by row. dim fades them toward the dark of the stands.
function crowd(g, r, x0, x1, y0, y1, cols, dark, dim) {
  const skin = ['#f0c4a0', '#c98e64', '#8a5a40', '#e0ac84'];
  for (let y = y0, row = 0; y + 5 <= y1; y += 5, row++) {
    for (let x = x0 + (row % 2) * 2; x < x1; x += 5) {
      if (r() < 0.1) continue;
      rect(g, x, y + 2, 4, 3, mix(cols[Math.floor(r() * cols.length)], dark, dim));
      rect(g, x + 1, y, 2, 2, mix(skin[Math.floor(r() * 4)], dark, dim));
    }
  }
}

// Row of office towers. Columns outside every given span are left empty.
export function towers(g, base, lo, hi, wMin, col, lit, seed, share, ...spans) {
  const q = rng(seed);
  for (let x = -6; x < WORLD_W;) {
    const w = Math.round(wMin + q() * wMin);
    const y = Math.round(base - lo - q() * (hi - lo));
    const cap = q();
    if (!spans.length || spans.some(([a, b]) => x >= a - 8 && x + w <= b + 8)) {
      rect(g, x, y, w, VIEW_H, col[0]);
      rect(g, x, y, 3, VIEW_H, col[1]);
      rect(g, x, y, w, 1, col[1]);
      if (cap < 0.3) rect(g, x + w * 0.2, y - 5, w * 0.6, 5, col[0]);
      else if (cap < 0.5) poly(g, [[x, y], [x + w, y], [x + w, y - 9]], col[0]);
      for (let wy = y + 4; wy < base; wy += 5) for (let wx = x + 5; wx < x + w - 3; wx += 4) if (q() < share) rect(g, wx, wy, 3, 2, lit[Math.floor(q() * lit.length)]);
    }
    x += w + 1;
  }
}

// 3x5 numerals, one octal digit per row.
const DIGITS = { 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717' };
function digits(g, text, x, y, c, s) {
  [...text].forEach((d, i) => [...DIGITS[d]].forEach((row, j) => {
    for (let k = 0; k < 3; k++) if (row & (4 >> k)) rect(g, x + (i * 4 + k) * s, y + j * s, s, s, c);
  }));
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

  function thanksgiving() {
    const r = rng(16);
    const sky = layer();
    gradient(sky, ['#6c9bcf', '#b4cbe0', '#f6dcb8', '#ffc78a'], 0, 172, 18);
    disc(sky, 96, 64, 17, '#ffe6b0');
    disc(sky, 96, 64, 12, '#fff8dc');
    const RED = ['#8a2f22', '#c2472b', '#e8743a', '#ffb25a'];
    const GOLD = ['#9a5a1c', '#d08a2a', '#f0b83f', '#ffe07a'];
    const RUST = ['#7a3a24', '#b0562c', '#d98038', '#f5b45e'];
    const far = layer();
    hills(far, ridge(101, WORLD_W, 134, 13, 62), 190, '#a88a8e', '#e6bb98', '#c4a49c');
    for (let x = -8; x < WORLD_W + 16; x += 15) foliage(far, x, 158 + r() * 6, 14, 11 + r() * 5, [RED, GOLD, RUST][Math.floor(r() * 3)].map((c) => mix(c, '#d9b0a0', 0.45)), r, 10);
    const mid = layer();
    for (let x = -8; x < WORLD_W + 16; x += 23) if (x < 190 || x > 330) foliage(mid, x, 158 + r() * 8, 19, 17 + r() * 6, [RED, GOLD, RUST][Math.floor(r() * 3)], r, 15);
    rect(mid, 0, 172, WORLD_W, 24, '#a89443');
    // farmhouse with a porch
    rect(mid, 286, 92, 11, 30, '#8a4a3c');
    rect(mid, 284, 90, 15, 4, '#6d3a32');
    rect(mid, 212, 126, 100, 52, '#f3ead9');
    for (let y = 129; y < 176; y += 4) rect(mid, 212, y, 100, 1, '#d8cbb6');
    poly(mid, [[202, 128], [228, 98], [296, 98], [322, 128]], '#6b4048');
    for (let y = 102; y < 128; y += 5) rect(mid, 230 - (y - 98) * 0.8, y, 64 + (y - 98) * 1.6, 1, '#56323c');
    [[222, 134], [286, 134]].forEach(([x, y]) => { rect(mid, x - 1, y - 1, 16, 20, '#7a4a3c'); rect(mid, x, y, 14, 18, '#ffd277'); rect(mid, x + 6, y, 1, 18, '#7a4a3c'); rect(mid, x, y + 8, 14, 1, '#7a4a3c'); });
    rect(mid, 253, 138, 18, 40, '#a8382c');
    disc(mid, 262, 148, 5, '#d08a2a');
    disc(mid, 262, 148, 2, '#a8382c');
    rect(mid, 204, 174, 116, 4, '#b9a28a');
    const near = layer();
    grass(near, GROUND - 5, ['#c9b450', '#a89a43', '#827d39', '#5d6231'], r, ['#a3744a', '#c49560', '#845a3a']);
    [[40, 116, RED], [170, 92, GOLD], [470, 108, RUST], [598, 120, RED]].forEach(([x, h, c]) => {
      ell(near, x + 5, GROUND + 1, h * 0.32, 3, c[1]);
      tree(near, x, GROUND + 1, h, c, BARK, r);
    });
    // the feast
    [258, 392].forEach((x) => { rect(near, x, 154, 3, 32, '#6b4430'); rect(near, x - 5, 170, 13, 3, '#8a5a3c'); });
    rect(near, 270, 170, 116, 16, '#fbf3e4');
    for (let x = 270; x < 386; x += 8) poly(near, [[x, 178], [x + 8, 178], [x + 4, 186]], '#d9542f');
    rect(near, 268, 167, 120, 4, '#fffaf0');
    ell(near, 328, 164, 17, 2, '#cfd3dc');
    ell(near, 327, 157, 12, 6, '#a8602c');
    ell(near, 325, 155, 9, 4, '#d08a42');
    ell(near, 340, 159, 5, 3, '#b8702f');
    rect(near, 344, 157, 4, 2, '#fff5e2');
    [[286, '#d9782f'], [370, '#8a3048']].forEach(([x, c]) => { ell(near, x, 165, 9, 1.5, '#cfd3dc'); ell(near, x, 163, 8, 2, '#dca65a'); ell(near, x, 162, 6, 1, c); });
    [303, 354].forEach((x) => { rect(near, x, 156, 2, 11, '#fff5e2'); rect(near, x, 153, 2, 3, '#ffb84a'); });
    // harvest pile
    [[92, 190, 8], [108, 192, 6], [82, 194, 5], [420, 191, 8], [436, 193, 5], [540, 191, 7]].forEach(([x, y, s]) => pumpkin(near, x, y, s));
    for (let i = 0; i < 260; i++) rect(near, r() * WORLD_W, GROUND + r() * 37, 2, 1, ['#e8743a', '#f0b83f', '#c2472b'][Math.floor(r() * 3)]);
    return {
      layers: [[sky, 0], 'clouds', [far, 0.2], 'fx', [mid, 0.5], [near, 1]], cl: cloudSet(['#d3b7b0', '#f7dcc4', '#fff6e8'], [20, 48, 32]),
      fx(g, cam, w, t) {
        for (let i = 0; i < 7; i++) {
          const k = (t * 0.13 + i / 7) % 1;
          g.globalAlpha = 0.3 * (1 - k);
          glow(g, 291 - cam * 0.5 + Math.sin(k * 5 + i) * 4 + k * 22, 88 - k * 52, 3 + Math.floor(k * 6), 2 + Math.floor(k * 5), '#ffffff');
        }
        g.globalAlpha = 1;
      },
      fg: foreground('#5a3f22', r), motes: new Drift(48, { vy: 24, vx: -12, sway: 22, colors: ['#e8743a', '#f0b83f', '#c2472b'], alpha: 0.95, flat: 1 }),
      tint: ['#ffb870', 0.09, null], music: [2, 'major'],
    };
  },

  function circus() {
    const r = rng(17);
    const sky = layer();
    // canopy stripes fanning out from the king pole
    for (let y = 0; y < VIEW_H; y++) for (let x = 0; x < WORLD_W; x++) {
      const a = Math.atan2(x - 212, y + 46);
      const c = Math.floor(a * 7 + 40) % 2 ? ['#a8323c', '#7f2438', '#571a33'] : ['#d8b48e', '#a87a70', '#6e4356'];
      rect(sky, x, y, 1, 1, c[Math.min(2, Math.floor(y / 62 + bayer(x, y) * 0.8))]);
    }
    const far = layer();
    rect(far, 0, 108, WORLD_W, 90, '#2a1430');
    crowd(far, r, 0, WORLD_W, 110, 168, ['#c94f5a', '#4f7fc9', '#d9a83f', '#5aa86a', '#a86ac0'], '#2a1430', 0.35);
    for (let x = 40; x < WORLD_W; x += 92) rect(far, x, 108, 5, 66, '#3d2144');
    for (let u = 0; u < WORLD_W; u++) rect(far, u, 100, 1, 8 + (u % 16 > 2 && u % 16 < 13 ? 3 : 0), Math.floor(u / 16) % 2 ? '#f3dcae' : '#c23a44');
    const mid = layer();
    // performers' entrance
    rect(mid, 214, 84, 96, 100, '#4a1430');
    for (let x = 216; x < 308; x += 6) { const d = Math.abs(x - 262) / 46; rect(mid, x, 90, 4, 94, d > 0.35 ? '#b52a3c' : '#2a0c20'); if (d > 0.35) rect(mid, x, 90, 1, 94, '#e2505a'); }
    for (let u = 0; u < 108; u++) rect(mid, 208 + u, 78, 1, 9 + 5 * Math.abs(Math.sin(u * 0.175)), u % 18 < 2 ? '#fff0b8' : '#e8b23c');
    poly(mid, [[262, 60], [266, 70], [277, 70], [268, 76], [271, 87], [262, 80], [253, 87], [256, 76], [247, 70], [258, 70]], '#ffe07a');
    [130, 400].forEach((x) => { rect(mid, x, 0, 4, 184, '#d9c7a0'); rect(mid, x + 3, 0, 1, 184, '#8a6a58'); for (let y = 8; y < 184; y += 18) rect(mid, x, y, 4, 6, '#c23a44'); });
    rect(mid, 0, 176, WORLD_W, 20, '#7a4a38');
    const near = layer();
    for (let x = 0; x < WORLD_W; x++) for (let y = GROUND - 4; y < VIEW_H; y++) {
      const n = bayer(x, y) * 0.5 + (y - GROUND) / 60;
      rect(near, x, y, 1, 1, n < 0.3 ? '#dcae74' : n < 0.62 ? '#c4935c' : '#a27448');
    }
    for (let i = 0; i < 420; i++) rect(near, r() * WORLD_W, GROUND - 2 + r() * 40, 2, 1, r() < 0.5 ? '#f0cb94' : '#8e6440');
    // ring curb
    for (let x = 0; x < WORLD_W; x++) { const k = Math.floor(x / 32) % 2; rect(near, x, 175, 1, 13, k ? '#c9333f' : '#f4ead6'); rect(near, x, 173, 1, 3, '#ffd45e'); rect(near, x, 186, 1, 2, k ? '#8a2030' : '#c0b098'); }
    for (let x = 16; x < WORLD_W; x += 32) disc(near, x, 181, 2, '#ffd45e');
    // cannon, pedestals and a balance ball
    line(near, 74, 172, 104, 152, '#3d4a78', 15);
    line(near, 72, 167, 100, 148, '#6f82bd', 4);
    disc(near, 107, 150, 8, '#ffd45e');
    disc(near, 108, 149, 6, '#1d1830');
    disc(near, 78, 180, 11, '#e8b23c');
    disc(near, 78, 180, 8, '#8a2030');
    for (let a = 0; a < 3.14; a += 0.785) line(near, 78 - Math.cos(a) * 9, 180 - Math.sin(a) * 9, 78 + Math.cos(a) * 9, 180 + Math.sin(a) * 9, '#e8b23c');
    [[330, 26], [560, 30]].forEach(([x, w]) => { poly(near, [[x - w * 0.7, 160], [x + w * 0.7, 160], [x + w, 188], [x - w, 188]], '#3f6fc0'); for (let k = -2; k <= 2; k += 2) poly(near, [[x + k * w * 0.28 - 3, 163], [x + k * w * 0.28 + 3, 163], [x + k * w * 0.38 + 5, 185], [x + k * w * 0.38 - 5, 185]], '#ffd45e'); rect(near, x - w * 0.8, 157, w * 1.6, 4, '#f4ead6'); });
    disc(near, 330, 143, 14, '#e2505a');
    for (let y = -14; y <= 14; y++) { const w = Math.sqrt(196 - y * y); rect(near, 330 - w * 0.35, 143 + y, w * 0.7, 1, '#fff0b8'); }
    poly(near, [[330, 135], [333, 141], [339, 142], [334, 146], [336, 152], [330, 148], [324, 152], [326, 146], [321, 142], [327, 141]], '#3f6fc0');
    return {
      layers: [[sky, 0], [far, 0.2], [mid, 0.5], 'fx', [near, 1], 'weed'],
      // trapeze
      fx(g, cam, w, t) {
        [[190, 0], [340, 2.4]].forEach(([x, s]) => {
          const a = Math.sin(t * 1.5 + s) * 0.45;
          const x0 = x - cam * 0.5;
          const ex = x0 + Math.sin(a) * 74;
          const ey = Math.cos(a) * 74;
          line(g, x0 - 7, 0, ex - 7, ey, '#f3dcae');
          line(g, x0 + 7, 0, ex + 7, ey, '#f3dcae');
          rect(g, ex - 9, ey, 19, 2, '#ffd45e');
        });
      },
      // sweeping spotlights
      weed(g, cam, w, t) {
        [['#fff3b8', 0.7, 0], ['#8fe8ff', 0.5, 2], ['#ffb0e0', 0.6, 4]].forEach(([c, v, s], i) => {
          const x0 = w * (0.2 + i * 0.3);
          const x1 = x0 + Math.sin(t * v + s) * 90;
          g.fillStyle = c;
          g.globalAlpha = 0.1;
          g.beginPath();
          g.moveTo(x0 - 3, 0); g.lineTo(x0 + 3, 0); g.lineTo(x1 + 34, FEET); g.lineTo(x1 - 34, FEET);
          g.fill();
          g.globalAlpha = 0.2;
          glow(g, x1, FEET + 1, 34, 6, c);
        });
        g.globalAlpha = 1;
      },
      motes: new Drift(36, { vy: 15, vx: 4, sway: 16, colors: ['#ffd45e', '#ff7a8a', '#8fe8ff'], alpha: 0.85, flat: 1 }),
      tint: ['#ffb080', 0.08, '#ffe2b0'], music: [7, 'major'],
    };
  },

  function rainier() {
    const r = rng(18);
    const sky = layer();
    gradient(sky, ['#2f7fd0', '#6fb2ea', '#bfe0f4', '#eaf3ee'], 0, 170, 18);
    const far = layer();
    // The mountain: a broad glaciated dome with dark rock ribs.
    const jag = ridge(110, WORLD_W, 0, 4, 9);
    for (let x = 0; x < WORLD_W; x++) {
      const u = Math.abs(x - 232);
      const side = x < 232 ? 1 : -1;
      const top = Math.round(24 + (u < 24 ? u * u * 0.011 : 6.3 + (u - 24) * 0.52) + jag[x] * Math.min(1, u / 60));
      for (let y = top; y < 184; y++) {
        const d = (y - 24) / 150;
        const rib = Math.sin(x * 0.09 + y * 0.05 * side) + 0.6 * Math.sin(x * 0.23 + y * 0.09 * side) + 0.5 * Math.sin(x * 0.041 + 2);
        const rock = rib > 1.75 - d * 2.3 + bayer(x, y) * 0.4;
        const lit = x < 236 + (y - 24) * 0.22 + 7 * Math.sin(y * 0.16) || rib < -1.1;
        const haze = d - 0.6 > bayer(x, y) * 0.5;
        rect(far, x, y, 1, 1, haze ? '#a9c6dc' : rock ? (lit ? '#7f86a0' : '#5d6786') : lit ? '#ffffff' : '#bcd2ec');
      }
    }
    const mid = layer();
    hills(mid, ridge(113, WORLD_W, 148, 10, 58), 200, '#3f7a68', '#7fae80', '#5b9478');
    for (let i = 0; i < 90; i++) pine(mid, r() * WORLD_W, 158 + r() * 16, 15 + r() * 15, ['#1f5248', '#2c6853', '#43835e'], r);
    rect(mid, 0, 174, WORLD_W, 20, '#5f9a58');
    const near = layer();
    grass(near, GROUND - 6, ['#94c953', '#74b04a', '#559243', '#3d743c'], r, ['#a98a64', '#c4a67e', '#8a6e4e']);
    [[30, 96], [62, 70], [176, 82], [452, 100], [482, 66], [590, 108]].forEach(([x, h]) => pine(near, x, GROUND + 2, h, ['#1c4a3c', '#2a6448', '#4a8a58'], r));
    // lupine and paintbrush
    for (let i = 0; i < 150; i++) {
      const x = r() * WORLD_W;
      const y = GROUND - 5 + r() * 10;
      const h = 4 + r() * 5;
      const c = r() < 0.6 ? ['#6a55d0', '#9a8af0'] : r() < 0.6 ? ['#d8432f', '#ff8a5a'] : ['#f4f0e0', '#ffffff'];
      rect(near, x, y - 2, 1, 5, '#3d743c');
      rect(near, x - 1, y - h, 3, h - 1, c[0]);
      rect(near, x, y - h - 1, 1, h - 1, c[1]);
    }
    // trail sign
    rect(near, 270, 152, 4, 36, '#6b4a34');
    rect(near, 270, 152, 1, 36, '#94704e');
    poly(near, [[250, 154], [290, 154], [297, 159], [290, 164], [250, 164]], '#8a6242');
    rect(near, 250, 154, 40, 1, '#b98a5c');
    rect(near, 256, 158, 28, 1, '#f3e6cf');
    rect(near, 256, 160, 20, 1, '#f3e6cf');
    // marmot on a rock
    ell(near, 384, 184, 22, 8, '#6d7486');
    ell(near, 380, 181, 17, 5, '#98a0b0');
    ell(near, 381, 171, 7, 6, '#8a6040');
    ell(near, 380, 173, 4, 3, '#c49a68');
    disc(near, 386, 164, 4, '#8a6040');
    rect(near, 384, 160, 2, 2, '#5f3f2c');
    rect(near, 389, 165, 2, 2, '#e8d3b0');
    rect(near, 387, 163, 1, 1, '#1d1420');
    rect(near, 372, 175, 5, 3, '#5f3f2c');
    return {
      layers: [[sky, 0], [far, 0.12], 'clouds', [mid, 0.45], [near, 1]], cl: cloudSet(['#c4d8ea', '#eef6fc', '#ffffff'], [96, 14, 108], 3),
      fg: foreground('#22502f', r), motes: new Drift(24, { vy: -3, vx: 6, sway: 8, colors: ['#ffffff', '#fff8d0'], alpha: 0.7, twinkle: 1 }),
      tint: ['#cfe6ff', 0.06, null], music: [0, 'major'],
    };
  },

  function stadium() {
    const r = rng(19);
    const sky = layer();
    gradient(sky, ['#081226', '#10264a', '#24507a', '#5f8fae'], 0, 180, 18);
    for (let i = 0; i < 60; i++) rect(sky, r() * WORLD_W, r() * 60, 1, 1, '#a9c0e0');
    const far = layer();
    towers(far, 160, 72, 120, 17, ['#1a2c4e', '#274069'], ['#ffd98a', '#a9d4f0'], 191, 0.35);
    const mid = layer();
    const TEAM = ['#1d3a6e', '#2a5a9a', '#69be28', '#8fdc4a', '#dfe6ee', '#8a97a8'];
    rect(mid, 0, 98, WORLD_W, 100, '#0f1c34');
    crowd(mid, r, 0, WORLD_W, 100, 130, TEAM, '#0f1c34', 0.4);
    rect(mid, 0, 131, WORLD_W, 8, '#16294a');
    rect(mid, 0, 131, WORLD_W, 1, '#69be28');
    for (let x = 6; x < WORLD_W; x += 54) { rect(mid, x, 133, 34, 4, '#0a1428'); for (let k = 0; k < 9; k++) rect(mid, x + 2 + k * 3.5, 134, 2, 2, k % 3 ? '#8fdc4a' : '#ffffff'); }
    crowd(mid, r, 0, WORLD_W, 141, 176, TEAM, '#0f1c34', 0.15);
    for (let x = 30; x < WORLD_W; x += 62) for (let y = 100; y < 176; y++) if (y < 131 || y > 139) rect(mid, x + (y - 100) * 0.12, y, 3, 1, '#3a4c6c');
    // sweeping roof arch and its cables
    for (let x = 20; x < 520; x++) {
      const u = (x - 270) / 250;
      const y = 98 - 74 * Math.sqrt(1 - u * u);
      rect(mid, x, y, 1, 4, '#dfe8f2');
      rect(mid, x, y + 4, 1, 2, '#7f94b0');
      if (x % 20 === 0) line(mid, x, y + 6, x, 98, '#3f5880');
      if (x % 40 === 0) line(mid, x, y + 6, x + 20, 98, '#33496e');
    }
    for (let x = 0; x < WORLD_W; x++) rect(mid, x, 95, 1, 4, x % 9 < 2 ? '#8fa4c0' : '#c4d2e2');
    // scoreboard
    rect(mid, 226, 58, 88, 30, '#0a1020');
    rect(mid, 226, 58, 88, 2, '#69be28');
    rect(mid, 226, 86, 88, 2, '#69be28');
    digits(mid, '23', 234, 66, '#ffd45e', 3);
    digits(mid, '15', 286, 66, '#ffffff', 3);
    disc(mid, 270, 76, 4, '#69be28');
    [[264, 70], [269, 68], [274, 70]].forEach(([x, y]) => rect(mid, x, y, 2, 3, '#69be28'));
    const near = layer();
    // sideline wall and turf
    rect(near, 0, 168, WORLD_W, 12, '#14284e');
    rect(near, 0, 168, WORLD_W, 2, '#69be28');
    for (let x = 20; x < WORLD_W; x += 70) rect(near, x, 173, 36, 3, '#3a5a94');
    for (let x = 0; x < WORLD_W; x++) for (let y = 180; y < VIEW_H; y++) {
      const band = Math.floor((x + (y - 180) * 0.4) / 40) % 2;
      const n = bayer(x, y) * 0.4 + (y - 180) / 80;
      rect(near, x, y, 1, 1, (band ? ['#4fae4a', '#419a43', '#34823a'] : ['#45a045', '#388c3d', '#2c7434'])[n < 0.25 ? 0 : n < 0.55 ? 1 : 2]);
    }
    rect(near, 0, 180, WORLD_W, 3, '#f2f6f0');
    for (let x = 40; x < WORLD_W; x += 40) line(near, x, 183, x - 17, VIEW_H, '#e4efe0');
    for (let x = 8; x < WORLD_W; x += 8) if (x % 40) { rect(near, x - 2, 188, 1, 3, '#cfe4cc'); rect(near, x - 13, 214, 1, 3, '#cfe4cc'); }
    ['10', '20', '30', '40', '50', '40', '30'].forEach((s, i) => digits(near, s, 65 + i * 80, 193, '#e4efe0', 2));
    // goalposts
    [[24, 1], [604, -1]].forEach(([x]) => {
      rect(near, x - 1, 146, 4, 38, '#d9a820');
      rect(near, x - 18, 144, 38, 3, '#ffd94a');
      rect(near, x - 18, 88, 2, 57, '#ffd94a');
      rect(near, x + 18, 88, 2, 57, '#ffd94a');
      rect(near, x - 18, 84, 5, 3, '#ff7a3a');
      rect(near, x + 18, 84, 5, 3, '#ff7a3a');
    });
    // water coolers and a bench
    rect(near, 196, 171, 66, 3, '#c4cedb');
    [200, 256].forEach((x) => rect(near, x, 174, 2, 11, '#8a97a8'));
    [[276, '#ff8a2e'], [292, '#ff8a2e']].forEach(([x, c]) => { rect(near, x, 168, 12, 16, c); rect(near, x, 168, 4, 16, '#ffb46a'); rect(near, x - 1, 166, 14, 3, '#f4f4f0'); });
    const flashes = Array.from({ length: 40 }, () => [r() * WORLD_W, 102 + r() * 72, r() * 9]);
    return {
      layers: [[sky, 0], [far, 0.12], [mid, 0.4], 'fx', [near, 1], 'weed'],
      // phone cameras in the crowd
      fx(g, cam, w, t) {
        for (const [x, y, s] of flashes) {
          const k = (t * 0.6 + s) % 3;
          const sx = x - cam * 0.4;
          if (k > 0.12 || sx < 0 || sx > w) continue;
          rect(g, sx - 1, y, 3, 1, '#ffffff');
          rect(g, sx, y - 1, 1, 3, '#ffffff');
        }
      },
      // floodlights
      weed(g, cam, w) {
        for (let i = 0; i < 4; i++) {
          const x = 60 + i * 150 - cam * 0.4;
          g.globalAlpha = 0.06;
          g.fillStyle = '#e8f6ff';
          g.beginPath();
          g.moveTo(x - 12, 92); g.lineTo(x + 12, 92); g.lineTo(x + 74, 225); g.lineTo(x - 74, 225);
          g.fill();
          g.globalAlpha = 0.22;
          glow(g, x, 92, 18, 7, '#e8f6ff');
          g.globalAlpha = 1;
          for (let k = -2; k <= 2; k++) rect(g, x + k * 5 - 1, 90, 3, 3, '#ffffff');
        }
      },
      motes: new Drift(40, { vy: 18, vx: 5, sway: 16, colors: ['#69be28', '#2a5a9a', '#ffffff'], alpha: 0.8, flat: 1 }),
      tint: ['#9fc8f0', 0.08, '#dff0ff'], music: [5, 'minor'],
    };
  },

  function needle() {
    const r = rng(20);
    const sky = layer();
    gradient(sky, ['#3f5fae', '#9a86c4', '#f5a58c', '#ffd79a'], 0, 172, 20);
    const far = layer();
    const dusk = { lit: '#c89ab8', shade: '#9a7eae', snow: '#ffe6e4', snowShade: '#d6b4d0', haze: '#f0b09c' };
    peak(far, 336, 66, 160, 1.75, dusk, 48, r);
    hills(far, ridge(121, WORLD_W, 147, 5, 70), 170, '#8f7ab0', '#c79ab0', '#a48abc');
    // Elliott Bay
    for (let x = 0; x < WORLD_W; x++) for (let y = 154; y < 200; y++) rect(far, x, y, 1, 1, ['#f0b0a0', '#c892ae', '#8f80b4'][Math.min(2, Math.floor((y - 154) / 14 + bayer(x, y) * 0.9))]);
    const mid = layer();
    towers(mid, 196, 30, 84, 20, ['#4a4a80', '#6a659c'], ['#ffd98a', '#ffeab8', '#a9d0f0'], 201, 0.4, [0, 205], [306, WORLD_W]);
    for (let x = 200; x < 312; x += 13) foliage(mid, x, 178, 10, 8, ['#2f4a5a', '#3f6464', '#5a8068', '#8aa870'], r, 9);
    // the Needle
    const X = 256;
    for (let y = 56; y < 190; y++) {
      const half = 4 + (Math.abs(y - 98) / 90) ** 1.5 * (y < 98 ? 15 : 17);
      rect(mid, X - half - 2, y, 4, 1, '#f4ece8');
      rect(mid, X + half - 1, y, 4, 1, '#b8a4bc');
      rect(mid, X - 2, y, 2, 1, '#d6c6d0');
      rect(mid, X, y, 3, 1, '#9a88a8');
      if (y % 14 === 0) rect(mid, X - half, y, half * 2, 1, '#a895b0');
    }
    ell(mid, X, 108, 11, 2, '#f4ece8');
    rect(mid, X - 11, 109, 23, 2, '#a895b0');
    poly(mid, [[X - 34, 48], [X + 35, 48], [X + 20, 58], [X - 19, 58]], '#a08eb0');
    poly(mid, [[X - 34, 48], [X - 4, 48], [X - 6, 58], [X - 19, 58]], '#d9c8d0');
    ell(mid, X, 47, 36, 2, '#fff6ee');
    rect(mid, X - 25, 40, 51, 6, '#5a4a78');
    for (let x = X - 24; x < X + 25; x += 4) rect(mid, x, 41, 3, 4, '#ffdf94');
    ell(mid, X, 39, 29, 2, '#fff6ee');
    poly(mid, [[X - 22, 38], [X + 23, 38], [X + 5, 29], [X - 4, 29]], '#e8a060');
    poly(mid, [[X + 2, 29], [X + 5, 29], [X + 23, 38], [X + 6, 38]], '#c07a58');
    rect(mid, X - 2, 20, 5, 10, '#e9dfe4');
    rect(mid, X, 5, 1, 16, '#e9dfe4');
    const near = layer();
    grass(near, GROUND - 1, ['#7fa858', '#62904e', '#487645', '#335c3c'], r, ['#b0a4a8', '#cbc0c0', '#8f8490']);
    [[36, 112], [590, 118]].forEach(([x, h]) => tree(near, x, GROUND + 1, h, ['#2f4f4a', '#437058', '#6a9a62', '#b9c878'], BARK, r));
    // overlook wall and railing
    rect(near, 0, 176, WORLD_W, 12, '#8f8496');
    rect(near, 0, 176, WORLD_W, 2, '#c4b8c0');
    for (let x = 0; x < WORLD_W; x += 22) rect(near, x, 179, 1, 9, '#6f6680');
    rect(near, 0, 160, WORLD_W, 2, '#3d3a58');
    rect(near, 0, 168, WORLD_W, 1, '#3d3a58');
    for (let x = 4; x < WORLD_W; x += 18) rect(near, x, 160, 1, 17, '#3d3a58');
    // coin binoculars and a bench
    [150, 420].forEach((x) => { rect(near, x, 162, 3, 26, '#4a5a78'); ell(near, x + 1, 157, 9, 5, '#5f7498'); rect(near, x - 8, 154, 5, 3, '#a9c0dc'); disc(near, x + 8, 157, 2, '#1d1830'); });
    rect(near, 300, 176, 46, 3, '#a8683c');
    rect(near, 300, 168, 46, 2, '#c4834f');
    rect(near, 300, 172, 46, 2, '#a8683c');
    [304, 340].forEach((x) => rect(near, x, 168, 2, 21, '#3d3a48'));
    flowers(near, r, 40, ['#ff9ab0', '#ffffff', '#c99aff'], GROUND + 2);
    const boat = new Paint(48, 16);
    rect(boat, 4, 9, 40, 4, '#f7f1ea');
    poly(boat, [[1, 11], [47, 11], [43, 15], [5, 15]], '#2f6a58');
    rect(boat, 9, 5, 30, 4, '#fffaf2');
    for (let x = 11; x < 38; x += 3) rect(boat, x, 6, 2, 2, '#ffcf7a');
    rect(boat, 20, 1, 8, 4, '#f7f1ea');
    rect(boat, 22, 0, 3, 3, '#2f6a58');
    const ferry = boat.toCanvas();
    return {
      layers: [[sky, 0], 'clouds', [far, 0.12], 'fx', [mid, 0.4], 'weed', [near, 1]],
      cl: cloudSet(['#a98ac0', '#f0b0b0', '#ffe0c0'], [18, 60, 34, 78], 4),
      fx(g, cam, w, t) {
        shimmer(g, -cam * 0.12, 158, 184, w, t, '#ffe6c4', 4);
        g.drawImage(ferry, Math.round(((t * 5 + 190) % (w + 60)) - 50), 150);
      },
      weed(g, cam, w, t) {
        if (Math.sin(t * 3) < 0) return;
        const x = X - cam * 0.4;
        g.globalAlpha = 0.35;
        glow(g, x, 5, 4, 4, '#ff5a5a');
        g.globalAlpha = 1;
        rect(g, x, 4, 1, 2, '#ffd0d0');
      },
      fg: foreground('#263c38', r), motes: new Drift(20, { vy: -2, vx: 12, sway: 8, colors: ['#ffe6b8'], alpha: 0.7, twinkle: 1 }),
      tint: ['#ffa080', 0.1, '#ffe0c0'], music: [-2, 'major'],
    };
  },

  function parade() {
    const r = rng(21);
    const sky = layer();
    gradient(sky, ['#101c44', '#2a3f7a', '#6a6fae', '#d99ab0'], 0, 184, 20);
    for (let i = 0; i < 70; i++) rect(sky, r() * WORLD_W, r() * 70, 1, 1, '#c9d2f4');
    const far = layer();
    towers(far, 190, 60, 138, 26, ['#33457e', '#4c62a0'], ['#8fb8e8', '#ffe0a0', '#b9d8f4'], 211, 0.5);
    const mid = layer();
    towers(mid, 200, 56, 96, 46, ['#22305c', '#3a4c80'], ['#ffd98a', '#fff0c0', '#8fd0f0'], 212, 0.5);
    // shop fronts with awnings
    for (let x = -4, i = 0; x < WORLD_W; x += 52, i++) {
      rect(mid, x, 146, 50, 44, ['#5a3a50', '#3f4a6a', '#6a4a42'][i % 3]);
      rect(mid, x + 4, 158, 42, 22, '#ffdf9a');
      rect(mid, x + 24, 158, 2, 22, '#7a4a3c');
      for (let u = 0; u < 46; u++) rect(mid, x + 2 + u, 151, 1, 7 + (u % 8 > 1 && u % 8 < 6 ? 2 : 0), Math.floor(u / 8) % 2 ? '#fff5e6' : ['#d8403a', '#2f8a5a', '#d8403a'][i % 3]);
    }
    const near = layer();
    // sidewalk, kerb and road
    rect(near, 0, 176, WORLD_W, 14, '#b9bccf');
    for (let x = 0; x < WORLD_W; x += 20) rect(near, x, 176, 1, 12, '#9a9eb8');
    rect(near, 0, 187, WORLD_W, 2, '#e4e8f4');
    rect(near, 0, 189, WORLD_W, 2, '#7a7e9a');
    for (let x = 0; x < WORLD_W; x++) for (let y = 191; y < VIEW_H; y++) rect(near, x, y, 1, 1, bayer(x, y) * 0.5 + (y - 191) / 50 < 0.45 ? '#5a5e7c' : '#494c6a');
    for (let x = 10; x < WORLD_W; x += 48) rect(near, x, 215, 26, 2, '#ffd45e');
    for (let i = 0; i < 260; i++) rect(near, r() * WORLD_W, 178 + r() * 45, 2, 1, ['#ffffff', '#ff7a8a', '#8fe8a0', '#ffd45e'][Math.floor(r() * 4)]);
    // street trees wrapped in lights
    const bulbs = [];
    [26, 146, 266, 386, 506, 620].forEach((x) => {
      tree(near, x, 186, 92, ['#1c3a44', '#28524e', '#3a6c5a', '#5a8c6a'], ['#3a2c38', '#5a4450'], r);
      rect(near, x - 7, 184, 15, 5, '#6a4a42');
      for (let i = 0; i < 34; i++) { const a = r() * 6.283; const d = Math.sqrt(r()); bulbs.push([x + Math.cos(a) * d * 28, 123 + Math.sin(a) * d * 24, i % 4]); }
      for (let y = 142; y < 184; y += 4) rect(near, x - 3 + ((y / 4) % 2) * 3, y, 2, 1, '#ffe9a0');
    });
    bulbs.forEach(([x, y, i]) => rect(near, x, y, 1, 1, ['#ffe9a0', '#ff8a8a', '#8fe8ff', '#a5f08a'][i]));
    // garland and stars across the street
    for (let u = 0; u < WORLD_W; u++) {
      const y = 70 + 16 * Math.sin(((u % 120) / 120) * Math.PI);
      rect(near, u, y, 1, 2, u % 3 ? '#2f7a52' : '#4fa86a');
      if (u % 12 === 6) disc(near, u, y + 3, 1, (u / 12) % 2 < 1 ? '#ff5a5a' : '#ffd45e');
      if (u % 120 === 60) poly(near, [[u, y + 4], [u + 3, y + 11], [u + 10, y + 11], [u + 5, y + 16], [u + 7, y + 23], [u, y + 18], [u - 7, y + 23], [u - 5, y + 16], [u - 10, y + 11], [u - 3, y + 11]], '#fff0b8');
    }
    // toy-soldier drummers, two marching frames
    const drummer = [0, 1].map((f) => {
      const p = new Paint(22, 36);
      rect(p, 7, 1, 8, 8, '#23233a');
      rect(p, 7, 7, 8, 1, '#ffd45e');
      rect(p, 10, 0, 2, 3, '#ff5a5a');
      rect(p, 8, 9, 7, 5, '#f0c09a');
      rect(p, 13, 10, 1, 1, '#1d1420');
      rect(p, 6, 14, 10, 10, '#d8403a');
      rect(p, 6, 14, 3, 10, '#f0665a');
      line(p, 7, 14, 14, 23, '#ffffff');
      rect(p, 6, 14, 2, 1, '#ffd45e');
      rect(p, 14, 14, 2, 1, '#ffd45e');
      rect(p, 13, 19, 7, 7, '#3f7fd0');
      rect(p, 13, 19, 7, 1, '#fff5e6');
      rect(p, 13, 25, 7, 1, '#fff5e6');
      line(p, 12, 17, 18, f ? 18 : 14, '#e8c890');
      rect(p, 7, 24, 3, f ? 7 : 9, '#f4f0ea');
      rect(p, 12, 24, 3, f ? 9 : 7, '#f4f0ea');
      rect(p, 7, f ? 31 : 32, 4, 2, '#23233a');
      rect(p, 12, f ? 32 : 31, 4, 2, '#23233a');
      outline(p, '#1d1420');
      return p.toCanvas();
    });
    // giant bone balloon with its handling ropes
    const bp = new Paint(120, 128);
    [[16, 12], [16, 32], [102, 12], [102, 32]].forEach(([x, y]) => { disc(bp, x, y, 11, '#c9a06a'); disc(bp, x - 1, y - 1, 10, '#f3dcb0'); });
    rect(bp, 16, 11, 88, 22, '#f3dcb0');
    rect(bp, 16, 28, 88, 6, '#c9a06a');
    rect(bp, 18, 13, 82, 3, '#fff8e4');
    disc(bp, 13, 8, 3, '#fff8e4');
    rect(bp, 52, 11, 13, 23, '#d8403a');
    rect(bp, 52, 11, 3, 23, '#f0665a');
    [22, 46, 74, 98].forEach((x, i) => line(bp, x, 38, 30 + i * 19, 127, '#cfd4ea'));
    const bone = bp.toCanvas();
    return {
      layers: [[sky, 0], [far, 0.2], [mid, 0.5], 'fx', [near, 1], 'weed'],
      fx(g, cam, w, t) {
        g.drawImage(bone, Math.round(((t * 9 + 250) % 800) - 130 - cam * 0.7), Math.round(46 + Math.sin(t * 0.8) * 4));
      },
      weed(g, cam, w, t) {
        for (let i = 0; i < 10; i++) {
          const x = ((t * 20 + i * 30 + 130) % 780) - 70 - cam;
          if (x < -24 || x > w + 4) continue;
          g.drawImage(drummer[Math.floor(t * 4 + i) % 2], Math.round(x), 154);
        }
        for (let i = 0; i < bulbs.length; i += 3) {
          const [x, y, c] = bulbs[i];
          if (Math.sin(t * 3 + i) > 0.4 && x > cam && x < cam + w) rect(g, x - cam, y, 2, 2, ['#fff6c8', '#ffb0b0', '#d0f6ff', '#d6ffc0'][c]);
        }
      },
      motes: new Drift(90, { vy: 24, vx: -7, sway: 14, colors: ['#ffffff', '#e4ecff'], alpha: 0.9 }),
      tint: ['#7f90e0', 0.09, '#ffe2c0'], music: [4, 'major'],
    };
  },

  function lake() {
    const r = rng(22);
    const sky = layer();
    gradient(sky, ['#5f9fd8', '#a5cdea', '#e4f0f0', '#f4f2e4'], 0, 130, 16);
    const far = layer();
    const SHORE = 143;
    // north face: sheer grey rock, snow in the chutes, green ledges
    ridge(131, WORLD_W, 34, 19, 46).forEach((top, x) => {
      for (let y = top; y < SHORE; y++) {
        const d = (y - top) / (SHORE - top);
        const n = bayer(x, y);
        const face = Math.sin(x * 0.05 + Math.sin(y * 0.045) * 0.9) + 0.7 * Math.sin(x * 0.13 - y * 0.06) + 0.5 * Math.sin(x * 0.31 + y * 0.11) + 0.4 * Math.sin(x * 0.7 - y * 0.23) + (n - 0.5) * 0.4;
        const chute = Math.sin(x * 0.071 + 1 + Math.sin(y * 0.07) * 0.4) + 0.5 * Math.sin(x * 0.19 - y * 0.05) + d * 0.35;
        const ledge = Math.sin(y * 0.33 - x * 0.05 + Math.sin(x * 0.09) * 1.4) > 0.75 && Math.sin(x * 0.083 + y * 0.13) + 0.6 * Math.sin(x * 0.21) > 0.55 - d * 0.5;
        const c = chute > 1.36 + n * 0.12 ? (face > 0 ? '#ffffff' : '#cddcec')
          : d > 0.25 && ledge ? (face > 0 ? '#86a86e' : '#5f8458')
            : face > 0.95 ? '#aab4c3' : face > 0.1 ? '#8b95a7' : face > -0.85 ? '#707c91' : '#586378';
        rect(far, x, y, 1, 1, d < 0.02 ? '#c4ccd8' : c);
      }
    });
    for (let i = 0; i < 110; i++) pine(far, r() * WORLD_W, SHORE, 9 + r() * 13, ['#24543f', '#326a48', '#4a8656'], r);
    // still water: the cliff upside down, cooled toward teal
    const W = far.canvas.width;
    for (let y = SHORE; y < 200; y++) for (let x = 0; x < W; x++) {
      const from = Math.max(0, SHORE - 1 - Math.floor((y - SHORE) * 2));
      const v = far.data[from * W + Math.min(W - 1, Math.max(0, x + Math.round(Math.sin(y * 1.3) * 1.2)))] || 0xffeacda5;
      const k = 0.42 + (y - SHORE) / 190;
      const ch = (s, to) => Math.round(((v >>> s) & 255) * (1 - k) + to * k);
      far.data[y * W + x] = (0xff000000 | (ch(16, 0x8c) << 16) | (ch(8, 0x86) << 8) | ch(0, 0x2c)) >>> 0;
    }
    rect(far, 0, SHORE, WORLD_W, 1, '#8fb8a8');
    const mid = layer();
    [[20, 150], [470, 150]].forEach(([x, w]) => {
      ell(mid, x, 182, w, 11, '#3f6a48');
      ell(mid, x, 180, w - 6, 8, '#5a8a50');
      for (let i = 0; i < 17; i++) pine(mid, x - w * 0.85 + r() * w * 1.7, 176 + r() * 7, 36 + r() * 46, ['#173f34', '#235440', '#3a7450'], r);
    });
    [[214, 176, 11], [232, 179, 7], [300, 177, 9]].forEach(([x, y, w]) => { ell(mid, x, y, w, w * 0.45, '#5d6a72'); ell(mid, x - 1, y - 2, w - 3, w * 0.25, '#a4b0b4'); });
    const near = layer();
    grass(near, GROUND - 2, ['#7ab04e', '#5a9246', '#40743f', '#2c5736'], r);
    // boardwalk
    rect(near, 0, FEET - 6, WORLD_W, 15, '#5a4234');
    for (let x = 0; x < WORLD_W; x += 9) {
      const c = ['#b08e68', '#a07e5a', '#bc9c78'][Math.floor(r() * 3)];
      poly(near, [[x, FEET - 6], [x + 8, FEET - 6], [x + 7, FEET + 6], [x - 1, FEET + 6]], c);
      rect(near, x, FEET - 6, 8, 1, '#dcc09a');
      if (r() < 0.4) rect(near, x + 2, FEET - 2 + r() * 5, 4, 1, '#86664a');
      rect(near, x + 3, FEET - 4, 1, 1, '#5a4234');
    }
    rect(near, 0, FEET + 6, WORLD_W, 3, '#3c2c26');
    // old cedars with ferns at their feet
    [[52, 24], [430, 20], [596, 28]].forEach(([x, w]) => {
      for (let y = 0; y < GROUND + 4; y++) {
        const f = Math.max(0, y - 160) * 0.3;
        const o = Math.sin(y * 0.02 + x) * 2;
        rect(near, x - w / 2 - f + o, y, w + f * 2, 1, '#6a4438');
        rect(near, x - w / 2 - f + o, y, w * 0.3, 1, '#94644c');
        rect(near, x + w * 0.28 + o, y, w * 0.22 + f, 1, '#452c2a');
        for (let k = 0; k < 3; k++) if ((y + k * 17) % 41 < 30) rect(near, x - w * 0.12 + k * w * 0.18 + o, y, 1, 1, '#4f3230');
      }
      for (let k = 0; k < 7; k++) foliage(near, x + (r() - 0.5) * 78, 2 + r() * 20, 20, 9, ['#173f2f', '#25583a', '#3f7d48', '#74aa5a'], r, 12);
    });
    for (let i = 0; i < 24; i++) {
      const x = r() * WORLD_W;
      for (let a = -1.25; a <= 1.25; a += 0.36) {
        const L = 8 + r() * 7;
        for (let s = 0; s < 1; s += 0.1) rect(near, x + Math.sin(a) * L * s * 1.2, GROUND + 5 - Math.cos(a) * L * s + L * 0.4 * s * s, 2, 1, s > 0.6 ? '#9ad468' : '#3d7d42');
      }
    }
    return {
      layers: [[sky, 0], 'clouds', [far, 0.15], 'fx', [mid, 0.45], [near, 1]], cl: cloudSet(SKYC, [6, 26, 14]),
      fx(g, cam, w, t) { shimmer(g, -cam * 0.15, SHORE + 3, 188, w, t, '#e6fff6', 4); },
      fg: foreground('#1a3d28', r), motes: new Drift(26, { vy: -3, vx: 4, sway: 9, colors: ['#ffffff', '#f4ffd0'], alpha: 0.7, twinkle: 1 }),
      tint: ['#b8e0d8', 0.07, '#f0ffe8'], music: [-4, 'major'],
    };
  },

  function halloween() {
    const r = rng(23);
    const sky = layer();
    gradient(sky, ['#120a26', '#34174e', '#7a2f5e', '#f0803a'], 0, 188, 20);
    for (let i = 0; i < 90; i++) rect(sky, r() * WORLD_W, r() * 90, 1, 1, r() < 0.3 ? '#ffffff' : '#a08ad0');
    disc(sky, 132, 54, 33, '#5a2f62');
    disc(sky, 132, 54, 28, '#ffe2a0');
    disc(sky, 130, 52, 24, '#fff2c4');
    [[122, 46, 5], [140, 62, 6], [143, 42, 3], [126, 66, 3]].forEach(([x, y, q]) => disc(sky, x, y, q, '#f0cf8a'));
    const far = layer();
    hills(far, ridge(141, WORLD_W, 146, 13, 48), 195, '#3a1c4a', '#8a3f52', '#5a2c60');
    for (let i = 0; i < 26; i++) bare(far, r() * WORLD_W, 168, 24 + r() * 16, '#2c1440', r, 2);
    const mid = layer();
    hills(mid, ridge(143, WORLD_W, 170, 4, 60).map((v, x) => v - Math.round(20 * Math.exp(-(((x - 268) / 74) ** 2)))), 200, '#1f1030', '#2c1638', '#4a2650');
    // haunted house
    const H = '#120a20';
    rect(mid, 238, 104, 56, 52, H);
    rect(mid, 226, 84, 20, 72, H);
    rect(mid, 290, 112, 24, 44, H);
    poly(mid, [[221, 85], [236, 50], [251, 85]], '#25123a');
    poly(mid, [[240, 105], [266, 76], [298, 105]], '#25123a');
    poly(mid, [[286, 113], [302, 94], [319, 113]], '#25123a');
    line(mid, 221, 85, 236, 50, '#5a3270');
    line(mid, 240, 105, 266, 76, '#5a3270');
    line(mid, 286, 113, 302, 94, '#5a3270');
    rect(mid, 236, 40, 1, 12, H);
    rect(mid, 232, 43, 9, 1, H);
    rect(mid, 278, 72, 6, 20, H);
    const panes = [[231, 92, 9, 13], [231, 118, 9, 13], [246, 114, 10, 13], [276, 114, 10, 13], [296, 122, 11, 11], [262, 89, 8, 9]];
    panes.forEach(([x, y, w, h]) => { rect(mid, x, y, w, h, '#ff9a2e'); rect(mid, x + 1, y + 1, w - 2, h * 0.5, '#ffd45e'); rect(mid, x + w / 2 - 0.5, y, 1, h, H); rect(mid, x, y + h / 2, w, 1, H); });
    rect(mid, 259, 134, 14, 22, '#5a2a1c');
    rect(mid, 261, 136, 10, 20, '#e8702a');
    line(mid, 226, 134, 220, 156, H, 2);
    bare(mid, 180, 172, 74, '#160b24', r, 4);
    bare(mid, 362, 174, 66, '#160b24', r, 4);
    const near = layer();
    grass(near, GROUND - 3, ['#4f4a5e', '#3d3a50', '#2e2a42', '#201c32'], r, ['#5a4656', '#6e586a', '#443446']);
    bare(near, 60, GROUND + 3, 132, '#1a0e22', r, 7);
    bare(near, 574, GROUND + 3, 124, '#1a0e22', r, 7);
    // iron fence
    rect(near, 0, 166, WORLD_W, 1, '#15101f');
    rect(near, 0, 181, WORLD_W, 1, '#15101f');
    for (let x = 3; x < WORLD_W; x += 9) { rect(near, x, 160, 1, 27, '#15101f'); rect(near, x - 1, 162, 3, 1, '#15101f'); }
    // gravestones
    [[128, 15, 24], [206, 18, 19], [350, 16, 26], [444, 19, 20], [508, 14, 23]].forEach(([x, w, h], i) => {
      const y = GROUND + 3 - h;
      if (i % 3 === 2) { rect(near, x - 3, y - 4, 7, h + 4, '#77748e'); rect(near, x - 9, y + 2, 19, 6, '#77748e'); rect(near, x - 3, y - 4, 2, h + 4, '#a4a2ba'); return; }
      rect(near, x - w / 2, y, w, h, '#6d6a86');
      ell(near, x - 0.5, y, w / 2 - 1, 6, '#6d6a86');
      rect(near, x - w / 2, y, 3, h, '#a4a2ba');
      rect(near, x - 4, y + 4, 9, 1, '#3f3c58');
      rect(near, x - 3, y + 8, 7, 1, '#3f3c58');
      ell(near, x, GROUND + 3, w / 2 + 3, 1.5, '#4f7a4a');
    });
    const jacks = [[24, 189, 9], [166, 191, 8], [184, 193, 6], [296, 190, 10], [402, 192, 7], [476, 191, 9], [612, 191, 8]];
    jacks.forEach(([x, y, s]) => pumpkin(near, x, y, s, true));
    const bat = [0, 1].map((f) => {
      const p = new Paint(17, 9);
      const k = f ? 6 : 0;
      poly(p, [[8, 3], [1, k], [3, 5], [6, 5]], '#0c0616');
      poly(p, [[8, 3], [16, k], [14, 5], [11, 5]], '#0c0616');
      ell(p, 8, 4, 2, 2, '#0c0616');
      rect(p, 6, 1, 1, 2, '#0c0616');
      rect(p, 10, 1, 1, 2, '#0c0616');
      return p.toCanvas();
    });
    const cl = cloudSet(['#2a1440', '#4a2458', '#6a3462'], [30, 76, 8, 58], 5);
    return {
      layers: [[sky, 0], 'clouds', [far, 0.2], 'fx', [mid, 0.5], [near, 1], 'weed'], cl,
      fx(g, cam, w, t) {
        for (let i = 0; i < 9; i++) {
          const v = 24 + (i % 4) * 9;
          const x = ((t * v + i * 97) % (w + 60)) - 30;
          g.drawImage(bat[Math.floor(t * 9 + i * 0.7) % 2], Math.round(x), Math.round(36 + (i * 29) % 74 + Math.sin(t * 2.4 + i * 2) * 9));
        }
      },
      weed(g, cam, w, t) {
        jacks.forEach(([x, y, s], i) => {
          const sx = x - cam;
          if (sx < -30 || sx > w + 30) return;
          g.globalAlpha = 0.13 + 0.04 * Math.sin(t * 9 + i * 2) + 0.03 * Math.sin(t * 23 + i);
          glow(g, sx, y, s * 2 + 4, s + 7, '#ff9a2e');
        });
        // ground fog
        for (let i = 0; i < 8; i++) {
          const x = (((i * 90 + t * (5 + (i % 3) * 3) - cam) % 720) + 720) % 720 - 80;
          g.globalAlpha = 0.09;
          glow(g, x, 194 + (i % 3) * 9, 66, 5 + (i % 3) * 2, '#cdbcf0');
        }
        g.globalAlpha = 1;
      },
      fg: foreground('#0e0818', r), motes: new Drift(26, { vy: -8, vx: 5, sway: 12, colors: ['#ffb04a', '#b98aff'], alpha: 0.8, twinkle: 1 }),
      tint: ['#8a5ad0', 0.13, '#ffc890'], music: [-6, 'minor'],
    };
  },
  ...MORE,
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
  s.front?.(g, cam, w, t);
  if (s.fg) g.drawImage(s.fg, -Math.round(cam * 1.35), VIEW_H - 27);
}
