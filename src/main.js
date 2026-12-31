// UI, input and the frame loop.
import { Game, LEVELS, VIEW_H, WORLD_W } from './game.js';
import { SPRITES } from './sprites.js';
import { DOGS, loadDogs } from './dogs.js';
import { audio } from './audio.js';
import Leaderboard from './state/Leaderboard.js';

const $ = (id) => document.getElementById(id);
const screen = $('screen');
const popCanvas = $('pops');
const out = popCanvas.getContext('2d');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

let game;
let mode = 'menu'; // menu | play | pause | card
let last = 0;
let stale = true; // the paused picture needs repainting
let levelStartScore = 0;

// ── Progress ──────────────────────────────────────────────────────────────
const STARS = 'nova-stars-v2';
let stars = [];
try { stars = JSON.parse(localStorage.getItem(STARS)) || []; } catch { /* first run */ }
if (!Array.isArray(stars)) stars = [];
const starRow = (n) => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;

// ── Layout ────────────────────────────────────────────────────────────────
// The game is drawn at its own small size and the browser scales it up, which
// costs far less than repainting every screen pixel. Score pops sit on a second,
// sharper canvas that is only shown while there are any.
function fit() {
  const r = $('stage').getBoundingClientRect();
  if (!r.width || !r.height) return;
  const w = Math.round(Math.max(320, Math.min(500, (VIEW_H * r.width) / r.height)));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const k = Math.min(r.width / w, r.height / VIEW_H);
  for (const c of [screen, popCanvas]) {
    c.style.width = `${w * k}px`;
    c.style.height = `${VIEW_H * k}px`;
  }
  screen.width = w;
  screen.height = VIEW_H;
  popCanvas.width = Math.round(w * k * dpr);
  popCanvas.height = Math.round(VIEW_H * k * dpr);
  stale = true;
  if (game) {
    game.w = w;
    game.cam = Math.max(0, Math.min(WORLD_W - w, game.cam));
  }
}

function present() {
  game.draw();
  if (popCanvas.hidden !== !game.pops.length) popCanvas.hidden = !game.pops.length;
  if (!game.pops.length) return;
  out.clearRect(0, 0, popCanvas.width, popCanvas.height);
  const s = popCanvas.height / VIEW_H;
  out.textAlign = 'center';
  out.lineJoin = 'round';
  for (const p of game.pops) {
    const k = p.t / 0.95;
    const grow = Math.min(1, p.t * 9);
    out.globalAlpha = k > 0.65 ? (1 - k) / 0.35 : 1;
    out.font = `900 ${(p.big ? 13 : 9.5) * s * (0.6 + grow * 0.4)}px "Trebuchet MS", system-ui, sans-serif`;
    const half = out.measureText(p.text).width / 2 + 4 * s;
    const x = Math.max(half, Math.min(popCanvas.width - half, (p.x - game.cam) * s));
    const y = Math.max(46, p.y - k * 20) * s;
    out.lineWidth = 3 * s;
    out.strokeStyle = '#1d1420';
    out.strokeText(p.text, x, y);
    out.fillStyle = p.color;
    out.fillText(p.text, x, y);
  }
  out.globalAlpha = 1;
}

// ── HUD ───────────────────────────────────────────────────────────────────
const shown = {};
function set(id, prop, value) {
  if (shown[id + prop] === value) return;
  shown[id + prop] = value;
  if (prop === 'text') $(id).textContent = value;
  else if (prop === 'class') $(id).className = value;
  else $(id).style.setProperty(prop, value);
}

function hud() {
  set('score', 'text', game.score.toLocaleString());
  set('time', 'text', String(Math.ceil(game.time)));
  set('time', 'class', game.time <= 5 ? 'low' : '');
  set('count', 'text', `${Math.min(game.caught, game.cfg.quota)}/${game.cfg.quota}`);
  set('fill', '--p', String(Math.min(1, game.caught / game.cfg.quota)));
  set('zfill', '--p', String(game.zooming > 0 ? game.zooming / game.dog.zoom : game.zoom));
  set('zoom', 'class', game.zooming > 0 ? 'on' : '');
  set('lives', 'text', '♥'.repeat(game.lives) + '♡'.repeat(3 - game.lives));
  const mult = Math.min(5, 1 + Math.floor(game.combo / 4)) * (game.zooming > 0 ? 2 : 1);
  set('mult', 'text', mult > 1 ? `×${mult}` : '');
}

// ── Screens ───────────────────────────────────────────────────────────────
function show(id) {
  for (const s of document.querySelectorAll('.panel')) s.hidden = s.id !== id;
  $('hud').hidden = !(mode === 'play' || mode === 'pause');
  $('touch').hidden = mode !== 'play';
  document.querySelector(`#${id} .primary`)?.focus({ preventScroll: true });
}

function sound() {
  $('mute').textContent = audio.muted ? 'Sound off' : 'Sound on';
  $('mute').setAttribute('aria-pressed', String(!audio.muted));
}

async function scores(el, n = 5) {
  const list = (await Leaderboard.load()).slice(0, n);
  el.replaceChildren(...list.map((e) => {
    const li = document.createElement('li');
    const n = document.createElement('span');
    const v = document.createElement('b');
    n.textContent = e.name;
    v.textContent = Number(e.score).toLocaleString();
    li.append(n, v);
    return li;
  }));
  if (!list.length) el.innerHTML = '<li><span>No scores yet. Be the first!</span></li>';
}

function icon(type) {
  const c = document.createElement('canvas');
  const s = SPRITES[type][0];
  c.width = s.width;
  c.height = s.height;
  c.getContext('2d').drawImage(s, 0, 0);
  c.style.width = `${s.width * 2}px`;
  return c;
}

// Dog picker: the sleeping dog behind the menu changes with the choice.
function dogs() {
  $('dogs').replaceChildren(...Object.entries(DOGS).map(([id, d]) => {
    const b = document.createElement('button');
    b.setAttribute('aria-pressed', String(id === game.dogId));
    b.setAttribute('aria-label', `${d.name}, ${d.breed}`);
    const c = document.createElement('canvas');
    c.width = 54;
    c.height = 38;
    c.getContext('2d').drawImage(game.sheets[id], 6, 10, 54, 38, 0, 0, 54, 38);
    const n = document.createElement('span');
    n.textContent = d.name;
    b.append(c, n);
    b.onclick = () => {
      game.setDog(id);
      try { localStorage.setItem('nova-dog', id); } catch { /* storage blocked */ }
      dogs();
      $('dogs').querySelector('[aria-pressed=true]').focus();
    };
    return b;
  }));
  $('perk').innerHTML = `<b>${game.dog.breed}.</b> ${game.dog.perk}`;
}

function menu() {
  mode = 'menu';
  audio.stopMusic();
  audio.rain(false);
  game.load(0, true);
  const open = Math.min(LEVELS.length, stars.length + 1);
  $('levels').replaceChildren(...LEVELS.map((l, i) => {
    const b = document.createElement('button');
    b.disabled = i >= open;
    b.title = l.name;
    b.setAttribute('aria-label', b.disabled ? `Level ${i + 1}, locked` : `Level ${i + 1}, ${l.name}`);
    b.append(icon(l.special));
    b.insertAdjacentHTML('beforeend', starRow(stars[i] || 0));
    b.onclick = () => newGame(i);
    return b;
  }));
  show('menu');
  dogs();
  scores($('top'), 3);
}

function newGame(i) {
  audio.unlock();
  game.score = 0;
  game.lives = 3;
  start(i);
}

function start(i) {
  game.input = { left: false, right: false, jump: false, dash: false, hold: false };
  game.load(i);
  levelStartScore = game.score;
  mode = 'play';
  show('none');
  hud();
  const b = $('banner');
  b.innerHTML = `<b>${i + 1}. ${LEVELS[i].name}</b><span>${LEVELS[i].tip}</span>`;
  b.classList.remove('go');
  void b.offsetWidth; // restart the animation
  b.classList.add('go');
  audio.music(...game.scene.music);
  audio.rain(Boolean(game.scene.rain));
}

function pause(on = mode === 'play') {
  if (on && mode === 'play' && !game.done) {
    mode = 'pause';
    audio.stopMusic();
    audio.rain(false);
    show('paused');
  } else if (!on && mode === 'pause') {
    mode = 'play';
    show('none');
    audio.music(...game.scene.music, game.zooming > 0);
    audio.rain(Boolean(game.scene.rain));
  }
}

function card(title, body, label, go) {
  mode = 'card';
  $('cardTitle').textContent = title;
  $('cardBody').innerHTML = body;
  $('cardGo').textContent = label;
  $('cardGo').onclick = go;
  show('card');
}

function end(title, won) {
  mode = 'card';
  $('endTitle').textContent = title;
  $('endScore').textContent = game.score.toLocaleString();
  $('endNote').textContent = won ? `All ${LEVELS.length} levels done. ${game.dog.name} has earned a very long nap.` : `You reached level ${game.level + 1}, ${game.cfg.name}.`;
  $('saveForm').hidden = false;
  $('save').disabled = false;
  $('retry').textContent = won ? 'Play again' : `Retry level ${game.level + 1}`;
  $('retry').onclick = () => newGame(won ? 0 : game.level);
  show('end');
  scores($('endTop'));
}

// ── Game events ───────────────────────────────────────────────────────────
function on(ev, d) {
  if (ev === 'catch') { audio.catch(d.combo); navigator.vibrate?.(12); }
  else if (ev === 'zoom') { audio.zoom(); audio.music(...game.scene.music, true); setTimeout(() => mode === 'play' && game.zooming <= 0 && !game.done && audio.music(...game.scene.music), game.dog.zoom * 1000 + 200); }
  else if (ev === 'hurt') { audio.hurt(); navigator.vibrate?.(60); }
  else if (ev === 'win') {
    audio.stopMusic();
    audio.rain(false);
    audio.win();
    const i = game.level;
    stars[i] = Math.max(stars[i] || 0, d.stars);
    for (let k = 0; k < i; k++) stars[k] = stars[k] || 0;
    try { localStorage.setItem(STARS, JSON.stringify(stars)); } catch { /* storage blocked */ }
    setTimeout(() => {
      if (i === LEVELS.length - 1) { end('You did it!', true); return; }
      card(`${LEVELS[i].name} cleared!`,
        `${starRow(d.stars)}<dl><dt>Level score</dt><dd>${(game.score - levelStartScore).toLocaleString()}</dd><dt>Time bonus</dt><dd>${d.bonus}</dd><dt>Best combo</dt><dd>${d.best}</dd></dl>`,
        `Next: ${LEVELS[i + 1].name}`, () => start(i + 1));
      setTimeout(() => game.prepare(i + 1), 50); // paint the next level while the card is read
    }, 900);
  } else if (ev === 'fail') {
    audio.stopMusic();
    audio.rain(false);
    audio.lose();
    game.lives--;
    const i = game.level;
    setTimeout(() => {
      if (game.lives <= 0) end('Out of lives', false);
      else card("Time's up!", `<p>${game.caught} of ${game.cfg.quota} caught. ${game.lives} ${game.lives === 1 ? 'life' : 'lives'} left.</p>`, 'Try again', () => start(i));
    }, 700);
  } else audio[ev]?.();
}

// ── Input ─────────────────────────────────────────────────────────────────
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyX: 'dash' };
function press(k, down) {
  const i = game.input;
  if (k === 'jump') { if (down) i.jump = true; i.hold = down; }
  else if (k === 'dash') { if (down) i.dash = true; }
  else i[k] = down;
}
function release() {
  Object.assign(game.input, { left: false, right: false, hold: false });
  document.querySelectorAll('#touch .down').forEach((b) => b.classList.remove('down'));
}

addEventListener('keydown', (e) => {
  if (!game || e.target.tagName === 'INPUT') return;
  if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { pause(mode === 'play'); return; }
  if (mode !== 'play' || !KEYS[e.code]) return;
  e.preventDefault();
  if (!e.repeat) press(KEYS[e.code], true);
});
addEventListener('keyup', (e) => { if (game && KEYS[e.code]) press(KEYS[e.code], false); });
addEventListener('blur', () => { if (game) { release(); pause(true); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && game) pause(true); });

for (const b of document.querySelectorAll('#touch button')) {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('down'); press(k, true); });
  for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => { b.classList.remove('down'); press(k, false); });
}

// iOS Safari ignores the viewport zoom limits, so cancel its gestures directly.
// Taps on menus and the Pause button must still become clicks.
$('stage').addEventListener('touchstart', (e) => {
  if (e.cancelable && !e.target.closest('.panel, #hud button')) e.preventDefault();
}, { passive: false });
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });

$('play').onclick = () => newGame(0);
$('mute').onclick = () => { audio.unlock(); audio.toggle(); sound(); };
$('pauseBtn').onclick = () => pause(true);
$('resume').onclick = () => pause(false);
$('restart').onclick = () => { game.score = levelStartScore; start(game.level); };
document.querySelectorAll('[data-menu]').forEach((b) => { b.onclick = menu; });
$('saveForm').onsubmit = async (e) => {
  e.preventDefault();
  $('save').disabled = true;
  await Leaderboard.save({ name: $('name').value.trim() || 'Nova Fan', score: game.score, level: game.level + 1, date: Date.now() });
  $('saveForm').hidden = true;
  scores($('endTop'));
};

// ── Loop ──────────────────────────────────────────────────────────────────
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (mode === 'pause') {
    if (stale) present();
    stale = false;
  } else {
    // Two small steps keep fast falls from skipping past Nova.
    dt /= 2;
    game.step(dt);
    game.step(dt);
    present();
    stale = true;
  }
  if (mode === 'play') hud();
}

(async () => {
  game = new Game(screen.getContext('2d', { alpha: false }), await loadDogs(), on);
  try { game.setDog(localStorage.getItem('nova-dog')); } catch { /* storage blocked */ }
  game.calm = calm.matches;
  calm.addEventListener('change', () => { game.calm = calm.matches; });
  game.load(0, true);
  fit();
  new ResizeObserver(fit).observe($('stage'));
  sound();
  const n = parseInt(new URLSearchParams(location.search).get('level'), 10);
  if (n >= 1 && n <= LEVELS.length) newGame(n - 1);
  else menu();
  window.__nova = game;
  performance.mark('ready');
  requestAnimationFrame((t) => { last = t; frame(t); });
})();
