// All sound is synthesised, so there are no audio files to download.
const SCALES = { major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10] };
const TUNE = [0, 2, 4, 2, 3, null, 1, null, 0, 2, 4, 5, 4, null, 2, null];
const BASS = [0, 0, 3, 4];

let ctx = null;
let master;
let noiseBuf;
let loop = null;
let rain = null;
let muted = false;
try { muted = localStorage.getItem('nova-muted') === 'true'; } catch { /* storage blocked */ }

const hz = (n) => 261.63 * 2 ** (n / 12);

function tone(freq, dur, { type = 'triangle', vol = 0.18, to, at = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur, { vol = 0.2, freq = 900, type = 'lowpass', at = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t);
  s.stop(t + dur);
}

export const audio = {
  get muted() { return muted; },

  // Browsers only allow sound after a tap or key press.
  unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.8;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  },

  toggle() {
    muted = !muted;
    try { localStorage.setItem('nova-muted', String(muted)); } catch { /* storage blocked */ }
    if (master) master.gain.value = muted ? 0 : 0.8;
    return muted;
  },

  music(key, mode, fast = false) {
    this.stopMusic();
    let step = 0;
    const tick = () => {
      const s = SCALES[mode];
      const at = (n) => key + s[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
      const bar = Math.floor(step / 16) % 4;
      const n = TUNE[step % 16];
      if (n !== null) tone(hz(at(n + BASS[bar])), 0.2, { vol: 0.045, type: 'square' });
      if (step % 4 === 0) tone(hz(at(BASS[bar]) - 24), 0.3, { vol: 0.13 });
      if (step % 4 === 2) noise(0.04, { vol: 0.035, freq: 6000, type: 'highpass' });
      step++;
    };
    loop = setInterval(tick, fast ? 105 : 150);
  },
  stopMusic() { clearInterval(loop); loop = null; },

  rain(on) {
    if (rain) { rain.stop(); rain = null; }
    if (!on || !ctx) return;
    rain = ctx.createBufferSource();
    rain.buffer = noiseBuf;
    rain.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1900;
    f.Q.value = 0.4;
    const g = ctx.createGain();
    g.gain.value = 0.075;
    rain.connect(f).connect(g).connect(master);
    rain.start();
  },

  catch(combo) {
    const n = Math.min(combo, 14);
    const s = SCALES.major;
    const f = hz(s[n % 5] + 12 * Math.floor(n / 5));
    tone(f, 0.12, { vol: 0.2 });
    tone(f * 1.5, 0.16, { vol: 0.14, at: 0.05 });
  },
  jump() { tone(260, 0.14, { to: 560, vol: 0.1 }); },
  dash() { noise(0.18, { freq: 1600, vol: 0.12 }); },
  miss() { tone(220, 0.2, { to: 120, vol: 0.12 }); },
  hurt() { tone(330, 0.3, { to: 80, type: 'sawtooth', vol: 0.14 }); noise(0.12, { vol: 0.18 }); },
  thunder() { noise(1.8, { freq: 190, vol: 0.9 }); noise(0.2, { freq: 2600, vol: 0.28 }); },
  chomp() { noise(0.07, { freq: 1200, vol: 0.3 }); tone(180, 0.14, { to: 90, type: 'square', vol: 0.14 }); },
  tick() { tone(880, 0.05, { type: 'square', vol: 0.05 }); },
  zoom() { [0, 4, 7, 12, 16, 19].forEach((n, i) => tone(hz(n), 0.16, { type: 'square', vol: 0.09, at: i * 0.055 })); },
  win() { [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => tone(hz(n), 0.24, { vol: 0.18, at: i * 0.09 })); },
  lose() { [7, 5, 3, 0].forEach((n, i) => tone(hz(n - 5), 0.3, { vol: 0.16, at: i * 0.17 })); },
};
