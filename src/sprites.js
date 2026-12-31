// Catchable and hazard sprites, sized against Nova (about 48 x 30 px).
// Every sprite faces right and is an array of animation frames.
import { canvas, Paint, rect, ell, disc, line, poly, outline } from './pixel.js';

const INK = '#1d1420';

function make(w, h, draw, frames = 1) {
  return Array.from({ length: frames }, (_, f) => {
    const g = new Paint(w, h);
    draw(g, f);
    outline(g, INK);
    return g.toCanvas();
  });
}

// Wing positions: up, level, down, level
const FLAP = [-1, -0.25, 0.8, -0.25];

function wing(g, x, y, len, f, dark, light) {
  const k = FLAP[f];
  poly(g, [[x + 3, y], [x - 3, y + 1], [x - 6, y + k * len], [x - 2, y + k * len * 0.85]], dark);
  line(g, x + 2, y, x - 4, y + k * len * 0.9, light);
}

export const SPRITES = {
  ball: make(11, 11, (g) => {
    disc(g, 5, 5, 4, '#9dbb24');
    disc(g, 4, 4, 3, '#cfe83e');
    rect(g, 3, 2, 2, 1, '#f6ffab');
    [[2, 7], [3, 6], [4, 6], [5, 5], [6, 4], [6, 3], [7, 2]].forEach(([x, y]) => rect(g, x, y, 1, 1, '#ffffff'));
  }),
  frisbee: make(19, 8, (g) => {
    ell(g, 9, 4, 8, 2, '#b3261f');
    ell(g, 9, 3, 8, 1.6, '#f0503c');
    ell(g, 9, 3, 4, 0.8, '#ff9079');
  }),
  bird: make(22, 19, (g, f) => {
    poly(g, [[1, 8], [7, 8], [7, 11], [2, 11]], '#27538f');
    ell(g, 10, 10, 5, 3, '#3f7fd0');
    ell(g, 11, 12, 4, 1, '#f3a65a');
    disc(g, 15, 8, 2.6, '#4f93e6');
    rect(g, 18, 8, 2, 1, '#ffc23d');
    rect(g, 16, 7, 1, 1, INK);
    wing(g, 11, 8, 8, f, '#27538f', '#8fc0ff');
  }, 4),
  duck: make(30, 25, (g, f) => {
    poly(g, [[1, 11], [8, 11], [8, 15], [3, 15]], '#4a382f');
    ell(g, 12, 13, 8, 4, '#9b7a5d');
    ell(g, 13, 15, 6, 2, '#d6c4a8');
    poly(g, [[17, 11], [22, 7], [23, 11], [19, 14]], '#7a3f2a');
    rect(g, 19, 9, 4, 1, '#ffffff');
    disc(g, 22, 7, 3, '#1f7a4d');
    rect(g, 21, 5, 2, 1, '#53c285');
    rect(g, 25, 7, 3, 2, '#f7b52c');
    rect(g, 23, 6, 1, 1, '#ffffff');
    wing(g, 13, 11, 10, f, '#6b5241', '#c9ad8c');
  }, 4),
  butterfly: make(15, 13, (g, f) => {
    const w = [6, 4, 2, 4][f];
    ell(g, 7 - w / 2, 4, w / 2, 3, '#ff7a2f');
    ell(g, 7 + w / 2, 4, w / 2, 3, '#ff9d45');
    ell(g, 7 - w / 2, 9, w / 2.4, 2, '#e5533d');
    ell(g, 7 + w / 2, 9, w / 2.4, 2, '#f4703f');
    if (w > 3) {
      rect(g, 7 - w + 1, 3, 1, 1, '#fff1c9');
      rect(g, 7 + w - 1, 3, 1, 1, '#fff1c9');
    }
    rect(g, 7, 2, 1, 9, INK);
  }, 4),
  starfish: make(15, 15, (g) => {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const q = i % 2 ? 2.8 : 6.4;
      return [7 + Math.cos(a) * q, 7.5 + Math.sin(a) * q];
    });
    poly(g, pts, '#f2683c');
    [[7, 3], [7, 5], [4, 6], [10, 6], [5, 10], [9, 10], [7, 7]].forEach(([x, y]) => rect(g, x, y, 1, 1, '#ffd0a1'));
  }),
  pinecone: make(12, 14, (g) => {
    ell(g, 5, 7, 4, 5, '#6b4128');
    for (let y = 3; y < 12; y += 2) for (let x = 2 + (y % 4 === 1 ? 1 : 0); x < 9; x += 3) rect(g, x, y, 2, 1, '#b57a48');
    rect(g, 5, 1, 1, 2, '#3e2818');
  }),
  umbrella: make(29, 27, (g) => {
    for (let y = 0; y < 10; y++) {
      const w = Math.sqrt(1 - ((10 - y) / 11) ** 2) * 13;
      rect(g, 14 - w, 2 + y, w * 2, 1, '#c02f45');
      rect(g, 14 - w * 0.6, 2 + y, w * 0.55, 1, '#f0607a');
      rect(g, 14 + w * 0.15, 2 + y, w * 0.4, 1, '#e2455e');
    }
    [3, 9, 15, 21].forEach((x) => g.clearRect(x + 1, 11, 4, 1));
    rect(g, 14, 12, 1, 11, '#d9dce6');
    rect(g, 14, 23, 4, 1, '#8b5a3a');
    rect(g, 18, 21, 1, 2, '#8b5a3a');
  }),
  egg: make(10, 12, (g) => {
    ell(g, 4, 6, 3, 4, '#e6cfae');
    ell(g, 4, 5, 2.4, 3, '#fff3dc');
    rect(g, 3, 3, 1, 2, '#ffffff');
  }),
  newspaper: make(19, 11, (g) => {
    rect(g, 2, 3, 15, 5, '#e9e4d4');
    rect(g, 2, 7, 15, 1, '#b5ae9a');
    [4, 9, 12].forEach((x) => rect(g, x, 4, 2, 1, '#6d6a66'));
    [3, 7, 13].forEach((x) => rect(g, x, 6, 3, 1, '#98938a'));
    rect(g, 7, 2, 2, 7, '#d8453b');
    ell(g, 16, 5, 1, 2.4, '#c7c0ac');
  }),
  snowball: make(12, 12, (g) => {
    disc(g, 5, 5, 4, '#a9c6ea');
    disc(g, 4, 4, 3.4, '#f4faff');
    rect(g, 6, 7, 2, 1, '#8fb0dc');
    rect(g, 7, 4, 1, 1, '#c5daf4');
  }),
  coconut: make(14, 14, (g) => {
    disc(g, 6, 6, 5, '#59351f');
    disc(g, 5, 5, 3.6, '#83532f');
    rect(g, 3, 3, 2, 1, '#b98150');
    [[7, 4], [9, 5], [8, 7]].forEach(([x, y]) => rect(g, x, y, 1, 1, '#24140c'));
  }),
  fish: make(20, 14, (g, f) => {
    const s = [0, 1, 0, -1][f];
    poly(g, [[1, 2 + s], [6, 6], [1, 11 + s]], '#f5822a');
    ell(g, 10, 6, 6, 3.6, '#ff9a35');
    ell(g, 10, 5, 5, 2, '#ffbd63');
    rect(g, 8, 3, 2, 8, '#ffffff');
    rect(g, 13, 4, 1, 6, '#ffffff');
    rect(g, 15, 5, 1, 1, INK);
  }, 4),
  orb: make(15, 15, (g, f) => {
    disc(g, 7, 7, 5, '#5b46d9');
    disc(g, 6, 6, 4, '#7fa4ff');
    disc(g, 5, 5, 2 + (f % 2), '#d9fbff');
    rect(g, 9, 10, 2, 1, '#f59bff');
  }, 4),
  bone: make(18, 11, (g) => {
    rect(g, 4, 4, 10, 3, '#ffcf3f');
    [[3, 3], [3, 7], [14, 3], [14, 7]].forEach(([x, y]) => disc(g, x, y, 1.6, '#ffcf3f'));
    rect(g, 4, 4, 9, 1, '#fff3ae');
    rect(g, 3, 2, 1, 1, '#ffffff');
  }),
  kite: make(27, 19, (g, f) => {
    poly(g, [[13, 7], [19, 1], [25, 7], [19, 14]], '#e8453c');
    poly(g, [[19, 1], [25, 7], [19, 7]], '#ffd45e');
    poly(g, [[13, 7], [19, 7], [19, 14]], '#3f9be0');
    for (let x = 1; x < 13; x++) rect(g, x, 10 + Math.round(Math.sin(x * 0.8 + f * 1.57) * 2), 1, 1, '#fff4dc');
    [3, 8].forEach((x) => rect(g, x - 1, 9 + Math.round(Math.sin(x * 0.8 + f * 1.57) * 2), 3, 3, '#ff7ad1'));
  }, 4),
  hat: make(26, 15, (g) => {
    ell(g, 12, 10, 11, 2, '#8a5530');
    ell(g, 12, 9, 11, 1.6, '#b87a45');
    poly(g, [[6, 9], [7, 2], [11, 3], [14, 3], [18, 2], [19, 9]], '#b87a45');
    poly(g, [[6, 9], [7, 2], [10, 3], [9, 9]], '#d99a60');
    rect(g, 6, 7, 13, 2, '#e8453c');
  }),
  balloon: make(16, 28, (g, f) => {
    ell(g, 7, 7, 5.6, 6, '#d9307a');
    ell(g, 6, 6, 4.4, 4.6, '#ff5fa0');
    rect(g, 4, 3, 2, 3, '#ffd3e6');
    rect(g, 6, 14, 3, 1, '#d9307a');
    for (let y = 15; y < 26; y++) rect(g, 7 + Math.round(Math.sin(y * 0.6 + f * 1.57)), y, 1, 1, '#fff4dc');
  }, 4),
  gem: make(15, 14, (g) => {
    poly(g, [[1, 5], [4, 1], [11, 1], [14, 5], [7.5, 13]], '#2fbfa8');
    poly(g, [[1, 5], [4, 1], [6, 5], [7, 13]], '#8ff5dc');
    poly(g, [[9, 5], [11, 1], [14, 5], [8, 13]], '#1b8f8a');
    rect(g, 5, 2, 4, 2, '#d9fff4');
  }),
  idli: make(21, 13, (g) => {
    ell(g, 10, 9, 9, 2, '#2f8a45');
    ell(g, 10, 8, 9, 1.4, '#5fc05a');
    ell(g, 10, 6, 7, 4, '#d9cfc0');
    ell(g, 10, 5, 7, 3.4, '#fffaf0');
    [[7, 4], [11, 3], [13, 5], [9, 6]].forEach(([x, y]) => rect(g, x, y, 1, 1, '#e3d8c8'));
  }),
  pie: make(20, 14, (g) => {
    poly(g, [[1, 7], [16, 2], [17, 8]], '#e08a3a');
    poly(g, [[1, 7], [17, 8], [17, 12], [3, 10]], '#b85c22');
    rect(g, 15, 2, 4, 10, '#e8b468');
    rect(g, 15, 2, 4, 2, '#ffd890');
    disc(g, 10, 5, 2, '#ffffff');
    rect(g, 9, 2, 2, 1, '#ffffff');
  }),
  pin: make(11, 23, (g) => {
    ell(g, 5, 14, 3.4, 6, '#f4ead6');
    rect(g, 4, 3, 3, 8, '#f4ead6');
    disc(g, 5, 3, 1.6, '#ffd45e');
    rect(g, 2, 13, 7, 3, '#e8453c');
    rect(g, 4, 8, 3, 2, '#3f8fe0');
    rect(g, 3, 11, 1, 6, '#ffffff');
  }),
  berry: make(16, 15, (g) => {
    [[4, 9], [10, 10], [8, 6]].forEach(([x, y]) => { disc(g, x, y, 3, '#5a3aa8'); disc(g, x - 1, y - 1, 1.6, '#8f6ee8'); rect(g, x - 1, y - 2, 1, 1, '#e4d8ff'); });
    poly(g, [[8, 4], [12, 1], [15, 3], [11, 5]], '#5fb84a');
    rect(g, 7, 1, 1, 3, '#3f7a3a');
  }),
  football: make(20, 13, (g) => {
    ell(g, 9, 6, 8, 4.4, '#8a4526');
    ell(g, 9, 5, 7, 2.6, '#b8653a');
    rect(g, 3, 3, 1, 6, '#ffffff');
    rect(g, 15, 3, 1, 6, '#ffffff');
    rect(g, 6, 4, 7, 1, '#ffffff');
    [7, 9, 11].forEach((x) => rect(g, x, 3, 1, 3, '#ffffff'));
  }),
  salmon: make(27, 14, (g, f) => {
    const s = [0, 1, 0, -1][f];
    poly(g, [[1, 1 + s], [8, 6], [1, 12 + s]], '#c9505a');
    ell(g, 14, 6, 9, 4, '#e8736a');
    ell(g, 14, 4, 8, 2, '#7f94b0');
    ell(g, 14, 8, 7, 1.4, '#ffc9b8');
    poly(g, [[12, 3], [16, 0], [18, 3]], '#5f7494');
    [10, 13, 17].forEach((x) => rect(g, x, 4, 1, 1, '#3f4f6c'));
    rect(g, 20, 5, 1, 1, INK);
    rect(g, 18, 4, 1, 4, '#b8404c');
  }, 4),
  candycane: make(13, 22, (g) => {
    for (let a = Math.PI; a < Math.PI * 2; a += 0.08) disc(g, 6 + Math.cos(a) * 3.4, 6 + Math.sin(a) * 3.4, 1, Math.floor(a * 3) % 2 ? '#e8453c' : '#ffffff');
    for (let y = 6; y < 20; y++) for (let x = 0; x < 3; x++) rect(g, 1 + x, y, 1, 1, (y + x) % 5 < 2 ? '#e8453c' : '#ffffff');
    rect(g, 9, 6, 2, 3, '#ffffff');
  }),
  dragonfly: make(24, 15, (g, f) => {
    const k = [-1, 0, 1, 0][f];
    poly(g, [[12, 7], [4, 2 + k], [2, 4 + k], [9, 8]], '#bfeeff');
    poly(g, [[14, 7], [13, 1 + k], [16, 1 + k], [17, 7]], '#e4faff');
    poly(g, [[12, 8], [6, 12 - k], [9, 13 - k], [15, 8]], '#9fd8f0');
    rect(g, 2, 7, 13, 2, '#1f9ac0');
    [4, 7, 10].forEach((x) => rect(g, x, 7, 1, 2, '#0f5a80'));
    ell(g, 16, 7, 3, 2, '#25b8a8');
    disc(g, 20, 7, 2, '#37d0a0');
    rect(g, 20, 6, 2, 2, '#ffe36b');
  }, 4),
  candy: make(21, 12, (g) => {
    poly(g, [[1, 1], [7, 5], [1, 10]], '#ff9a2e');
    poly(g, [[19, 1], [13, 5], [19, 10]], '#ff9a2e');
    disc(g, 10, 5, 4.4, '#8a4fe0');
    poly(g, [[8, 1], [11, 1], [9, 10], [6, 9]], '#ffd45e');
    rect(g, 12, 3, 2, 1, '#e4ccff');
  }),
  // ── Hazards ──
  turkey: make(31, 28, (g, f) => {
    for (let i = 0; i < 9; i++) {
      const a = 1.75 + i * 0.29;
      line(g, 12, 15, 12 + Math.cos(a) * 11, 14 - Math.sin(a) * 12, ['#8a3a24', '#d9782f', '#5f3426'][i % 3], 4);
      disc(g, 12 + Math.cos(a) * 11, 14 - Math.sin(a) * 12, 1, '#ffe0a0');
    }
    ell(g, 15, 17, 7, 5, '#6b4030');
    ell(g, 13, 17, 4, 3, '#94603f');
    line(g, 20, 14, 23, 8, '#8a5238', 3);
    disc(g, 24, 7, 2.4, '#5f9ad0');
    rect(g, 26, 7, 3, 2, '#ffc23d');
    rect(g, 25, 9, 2, 4, '#e8453c');
    rect(g, 24, 6, 1, 1, INK);
    const k = [0, 3, 0, -3][f];
    line(g, 13, 21, 12 + k, 26, '#ffb03d', 2);
    line(g, 17, 21, 18 - k, 26, '#ffb03d', 2);
  }, 4),
  cannonball: make(17, 17, (g) => {
    disc(g, 8, 8, 6.4, '#3a3f58');
    disc(g, 7, 7, 4.4, '#5d6484');
    rect(g, 4, 4, 3, 2, '#c9d2ee');
    rect(g, 4, 6, 1, 2, '#c9d2ee');
  }),
  boulder: make(21, 20, (g) => {
    poly(g, [[5, 2], [13, 1], [19, 7], [18, 14], [12, 18], [4, 16], [1, 9]], '#6d7486');
    poly(g, [[5, 2], [13, 1], [14, 7], [7, 10], [1, 9]], '#a4acbc');
    line(g, 7, 10, 10, 17, '#4a5064');
    line(g, 14, 7, 18, 9, '#4a5064');
    rect(g, 6, 4, 3, 1, '#d4dae4');
  }),
  flag: make(18, 17, (g, f) => {
    for (let x = 0; x < 13; x++) rect(g, 4 + x, 2 + Math.sin(x * 0.7 + f * 1.57) * 1.6, 1, 10 - x * 0.25, (x + f * 2) % 8 < 4 ? '#ffe03a' : '#e8b21c');
    disc(g, 4, 12, 2.4, '#d9960f');
    rect(g, 3, 11, 1, 1, '#fff3a8');
  }, 4),
  gull: make(31, 22, (g, f) => {
    poly(g, [[2, 11], [9, 10], [9, 14], [3, 14]], '#c4ccd8');
    ell(g, 14, 12, 8, 3.4, '#ffffff');
    ell(g, 14, 14, 6, 1, '#c4ccd8');
    disc(g, 22, 9, 3, '#ffffff');
    rect(g, 25, 9, 4, 2, '#ffb52e');
    rect(g, 27, 11, 1, 1, '#e8453c');
    rect(g, 23, 8, 1, 1, INK);
    wing(g, 14, 10, 9, f, '#8a97ac', '#e4eaf2');
  }, 4),
  drum: make(21, 21, (g) => {
    disc(g, 10, 10, 8.4, '#d8403a');
    disc(g, 10, 10, 6.4, '#ffd45e');
    disc(g, 10, 10, 5.4, '#fff5e6');
    poly(g, [[10, 5], [12, 9], [15, 9], [12, 12], [13, 16], [10, 13], [7, 16], [8, 12], [5, 9], [8, 9]], '#3f7fd0');
  }),
  mosquito: make(20, 17, (g, f) => {
    ell(g, 7, f % 2 ? 3 : 5, 4, f % 2 ? 2 : 1, '#dff2ff');
    ell(g, 7, 9, 5, 2, '#6a5a70');
    [4, 7, 10].forEach((x) => rect(g, x, 8, 1, 3, '#c0b0c8'));
    disc(g, 13, 8, 2, '#4a3c54');
    rect(g, 13, 7, 2, 1, '#ff5a5a');
    line(g, 15, 9, 18, 12, '#ff8a8a');
    [5, 8, 11].forEach((x) => { rect(g, x, 11, 1, 2, '#4a3c54'); rect(g, x - 1, 13, 1, 2, '#4a3c54'); });
  }, 4),
  ghost: make(21, 24, (g, f) => {
    ell(g, 10, 8, 7, 6, '#e8e4ff');
    rect(g, 3, 8, 15, 9, '#e8e4ff');
    for (let x = 3; x < 18; x++) rect(g, x, 17, 1, 3 + Math.sin(x * 1.1 + f * 1.57) * 2, '#c9c0f0');
    ell(g, 7, 7, 3, 3, '#ffffff');
    ell(g, 9, 8, 1, 2, '#2a1a44');
    ell(g, 14, 8, 1, 2, '#2a1a44');
    ell(g, 12, 13, 1.6, 1.6, '#2a1a44');
  }, 4),
  tumbleweed: make(21, 21, (g) => {
    disc(g, 10, 10, 6, '#6b4426');
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      const q = 5 + (i % 3) * 1.8;
      for (let k = 0; k < 6.283; k += 0.12) rect(g, 10 + Math.cos(k) * q * Math.cos(a) - Math.sin(k) * 7 * Math.sin(a) * 0.7, 10 + Math.cos(k) * q * Math.sin(a) + Math.sin(k) * 7 * Math.cos(a) * 0.7, 1, 1, ['#8a5a30', '#b98348', '#dba864'][i % 3]);
    }
  }),
  weight: make(19, 18, (g) => {
    rect(g, 7, 1, 5, 5, '#5d6378');
    g.clearRect(8, 3, 3, 2);
    poly(g, [[4, 6], [15, 6], [18, 17], [1, 17]], '#474c60');
    poly(g, [[4, 6], [7, 6], [5, 17], [1, 17]], '#7d849c');
    rect(g, 7, 10, 6, 1, '#fff4dc');
    rect(g, 7, 13, 6, 1, '#fff4dc');
  }),
  cracker: make(23, 11, (g, f) => {
    poly(g, [[6, 5], [f % 2 ? 0 : 2, 2], [f % 2 ? 1 : 0, 8]], '#ff9a2e');
    rect(g, 3, 4, 4, 2, '#ffe36b');
    rect(g, 7, 3, 10, 5, '#e8453c');
    rect(g, 7, 3, 10, 1, '#ff8a7a');
    [9, 13].forEach((x) => rect(g, x, 3, 1, 5, '#ffd45e'));
    poly(g, [[17, 1], [22, 5], [17, 10]], '#ffd45e');
  }, 4),
  bee: make(17, 15, (g, f) => {
    ell(g, 7, f % 2 ? 3 : 4, 3, f % 2 ? 2 : 1, '#dff2ff');
    ell(g, 8, 9, 5, 3, '#ffc629');
    rect(g, 5, 7, 2, 6, INK);
    rect(g, 9, 6, 2, 6, INK);
    rect(g, 13, 8, 1, 1, '#ffffff');
    rect(g, 1, 9, 2, 1, INK);
  }, 4),
  pot: make(15, 19, (g) => {
    line(g, 7, 9, 7, 5, '#3f8f4a');
    disc(g, 7, 4, 2.4, '#ff6fa5');
    rect(g, 7, 4, 1, 1, '#ffe169');
    rect(g, 2, 9, 11, 2, '#d9784a');
    poly(g, [[3, 11], [12, 11], [10, 17], [5, 17]], '#b0532e');
  }),
  icicle: make(9, 21, (g) => {
    poly(g, [[1, 1], [8, 1], [4.6, 19], [4, 19]], '#7fc1ee');
    poly(g, [[2, 1], [4, 1], [4, 14]], '#eafaff');
  }),
  jelly: make(19, 24, (g, f) => {
    const s = f % 2;
    ell(g, 9, 7, 7 - s, 5, '#d765c9');
    ell(g, 8, 5, 4, 2.4, '#ffb3f0');
    [4, 7, 10, 13].forEach((x, i) => {
      for (let y = 12; y < 22; y++) rect(g, x + Math.round(Math.sin(y * 0.7 + f * 1.57 + i)), y, 1, 1, '#f08fe2');
    });
  }, 4),
  meteor: make(20, 18, (g, f) => {
    poly(g, [[1, 1 + (f % 2)], [12, 5], [8, 12]], '#ff9a2e');
    poly(g, [[4, 3], [12, 6], [9, 11]], '#ffe36b');
    disc(g, 13, 11, 4.6, '#6d4a4f');
    disc(g, 12, 10, 3, '#94686a');
    rect(g, 14, 12, 2, 2, '#4a3038');
  }, 4),
};

// ── Nova ──────────────────────────────────────────────────────────────────
export const NOVA_W = 64;
export const NOVA_H = 48;
export const ANIM = {
  idle: { row: 0, fps: 7, n: 8 },
  sit: { row: 1, fps: 7, n: 8 },
  run: { row: 3, fps: 17, n: 8 },
  sleep: { row: 8, fps: 4, n: 4 },
  beg: { row: 7, fps: 8, n: 8 },
};

export async function loadNova() {
  const img = new Image();
  img.src = 'assets/nova/nova-sheet.png';
  await img.decode();
  const g = canvas(img.width, img.height);
  g.drawImage(img, 0, 0);
  const id = g.getImageData(0, 0, img.width, img.height);
  for (let i = 0; i < id.data.length; i += 4) {
    if (id.data[i] > 236 && id.data[i + 1] > 236 && id.data[i + 2] > 236) id.data[i + 3] = 0;
  }
  g.putImageData(id, 0, 0);
  return g.canvas;
}

// Reading a canvas back is slow, so each sheet's pixels are fetched only once.
const sheets = new WeakMap();
export function pixels(sheet) {
  let img = sheets.get(sheet);
  if (!img) {
    img = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height);
    sheets.set(sheet, img);
  }
  return img;
}

// Per-level copy of the sheet: tinted by the light, with a rim so she reads
// against dark scenery.
export function lightNova(sheet, tint, amount, rim) {
  const { width: w, height: h } = sheet;
  const out = new Uint8ClampedArray(pixels(sheet).data);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16) * amount);
  const keep = 1 - amount;
  for (let i = 0; i < out.length; i += 4) {
    if (!out[i + 3]) continue;
    out[i] = out[i] * keep + r;
    out[i + 1] = out[i + 1] * keep + g;
    out[i + 2] = out[i + 2] * keep + b;
  }
  if (rim) {
    const d = new Uint32Array(out.buffer);
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < solid.length; i++) solid[i] = out[i * 4 + 3] > 40 ? 1 : 0;
    const p = new Paint(1, 1);
    p.fillStyle = rim;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (solid[i]) continue;
        // Stay inside the cell so one frame's rim never bleeds into the next.
        const cx = x % NOVA_W;
        const cy = y % NOVA_H;
        if ((cx > 0 && solid[i - 1]) || (cx < NOVA_W - 1 && solid[i + 1]) || (cy > 0 && solid[i - w]) || (cy < NOVA_H - 1 && solid[i + w])) d[i] = p.ink;
      }
    }
  }
  const c = canvas(w, h);
  c.putImageData(new ImageData(out, w, h), 0, 0);
  return c.canvas;
}
