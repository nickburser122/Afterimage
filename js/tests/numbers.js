import { h, pickOne, plural, rand, shuffle } from '../core.js';
import { corner, entry, finishErrors, onSide, series, sides } from './shared.js';

const int = (a, b) => Math.floor(rand(a, b + 1));

function problem(level) {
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

export function sums(stage, sc, done) {
  const LENGTH = 60000;
  let solved = 0;
  let current = null;
  const prompt = h('div', { class: 'sum' });
  const count = corner();
  const next = () => {
    const before = current && current.text;
    do { current = problem(Math.floor(solved / 4)); } while (current.text === before);
    prompt.textContent = current.text;
    input.value = '';
    input.setAttribute('aria-label', `Answer for ${current.text}`);
    count.textContent = `${solved} solved`;
    input.focus({ preventScroll: true });
  };
  const { form, input } = entry({ label: 'Answer', max: 5, numeric: true, button: 'Skip', submit: () => next() });
  form.prepend(prompt);
  stage.replaceChildren(h('div', { class: 'field plain' }, form, count,
    h('div', { class: 'bar', style: `animation-duration:${LENGTH}ms` })));
  sc.on(input, 'input', () => {
    if (input.value.trim() !== String(current.answer)) return;
    solved++;
    next();
  });
  sc.after(LENGTH, () => done(solved, `${plural(solved, 'sum')} in one minute`));
  next();
}

const split = v => {
  const a = int(1, v - 1);
  return `${a} + ${v - a}`;
};

export function equal(stage, sc, done) {
  const TOTAL = 20;
  const plan = shuffle(Array.from({ length: TOTAL }, (_, i) => i % 2 === 0)).map(same => {
    const a = int(3, 9);
    const b = int(3, 9);
    const times = Math.random() < .5;
    const v = times ? a * b : int(12, 60);
    return { same, left: times ? `${a} × ${b}` : split(v), right: split(same ? v : v + pickOne([-2, -1, 1, 2, 10])) };
  });
  const mark = h('div', { class: 'mark' });
  const left = h('span');
  const right = h('span');
  const pair = h('div', { class: 'versus', hidden: true }, left, right);
  const count = corner();
  const field = h('div', { class: 'field plain' }, mark, pair, count, sides('← Different', 'Same →'));
  stage.replaceChildren(field);

  const paint = (kind, i) => {
    const on = kind === 'cue';
    if (on) {
      left.textContent = plan[i].left;
      right.textContent = plan[i].right;
    } else mark.dataset.kind = kind;
    pair.hidden = !on;
    mark.hidden = on;
  };
  onSide(sc, field, series(sc, TOTAL, i => plan[i].same, paint, count, finishErrors(done), 10000));
}
