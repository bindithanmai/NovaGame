// Simulation and rendering of one level. No DOM access: main.js owns the UI.
import { SPRITES, ANIM, NOVA_W, NOVA_H, lightNova } from './sprites.js';
import { LEVELS, buildScene, drawScene, drawPuddles, drawFront, VIEW_H, WORLD_W, GROUND, FEET } from './levels.js';
import { ell } from './pixel.js';
import { DOGS } from './dogs.js';

const RUN = 185;
const GRAV = 900;
const JUMP = 318;

// move: how it travels. drop: true if letting it get away breaks the combo.
export const ITEMS = {
  ball: { pts: 10, move: 'toss', bounce: 0.62, r: 5, drop: true, spin: 1 },
  frisbee: { pts: 15, move: 'glide', r: 8, spin: 0 },
  bird: { pts: 20, move: 'fly', v: 78, r: 8 },
  duck: { pts: 15, move: 'fly', v: 62, r: 11 },
  butterfly: { pts: 25, move: 'flutter', r: 7 },
  starfish: { pts: 15, move: 'toss', bounce: 0.2, r: 7, drop: true, spin: 1 },
  pinecone: { pts: 12, move: 'fall', bounce: 0.35, r: 6, drop: true, spin: 1 },
  umbrella: { pts: 20, move: 'sway', r: 13, drop: true },
  egg: { pts: 18, move: 'fall', bounce: 0, r: 5, drop: true, burst: ['#ffd23e', '#ffffff'] },
  newspaper: { pts: 15, move: 'toss', bounce: 0.15, r: 9, drop: true, spin: 1 },
  snowball: { pts: 12, move: 'fall', bounce: 0, r: 6, drop: true, burst: ['#ffffff', '#c5daf4'] },
  coconut: { pts: 15, move: 'fall', bounce: 0.3, r: 7, drop: true, spin: 1 },
  fish: { pts: 20, move: 'fly', v: 92, r: 9 },
  orb: { pts: 25, move: 'float', r: 7, drop: true },
  kite: { pts: 22, move: 'fly', v: 84, r: 9 },
  hat: { pts: 20, move: 'sway', r: 11, drop: true },
  balloon: { pts: 22, move: 'rise', r: 9 },
  gem: { pts: 25, move: 'fall', bounce: 0.35, r: 7, drop: true },
  idli: { pts: 30, move: 'fall', bounce: 0, r: 9, drop: true, burst: ['#fffaf0', '#5fc05a'] },
  pie: { pts: 26, move: 'fall', bounce: 0, r: 8, drop: true, burst: ['#e08a3a', '#ffffff'] },
  pin: { pts: 26, move: 'toss', bounce: 0.25, r: 8, drop: true, spin: 1 },
  berry: { pts: 26, move: 'fall', bounce: 0, r: 7, drop: true, burst: ['#8f6ee8', '#5a3aa8'] },
  football: { pts: 27, move: 'toss', bounce: 0.45, r: 8, drop: true, spin: 1 },
  salmon: { pts: 27, move: 'toss', bounce: 0.2, r: 10, drop: true, spin: 1 },
  candycane: { pts: 28, move: 'fall', bounce: 0.25, r: 8, drop: true, spin: 1 },
  dragonfly: { pts: 30, move: 'fly', v: 74, r: 9 },
  candy: { pts: 30, move: 'fall', bounce: 0.3, r: 8, drop: true },
  bone: { pts: 50, move: 'fall', bounce: 0.4, r: 9, spin: 1 },
  bee: { bad: true, move: 'chase', r: 6 },
  pot: { bad: true, move: 'fall', bounce: 0, r: 7, burst: ['#d9784a', '#5a3b2c'] },
  icicle: { bad: true, move: 'fall', bounce: 0, r: 7, burst: ['#eafaff', '#7fc1ee'] },
  jelly: { bad: true, move: 'float', r: 8 },
  tumbleweed: { bad: true, move: 'roll', r: 8, spin: 1 },
  weight: { bad: true, move: 'fall', bounce: 0, r: 8, burst: ['#7d849c', '#ffffff'] },
  cracker: { bad: true, move: 'chase', r: 7 },
  meteor: { bad: true, move: 'meteor', bounce: 0, r: 7, burst: ['#ffe36b', '#94686a'] },
  turkey: { bad: true, move: 'roll', r: 11 },
  cannonball: { bad: true, move: 'meteor', bounce: 0, r: 7, burst: ['#c9d2ee', '#5d6484'] },
  boulder: { bad: true, move: 'roll', r: 8, spin: 1, burst: ['#a4acbc', '#6d7486'] },
  flag: { bad: true, move: 'sway', r: 7, burst: ['#ffe03a', '#ffffff'] },
  gull: { bad: true, move: 'chase', r: 9 },
  drum: { bad: true, move: 'roll', r: 9, spin: 1, burst: ['#d8403a', '#ffd45e'] },
  mosquito: { bad: true, move: 'chase', r: 7 },
  ghost: { bad: true, move: 'chase', r: 8, burst: ['#e8e4ff', '#b98aff'] },
};

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Game {
  constructor(g, sheets, on = () => {}) {
    this.g = g;
    this.sheets = sheets;
    this.scenes = new Map(); // recently used levels, so retries start at once
    this.dog = DOGS.nova;
    this.dogId = 'nova';
    this.on = on; // (event, detail) => void
    this.calm = false;
    this.t = 0;
    this.w = 400;
    this.input = { left: false, right: false, jump: false, dash: false, hold: false };
    this.score = 0;
    this.lives = 3;
  }

  setDog(id) {
    this.dogId = DOGS[id] ? id : 'nova';
    this.dog = DOGS[this.dogId];
    if (this.scene) this.sprite = this.lit(this.scene);
  }

  lit(scene) {
    scene.dogs ??= {};
    return (scene.dogs[this.dogId] ??= lightNova(this.sheets[this.dogId], ...scene.tint));
  }

  // Paint a level's scenery, or fetch it if it was painted recently. Calling
  // this early (while a results card is up) makes the next level start at once.
  prepare(i) {
    const scene = this.scenes.get(i) || buildScene(i);
    this.scenes.delete(i);
    this.scenes.set(i, scene);
    if (this.scenes.size > 3) this.scenes.delete(this.scenes.keys().next().value);
    this.lit(scene);
    return scene;
  }

  load(i, attract = false) {
    this.level = i;
    this.cfg = LEVELS[i];
    this.scene = this.prepare(i);
    this.setDog(this.dogId);
    this.p = { x: WORLD_W / 2, y: FEET, vx: 0, vy: 0, face: 1, jumps: 0, dash: 0, cool: 0, stun: 0, safe: 0, buffer: 0, coyote: 0, anim: attract ? 'sleep' : 'idle', at: 0 };
    this.cam = clamp(this.p.x - this.w / 2, 0, WORLD_W - this.w);
    this.items = [];
    this.bits = [];
    this.pops = [];
    this.ghosts = [];
    this.bolt = null;
    this.caught = 0;
    this.combo = 0;
    this.best = 0;
    this.zoom = 0; // meter 0..1
    this.zooming = 0; // seconds left
    this.time = this.cfg.time;
    this.next = 0.25;
    this.hazardIn = 3.5;
    this.shake = 0;
    this.stop = 0;
    this.flash = 0;
    this.held = null;
    this.done = false;
    this.attract = attract;
    this.boneAt = attract ? 1e9 : rand(0.35, 0.65) * this.cfg.time;
  }

  // ── Spawning ─────────────────────────────────────────────────────────────

  spawn(type, x) {
    const d = ITEMS[type];
    const c = this.cfg;
    const L = this.cam;
    const R = this.cam + this.w;
    const side = Math.random() < 0.5 ? 1 : -1; // direction of travel
    const edge = side > 0 ? L - 14 : R + 14;
    const o = { type, d, x: x ?? rand(L + 36, R - 36), y: -14, vx: 0, vy: 0, g: 0, a: 0, age: 0, seed: rand(0, 6.28), hits: 0, face: side };
    const gs = c.g ? 0.6 : 1;
    if (d.move === 'toss') {
      const tx = rand(L + this.w * 0.22, L + this.w * 0.78);
      const T = rand(1.15, 1.5) / Math.sqrt(c.speed) / Math.sqrt(gs);
      o.x = edge;
      o.y = rand(80, 125);
      o.g = 250 * gs;
      o.vx = (tx - o.x) / T;
      o.vy = (FEET - 5 - o.y) / T - (o.g * T) / 2;
    } else if (d.move === 'fall') {
      o.vy = 40 * c.speed;
      o.g = (type === 'bone' ? 90 : 135) * c.speed * gs;
    } else if (d.move === 'fly' || d.move === 'glide') {
      o.x = edge;
      o.y = d.move === 'fly' ? rand(108, 164) : rand(92, 125);
      o.base = o.y;
      o.vx = side * (d.v || 128) * (0.85 + c.speed * 0.2);
    } else if (d.move === 'flutter') {
      o.x = edge;
      o.base = rand(125, 165);
      o.y = o.base;
      o.vx = side * 42;
    } else if (d.move === 'sway' || d.move === 'float') {
      o.vy = (d.move === 'sway' ? 40 : 46) * c.speed * (d.bad ? 0.8 : 1);
    } else if (d.move === 'chase') {
      o.x = edge;
      o.y = rand(150, 180);
      o.vx = side * 74;
    } else if (d.move === 'rise') {
      o.y = FEET - 6;
      o.vy = -40 * Math.sqrt(c.speed);
    } else if (d.move === 'roll') {
      o.x = edge;
      o.y = FEET - d.r;
      o.vx = side * 112;
      o.g = 420;
    } else if (d.move === 'meteor') {
      o.vx = side * 75;
      o.vy = 105;
      o.x -= side * 70;
    }
    this.items.push(o);
    return o;
  }

  pick() {
    const m = Object.entries(this.cfg.mix);
    let n = Math.random() * m.reduce((s, [, w]) => s + w, 0);
    for (const [k, w] of m) if ((n -= w) <= 0) return k;
    return m[0][0];
  }

  // ── Feedback ─────────────────────────────────────────────────────────────

  burst(x, y, cols, n = 10, v = 80) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.28);
      const s = rand(0.3, 1) * v;
      this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: rand(0.25, 0.6), c: cols[i % cols.length], s: Math.random() < 0.4 ? 2 : 1 });
    }
  }

  dust(n = 5) {
    const c = ['#cbb48a', '#f0d79e', '#a08a68', '#9fb4cc', '#d9b27c', '#77728f', '#ffffff', '#93845a', '#f4e6b8', '#dcd8e8', '#f7c4d4', '#f2bd74', '#c98a6a', '#8a6a70', '#e0b0a0', '#c49560', '#f0cb94', '#c4a67e', '#8fdc8a', '#cbc0c0', '#ffffff', '#dcc09a', '#6e586a'][this.level];
    for (let i = 0; i < n; i++) this.bits.push({ x: this.p.x + rand(-12, 12), y: FEET - 1, vx: -this.p.vx * 0.12 + rand(-22, 22), vy: rand(-38, -8), life: rand(0.18, 0.4), c, s: 1 + (i & 1) });
  }

  pop(text, x, y, color, big) {
    this.pops.push({ text, x, y, color, big, t: 0 });
  }

  catch(o) {
    const air = this.p.y < FEET - 14;
    this.combo++;
    this.best = Math.max(this.best, this.combo);
    this.caught++;
    const mult = Math.min(5, 1 + Math.floor(this.combo / 4)) * (this.zooming > 0 ? 2 : 1);
    const pts = Math.round(o.d.pts * mult * (air ? this.dog.air : 1));
    this.score += pts;
    if (this.zooming <= 0) this.zoom = Math.min(1, this.zoom + 0.09 + (air ? 0.03 : 0));
    this.pop(`+${pts}`, o.x, o.y - 8, air ? '#8ff0ff' : '#fff3b0', mult > 2);
    if (this.combo > 1 && this.combo % 4 === 0 && mult <= 5) this.pop(`${this.combo} combo!`, this.p.x, this.p.y - 58, '#ffcf3f', true);
    this.burst(o.x, o.y, ['#ffffff', '#ffe36b', '#ffb13d'], o.type === 'bone' ? 26 : 9, o.type === 'bone' ? 140 : 90);
    if (o.type === 'bone') {
      this.time += 4;
      this.zoom = 1;
      this.pop('+4 sec', o.x, o.y - 24, '#ffcf3f', true);
    }
    this.held = { type: o.type, t: 0.28 };
    this.stop = 0.03;
    this.on('catch', { combo: this.combo });
    if (this.zoom >= 1) {
      this.zoom = 0;
      this.zooming = this.dog.zoom;
      this.pop('ZOOMIES!', this.p.x, this.p.y - 66, '#ff7ad1', true);
      this.on('zoom');
    }
    if (this.caught >= this.cfg.quota) this.finish(true);
  }

  hurt(x) {
    if (this.p.safe > 0 || this.zooming > 0) return;
    this.p.stun = 0.55;
    this.p.safe = 1.7;
    this.p.vx = x < this.p.x ? 130 : -130;
    this.p.vy = -150;
    this.time = Math.max(1, this.time - 3);
    this.drop();
    this.pop('-3 sec', this.p.x, this.p.y - 48, '#ff8a7a', true);
    this.shake = 5;
    this.on('hurt');
  }

  drop() {
    if (this.combo >= 4) this.pop('combo lost', this.p.x, this.p.y - 58, '#c9c9d6');
    this.combo = 0;
  }

  finish(won) {
    if (this.done) return;
    this.done = true;
    this.p.stun = 0;
    const bonus = won ? Math.ceil(this.time) * 10 : 0;
    this.score += bonus;
    // Stars: one for passing, one for pace, one for keeping a combo alive.
    const fast = this.time >= this.cfg.time * 0.25;
    const tidy = this.best >= Math.ceil(this.cfg.quota * 0.45);
    if (won) this.items.filter((o) => !o.d.bad).forEach((o) => this.burst(o.x, o.y, ['#ffffff', '#ffe36b'], 8));
    this.items = [];
    this.bolt = null;
    this.on(won ? 'win' : 'fail', { bonus, fast, tidy, stars: 1 + fast + tidy, best: this.best });
  }

  // ── Update ───────────────────────────────────────────────────────────────

  step(dt) {
    this.t += dt;
    this.scene.rain?.step(dt, this.t);
    this.scene.motes?.step(dt, this.t);
    this.shake = Math.max(0, this.shake - dt * 16);
    this.flash = Math.max(0, this.flash - dt * 2.6);
    for (const q of this.pops) q.t += dt;
    this.pops = this.pops.filter((q) => q.t < 0.95);
    if (this.stop > 0) { this.stop -= dt; return; }
    for (const b of this.bits) { b.vy += 260 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
    this.bits = this.bits.filter((b) => b.life > 0);
    this.p.at += dt;
    if (this.attract) return;
    this.movePlayer(dt);
    if (this.done) return;

    const before = Math.ceil(this.time);
    this.time -= dt;
    if (this.time <= 5 && Math.ceil(this.time) < before) this.on('tick');
    if (this.time <= 0) { this.time = 0; this.finish(false); return; }

    this.zooming = Math.max(0, this.zooming - dt);
    this.next -= dt;
    const good = this.items.filter((o) => !o.d.bad).length;
    if ((this.next <= 0 && good < this.cfg.max + (this.zooming > 0 ? 2 : 0)) || (good === 0 && this.next < this.cfg.every - 0.3)) {
      this.spawn(this.pick());
      this.next = this.cfg.every * (this.zooming > 0 ? 0.55 : 1) * rand(0.8, 1.2);
    }
    if (this.cfg.time - this.time > this.boneAt) { this.boneAt = 1e9; this.spawn('bone'); }
    if (this.cfg.hazard && (this.hazardIn -= dt) <= 0) {
      this.hazardIn = rand(2.3, 4.2) / Math.sqrt(this.cfg.speed);
      if (this.cfg.hazard === 'bolt') this.bolt = { x: clamp(this.p.x + rand(-50, 50), 20, WORLD_W - 20), t: 1.05, hit: false };
      else this.spawn(this.cfg.hazard, clamp(this.p.x + rand(-70, 70), this.cam + 20, this.cam + this.w - 20));
    }
    if (this.bolt) this.moveBolt(dt);
    this.moveItems(dt);
  }

  movePlayer(dt) {
    const p = this.p;
    const i = this.input;
    const boost = this.zooming > 0 ? 1.35 : 1;
    const low = this.cfg.g || 1;
    const ground = p.y >= FEET;
    const grip = ground ? this.cfg.grip || 1 : 0.7;
    p.stun = Math.max(0, p.stun - dt);
    p.safe = Math.max(0, p.safe - dt);
    p.cool = Math.max(0, p.cool - dt);
    p.dash = Math.max(0, p.dash - dt);
    p.buffer = i.jump ? 0.12 : Math.max(0, p.buffer - dt);
    p.coyote = ground ? 0.08 : Math.max(0, p.coyote - dt);
    if (ground) p.jumps = 0;

    const dir = p.stun > 0 || this.done ? 0 : (i.right ? 1 : 0) - (i.left ? 1 : 0);
    if (dir) p.face = dir;
    if (p.dash <= 0 && p.stun <= 0) {
      const goal = dir * RUN * this.dog.run * boost;
      const turning = dir && Math.sign(p.vx) === -dir;
      const acc = (dir ? (turning ? 2400 : 1500) : 1500) * grip * dt;
      if (turning && ground && Math.abs(p.vx) > 90 && Math.random() < 0.4) this.dust(1);
      p.vx += clamp(goal - p.vx, -acc, acc);
    }
    if (i.dash && p.cool <= 0 && p.stun <= 0 && !this.done) {
      p.dash = this.dog.dash;
      p.cool = 0.6;
      p.vx = p.face * 400;
      p.vy = Math.min(p.vy, 0) * 0.3;
      this.dust(7);
      this.on('dash');
    }
    if (p.buffer > 0 && p.stun <= 0 && !this.done && (p.coyote > 0 || p.jumps < this.dog.jumps)) {
      p.jumps = p.coyote > 0 ? 1 : Math.max(2, p.jumps + 1);
      p.vy = -JUMP * this.dog.jump * (p.jumps === 1 ? 1 : 0.86) * (low < 1 ? 0.84 : 1);
      p.buffer = 0;
      p.coyote = 0;
      p.y = Math.min(p.y, FEET - 0.1);
      this.dust(6);
      this.on('jump');
    }
    i.jump = false;
    i.dash = false;

    if (p.y < FEET || p.vy < 0) {
      // Letting go early makes a short hop.
      const cut = p.vy < 0 && !i.hold && p.stun <= 0 ? 1.9 : 1;
      if (p.dash <= 0) p.vy += GRAV * low * cut * dt;
      p.y += p.vy * dt;
      if (p.y >= FEET) {
        p.y = FEET;
        p.vy = 0;
        this.dust(6);
      }
    }
    p.x = clamp(p.x + p.vx * dt, 22, WORLD_W - 22);

    const anim = p.y < FEET ? 'air' : Math.abs(p.vx) > 24 ? 'run' : this.done ? 'beg' : 'idle';
    if (anim !== p.anim) { p.anim = anim; p.at = 0; }
    if (this.held && (this.held.t -= dt) <= 0) this.held = null;

    if (this.zooming > 0 || p.dash > 0) {
      this.ghostIn = (this.ghostIn || 0) - dt;
      if (this.ghostIn <= 0) { this.ghosts.push({ x: p.x, y: p.y, face: p.face, f: this.frame(), t: 0.25 }); this.ghostIn = 0.035; }
    }
    for (const q of this.ghosts) q.t -= dt;
    this.ghosts = this.ghosts.filter((q) => q.t > 0);

    const goal = clamp(p.x + p.vx * 0.22 - this.w / 2, 0, WORLD_W - this.w);
    this.cam += (goal - this.cam) * Math.min(1, dt * 5);
  }

  moveBolt(dt) {
    const b = this.bolt;
    b.t -= dt;
    if (!b.hit && b.t <= 0.18) {
      b.hit = true;
      b.pts = [];
      let x = b.x + rand(-26, 26);
      for (let y = 0; y < FEET; y += 9) { b.pts.push([x, y]); x += (b.x - x) * 0.28 + rand(-9, 9); }
      b.pts.push([b.x, FEET]);
      this.flash = 1;
      this.shake = 6;
      this.burst(b.x, FEET - 3, ['#ffffff', '#cfe8ff', '#ffe36b'], 22, 150);
      this.on('thunder');
      if (Math.abs(this.p.x - b.x) < 24) this.hurt(b.x);
    }
    if (b.t <= 0) this.bolt = null;
  }

  moveItems(dt) {
    const p = this.p;
    const mouth = { x: p.x + p.face * 14, y: p.y - 20 };
    const wind = this.cfg.wind ? this.cfg.wind * (0.6 + 0.6 * Math.sin(this.t * 0.8)) : 0;
    this.items = this.items.filter((o) => {
      const d = o.d;
      o.age += dt;
      if (o.hits < 3 && d.move !== 'fly' && d.move !== 'chase') o.vx += wind * dt;
      if (d.move === 'fly') {
        const y = o.base + Math.sin(o.age * 2.6 + o.seed) * 9;
        o.vy = (y - o.y) * 6;
      } else if (d.move === 'glide') {
        o.vy = 16 + 15 * Math.sin(o.age * 2.2);
        o.a = Math.sin(o.age * 5) * 0.12;
      } else if (d.move === 'flutter') {
        o.y = o.base + Math.sin(o.age * 3.1 + o.seed) * 14 + Math.sin(o.age * 7.7) * 4;
        o.x += Math.cos(o.age * 4.3) * 34 * dt;
      } else if (d.move === 'sway' || d.move === 'float') {
        o.x += Math.cos(o.age * 2 + o.seed) * (d.move === 'sway' ? 42 : 24) * dt;
        o.a = d.move === 'sway' ? Math.cos(o.age * 2 + o.seed) * 0.28 : 0;
      } else if (d.move === 'rise') {
        o.x += Math.cos(o.age * 2.2 + o.seed) * 22 * dt;
      } else if (d.move === 'chase') {
        o.y += Math.sin(o.age * 7) * 32 * dt + clamp(p.y - 18 - o.y, -1, 1) * 9 * dt;
      } else o.vy += o.g * dt;
      if (d.spin) o.a += (o.vx * 0.05 + (d.move === 'fall' ? 2 : 0)) * dt * (o.hits > 3 ? 0.6 : 1);

      // During zoomies everything good is pulled toward Nova.
      if (this.zooming > 0 && !d.bad) {
        const dx = mouth.x - o.x;
        const dy = mouth.y - o.y;
        const q = Math.hypot(dx, dy);
        if (q < 105) { o.x += (dx / q) * 190 * dt; o.y += (dy / q) * 190 * dt; if (o.base) o.base = o.y; }
      }
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      // Tumbleweeds hop along the ground until they leave the screen.
      if (d.move === 'roll' && o.y > FEET - d.r) { o.y = FEET - d.r; o.vy = -rand(40, 95); }

      const hx = d.bad ? 15 : 25;
      const top = d.bad ? 26 : 38;
      if (Math.abs(o.x - p.x) < hx + d.r * 0.7 && o.y > p.y - top - d.r * 0.6 && o.y < p.y + 6 + d.r) {
        if (!d.bad) { if (p.stun <= 0) { this.catch(o); return false; } }
        else if (this.zooming > 0) { this.burst(o.x, o.y, ['#ff7ad1', '#ffffff'], 12); return false; }
        else if (this.dog.bite && p.dash > 0) {
          this.score += 30;
          this.pop('Chomp! +30', o.x, o.y - 10, '#ffcf3f', true);
          this.burst(o.x, o.y, d.burst || ['#ffffff', '#ffcf3f'], 14, 120);
          this.on('chomp');
          return false;
        } else if (p.safe <= 0) { this.hurt(o.x); if (d.burst) this.burst(o.x, o.y, d.burst); return false; }
      }

      if (o.y > FEET - d.r * 0.6 && o.vy > 0 && d.bounce !== undefined) {
        o.y = FEET - d.r * 0.6;
        if (d.bounce > 0 && o.hits < 4) {
          o.hits++;
          o.vy *= -d.bounce;
          o.vx *= 0.75;
          if (o.hits === 1) this.burst(o.x, FEET, ['#ffffff'], 3, 30);
          if (o.vy > -22) o.hits = 4;
        } else {
          this.burst(o.x, o.y, d.burst || ['#c9c9d6', '#ffffff'], d.burst ? 12 : 5, d.burst ? 90 : 40);
          if (d.drop) this.lose(o);
          return false;
        }
      } else if (o.y > FEET && d.bounce === undefined) {
        if (d.drop) this.lose(o);
        this.burst(o.x, FEET, ['#ffffff', '#c9c9d6'], 6, 50);
        return false;
      }
      if (o.y < -45 || o.x < this.cam - 90 || o.x > this.cam + this.w + 90 || o.age > 14) {
        if (d.drop) this.lose(o);
        return false;
      }
      return true;
    });
  }

  lose() {
    this.on('miss');
    this.drop();
  }

  // ── Drawing ──────────────────────────────────────────────────────────────

  frame() {
    const p = this.p;
    if (p.anim === 'air') return [p.vy < -60 ? 1 : p.vy < 90 ? 2 : 3, 3];
    const a = ANIM[p.anim] || ANIM.idle;
    const fps = p.anim === 'run' ? a.fps * clamp(Math.abs(p.vx) / RUN, 0.5, 1.5) : a.fps;
    return [Math.floor(p.at * fps) % a.n, a.row];
  }

  drawNova(x, y, face, [col, row], alpha = 1) {
    const g = this.g;
    g.save();
    g.globalAlpha = alpha;
    g.translate(Math.round(x), Math.round(y));
    if (face > 0) g.scale(-1, 1); // the sheet faces left
    g.drawImage(this.sprite, col * NOVA_W, row * NOVA_H, NOVA_W, NOVA_H, -NOVA_W / 2, -NOVA_H + 1, NOVA_W, NOVA_H);
    g.restore();
  }

  drawItem(o, cam) {
    const g = this.g;
    const fr = SPRITES[o.type];
    const rate = o.type === 'bird' || o.type === 'bee' || o.type === 'mosquito' || o.type === 'dragonfly' ? 13 : o.type === 'butterfly' ? 11 : 8;
    const s = fr[Math.floor((o.age || 0) * rate) % fr.length];
    g.save();
    g.translate(Math.round(o.x - cam), Math.round(o.y));
    if (o.a) g.rotate(Math.round(o.a / 0.262) * 0.262);
    if (o.face < 0 && !o.d.spin) g.scale(-1, 1);
    g.drawImage(s, -Math.floor(s.width / 2), -Math.floor(s.height / 2));
    g.restore();
  }

  draw() {
    const g = this.g;
    const { p, t, scene, w } = this;
    let cam = Math.round(this.cam);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    if (this.shake > 0 && !this.calm) g.translate(Math.round(rand(-1, 1) * this.shake * 0.5), Math.round(rand(-1, 1) * this.shake * 0.5));
    drawScene(g, scene, cam, w, t);

    if (this.flash > 0) {
      g.globalAlpha = this.flash * (this.calm ? 0.12 : 0.42);
      g.fillStyle = '#cfe2ff';
      g.fillRect(-8, -8, w + 16, GROUND + 8);
      g.globalAlpha = 1;
    }
    // Shadows double as landing markers, so falling things are readable.
    for (const o of this.items) {
      const k = clamp((o.y + 40) / (FEET + 40), 0.15, 1);
      g.globalAlpha = 0.34 * k;
      ell(g, o.x - cam, FEET + 1, Math.max(2, o.d.r * k), 1, o.d.bad ? '#8a1020' : '#101020');
    }
    g.globalAlpha = 0.36;
    ell(g, p.x - cam, FEET + 1, clamp(20 - (FEET - p.y) * 0.1, 7, 20), 2, '#101020');
    g.globalAlpha = 1;

    if (this.bolt && !this.bolt.hit) {
      const k = 1 - this.bolt.t / 1.05;
      const x = this.bolt.x - cam;
      g.globalAlpha = 0.25 + 0.5 * k;
      ell(g, x, FEET + 1, 24, 4, '#ffe98a');
      g.globalAlpha = 0.09 + 0.12 * k;
      g.fillStyle = '#fff6c4';
      g.fillRect(Math.round(x - 11), 0, 22, FEET);
      g.globalAlpha = 1;
    }
    for (const q of this.ghosts) this.drawNova(q.x - cam, q.y, q.face, q.f, q.t * 1.4);
    if (!(p.safe > 0 && Math.floor(t * 14) % 2)) this.drawNova(p.x - cam, p.y, p.face, this.frame());
    if (this.held) {
      const s = SPRITES[this.held.type][0];
      g.drawImage(s, Math.round(p.x - cam + p.face * 22 - s.width / 2), Math.round(p.y - 25 - s.height / 2));
    }
    drawPuddles(g, scene, cam, w, t);
    for (const o of this.items) this.drawItem(o, cam);
    if (this.bolt?.hit) {
      this.bolt.pts.forEach(([x, y], i, a) => {
        if (!i) return;
        const [x0, y0] = a[i - 1];
        for (let k = 0; k <= 9; k++) {
          const bx = Math.round(x0 + ((x - x0) * k) / 9 - cam);
          const by = Math.round(y0 + ((y - y0) * k) / 9);
          g.fillStyle = '#9fc8ff';
          g.fillRect(bx - 2, by, 5, 1);
          g.fillStyle = '#ffffff';
          g.fillRect(bx - 1, by, 2, 1);
        }
      });
    }
    for (const b of this.bits) {
      g.fillStyle = b.c;
      g.fillRect(Math.round(b.x - cam), Math.round(b.y), b.s, b.s);
    }
    drawFront(g, scene, cam, w, t);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
}

export { VIEW_H, WORLD_W, FEET, LEVELS };
