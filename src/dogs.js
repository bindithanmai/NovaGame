// Playable dogs. Mira and Shadow are built from Nova's animation frames: each
// frame is re-coated and reshaped (ears, tail, fluff) around the eye pixel,
// which marks where the head is.
import { canvas, disc, ell, line, poly, rect, outline } from './pixel.js';
import { loadNova, NOVA_W as W, NOVA_H as H } from './sprites.js';

// run/jump multiply the base speeds. air: score multiplier for mid-air catches.
// dash: seconds. bite: dashing into a hazard destroys it.
export const DOGS = {
  nova: { name: 'Nova', breed: 'Labrador', perk: 'All-rounder. Her Zoomies last longer.', run: 1, jump: 1, jumps: 2, air: 1.5, dash: 0.17, zoom: 6.5 },
  mira: { name: 'Mira', breed: 'Aussiedoodle', perk: 'Triple jump. Mid-air catches score double.', run: 0.94, jump: 1.04, jumps: 3, air: 2, dash: 0.17, zoom: 5 },
  shadow: { name: 'Shadow', breed: 'German shepherd', perk: 'Fastest, and dashes right through hazards.', run: 1.12, jump: 0.95, jumps: 2, air: 1.5, dash: 0.27, zoom: 5, bite: true },
};

const INK = '#141013';
const [NONE, LINE, MID, SHADE, LIGHT, EYE] = [0, 1, 2, 3, 4, 5];

function readCell(sheet, col, row) {
  const g = canvas(W, H);
  g.drawImage(sheet, col * W, row * H, W, H, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data;
  const px = new Uint8Array(W * H);
  let eye = null;
  for (let i = 0; i < px.length; i++) {
    if (d[i * 4 + 3] < 40) continue;
    const r = d[i * 4];
    const b = d[i * 4 + 2];
    if (b > 200) { px[i] = EYE; eye = [i % W, Math.floor(i / W)]; } else px[i] = r < 40 ? LINE : r < 130 ? SHADE : r < 170 ? MID : LIGHT;
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? NONE : px[y * W + x]);
  // Top of the silhouette in each column, and right edge of each row.
  const top = Array.from({ length: W }, (_, x) => { for (let y = 0; y < H; y++) if (at(x, y)) return y; return H; });
  const right = Array.from({ length: H }, (_, y) => { for (let x = W - 1; x >= 0; x--) if (at(x, y)) return x; return 0; });
  // The tail is the first thin run of pixels in the columns behind the body.
  const tail = [];
  if (eye) {
    for (let x = eye[0] + (row === 7 ? 9 : 30); x < W; x++) {
      if (top[x] === H) continue;
      let y = top[x];
      while (at(x, y)) y++;
      if (y - top[x] <= 6) tail.push([x, top[x], y - 1]);
    }
  }
  return { at, top, right, eye, tail, begging: row === 7, col, row };
}

const edge = (at, x, y) => !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
const isNose = (eye, x, y) => eye && x <= eye[0] - 6 && y >= eye[1] - 2 && y <= eye[1] + 4;

// ── Shadow: black face and saddle, tan cheeks and legs, big ears, thick ruff ──
const TAN = { [MID]: '#a9733f', [SHADE]: '#704a2e', [LIGHT]: '#cf9a5c' };
const BLACK = { [MID]: '#332d33', [SHADE]: '#242025', [LIGHT]: '#4d454c' };

function shepherd(g, c) {
  const { at, top, right, eye, tail, begging } = c;
  const [ex, ey] = eye || [20, 41];
  const coatAt = (x, y) => {
    const u = x - ex;
    const v = y - ey;
    const depth = y - top[Math.max(0, Math.min(W - 1, x))];
    if (eye && u < 8 && v < 7) return u >= 1 && u <= 4 && v >= 2 && v <= 5 ? TAN : BLACK; // cheek patch
    const back = begging ? right[y] - x < 6 && u < 9 : depth < 9 + Math.round(1.5 * Math.sin(x * 0.7));
    if (back) return BLACK;
    // Sable ruff: black and tan mixed through the neck and chest.
    if (eye && u < 13 && v < 17 && Math.sin(x * 1.9 + y * 0.8) + Math.sin(y * 1.7 - x * 0.6) > 0.1) return BLACK;
    return TAN;
  };
  const puff = (x, y, q, tone) => disc(g, x, y, q, coatAt(x, y)[tone]);
  for (const [x, a, b] of tail) {
    for (let y = a - 2; y <= b + 2; y++) rect(g, x, y, 1, 1, y >= b + 1 ? TAN[SHADE] : y < a ? BLACK[LIGHT] : BLACK[MID]);
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!at(x, y) || !edge(at, x, y) || isNose(eye, x, y)) continue;
      const ruff = eye && x > ex + 1 && x < ex + 13 && y > ey + 5 && y < ey + 18;
      if (ruff && (x + y * 2) % 4 === 0) puff(x, y, 1.6, SHADE);
      else if (y < 40 && (x * 5 + y * 3) % 8 === 0) puff(x, y, 1, SHADE);
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const v = at(x, y);
      if (!v) continue;
      const inked = v === LINE && (y > 40 || isNose(eye, x, y) || !eye);
      const coat = coatAt(x, y);
      rect(g, x, y, 1, 1, inked ? INK : v === LINE ? coat[SHADE] : coat[v] || coat[MID]);
    }
  }
  if (eye) {
    poly(g, [[ex + 1, ey - 2], [ex + 1, ey - 9], [ex + 3, ey - 9], [ex + 6, ey - 3]], BLACK[SHADE]);
    poly(g, [[ex + 3, ey - 1], [ex + 6, ey - 11], [ex + 8, ey - 11], [ex + 10, ey + 1]], BLACK[MID]);
    poly(g, [[ex + 5, ey - 2], [ex + 7, ey - 9], [ex + 9, ey - 1]], '#8a5f5c');
    rect(g, ex + 9, ey, 2, 3, BLACK[LIGHT]);
    rect(g, ex - 1, ey, 2, 1, '#d08a3c');
    rect(g, ex - 1, ey, 1, 1, '#ffffff');
    rect(g, ex - 5, ey + 4, 2, 3, '#ef8fa3');
  }
  outline(g, INK);
}

// ── Mira: curly chocolate coat, white blaze, chest and paws, blue collar ──
const CHOC = { [MID]: '#6b4c3e', [SHADE]: '#4d352c', [LIGHT]: '#8a6654' };
const TOP = { [MID]: '#a88872', [SHADE]: '#8a6c5a', [LIGHT]: '#c9ad94' };
const WHITE = { [MID]: '#f4eee4', [SHADE]: '#cfc3b7', [LIGHT]: '#ffffff' };

// Where the paws are in each running frame: [x0, y0, x1, y1]
const RUN_PAWS = [
  [[9, 35, 14, 39], [16, 38, 23, 42], [35, 44, 42, 47], [45, 44, 50, 47]],
  [[9, 31, 14, 40], [49, 44, 57, 47]],
  [[12, 39, 17, 43], [12, 44, 19, 47], [54, 30, 61, 39]],
  [[12, 41, 17, 46], [25, 44, 32, 47], [53, 36, 57, 42], [47, 36, 52, 40]],
  [[20, 44, 26, 47], [32, 40, 38, 45], [45, 38, 53, 42]],
  [[25, 44, 32, 47], [39, 36, 48, 41]],
  [[17, 42, 23, 47], [26, 41, 32, 46], [35, 41, 40, 46], [41, 39, 45, 43]],
  [[15, 42, 21, 47], [26, 41, 31, 45], [30, 44, 38, 47], [39, 44, 45, 47]],
];

function doodle(g, c) {
  const { at, top, eye, tail, begging, col, row } = c;
  const [ex, ey] = eye || [20, 41];
  const paws = row === 3 ? RUN_PAWS[col] : row === 8 ? [[17, 45, 30, 47]] : begging ? [[22, 28, 28, 35], [24, 44, 34, 47]] : [[0, 43, 63, 47]];
  const coatAt = (x, y) => {
    const u = x - ex;
    const v = y - ey;
    if (paws.some(([x0, y0, x1, y1]) => x >= x0 - 1 && x <= x1 + 1 && y >= y0 && y <= y1)) return WHITE;
    if (eye && (begging ? u < 3 && v > 6 && v < 24 : u > 0 && u < 9 - Math.abs(v - 11) * 0.3 && v > 6 && v < 18)) return WHITE;
    if (eye && u < 7 && v < 5) return TOP;
    return CHOC;
  };
  const puff = (x, y, q, tone) => disc(g, x, y, q, coatAt(x, y)[tone]);
  for (const [x, a, b] of tail) if (x % 2 === 0) puff(x, (a + b) >> 1, 3.2, x % 4 ? MID : LIGHT);
  // Curls: overlapping puffs along the silhouette.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!at(x, y) || !edge(at, x, y) || isNose(eye, x, y)) continue;
      if ((x * 5 + y * 3) % 7 < 2) puff(x, y, y > 40 ? 1 : 1.9, y - top[x] < 3 ? MID : SHADE);
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let v = at(x, y);
      if (!v) continue;
      if (v === LINE || v === EYE) v = SHADE;
      const k = ((x - ex) * 3 + (y - ey) * 5 + 700) % 11;
      if (k === 0) v = LIGHT;
      else if (k === 4 || k === 5) v = SHADE;
      rect(g, x, y, 1, 1, coatAt(x, y)[v]);
    }
  }
  if (eye) {
    // Collar across the neck, from throat to nape.
    if (begging) line(g, ex - 1, ey + 7, ex + 7, ey + 8, '#3f7fc4', 2);
    else line(g, ex + 1, ey + 8, ex + 12, ey + 6, '#3f7fc4', 2);
    rect(g, ex + 3, ey + 9, 1, 2, '#22222c');
    // Muzzle: tan cheek, white chin and blaze, brown nose.
    ell(g, ex - 4, ey + 3, 3, 2, '#c08a5f');
    rect(g, ex - 6, ey + 5, 6, 1, WHITE[MID]);
    rect(g, ex - 5, ey + 6, 4, 1, WHITE[SHADE]);
    // Tousled topknot
    disc(g, ex + 2, ey - 3, 3, TOP[MID]);
    disc(g, ex + 5, ey - 2, 3, TOP[MID]);
    disc(g, ex + 1, ey - 4, 1.6, TOP[LIGHT]);
    disc(g, ex + 5, ey - 4, 1.4, TOP[LIGHT]);
    line(g, ex - 3, ey, ex - 5, ey + 1, WHITE[MID], 2);
    rect(g, ex - 8, ey + 1, 3, 3, '#5b3228');
    rect(g, ex - 8, ey + 1, 1, 1, '#8d5a4a');
    // Dark floppy ear
    ell(g, ex + 7, ey + 2, 3, 6, '#33221d');
    ell(g, ex + 7, ey + 2, 2, 5, CHOC[SHADE]);
    rect(g, ex + 6, ey - 1, 1, 3, CHOC[MID]);
    rect(g, ex + 7, ey + 5, 2, 1, CHOC[MID]);
    rect(g, ex, ey, 2, 2, INK);
    rect(g, ex, ey, 1, 1, '#ffffff');
  }
  outline(g, INK);
}

function build(sheet, paint) {
  const out = canvas(sheet.width, sheet.height);
  for (let row = 0; row * H < sheet.height; row++) {
    for (let col = 0; col * W < sheet.width; col++) {
      const c = canvas(W, H);
      paint(c, readCell(sheet, col, row));
      out.drawImage(c.canvas, col * W, row * H);
    }
  }
  return out.canvas;
}

export async function loadDogs() {
  const nova = await loadNova();
  return { nova, mira: build(nova, doodle), shadow: build(nova, shepherd) };
}
