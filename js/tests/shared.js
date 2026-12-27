import { avg, h, isPress, rand } from '../core.js';

export const stamp = e => {
  const now = performance.now();
  return e.timeStamp > now - 500 && e.timeStamp <= now ? e.timeStamp : now;
};

export function onPress(sc, field, press) {
  sc.on(field, 'pointerdown', e => { e.preventDefault(); press(e); });
  sc.on(document, 'keydown', e => { if (isPress(e)) { e.preventDefault(); press(e); } });
}

export function onPick(sc, root, selector, pick) {
  sc.on(root, 'pointerdown', e => {
    const el = e.target.closest(selector);
    if (el) { e.preventDefault(); pick(el); }
  });
  sc.on(root, 'click', e => {
    const el = e.target.closest(selector);
    if (el && e.detail === 0) pick(el);
  });
}

export function onSide(sc, field, press) {
  sc.on(field, 'pointerdown', e => {
    e.preventDefault();
    const b = field.getBoundingClientRect();
    press(e.clientX > b.left + b.width / 2);
  });
  sc.on(document, 'keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    if (!e.repeat) press(e.key === 'ArrowRight');
  });
}

export const sides = (left = '← Left', right = 'Right →') => [
  h('div', { class: 'label side l', text: left }),
  h('div', { class: 'label side r', text: right })
];

// A square board of buttons. Arrow keys move the focus and skip disabled tiles.
export function tileBoard(n, label, pick) {
  const cells = Array.from({ length: n * n }, (_, i) => h('button', {
    class: 'cell', type: 'button', 'aria-label': `Row ${Math.floor(i / n) + 1}, column ${i % n + 1}`, onclick: () => pick(i)
  }));
  const move = e => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.key];
    const from = cells.indexOf(e.target);
    if (!step || from < 0) return;
    e.preventDefault();
    const row = i => Math.floor(i / n);
    for (let to = from + step; cells[to] && (Math.abs(step) === n || row(to) === row(from)); to += step) {
      if (!cells[to].disabled) return cells[to].focus();
    }
  };
  return { cells, root: h('div', { class: 'board', role: 'group', 'aria-label': label, style: `--n:${n}`, onkeydown: move }, cells) };
}

export const corner = text => h('div', { class: 'label corner', text });

export function series(sc, total, expect, paint, count, finish, limit = 2500) {
  const log = [];
  let i = -1;
  let state = 'gap';
  let t0 = 0;
  let timer = 0;
  const next = () => {
    if (++i >= total) return finish(log);
    state = 'gap';
    paint('fix', i);
    count.textContent = `${i + 1} / ${total}`;
    timer = sc.after(rand(600, 1400), show);
  };
  const feedback = (ok, rt) => {
    state = 'fb';
    sc.cancel(timer);
    log.push(ok ? rt : null);
    paint(ok ? 'ok' : 'bad', i);
    sc.after(ok ? 260 : 520, next);
  };
  const show = () => {
    state = 'pre';
    paint('cue', i);
    sc.frame(() => {
      if (state !== 'pre') return;
      t0 = performance.now();
      state = 'live';
      timer = sc.after(limit, () => feedback(false));
    });
  };
  next();
  return answer => {
    const rt = performance.now() - t0;
    if (state === 'live') feedback(rt >= 100 && answer === expect(i), rt);
  };
}

const tally = log => {
  const rts = log.filter(v => v != null);
  const acc = Math.round(rts.length / log.length * 100);
  return rts.length * 5 < log.length * 4
    ? { text: `Accuracy ${acc}% · times are saved from 80%` }
    : { mean: avg(rts), text: `Accuracy ${acc}%` };
};

export const finishErrors = done => log => {
  const r = tally(log);
  if (r.mean == null) return done(null, r.text);
  done(r.mean, r.text);
};

export const finishInterference = (done, plan) => log => {
  const r = tally(log);
  if (r.mean == null) return done(null, r.text);
  const of = same => log.filter((v, i) => v != null && plan[i].same === same);
  const gap = Math.round(avg(of(false)) - avg(of(true)));
  done(r.mean, `${r.text} · interference ${gap < 0 ? '−' : '+'}${Math.abs(gap)} ms`);
};

export function entry({ label, max, numeric, submit, button = 'Enter' }) {
  const input = h('input', {
    class: 'entry', type: 'text', inputmode: numeric ? 'numeric' : 'text', autocomplete: 'off',
    autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', maxlength: String(max), 'aria-label': label
  });
  const form = h('form', {
    class: 'entryform',
    onsubmit: e => { e.preventDefault(); submit(input.value); }
  }, input, h('button', { class: 'btn', type: 'submit', text: button }));
  return { form, input };
}
