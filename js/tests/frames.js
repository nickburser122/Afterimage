import { avg, h, rand } from '../core.js';
import { clockStep, display } from '../device.js';
import { onPress, stamp } from './shared.js';

const F = 1000 / 60;
const TOTAL = 10;
const REPEATS = 8;
const COARSE = 4;

const tenth = n => Math.round(n * 10) / 10;
const signed = n => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n);
const frames = n => `${n} ${n === 1 ? 'frame' : 'frames'}`;

function rig(stage, sc, done, size, begin) {
  const errs = [];
  let repeats = 0;
  const big = h('div', { class: 'big' });
  const sub = h('div', { class: 'label' });
  const lights = Array.from({ length: size }, () => h('i'));
  const pips = Array.from({ length: TOTAL }, () => h('i'));
  const field = h('div', { class: 'field col frames' },
    h('div', { class: 'readout' }, big, sub),
    h('div', { class: 'lamps' }, lights),
    h('div', { class: 'pips' }, pips));
  stage.replaceChildren(field);

  const say = (b, l) => {
    big.textContent = b;
    sub.textContent = l;
    pips.forEach((p, i) => p.classList.toggle('on', i < errs.length));
  };
  const next = () => {
    lights.forEach(x => x.classList.remove('on'));
    say('', '');
    begin();
  };
  const finish = () => {
    const exact = errs.filter(e => e === 0).length;
    done(tenth(avg(errs.map(Math.abs))), `${exact} of ${TOTAL} exact · average offset ${signed(tenth(avg(errs)))}`);
  };
  const r = {
    field,
    lights,
    say,
    half: F / 2,
    limit: F * 1.5,
    score(ms, under, over) {
      const e = Math.round(ms / F);
      errs.push(e);
      say(e ? signed(e) : '0', e ? `${frames(Math.abs(e))} ${e < 0 ? under : over}` : 'Exact frame');
      sc.after(1100, errs.length < TOTAL ? next : finish);
    },
    drop() {
      if (++repeats > REPEATS) return done(null, 'Screen frames kept dropping, so this run has no score');
      say('', 'A screen frame dropped. This one runs again.');
      sc.after(1200, next);
    },
    pass() {
      say('', 'No press. This one runs again.');
      sc.after(1000, next);
    }
  };

  const step = clockStep();
  if (step > COARSE) {
    done(null, `This browser rounds time to ${Math.round(step)} ms, too coarse to time a frame`);
    return r;
  }
  say('', 'Checking the screen');
  display().then(d => {
    r.half = d.frame / 2;
    r.limit = Math.max(d.frame * 1.9, F * 1.5);
    sc.after(300, next);
  });
  return r;
}

export function frame(stage, sc, done) {
  let state = 'idle';
  let target = 0;
  let beat = 0;
  let last = 0;
  const r = rig(stage, sc, done, 4, () => {
    beat = Math.round(rand(24, 42)) * F;
    sc.after(rand(400, 900), () => sc.frame(t0 => {
      let k = 0;
      state = 'run';
      target = t0 + beat * 3;
      last = t0;
      const tick = ts => {
        if (state !== 'run') return;
        if (ts - last > r.limit) {
          state = 'idle';
          return r.drop();
        }
        last = ts;
        while (k < 4 && ts >= t0 + beat * k - r.half) r.lights[k++].classList.add('on');
        if (ts > target + beat) {
          state = 'idle';
          return r.pass();
        }
        sc.frame(tick);
      };
      tick(t0);
    }));
  });
  onPress(sc, r.field, e => {
    const t = stamp(e);
    if (state !== 'run' || t < target - beat * .6) return;
    state = 'idle';
    if (t - last > r.limit) return r.drop();
    r.score(t - target, 'early', 'late');
  });
}

export function link(stage, sc, done) {
  const FLASH = 3 * F;
  let state = 'idle';
  let target = 0;
  let first = 0;
  const r = rig(stage, sc, done, 2, () => {
    const gap = Math.round(rand(8, 32));
    sc.after(rand(500, 900), () => sc.frame(t0 => {
      let last = t0;
      let second = 0;
      const tick = ts => {
        if (ts - last > r.limit) return r.drop();
        last = ts;
        if (!second && ts >= t0 + gap * F - r.half) second = ts;
        r.lights[0].classList.toggle('on', ts < t0 + FLASH - r.half);
        r.lights[1].classList.toggle('on', second > 0 && ts < second + FLASH - r.half);
        if (second && ts > second + FLASH + 120) {
          target = second - t0;
          state = 'first';
          return r.say(String(gap), 'frames · press twice with that gap');
        }
        sc.frame(tick);
      };
      tick(t0);
    }));
  });
  onPress(sc, r.field, e => {
    const t = stamp(e);
    if (state === 'first') {
      first = t;
      state = 'second';
      r.lights[0].classList.add('on');
    } else if (state === 'second') {
      const gap = t - first;
      if (gap > 1500) {
        first = t;
        return;
      }
      state = 'idle';
      r.lights[1].classList.add('on');
      r.score(gap - target, 'short', 'long');
    }
  });
}
