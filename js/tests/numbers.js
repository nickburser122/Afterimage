import { h, pickOne, plural, rand, shuffle } from '../core.js';
import { corner, entry, finishErrors, onPick, onSide, series, sides } from './shared.js';

const LENGTH = 60000;
const int = (a, b) => Math.floor(rand(a, b + 1));
const clock = () => h('div', { class: 'bar', style: `animation-duration:${LENGTH}ms` });

function drill(stage, sc, done, make, word = 'answer', look = '') {
  let solved = 0;
  let current = null;
  const prompt = h('div', { class: `sum ${look}` });
  const count = corner();
  const next = () => {
    const before = current && current.text;
    do { current = make(Math.floor(solved / 4)); } while (current.text === before);
    prompt.textContent = current.text;
    input.value = '';
    input.setAttribute('aria-label', `Answer for ${current.text}`);
    count.textContent = `${solved} solved`;
    input.focus({ preventScroll: true });
  };
  const { form, input } = entry({ label: 'Answer', max: 5, numeric: true, button: 'Skip', submit: () => next() });
  form.prepend(prompt);
  stage.replaceChildren(h('div', { class: 'field plain' }, form, count, clock()));
  sc.on(input, 'input', () => {
    if (input.value.trim() !== String(current.answer)) return;
    solved++;
    next();
  });
  sc.after(LENGTH, () => done(solved, `${plural(solved, word)} in one minute`));
  next();
}

function mixed(level) {
  const top = 10 + level * 8;
  const kind = pickOne(level < 1 ? ['+', '−'] : ['+', '−', '×', '÷']);
  if (kind === '+' || kind === '−') {
    const a = int(2, top);
    const b = int(2, top);
    return kind === '+' ? { text: `${a} + ${b}`, answer: a + b } : { text: `${a + b} − ${b}`, answer: a };
  }
  const a = int(2, Math.min(12, 4 + level));
  const b = int(2, Math.min(19, 7 + level));
  return kind === '×' ? { text: `${a} × ${b}`, answer: a * b } : { text: `${a * b} ÷ ${a}`, answer: b };
}

function product(level) {
  const pick = level < 3 ? level : pickOne([2, 3, 4]);
  if (pick === 3) {
    const f = [int(2, 6), int(2, 6), int(2, 9)];
    return { text: f.join(' × '), answer: f[0] * f[1] * f[2] };
  }
  const [a, b] = [
    () => [int(2, 9), int(2, 9)],
    () => [int(3, 12), int(3, 12)],
    () => [int(12, 29 + level * 4), int(3, 9)],
    null,
    () => [int(11, 19), int(11, 19)]
  ][pick]();
  return { text: `${a} × ${b}`, answer: a * b };
}

function quotient(level) {
  const pick = level < 3 ? level : pickOne([2, 3, 4]);
  if (pick === 3) {
    const [a, b, q] = [int(2, 6), int(2, 5), int(2, 12)];
    return { text: `${a * b * q} ÷ ${a} ÷ ${b}`, answer: q };
  }
  const [by, q] = [
    () => [int(2, 9), int(2, 9)],
    () => [int(3, 12), int(3, 12)],
    () => [int(3, 9), int(12, 29 + level * 4)],
    null,
    () => [int(11, 19), int(3, 19)]
  ][pick]();
  return { text: `${by * q} ÷ ${by}`, answer: q };
}

function stack(level) {
  const list = Array.from({ length: Math.min(6, 3 + level) }, () => int(2, 14 + level * 10));
  return { text: list.join('\n'), answer: list.reduce((a, b) => a + b, 0) };
}

function gap(level) {
  const top = 12 + level * 9;
  const kind = pickOne(level < 1 ? ['+', '−'] : ['+', '−', '×', '÷']);
  if (kind === '+' || kind === '−') {
    const a = int(3, top);
    const b = int(3, top);
    return kind === '+' ? { text: `${a} + ? = ${a + b}`, answer: b } : { text: `? − ${b} = ${a}`, answer: a + b };
  }
  const a = int(3, Math.min(12, 6 + level));
  const b = int(3, Math.min(19, 8 + level));
  return kind === '×' ? { text: `${a} × ? = ${a * b}`, answer: b } : { text: `? ÷ ${a} = ${b}`, answer: a * b };
}

function leftover(level) {
  const by = int(3, Math.min(13, 6 + level));
  const rest = int(0, by - 1);
  const n = by * int(2, 8 + level * 2) + rest;
  return { text: `${n} ÷ ${by}`, answer: rest };
}

const RULES = [
  () => { const a = int(1, 20); const d = int(3, 13); return i => a + d * i; },
  () => { const d = int(3, 12); const a = d * 5 + int(1, 40); return i => a - d * i; },
  () => { const a = int(1, 6); const k = pickOne([2, 2, 3]); return i => a * k ** i; },
  () => { const a = int(1, 12); const d = int(1, 6); const g = int(1, 4); return i => a + d * i + g * i * (i - 1) / 2; },
  () => { const a = int(2, 15); const p = int(5, 12); const q = int(1, 4); return i => a + Math.ceil(i / 2) * p - Math.floor(i / 2) * q; },
  () => { const k = int(1, 6); const c = int(0, 5); return i => (i + k) ** 2 + c; },
  () => { const s = [int(1, 5), int(2, 9)]; while (s.length < 6) s.push(s[s.length - 1] + s[s.length - 2]); return i => s[i]; }
];

function pattern(level) {
  const at = pickOne(RULES.slice(0, level < 1 ? 2 : level < 2 ? 4 : RULES.length))();
  return { text: [0, 1, 2, 3, 4].map(at).join(', ') + ', ?', answer: at(5) };
}

export const sums = (stage, sc, done) => drill(stage, sc, done, mixed, 'sum');
export const times = (stage, sc, done) => drill(stage, sc, done, product);
export const divide = (stage, sc, done) => drill(stage, sc, done, quotient);
export const column = (stage, sc, done) => drill(stage, sc, done, stack, 'column', 'tall');
export const missing = (stage, sc, done) => drill(stage, sc, done, gap);
export const remainder = (stage, sc, done) => drill(stage, sc, done, leftover);
export const pace = (stage, sc, done) => drill(stage, sc, done, pattern, 'pattern', 'long');

function build(size) {
  let v = int(3, 12);
  const steps = [String(v)];
  while (steps.length <= size) {
    const by = [2, 3, 4, 5, 6, 7, 8, 9].filter(d => v % d === 0 && d < v);
    const kinds = ['+'];
    if (v > 6) kinds.push('−');
    if (v <= 14) kinds.push('×', '×');
    if (by.length) kinds.push('÷', '÷');
    const kind = pickOne(kinds);
    const n = kind === '+' ? int(2, 12) : kind === '−' ? int(2, Math.min(12, v - 2)) : kind === '×' ? int(2, 4) : pickOne(by);
    v = kind === '+' ? v + n : kind === '−' ? v - n : kind === '×' ? v * n : v / n;
    steps.push(`${kind} ${n}`);
  }
  return { steps, answer: v };
}

export function chain(stage, sc, done) {
  const SHOW = 1500;
  let size = 3;
  let best = 0;
  let misses = 0;
  let task = null;
  let asking = false;
  const prompt = h('div', { class: 'sum' });
  const sub = h('div', { class: 'label', role: 'status' });
  const readout = h('div', { class: 'readout' }, prompt, sub);
  const count = corner();
  const field = h('div', { class: 'field plain' });
  const show = (text, note) => {
    prompt.textContent = text;
    sub.textContent = note;
    field.replaceChildren(readout, count);
  };
  const { form, input } = entry({
    label: 'Final number',
    max: 5,
    numeric: true,
    submit: value => {
      if (!asking || !value.trim()) return;
      asking = false;
      const ok = value.trim() === String(task.answer);
      if (ok) best = size++;
      else misses++;
      show(String(task.answer), ok ? 'Right' : 'was the answer');
      sc.after(1100, misses < 2 ? play : () => done(best, best ? `Longest chain ${plural(best, 'step')}` : 'No chain finished'));
    }
  });
  const ask = () => {
    asking = true;
    input.value = '';
    field.replaceChildren(form, count);
    input.focus({ preventScroll: true });
  };
  const play = () => {
    task = build(size);
    count.textContent = `${plural(size, 'step')} · ${plural(2 - misses, 'try').replace('trys', 'tries')} left`;
    let i = 0;
    const step = () => {
      if (i >= task.steps.length) return ask();
      show(task.steps[i++], '');
      sc.after(SHOW, () => {
        prompt.textContent = '';
        sc.after(120, step);
      });
    };
    step();
  };
  stage.replaceChildren(field);
  play();
}

export function make(stage, sc, done) {
  const TILES = 6;
  let solved = 0;
  let goal = 0;
  let values = [];
  let on = new Set();
  let locked = false;
  const target = h('div', { class: 'sum' });
  const now = h('div', { class: 'label', role: 'status' });
  const count = corner();
  const tiles = Array.from({ length: TILES }, (_, i) => h('button', { class: 'key tile', type: 'button', 'data-i': i }));
  const total = () => [...on].reduce((a, i) => a + values[i], 0);
  const paint = () => {
    tiles.forEach((b, i) => {
      b.textContent = values[i];
      b.setAttribute('aria-pressed', String(on.has(i)));
    });
    now.textContent = `Now ${total()}`;
    count.textContent = `${solved} solved`;
  };
  const next = () => {
    const level = Math.floor(solved / 3);
    const pool = Array.from({ length: 9 + level * 5 }, (_, i) => i + 2);
    const need = Math.min(4, 2 + Math.floor((level + 1) / 2));
    do {
      values = shuffle([...pool]).slice(0, TILES);
      goal = values.slice(0, need).reduce((a, b) => a + b, 0);
    } while (values.includes(goal));
    shuffle(values);
    on = new Set();
    locked = false;
    target.textContent = goal;
    paint();
  };
  const toggle = i => {
    if (locked) return;
    if (on.has(i)) on.delete(i); else on.add(i);
    if (total() === goal) {
      locked = true;
      solved++;
      sc.after(220, next);
    }
    paint();
  };
  const field = h('div', { class: 'field plain col' },
    h('div', { class: 'readout' }, target, now), h('div', { class: 'tiles' }, tiles), count, clock());
  stage.replaceChildren(field);
  onPick(sc, field, '.tile', b => toggle(+b.dataset.i));
  sc.on(document, 'keydown', e => {
    if (!e.repeat && /^[1-6]$/.test(e.key)) toggle(+e.key - 1);
  });
  sc.after(LENGTH, () => done(solved, `${plural(solved, 'target')} in one minute`));
  next();
}

const split = v => {
  const a = int(1, v - 1);
  return `${a} + ${v - a}`;
};

function judge(stage, sc, done, { plan, expect, draw, labels, limit, near }) {
  const mark = h('div', { class: 'mark' });
  const slots = draw(plan[0]).map(() => h('span'));
  const pair = h('div', { class: 'versus' + (near ? ' near' : ''), hidden: true }, slots);
  const count = corner();
  const field = h('div', { class: 'field plain' }, mark, pair, count, sides(...labels));
  stage.replaceChildren(field);
  const paint = (kind, i) => {
    const live = kind === 'cue';
    if (live) draw(plan[i]).forEach((text, k) => { slots[k].textContent = text; });
    else mark.dataset.kind = kind;
    pair.hidden = !live;
    mark.hidden = live;
  };
  onSide(sc, field, series(sc, plan.length, i => expect(plan[i]), paint, count, finishErrors(done), limit));
}

const coins = n => shuffle(Array.from({ length: n }, (_, i) => i % 2 === 0));

export function equal(stage, sc, done) {
  const plan = coins(20).map(same => {
    const a = int(3, 9);
    const b = int(3, 9);
    const product = Math.random() < .5;
    const v = product ? a * b : int(12, 60);
    return { same, left: product ? `${a} × ${b}` : split(v), right: split(same ? v : v + pickOne([-2, -1, 1, 2, 10])) };
  });
  judge(stage, sc, done, {
    plan, expect: p => p.same, draw: p => [p.left, p.right], labels: ['← Different', 'Same →'], limit: 10000
  });
}

const KINDS = [
  () => { const a = int(3, 12); const b = int(3, 12); return { text: `${a} × ${b}`, v: a * b }; },
  () => { const b = int(3, 12); const a = int(1, b - 1); return { text: `${a}/${b}`, v: a / b * 60 }; },
  () => { const p = pickOne([10, 20, 25, 30, 40, 50, 60, 75]); const n = int(1, 5) * 20; return { text: `${p}% of ${n}`, v: p * n / 100 }; }
];

export function larger(stage, sc, done) {
  const plan = coins(20).map((right, i) => {
    const kind = KINDS[i % KINDS.length];
    let a, b, apart;
    do {
      a = kind();
      b = kind();
      apart = Math.abs(a.v - b.v);
    } while (apart < 1 || apart > 14);
    const [low, high] = a.v < b.v ? [a, b] : [b, a];
    return right ? { right, a: low, b: high } : { right, a: high, b: low };
  });
  judge(stage, sc, done, {
    plan: shuffle(plan), expect: p => p.right, draw: p => [p.a.text, p.b.text], labels: ['← Left', 'Right →'], limit: 10000, near: true
  });
}

const isPrime = n => {
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return n > 1;
};
const ODD = Array.from({ length: 70 }, (_, i) => i * 2 + 11);

export function prime(stage, sc, done) {
  const yes = shuffle(ODD.filter(isPrime));
  const no = shuffle(ODD.filter(n => !isPrime(n) && n % 5));
  const plan = coins(20).map(right => ({ right, n: right ? yes.pop() : no.pop() }));
  judge(stage, sc, done, {
    plan, expect: p => p.right, draw: p => [String(p.n)], labels: ['← Not prime', 'Prime →'], limit: 8000
  });
}
