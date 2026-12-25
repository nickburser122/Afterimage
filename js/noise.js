import { h, pickOne, rand } from './core.js';

const LEVEL_KEY = 'reaction-time.noise';
const SOUND_KEY = 'afterimage.sound';
const SAVED = ['', 'low', '1', 'high'];

export const LEVELS = ['Off', 'Low', 'Mid', 'High'];
export const VARIANTS = ['-noise-low', '-noise', '-noise-high'].flatMap(v => [v, v + '-sound']);

const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const put = (k, v) => {
  try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {}
};

export const noise = {
  level: Math.max(0, SAVED.indexOf(get(LEVEL_KEY) || '')),
  sound: get(SOUND_KEY) === '1',
  setLevel(n) { this.level = n; put(LEVEL_KEY, SAVED[n]); },
  setSound(on) { this.sound = on; put(SOUND_KEY, on ? '1' : ''); },
  suffix() {
    return this.level ? ['', '-noise-low', '-noise', '-noise-high'][this.level] + (this.sound ? '-sound' : '') : '';
  },
  label() {
    return this.level ? `Noise ${LEVELS[this.level].toLowerCase()}${this.sound ? ' + sound' : ''}` : '';
  }
};

const LETTERS = [...'BCDFGHJKLMNPQRSTVZ'];
const WORDS = ['now', 'go', 'press', 'wait', 'stop', 'tap', 'early', 'late'];
const COLOURS = ['Red', 'Green', 'Blue', 'Yellow'];
const stray = () => String(Math.floor(Math.random() * 10 ** (1 + Math.floor(Math.random() * 4))));

const shape = () => {
  const s = Math.round(rand(18, 60));
  return h('span', { class: `shape ${pickOne(['disc', 'square', 'ring'])}`, 'data-tone': pickOne(['ink', 'stop', 'acc']), style: `width:${s}px;height:${s}px` });
};

const LURES = {
  numbers: { make: () => h('span', { text: stray() }), say: () => String(Math.floor(Math.random() * 10)) },
  letters: { make: () => h('span', { text: pickOne(LETTERS) }), say: () => pickOne(LETTERS) },
  arrows: { make: () => h('span', { text: pickOne(['←', '→']) }), say: () => pickOne(['left', 'right']) },
  words: { make: () => h('span', { text: pickOne(WORDS) }), say: () => pickOne(WORDS) },
  colours: { make: () => h('span', { text: pickOne(COLOURS), 'data-ink': pickOne([...'rgby']) }), say: () => pickOne(COLOURS) },
  shapes: { make: shape, say: () => pickOne(WORDS) },
  targets: { make: () => h('span', { class: 'fake' }), say: () => pickOne(WORDS) }
};

const RATE = [null, [700, 1300], [320, 700], [140, 340]];

function spot(clear) {
  for (let k = 0; k < 16; k++) {
    const x = rand(2, 88);
    const y = rand(8, 84);
    if (!clear || Math.abs(x - 46) > clear[0] || Math.abs(y - 46) > clear[1]) return [x, y];
  }
  return [rand(2, 88), pickOne([8, 84])];
}

export function clutter(stage, sc, level, lure, clear) {
  const { make } = LURES[lure];
  const layer = h('div', { class: 'storm clutter', 'aria-hidden': 'true' });
  const life = lure === 'targets' ? 1200 : 750;
  const place = (el, x, y) => {
    el.style.left = `${x.toFixed(1)}%`;
    el.style.top = `${y.toFixed(1)}%`;
    el.style.setProperty('--r', `${Math.round(rand(-16, 16))}deg`);
    if (!el.style.width) el.style.fontSize = `${rand(1.2, 3.2).toFixed(2)}rem`;
    layer.append(el);
  };
  const pop = () => {
    const el = make();
    place(el, ...spot(clear));
    sc.after(life, () => el.remove());
    sc.after(rand(...RATE[level]), pop);
  };
  const drift = () => {
    const el = shape();
    place(el, -12, clear ? pickOne([rand(4, 14), rand(80, 90)]) : rand(6, 86));
    el.classList.add('drift');
    sc.after(2600, () => el.remove());
    sc.after(rand(900, 1700), drift);
  };
  stage.append(layer);
  sc.after(rand(200, 600), pop);
  if (level === 3) sc.after(500, drift);
}

export function storm(field, sc, level) {
  const layer = h('div', { class: 'storm', 'aria-hidden': 'true' });
  const pace = [1, 2.5, 1, .5][level];
  let on = true;
  const tick = () => {
    if (!on) return;
    const s = h('span', {
      text: stray(),
      style: `left:${rand(2, 84).toFixed(1)}%;top:${rand(10, 82).toFixed(1)}%;font-size:${rand(1.2, 3.6).toFixed(2)}rem;--r:${Math.round(rand(-16, 16))}deg`
    });
    layer.append(s);
    sc.after(750, () => s.remove());
    sc.after(rand(70, 170) * pace, tick);
  };
  field.append(layer);
  tick();
  return () => { on = false; layer.remove(); };
}

export function flicker(cells, sc, count, ms, level) {
  const end = performance.now() + ms;
  const k = level === 3 ? count * 2 : count;
  const pace = level === 1 ? 2.2 : 1;
  const tick = () => {
    if (performance.now() > end) return;
    for (let j = 0; j < k; j++) {
      const c = pickOne(cells);
      c.classList.add('decoy');
      sc.after(160, () => c.classList.remove('decoy'));
    }
    sc.after(rand(120, 260) * pace, tick);
  };
  tick();
}

let ctx = null;
let hiss = null;
const speech = window.speechSynthesis;
if (speech) speech.getVoices();

export function din(sc, level, lure) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (Audio) {
    if (!ctx) {
      ctx = new Audio();
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ctx.resume().catch(() => {});
    const out = ctx.createGain();
    out.gain.value = .8;
    out.connect(ctx.destination);
    const blip = () => {
      const t = ctx.currentTime;
      const len = rand(.08, .35);
      const env = ctx.createGain();
      const tone = Math.random() < .65;
      let src;
      if (tone) {
        src = ctx.createOscillator();
        src.type = pickOne(['sine', 'triangle', 'square']);
        src.frequency.setValueAtTime(rand(180, 1400), t);
        src.connect(env);
      } else {
        const band = ctx.createBiquadFilter();
        src = ctx.createBufferSource();
        src.buffer = hiss;
        band.type = 'bandpass';
        band.frequency.value = rand(300, 3000);
        src.connect(band).connect(env);
      }
      const peak = tone ? rand(.03, .09) : rand(.08, .2);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(peak, t + .01);
      env.gain.linearRampToValueAtTime(0, t + len);
      env.connect(out);
      src.start(t);
      src.stop(t + len);
      sc.after(rand(...[null, [900, 1800], [450, 1000], [200, 550]][level]), blip);
    };
    sc.after(300, blip);
    sc.tidy(() => out.disconnect());
  }
  if (speech && level > 1) {
    const talk = () => {
      const voice = speech.getVoices().find(v => v.localService && v.lang.startsWith('en'));
      if (voice && !speech.speaking) {
        const u = new SpeechSynthesisUtterance(LURES[lure].say());
        u.voice = voice;
        u.lang = voice.lang;
        u.volume = .7;
        u.rate = rand(.9, 1.3);
        speech.speak(u);
      }
      sc.after(level === 3 ? rand(1100, 2000) : rand(2400, 4200), talk);
    };
    sc.after(900, talk);
    sc.tidy(() => speech.cancel());
  }
}
