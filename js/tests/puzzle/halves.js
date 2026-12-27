import { h, pickOne, shuffle } from '../../core.js';
import { tileBoard } from '../shared.js';
import { ladder } from './ladder.js';
import { demo, plane, range } from './tiles.js';

// [board size, tiles in each half]
export const LEVELS = [
  [4, 4], [5, 4], [5, 5], [5, 5], [5, 6], [6, 6],
  [6, 6], [6, 7], [6, 7], [6, 8], [6, 8], [6, 9]
];
const ATTEMPTS = 24;
const TURNS = [
  (r, c) => [r, c], (r, c) => [c, -r], (r, c) => [-r, -c], (r, c) => [-c, r],
  (r, c) => [r, -c], (r, c) => [-r, c], (r, c) => [c, r], (r, c) => [-c, -r]
];

const settle = cells => {
  const top = Math.min(...cells.map(p => p[0]));
  const left = Math.min(...cells.map(p => p[1]));
  return cells.map(([r, c]) => [r - top, c - left]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
const turned = cells => TURNS.map(t => settle(cells.map(([r, c]) => t(r, c))));
const shapeOf = cells => turned(cells).map(String).sort()[0];
const points = (tiles, n) => tiles.map(i => [Math.floor(i / n), i % n]);
const around = (i, n) => [i >= n && i - n, i < n * n - n && i + n, i % n > 0 && i - 1, i % n < n - 1 && i + 1].filter(v => v !== false);

function connected(tiles, n) {
  const left = new Set(tiles);
  const line = [tiles[0]];
  left.delete(tiles[0]);
  while (line.length) {
    for (const j of around(line.pop(), n)) if (left.delete(j)) line.push(j);
  }
  return !left.size;
}

export function fault(a, b, n) {
  if (!connected(a, n) || !connected(b, n)) return 'A half is in pieces';
  return shapeOf(points(a, n)) === shapeOf(points(b, n)) ? '' : 'The halves have different shapes';
}

function grow(n, k) {
  const tiles = [Math.floor(Math.random() * n * n)];
  while (tiles.length < k) {
    tiles.push(pickOne(tiles.flatMap(i => around(i, n)).filter(i => !tiles.includes(i))));
  }
  return tiles;
}

// Every place a turned or flipped copy fits snugly against `a`.
function partners(a, n) {
  const own = new Set(a);
  const flat = String(settle(points(a, n)));
  const out = [];
  for (const copy of turned(points(a, n))) {
    if (String(copy) === flat) continue;
    const tall = Math.max(...copy.map(p => p[0]));
    const wide = Math.max(...copy.map(p => p[1]));
    for (let r = 0; r < n - tall; r++) {
      for (let c = 0; c < n - wide; c++) {
        const b = copy.map(p => (p[0] + r) * n + p[1] + c);
        if (b.some(i => own.has(i))) continue;
        const contact = b.reduce((s, i) => s + around(i, n).filter(j => own.has(j)).length, 0);
        if (contact >= Math.ceil(a.length / 2)) out.push(b);
      }
    }
  }
  return out;
}

// True when the shape can be halved in one way only.
export function single(tiles, n) {
  const k = tiles.length / 2;
  const near = tiles.map(i => around(i, n).reduce((m, j) => (tiles.includes(j) ? m | 1 << tiles.indexOf(j) : m), 0));
  const full = (1 << tiles.length) - 1;
  const whole = mask => {
    let seen = mask & -mask;
    for (let last = 0; last !== seen;) {
      last = seen;
      for (let i = 0; i < tiles.length; i++) if (seen >> i & 1) seen |= near[i] & mask;
    }
    return seen === mask;
  };
  const side = mask => points(tiles.filter((_, i) => mask >> i & 1), n);
  let found = 0;
  const choose = (mask, from, need) => {
    if (found > 1) return;
    if (!need) {
      if (whole(mask) && whole(full ^ mask) && shapeOf(side(mask)) === shapeOf(side(full ^ mask))) found++;
      return;
    }
    for (let i = from; i <= tiles.length - need; i++) choose(mask | 1 << i, i + 1, need - 1);
  };
  choose(1, 1, k - 1);
  return found === 1;
}

export function build([n, k]) {
  let task = null;
  for (let tries = 0; !task || tries < ATTEMPTS; tries++) {
    const half = grow(n, k);
    const other = shuffle(partners(half, n))[0];
    if (!other) continue;
    task = { n, k, half, tiles: half.concat(other).sort((a, b) => a - b) };
    if (single(task.tiles, n)) return task;
  }
  return task;
}

const HALF = [0, 1, 3];
export const halvesDemo = () => demo('A block of six tiles splits into two L shapes that match when one is turned.',
  plane(3, 'goal', i => (i < 6 ? 'on' : 'gone')), '=', plane(3, 'mine', i => (HALF.includes(i) ? 'on' : i < 6 ? 'move' : 'gone')));

export function halves(stage, sc, done) {
  ladder(stage, sc, done, LEVELS, ({ update, busy }) => {
    let task = null;
    let picked = new Set();
    let board = null;
    const holder = h('div');

    const paint = () => task.tiles.forEach(i => {
      board.cells[i].className = `cell ${picked.has(i) ? 'mine' : 'lit'}`;
      board.cells[i].setAttribute('aria-pressed', String(picked.has(i)));
    });
    const toggle = i => {
      if (busy()) return;
      if (!picked.delete(i)) picked.add(i);
      paint();
      update();
    };

    return {
      body: holder,
      words: { action: 'Cut', solved: 'Two equal halves', retry: 'move the cut', shown: 'this is one way to cut it' },
      ready: () => picked.size === task.k,
      hint: () => `Colour one half · ${picked.size} of ${task.k} tiles`,
      load(level) {
        task = build(level);
        picked = new Set();
        board = tileBoard(task.n, 'Shape to cut', toggle);
        range(task.n * task.n).filter(i => !task.tiles.includes(i)).forEach(i => {
          board.cells[i].disabled = true;
          board.cells[i].classList.add('gap');
        });
        holder.replaceChildren(board.root);
        paint();
      },
      check() {
        const miss = fault([...picked], task.tiles.filter(i => !picked.has(i)), task.n);
        board.root.classList.toggle('solved', !miss);
        return miss;
      },
      reveal() {
        picked = new Set(task.half);
        paint();
        board.root.classList.add('solved');
      }
    };
  });
}
