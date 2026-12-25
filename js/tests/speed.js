import { avg, h, plural, rand, shuffle } from '../core.js';
import { corner, finishErrors, onPress, onSide, series, sides } from './shared.js';

export function reaction(stage, sc, done) {
  const TOTAL = 5;
  const times = [];
  let state = 'idle';
  let t0 = 0;
  let timer = 0;
  const big = h('div', { class: 'big' });
  const sub = h('div', { class: 'label' });
  const dots = Array.from({ length: TOTAL }, () => h('i'));
  const field = h('div', { class: 'field' }, h('div', { class: 'readout' }, big, sub), h('div', { class: 'pips' }, dots));
  stage.replaceChildren(field);

  const set = (s, b, l) => {
    state = s;
    field.dataset.state = s;
    big.textContent = b;
    sub.textContent = l;
    dots.forEach((d, i) => d.classList.toggle('on', i < times.length));
  };
  const arm = () => {
    set('wait', 'Wait', '');
    timer = sc.after(rand(1500, 4500), () => {
      field.dataset.state = 'go';
      big.textContent = '';
      sc.frame(() => {
        if (state !== 'wait' || field.dataset.state !== 'go') return;
        t0 = performance.now();
        state = 'go';
      });
    });
  };
  const early = () => {
    sc.cancel(timer);
    set('early', 'Early', 'Press to go again');
  };
  onPress(sc, field, () => {
    const now = performance.now();
    if (state === 'wait') early();
    else if (state === 'go') {
      const rt = Math.round(now - t0);
      if (rt < 100) return early();
      times.push(rt);
      set('shown', String(rt), times.length < TOTAL ? 'ms · press to continue' : 'ms · press to finish');
    } else if (state === 'early') arm();
    else if (state === 'shown') {
      if (times.length < TOTAL) arm();
      else done(avg(times), times.join(' · ') + ' ms');
    }
  });
  arm();
}

export function choice(stage, sc, done) {
  const TOTAL = 20;
  const plan = shuffle(Array.from({ length: TOTAL }, (_, i) => i % 2 === 0));
  const mark = h('div', { class: 'mark' });
  const count = corner();
  const field = h('div', { class: 'field plain' }, mark, count, sides());
  stage.replaceChildren(field);

  const paint = (kind, i) => { mark.dataset.kind = kind === 'cue' ? (plan[i] ? 'right' : 'left') : kind; };
  onSide(sc, field, series(sc, TOTAL, i => plan[i], paint, count, finishErrors(done)));
}

export function aim(stage, sc, done) {
  const TOTAL = 20;
  const times = [];
  let misses = 0;
  let t0 = 0;
  const target = h('button', { class: 'target', type: 'button', 'aria-label': 'Target' });
  const count = corner();
  const arena = h('div', { class: 'field plain arena' }, target, count);
  stage.replaceChildren(arena);

  const place = () => {
    const s = target.offsetWidth || 58;
    const p = 16;
    const x = p + Math.random() * Math.max(0, arena.clientWidth - s - p * 2);
    const y = p + 28 + Math.random() * Math.max(0, arena.clientHeight - s - p * 2 - 28);
    target.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    count.textContent = `${times.length + 1} / ${TOTAL}`;
    const on = target.classList.contains('in');
    target.classList.toggle('in', !on);
    target.classList.toggle('in2', on);
    t0 = performance.now();
    sc.frame(() => { t0 = performance.now(); });
  };
  sc.on(arena, 'pointerdown', e => {
    e.preventDefault();
    if (e.target !== target) {
      misses++;
      const on = arena.classList.contains('miss');
      arena.classList.toggle('miss', !on);
      arena.classList.toggle('miss2', on);
      return;
    }
    times.push(performance.now() - t0);
    if (times.length >= TOTAL) return done(avg(times), `${TOTAL} targets · ${plural(misses, 'extra tap')}`);
    place();
  });
  place();
}

export function timing(stage, sc, done) {
  const TOTAL = 5;
  const GOAL = .75;
  const errs = [];
  const shown = [];
  let state = 'hold';
  let t0 = 0;
  let dur = 0;
  let w = 0;
  const big = h('div', { class: 'big' });
  const sub = h('div', { class: 'label' });
  const dot = h('i');
  const track = h('div', { class: 'track' }, h('b'), dot);
  const dots = Array.from({ length: TOTAL }, () => h('i'));
  const field = h('div', { class: 'field col timing' }, h('div', { class: 'readout' }, big, sub), track, h('div', { class: 'pips' }, dots));
  stage.replaceChildren(field);

  const set = (s, b, l) => {
    state = s;
    big.textContent = b;
    sub.textContent = l;
    field.classList.toggle('off', s === 'missed');
    dots.forEach((d, i) => d.classList.toggle('on', i < errs.length));
  };
  const move = () => {
    if (state !== 'run') return;
    const p = (performance.now() - t0) / dur;
    if (p >= 1) return set('missed', 'Passed', 'Press to go again');
    dot.style.transform = `translate3d(${(p * w).toFixed(1)}px,0,0)`;
    sc.frame(move);
  };
  const arm = () => {
    set('hold', '', '');
    track.classList.remove('on');
    sc.after(rand(500, 1300), () => {
      dur = rand(1200, 2400);
      w = track.clientWidth;
      dot.style.transform = 'translate3d(0,0,0)';
      track.classList.add('on');
      sc.frame(() => {
        t0 = performance.now();
        state = 'run';
        move();
      });
    });
  };
  onPress(sc, field, () => {
    const now = performance.now();
    if (state === 'run') {
      const e = Math.round(now - t0 - dur * GOAL);
      const a = Math.abs(e);
      errs.push(a);
      shown.push((e < 0 ? '−' : e ? '+' : '') + a);
      set('shown', shown[shown.length - 1], `ms ${e < 0 ? 'early' : e ? 'late' : 'exact'} · press to ${errs.length < TOTAL ? 'continue' : 'finish'}`);
    } else if (state === 'missed') arm();
    else if (state === 'shown') {
      if (errs.length < TOTAL) arm();
      else done(avg(errs), shown.join(' · ') + ' ms');
    }
  });
  arm();
}

export function glance(stage, sc, done) {
  const TOTAL = 26;
  const STEPS = [500, 400, 320, 250, 200, 160, 130, 100, 80, 65, 50, 33, 17];
  const used = [];
  let level = 0;
  let streak = 0;
  let slipped = false;
  let right = false;
  let goal = 0;
  let centreOk = false;
  let phase = 'gap';
  const at = (i, r) => {
    const a = i * Math.PI / 4 - Math.PI / 2;
    return `left:${(50 + Math.cos(a) * r).toFixed(2)}%;top:${(50 + Math.sin(a) * r).toFixed(2)}%`;
  };
  const mark = h('div', { class: 'mark' });
  const spots = Array.from({ length: 8 }, (_, i) => h('button', { class: 'spot', type: 'button', tabindex: '-1', 'data-i': i, 'aria-label': `Position ${i + 1}`, style: at(i, 43) }));
  const inner = Array.from({ length: 8 }, (_, i) => h('i', { class: 'spot', style: at(i, 25) }));
  const count = corner();
  const hints = sides();
  const ring = h('div', { class: 'glance' }, mark, inner, spots);
  const field = h('div', { class: 'field plain' }, ring, count, hints);
  stage.replaceChildren(field);

  const enter = p => {
    phase = p;
    ring.dataset.phase = p;
    hints.forEach(x => { x.hidden = p !== 'centre'; });
    spots.forEach((s, i) => { s.textContent = p === 'where' ? i + 1 : ''; });
  };
  const next = () => {
    if (used.length >= TOTAL) return done(avg(used.slice(-10)), `Shortest glance ${Math.min(...used)} ms · mean of the last ten`);
    right = Math.random() < .5;
    goal = Math.floor(Math.random() * 8);
    spots.forEach(s => s.classList.remove('goal', 'hit', 'wrong'));
    enter('gap');
    mark.dataset.kind = 'fix';
    count.textContent = `${used.length + 1} / ${TOTAL}`;
    sc.after(rand(700, 1200), show);
  };
  const show = () => {
    const ms = STEPS[level];
    used.push(ms);
    enter('show');
    mark.dataset.kind = right ? 'right' : 'left';
    spots[goal].classList.add('goal');
    sc.frame(() => {
      const t0 = performance.now();
      const hold = () => {
        if (performance.now() - t0 < ms - 8) return sc.frame(hold);
        spots[goal].classList.remove('goal');
        mark.dataset.kind = 'mask';
        enter('mask');
        sc.after(220, () => {
          mark.dataset.kind = 'fix';
          enter('centre');
          count.textContent = 'Centre arrow?';
        });
      };
      sc.frame(hold);
    });
  };
  const locate = i => {
    if (phase !== 'where' || !spots[i]) return;
    const ok = centreOk && i === goal;
    enter('done');
    mark.dataset.kind = ok ? 'ok' : 'bad';
    if (i !== goal) spots[i].classList.add('wrong');
    spots[goal].classList.add('hit');
    if (ok) {
      streak++;
      if (!slipped || streak === 2) {
        level = Math.min(level + 1, STEPS.length - 1);
        streak = 0;
      }
    } else {
      slipped = true;
      streak = 0;
      level = Math.max(level - 1, 0);
    }
    sc.after(ok ? 350 : 700, next);
  };
  sc.on(field, 'pointerdown', e => {
    if (phase !== 'where') return;
    const s = e.target.closest('button.spot');
    if (s) { e.preventDefault(); locate(+s.dataset.i); }
  });
  onSide(sc, field, side => {
    if (phase !== 'centre') return;
    centreOk = side === right;
    enter('where');
    count.textContent = 'Where was the disc?';
  });
  sc.on(document, 'keydown', e => {
    if (!e.repeat && /^[1-8]$/.test(e.key)) locate(+e.key - 1);
  });
  next();
}
