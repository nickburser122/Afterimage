import { avg, h, rand, shuffle } from '../core.js';
import { flicker } from '../noise.js';
import { corner, finishErrors, finishInterference, onPick, onPress, onSide, series, sides } from './shared.js';

export function inhibit(stage, sc, done) {
  const TOTAL = 24;
  const plan = shuffle(Array.from({ length: TOTAL }, (_, i) => i < 17));
  const rts = [];
  let errors = 0;
  let i = -1;
  let state = 'gap';
  let t0 = 0;
  let timer = 0;
  const mark = h('div', { class: 'mark' });
  const count = corner();
  const field = h('div', { class: 'field plain' }, mark, count);
  stage.replaceChildren(field);

  const finish = () => {
    const acc = Math.round((TOTAL - errors) / TOTAL * 100);
    if (!rts.length || acc < 80) return done(null, `Accuracy ${acc}% · times are saved from 80%`);
    done(avg(rts), `Accuracy ${acc}%`);
  };
  const next = () => {
    if (++i >= TOTAL) return finish();
    state = 'gap';
    mark.dataset.kind = 'fix';
    count.textContent = `${i + 1} / ${TOTAL}`;
    timer = sc.after(rand(700, 1800), show);
  };
  const feedback = ok => {
    state = 'fb';
    sc.cancel(timer);
    if (!ok) errors++;
    mark.dataset.kind = ok ? 'ok' : 'bad';
    sc.after(ok ? 260 : 520, next);
  };
  const show = () => {
    state = 'pre';
    mark.dataset.kind = plan[i] ? 'go' : 'stop';
    sc.frame(() => {
      if (state !== 'pre') return;
      t0 = performance.now();
      state = plan[i] ? 'go' : 'stop';
      timer = sc.after(900, () => feedback(state === 'stop'));
    });
  };
  onPress(sc, field, () => {
    const now = performance.now();
    if (state === 'fb') return;
    if (state === 'go' && now - t0 >= 100) {
      rts.push(now - t0);
      feedback(true);
    } else feedback(false);
  });
  next();
}

export function stroop(stage, sc, done) {
  const TOTAL = 20;
  const NAMES = ['Red', 'Green', 'Blue', 'Yellow'];
  const KEYS = 'rgby';
  const CODES = ['KeyR', 'KeyG', 'KeyB', 'KeyY'];
  const plan = [];
  for (const same of shuffle(Array.from({ length: TOTAL }, (_, i) => i < 8))) {
    let c;
    do { c = Math.floor(Math.random() * 4); } while (plan.length && c === plan[plan.length - 1].c);
    plan.push({ c, w: same ? c : (c + 1 + Math.floor(Math.random() * 3)) % 4, same });
  }
  const mark = h('div', { class: 'mark' });
  const word = h('div', { class: 'word', hidden: true });
  const count = corner();
  const keys = h('div', { class: 'keys' }, NAMES.map((n, i) =>
    h('button', { class: 'key', type: 'button', 'data-i': i }, h('u', { text: n[0] }), n.slice(1))));
  stage.replaceChildren(h('div', { class: 'field plain col' }, h('div', { class: 'cue' }, mark, word), keys, count));

  const paint = (kind, i) => {
    const on = kind === 'cue';
    if (on) {
      word.textContent = NAMES[plan[i].w];
      word.dataset.ink = KEYS[plan[i].c];
    } else mark.dataset.kind = kind;
    word.hidden = !on;
    mark.hidden = on;
  };
  const press = series(sc, TOTAL, i => plan[i].c, paint, count, finishInterference(done, plan));
  onPick(sc, keys, '.key', k => press(+k.dataset.i));
  sc.on(document, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();
    const i = /^[a-z]$/.test(k) ? KEYS.indexOf(k) : CODES.indexOf(e.code);
    if (i >= 0) { e.preventDefault(); press(i); }
  });
}

export function flanker(stage, sc, done) {
  const TOTAL = 20;
  const plan = shuffle(Array.from({ length: TOTAL }, (_, i) => ({ right: i % 2 === 0, same: i % 5 < 2 })));
  const mark = h('div', { class: 'mark' });
  const arrows = Array.from({ length: 5 }, () => h('i'));
  const row = h('div', { class: 'flank', hidden: true }, arrows);
  const count = corner();
  const field = h('div', { class: 'field plain' }, mark, row, count, sides());
  stage.replaceChildren(field);

  const paint = (kind, i) => {
    const on = kind === 'cue';
    if (on) arrows.forEach((a, j) => a.classList.toggle('l', (j === 2 || plan[i].same) !== plan[i].right));
    else mark.dataset.kind = kind;
    row.hidden = !on;
    mark.hidden = on;
  };
  onSide(sc, field, series(sc, TOTAL, i => plan[i].right, paint, count, finishInterference(done, plan)));
}

export function match(stage, sc, done) {
  const TOTAL = 20;
  const SIZE = 16;
  const LIT = 6;
  const plan = shuffle(Array.from({ length: TOTAL }, (_, i) => i % 2 === 0)).map(same => {
    const order = shuffle([...Array(SIZE).keys()]);
    const left = order.slice(0, LIT);
    return { same, left, right: same ? left : order.slice(1, LIT + 1) };
  });
  const mark = h('div', { class: 'mark' });
  const boards = [0, 1].map(() => h('div', { class: 'twin' }, Array.from({ length: SIZE }, () => h('i'))));
  const pair = h('div', { class: 'twins', hidden: true }, boards);
  const count = corner();
  const field = h('div', { class: 'field plain' }, mark, pair, count, sides('← Different', 'Same →'));
  stage.replaceChildren(field);

  const paint = (kind, i) => {
    const on = kind === 'cue';
    if (on) {
      [plan[i].left, plan[i].right].forEach((lit, b) =>
        [...boards[b].children].forEach((c, k) => c.classList.toggle('on', lit.includes(k))));
    } else mark.dataset.kind = kind;
    pair.hidden = !on;
    mark.hidden = on;
  };
  onSide(sc, field, series(sc, TOTAL, i => plan[i].same, paint, count, finishErrors(done), 8000));
}

export function track(stage, sc, done, noise) {
  const S = 46;
  let level = 1;
  let dots = [];
  let need = 0;
  let found = 0;
  let open = false;
  let moving = false;
  let last = 0;
  let w = 0;
  let ht = 0;
  const count = corner();
  const arena = h('div', { class: 'field plain mot locked' }, count);
  stage.replaceChildren(arena);

  const draw = d => { d.el.style.transform = `translate3d(${d.x.toFixed(1)}px,${d.y.toFixed(1)}px,0)`; };
  const step = () => {
    if (!moving) return;
    const now = performance.now();
    const dt = Math.min(now - last, 50) / 1000;
    last = now;
    for (const d of dots) {
      if (Math.random() < dt * 1.5) d.turn = rand(-1.6, 1.6);
      const c = Math.cos(d.turn * dt);
      const s = Math.sin(d.turn * dt);
      [d.vx, d.vy] = [d.vx * c - d.vy * s, d.vx * s + d.vy * c];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.x < 0 || d.x > w) { d.vx = -d.vx; d.x = Math.max(0, Math.min(w, d.x)); }
      if (d.y < 0 || d.y > ht) { d.vy = -d.vy; d.y = Math.max(0, Math.min(ht, d.y)); }
      draw(d);
    }
    sc.frame(step);
  };
  const round = () => {
    const total = level < 4 ? 8 : 10;
    const speed = (90 + level * 14) * Math.min(1.25, Math.max(.7, arena.clientWidth / 600));
    const spots = [];
    w = Math.max(0, arena.clientWidth - S);
    ht = Math.max(0, arena.clientHeight - S);
    need = Math.min(level + 1, 5);
    found = 0;
    for (let k = 0; spots.length < total; k++) {
      const p = { x: rand(0, w), y: rand(0, ht) };
      if (k > 300 || spots.every(q => Math.hypot(q.x - p.x, q.y - p.y) > S * 1.5)) spots.push(p);
    }
    dots.forEach(d => d.el.remove());
    dots = spots.map((p, i) => {
      const a = rand(0, Math.PI * 2);
      const d = { ...p, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, turn: 0, hot: i < need, el: h('button', { class: 'dot', type: 'button', 'data-i': i, 'aria-label': `Dot ${i + 1}` }) };
      draw(d);
      return d;
    });
    arena.append(...dots.map(d => d.el));
    arena.classList.add('locked');
    count.textContent = `Level ${level} · watch ${need}`;
    sc.after(450, () => dots.forEach(d => d.el.classList.toggle('lit', d.hot)));
    sc.after(2100, () => {
      dots.forEach(d => d.el.classList.remove('lit'));
      count.textContent = `Level ${level} · track`;
    });
    sc.after(2500, () => {
      moving = true;
      last = performance.now();
      if (noise) flicker(dots.map(d => d.el), sc, 2, 4700, noise);
      step();
    });
    sc.after(7500, () => {
      moving = false;
      open = true;
      arena.classList.remove('locked');
      count.textContent = `Level ${level} · pick ${need}`;
    });
  };
  onPick(sc, arena, '.dot', el => {
    if (!open || el.classList.contains('hit')) return;
    if (!dots[+el.dataset.i].hot) {
      open = false;
      arena.classList.add('locked');
      el.classList.add('wrong');
      dots.forEach(d => { if (d.hot) d.el.classList.add('lit'); });
      sc.after(1300, () => done(level - 1, `Reached level ${level}`));
      return;
    }
    el.classList.add('hit');
    if (++found < need) return;
    open = false;
    level++;
    sc.after(600, round);
  });
  round();
}
