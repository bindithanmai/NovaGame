// Playable dogs. Mira and Shadow are built from Nova's animation frames: each
// frame is re-coated and reshaped (ears, tail, fluff) around the eye pixel,
// which marks where the head is.
import { canvas, disc, ell, poly, rect, outline } from './pixel.js';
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
  return { at, top, right, eye, tail, begging: row === 7 };
}

const edge = (at, x, y) => !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
const isNose = (eye, x, y) => eye && x <= eye[0] - 6 && y >= eye[1] - 2 && y <= eye[1] + 4;

// ── Shadow: tan coat, black saddle and muzzle, tall ears, heavy tail ──
const TAN = { [MID]: '#c98d4e', [SHADE]: '#8e5a35', [LIGHT]: '#e6b574' };
const SADDLE = { [MID]: '#3b353e', [SHADE]: '#2a252d', [LIGHT]: '#575060' };

function shepherd(g, c) {
  const { at, top, right, eye, tail, begging } = c;
  for (const [x, a, b] of tail) {
    for (let y = a - 1; y <= b + 2; y++) rect(g, x, y, 1, 1, y <= a + 1 ? SADDLE[MID] : y === b + 2 ? TAN[SHADE] : SADDLE[SHADE]);
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const v = at(x, y);
      if (!v) continue;
      const head = eye && x < eye[0] + (begging ? 9 : 8) && y < eye[1] + 8;
      if (v === LINE) {
        // Inner lines around the old floppy ear are painted over.
        rect(g, x, y, 1, 1, head && !edge(at, x, y) && !isNose(eye, x, y) ? TAN[SHADE] : INK);
        continue;
      }
      let coat = TAN;
      if (head) {
        if (x < eye[0] - 2 && y >= eye[1]) coat = SADDLE;
        else if (y <= top[x] + 1) coat = SADDLE;
      } else if (begging ? right[y] - x < 5 && x < eye[0] + 9 : y - top[x] < 8 + Math.round(1.5 * Math.sin(x * 0.7))) coat = SADDLE;
      rect(g, x, y, 1, 1, coat[v] || coat[MID]);
    }
  }
  if (!eye) return;
  const [ex, ey] = eye;
  poly(g, [[ex + 1, ey - 2], [ex + 2, ey - 9], [ex + 6, ey - 3]], SADDLE[SHADE]);
  poly(g, [[ex + 3, ey - 1], [ex + 7, ey - 10], [ex + 9, ey + 1]], SADDLE[MID]);
  poly(g, [[ex + 5, ey - 2], [ex + 7, ey - 7], [ex + 8, ey - 1]], '#b0705a');
  rect(g, ex, ey, 1, 1, '#ffffff');
  rect(g, ex + 1, ey, 1, 1, INK);
  outline(g, INK);
}

// ── Mira: curly blue-merle coat, white chest and beard, floppy ears ──
const MERLE = { [MID]: '#94a1b8', [SHADE]: '#6c778f', [LIGHT]: '#c3cddd' };
const PATCH = { [MID]: '#474a5e', [SHADE]: '#343647', [LIGHT]: '#676b84' };
const CREAM = { [MID]: '#f1ebe0', [SHADE]: '#c9bfb4', [LIGHT]: '#ffffff' };

function doodle(g, c) {
  const { at, top, eye, tail, begging } = c;
  const [ex, ey] = eye || [20, 41];
  const coatAt = (x, y) => {
    const u = x - ex;
    const depth = y - top[Math.max(0, Math.min(W - 1, x))];
    const chest = eye && (begging ? u < 3 && y > ey + 6 && y < ey + 22 : u > 0 && u < 8 && y > ey + 6 && y < ey + 16);
    if (chest || (eye && y > 43 && !begging)) return CREAM;
    return Math.sin(u * 0.42 + 1) + Math.sin(depth * 0.55 + u * 0.21) > 0.75 ? PATCH : MERLE;
  };
  const puff = (x, y, q, tone) => disc(g, x, y, q, coatAt(x, y)[tone]);
  for (const [x, a, b] of tail) if (x % 2 === 0) puff(x, (a + b) >> 1, 3.2, x % 4 ? MID : LIGHT);
  // Curls: overlapping puffs along the silhouette.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!at(x, y) || !edge(at, x, y) || isNose(eye, x, y)) continue;
      if ((x * 5 + y * 3) % 7 < 2) puff(x, y, y > 40 ? 1 : 1.9, y - top[x] < 3 ? LIGHT : SHADE);
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let v = at(x, y);
      if (!v) continue;
      if (isNose(eye, x, y) && v === LINE) { rect(g, x, y, 1, 1, INK); continue; }
      if (v === LINE || v === EYE) v = SHADE;
      const k = ((x - ex) * 3 + (y - ey) * 5 + 700) % 11;
      if (k === 0) v = LIGHT;
      else if (k === 4 || k === 5) v = SHADE;
      rect(g, x, y, 1, 1, coatAt(x, y)[v]);
    }
  }
  if (eye) {
    // Beard, topknot, ear, then the face on top.
    ell(g, ex - 4, ey + 4, 3, 2, CREAM[MID]);
    rect(g, ex - 5, ey + 6, 3, 1, CREAM[SHADE]);
    disc(g, ex + 2, ey - 3, 3, MERLE[MID]);
    disc(g, ex + 5, ey - 2, 3, MERLE[MID]);
    disc(g, ex + 1, ey - 4, 1.6, MERLE[LIGHT]);
    disc(g, ex + 5, ey - 4, 1.4, MERLE[LIGHT]);
    rect(g, ex - 2, ey + 1, 4, 2, '#c98d5e');
    ell(g, ex + 7, ey + 3, 3, 5, PATCH[SHADE]);
    ell(g, ex + 6, ey + 2, 2, 4, PATCH[MID]);
    rect(g, ex + 5, ey, 1, 3, PATCH[LIGHT]);
    rect(g, ex + 7, ey + 5, 2, 1, PATCH[LIGHT]);
    rect(g, ex - 1, ey - 1, 3, 2, INK);
    rect(g, ex - 1, ey - 1, 1, 1, '#a9e0ff');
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
