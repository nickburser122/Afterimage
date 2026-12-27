import { h, pickOne, plural, shuffle } from '../../core.js';
import { tileBoard } from '../shared.js';
import { ladder } from './ladder.js';
import { demo, plane, range } from './tiles.js';

// [board size, folds, punches]
export const LEVELS = [
  [4, 1, 1], [4, 1, 2], [4, 2, 1], [4, 2, 2], [5, 2, 1], [5, 2, 2],
  [6, 2, 2], [6, 3, 1], [6, 3, 2], [6, 3, 2], [6, 3, 3], [6, 4, 2]
];
const ARROWS = { c: ['→', '←'], r: ['↓', '↑'] };
const WAYS = { '→': 'right', '←': 'left', '↓': 'down', '↑': 'up' };

// `paper` maps each place on the table to the original tiles stacked there.
function foldPaper(n, folds) {
  let paper = new Map(range(n * n).map(i => [i, [i]]));
  const box = { r: [0, n - 1], c: [0, n - 1] };
  const steps = [];
  while (steps.length < folds) {
    const axis = pickOne(['r', 'c'].filter(a => box[a][1] > box[a][0]));
    const [lo, hi] = box[axis];
    const most = Math.floor((hi - lo + 1) / 2);
    const depth = n === 4 ? most : 1 + Math.floor(Math.random() * most);
    const low = Math.random() < .5;
    const turn = v => {
      if (low) return v < lo + depth ? 2 * (lo + depth) - 1 - v : v;
      return v > hi - depth ? 2 * (hi - depth) + 1 - v : v;
    };
    const next = new Map();
    const moving = new Set();
    const moved = new Set();
    for (const [at, layers] of paper) {
      const r = Math.floor(at / n);
      const c = at % n;
      const to = axis === 'r' ? turn(r) * n + c : r * n + turn(c);
      if (to !== at) {
        moving.add(at);
        layers.forEach(i => moved.add(i));
      }
      next.set(to, (next.get(to) || []).concat(layers));
    }
    steps.push({ paper, moving, moved, arrow: ARROWS[axis][low ? 0 : 1] });
    box[axis] = low ? [lo + depth, hi] : [lo, hi - depth];
    paper = next;
  }
  return { steps, paper };
}

export function build([n, folds, punches]) {
  for (;;) {
    const { steps, paper } = foldPaper(n, folds);
    const punched = new Set(shuffle([...paper.keys()]).slice(0, punches));
    const answer = new Set([...punched].flatMap(i => paper.get(i)));
    const deep = [...punched].every(i => paper.get(i).length > 1);
    const allMatter = steps.every(s => [...answer].some(i => s.moved.has(i)));
    if (punched.size === punches && deep && allMatter && answer.size <= n * n * .6) return { n, steps, paper, punched, answer };
  }
}

const before = s => i => (s.moving.has(i) ? 'move' : s.paper.has(i) ? '' : 'gone');
const after = t => i => (t.punched.has(i) ? 'hole' : t.paper.has(i) ? '' : 'gone');
const spots = (set, n) => [...set].map(i => `row ${Math.floor(i / n) + 1} column ${i % n + 1}`).join(', ');

export const foldDemo = () => demo('The left half folds right and one hole is punched. Unfolded, the paper has two holes.',
  plane(4, '', i => i % 4 < 2 && 'move'), '→', plane(4, '', i => (i === 7 ? 'hole' : i % 4 < 2 && 'gone')), '=',
  plane(4, '', i => (i === 4 || i === 7) && 'hole'));

export function fold(stage, sc, done) {
  ladder(stage, sc, done, LEVELS, ({ update, busy }) => {
    let task = null;
    let marked = new Set();
    let board = null;
    const strip = h('div', { class: 'folds' });
    const holder = h('div');

    const paint = look => board.cells.forEach((b, i) => {
      b.className = 'cell' + (marked.has(i) ? ` ${look}` : '');
      b.setAttribute('aria-pressed', String(marked.has(i)));
    });
    const toggle = i => {
      if (busy()) return;
      if (!marked.delete(i)) marked.add(i);
      paint('lit');
      update();
    };
    const panel = (kind, text, label) => h('div', null,
      plane(task.n, '', kind, { role: 'img', 'aria-label': label }), h('div', { class: 'label', text }));

    return {
      body: [strip, holder],
      words: { action: 'Unfold', solved: 'Every hole is right', retry: 'fold it again in your head', shown: 'these are the holes' },
      ready: () => marked.size > 0,
      hint: () => `Mark the holes in the open sheet · ${marked.size} marked`,
      load(level) {
        task = build(level);
        marked = new Set();
        strip.replaceChildren(
          ...task.steps.map((s, i) => panel(before(s), `Fold ${s.arrow}`, `Fold ${i + 1}: ${spots(s.moving, task.n)} fold ${WAYS[s.arrow]}`)),
          panel(after(task), 'Punch', `Punched through every layer at ${spots(task.punched, task.n)}`));
        board = tileBoard(task.n, 'Open sheet', toggle);
        holder.replaceChildren(board.root);
        paint('lit');
      },
      check() {
        const extra = [...marked].filter(i => !task.answer.has(i)).length;
        const absent = [...task.answer].filter(i => !marked.has(i)).length;
        if (extra + absent) return `Off by ${plural(extra + absent, 'tile')}`;
        paint('hit');
        return '';
      },
      reveal() {
        marked = new Set(task.answer);
        paint('hit');
      }
    };
  });
}
