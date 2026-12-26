import { avg, h, pickOne, plural, rand } from '../core.js';
import { clockStep, display } from '../device.js';
import { corner, onPress, stamp } from './shared.js';

const F = 1000 / 60;
const TOTAL = 10;
const REPEATS = 8;
const COARSE = 4;
const EDGE = 6;

const tenth = n => Math.round(n * 10) / 10;
const signed = n => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n);
const frames = n => `${n} ${n === 1 ? 'frame' : 'frames'}`;
const int = (a, b) => Math.floor(rand(a, b + 1));
const lamps = n => Array.from({ length: n }, () => h('i'));

function prepare(sc, done, say, go) {
  const step = clockStep();
  if (step > COARSE) {
    done(null, `This browser rounds time to ${Math.round(step)} ms, too coarse to time a frame`);
    return;
  }
  say('', 'Checking the screen');
  display().then(d => sc.after(300, () => go({ half: d.frame / 2, limit: Math.max(d.frame * 1.9, F * 1.5) })));
}

function rig(stage, sc, done, { lights = [], lane, total = TOTAL, begin }) {
  const errs = [];
  let repeats = 0;
  const big = h('div', { class: 'big' });
  const sub = h('div', { class: 'label', role: 'status' });
  const pips = lamps(total);
  const cells = lane ? [] : lamps(EDGE * 2 + 1);
  const field = h('div', { class: 'field col frames' },
    h('div', { class: 'readout' }, big, sub),
    lane || h('div', { class: 'lamps' }, lights),
    !lane && h('div', { class: 'strip', 'aria-hidden': 'true' }, cells),
    h('div', { class: 'pips' }, pips));
  stage.replaceChildren(field);

  const finish = () => {
    const exact = errs.filter(e => e === 0).length;
    done(tenth(avg(errs.map(Math.abs))), `${exact} of ${total} exact · average offset ${signed(tenth(avg(errs)))}`);
  };
  const r = {
    field,
    lights,
    count: 0,
    half: F / 2,
    limit: F * 1.5,
    say(b, l) {
      big.textContent = b;
      sub.textContent = l;
      pips.forEach((p, i) => p.classList.toggle('on', i < r.count));
    },
    next() {
      lights.forEach(x => x.classList.remove('on'));
      cells.forEach(x => x.classList.remove('hit'));
      r.say('', '');
      begin();
    },
    score(ms, under, over) {
      const e = Math.round(ms / F);
      errs.push(e);
      r.count = errs.length;
      cells[Math.max(-EDGE, Math.min(EDGE, e)) + EDGE].classList.add('hit');
      r.say(e ? signed(e) : '0', e ? `${frames(Math.abs(e))} ${e < 0 ? under : over}` : 'Exact frame');
      sc.after(1100, errs.length < total ? r.next : finish);
    },
    again(text) {
      r.say('', `${text} This one runs again.`);
      sc.after(1100, r.next);
    },
    drop() {
      if (++repeats > REPEATS) return done(null, 'Screen frames kept dropping, so this run has no score');
      r.again('A screen frame dropped.');
    }
  };
  prepare(sc, done, r.say, d => {
    Object.assign(r, d);
    r.next();
  });
  return r;
}

export function frame(stage, sc, done) {
  let state = 'idle';
  let target = 0;
  let beat = 0;
  let last = 0;
  const r = rig(stage, sc, done, {
    lights: lamps(4),
    begin() {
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
            return r.again('No press.');
          }
          sc.frame(tick);
        };
        tick(t0);
      }));
    }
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
  const r = rig(stage, sc, done, {
    lights: lamps(2),
    begin() {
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
    }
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

export function hold(stage, sc, done) {
  let state = 'idle';
  let goal = 0;
  let from = 0;
  let held = null;
  const r = rig(stage, sc, done, {
    lights: lamps(1),
    begin() {
      goal = int(6, 45);
      state = 'ready';
      r.say(String(goal), `${goal === 1 ? 'frame' : 'frames'} · hold, then let go`);
    }
  });
  const source = e => (e.type.startsWith('key') ? e.code : e.pointerId);
  const release = e => {
    if (state !== 'held' || source(e) !== held) return;
    state = 'idle';
    r.lights[0].classList.remove('on');
    const ms = stamp(e) - from;
    if (e.type === 'pointercancel' || ms > 2000) return r.again('The hold was lost.');
    r.score(ms - goal * F, 'short', 'long');
  };
  onPress(sc, r.field, e => {
    if (state !== 'ready') return;
    from = stamp(e);
    held = source(e);
    state = 'held';
    r.lights[0].classList.add('on');
  });
  sc.on(document, 'pointerup', release);
  sc.on(document, 'pointercancel', release);
  sc.on(document, 'keyup', release);
  sc.on(r.field, 'contextmenu', e => e.preventDefault());
  sc.on(window, 'blur', () => {
    if (state !== 'held') return;
    state = 'idle';
    r.again('The hold was lost.');
  });
}

export function double(stage, sc, done) {
  const touch = matchMedia('(hover:none)').matches;
  let state = 'idle';
  let first = null;
  let timer = 0;
  const r = rig(stage, sc, done, {
    lights: lamps(2),
    begin() {
      sc.after(300, () => {
        first = null;
        state = 'ready';
        r.say(touch ? 'Both' : 'F + J', touch ? 'Two thumbs, together' : 'Together');
      });
    }
  });
  const press = (e, id, x) => {
    e.preventDefault();
    if (state !== 'ready' || (first && first.id === id)) return;
    const hit = { id, x, t: stamp(e) };
    if (!first) {
      first = hit;
      if (id === 'KeyF' || id === 'KeyJ') r.lights[id === 'KeyJ' ? 1 : 0].classList.add('on');
      timer = sc.after(600, () => {
        state = 'idle';
        r.again('Only one press arrived.');
      });
      return;
    }
    sc.cancel(timer);
    state = 'idle';
    r.lights.forEach(x => x.classList.add('on'));
    const [left, right] = first.x <= hit.x ? [first, hit] : [hit, first];
    r.score(right.t - left.t, 'late on the left', 'late on the right');
  };
  sc.on(document, 'keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyF') press(e, e.code, 0);
    else if (e.code === 'KeyJ') press(e, e.code, 1);
  });
  sc.on(r.field, 'pointerdown', e => {
    if (e.pointerType === 'touch') press(e, e.pointerId, e.clientX);
  });
}

export function shrink(stage, sc, done) {
  const SIZES = [12, 9, 7, 5, 4, 3, 2, 1];
  const SPAN = 90;
  const LIVES = 3;
  let level = 0;
  let misses = 0;
  let state = 'idle';
  let t0 = 0;
  let last = 0;
  let opens = 0;
  let closes = 0;
  let width = 0;
  const zone = h('b');
  const head = h('i');
  const lane = h('div', { class: 'lane' }, zone, head);
  const move = t => {
    const p = Math.max(0, Math.min(1, (t - t0) / (SPAN * F)));
    head.style.transform = `translate3d(${(p * width).toFixed(1)}px,0,0)`;
  };
  const finish = () => {
    if (!level) return done(null, 'No window landed');
    done(SIZES[level - 1], `${level} of ${SIZES.length} windows · ${plural(misses, 'miss')}`);
  };
  const judge = (t, passed) => {
    state = 'idle';
    const off = t < opens ? t - opens : t > closes ? t - closes : 0;
    if (off) misses++; else level++;
    r.count = level;
    const n = Math.max(1, Math.ceil(Math.abs(off) / F));
    if (passed) r.say('Passed', `${LIVES - misses} left`);
    else if (off) r.say(signed(off < 0 ? -n : n), `${frames(n)} ${off < 0 ? 'early' : 'late'} · ${LIVES - misses} left`);
    else r.say('In', `${frames(SIZES[level - 1])} landed`);
    sc.after(1000, misses >= LIVES || level >= SIZES.length ? finish : r.next);
  };
  const r = rig(stage, sc, done, {
    lane,
    total: SIZES.length,
    begin() {
      const size = SIZES[level];
      const at = int(45, 74);
      width = lane.clientWidth;
      zone.style.left = `${at / SPAN * 100}%`;
      zone.style.width = `${size / SPAN * 100}%`;
      head.style.transform = 'translate3d(0,0,0)';
      r.say(String(size), 'frame window');
      sc.after(rand(800, 1200), () => sc.frame(ts => {
        t0 = ts;
        last = ts;
        opens = t0 + at * F;
        closes = opens + size * F;
        state = 'run';
        const tick = now => {
          if (state !== 'run') return;
          if (now - last > r.limit) {
            state = 'idle';
            return r.drop();
          }
          last = now;
          move(now);
          if (now > closes + 15 * F) return judge(now, true);
          sc.frame(tick);
        };
        tick(ts);
      }));
    }
  });
  onPress(sc, r.field, e => {
    if (state !== 'run') return;
    const t = stamp(e);
    if (t - last > r.limit) {
      state = 'idle';
      return r.drop();
    }
    move(t);
    judge(t, false);
  });
}

export function route(stage, sc, done) {
  const COUNT = 16;
  const NEEDED = 12;
  const MISS = 10;
  const REACH = 9 * F;
  const SPAN = 90 * F;
  const LINE = .18;
  const DIRS = [['ArrowLeft', '←', 'Left'], ['ArrowDown', '↓', 'Down'], ['ArrowUp', '↑', 'Up'], ['ArrowRight', '→', 'Right']];
  let live = false;
  let notes = [];
  const big = h('div', { class: 'big' });
  const sub = h('div', { class: 'label', role: 'status' });
  const count = corner(`0 / ${COUNT}`);
  const lane = h('div', { class: 'lane route' }, h('b'));
  const keys = h('div', { class: 'keys' }, DIRS.map((d, i) =>
    h('button', { class: 'key', type: 'button', tabindex: '-1', 'data-d': i, 'aria-label': d[2], text: d[1] })));
  stage.replaceChildren(h('div', { class: 'field plain col frames' },
    h('div', { class: 'cue' }, h('div', { class: 'readout' }, big, sub)), lane, keys, count));

  const say = (b, l) => {
    big.textContent = b;
    sub.textContent = l;
  };
  const resolve = (n, e, ok) => {
    n.done = true;
    n.e = e;
    n.missed = !ok;
    n.el.classList.add(ok ? 'hit' : 'wrong');
    count.textContent = `${notes.filter(x => x.done).length} / ${COUNT}`;
  };
  const finish = () => {
    live = false;
    const kept = notes.filter(n => !n.skip);
    if (kept.length < NEEDED) return done(null, 'Too many screen frames dropped, so this run has no score');
    const exact = kept.filter(n => !n.missed && n.e === 0).length;
    const lost = kept.filter(n => n.missed).length;
    done(tenth(avg(kept.map(n => Math.abs(n.e)))), `${exact} of ${kept.length} exact · ${plural(lost, 'miss')}`);
  };
  const judge = (dir, t) => {
    if (!live) return;
    const near = notes.filter(n => !n.done && Math.abs(t - n.t) <= REACH).sort((a, b) => Math.abs(t - a.t) - Math.abs(t - b.t))[0];
    if (!near) return;
    if (near.skip) {
      near.done = true;
      return;
    }
    if (near.dir !== dir) {
      resolve(near, MISS, false);
      return say('×', 'Wrong direction');
    }
    const e = Math.round((t - near.t) / F);
    resolve(near, e, true);
    say(e ? signed(e) : '0', e ? `${frames(Math.abs(e))} ${e < 0 ? 'early' : 'late'}` : 'Exact frame');
  };
  sc.on(document, 'keydown', e => {
    const i = DIRS.findIndex(d => d[0] === e.key);
    if (i < 0) return;
    e.preventDefault();
    if (!e.repeat) judge(i, stamp(e));
  });
  sc.on(keys, 'pointerdown', e => {
    const b = e.target.closest('.key');
    if (!b) return;
    e.preventDefault();
    judge(+b.dataset.d, stamp(e));
  });

  prepare(sc, done, say, ({ limit }) => {
    say('', 'Press each arrow on the line');
    sc.frame(t0 => {
      const width = lane.clientWidth;
      let at = 110;
      let last = t0;
      notes = Array.from({ length: COUNT }, () => {
        const dir = int(0, 3);
        const el = h('i', { text: DIRS[dir][1] });
        const n = { dir, el, t: t0 + at * F, done: false, skip: false, missed: false, e: 0 };
        at += pickOne([14, 16, 20, 24, 30]);
        return n;
      });
      lane.append(...notes.map(n => n.el));
      live = true;
      const tick = ts => {
        if (!live) return;
        const slipped = ts - last > limit;
        for (const n of notes) {
          if (slipped && !n.done && n.t > last - REACH && n.t < ts + 20 * F) {
            n.skip = true;
            n.el.classList.add('skip');
          }
          if (!n.done && !n.skip && ts > n.t + REACH) {
            resolve(n, MISS, false);
            say('×', 'Missed');
          }
          const x = (LINE + (n.t - ts) / SPAN) * width;
          n.el.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
        }
        last = ts;
        if (ts > notes[COUNT - 1].t + 45 * F) return finish();
        sc.frame(tick);
      };
      tick(t0);
    });
  });
}

export function mash(stage, sc, done) {
  const LENGTH = 5000;
  const times = [];
  let over = false;
  const big = h('div', { class: 'big', text: '0' });
  const sub = h('div', { class: 'label', text: 'The clock starts on your first press' });
  const field = h('div', { class: 'field col frames' }, h('div', { class: 'readout' }, big, sub));
  stage.replaceChildren(field);
  onPress(sc, field, e => {
    const t = stamp(e);
    if (over || (times.length && t - times[0] > LENGTH)) return;
    times.push(t);
    big.textContent = String(times.length);
    if (times.length > 1) return;
    sub.textContent = 'Keep going';
    field.append(h('div', { class: 'bar', style: `animation-duration:${LENGTH}ms` }));
    sc.after(LENGTH, () => {
      over = true;
      sub.textContent = 'Time';
      const gaps = times.slice(1).map((x, i) => x - times[i]);
      const least = gaps.length ? ` · shortest gap ${tenth(Math.min(...gaps) / F)} frames` : '';
      sc.after(1200, () => done(times.length, `${(times.length / LENGTH * 1000).toFixed(1)} a second${least}`));
    });
  });
}
