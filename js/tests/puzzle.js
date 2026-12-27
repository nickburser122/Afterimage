import { h, pickOne, plural, shuffle } from '../core.js';
import { corner } from './shared.js';

const LEVELS = [
  [3, 4, 2], [3, 5, 2], [4, 5, 2], [4, 5, 3], [4, 6, 3], [4, 6, 3],
  [4, 7, 3], [5, 6, 3], [5, 7, 4], [5, 7, 4], [5, 8, 4], [5, 8, 5]
];
const MIRRORS = [
  (r, c, end) => [r, end - c],
  (r, c, end) => [end - r, c],
  (r, c) => [c, r],
  (r, c, end) => [end - r, end - c]
];

const lit = mask => Array.from({ length: 25 }, (_, i) => i).filter(i => mask >> i & 1);
const size = mask => lit(mask).length;
const places = mask => lit(mask).map(i => i + 1).join(', ');
const cells = (n, mask) => Array.from({ length: n * n }, (_, i) => h('i', { class: mask >> i & 1 ? 'on' : null }));

function drawLayer(n) {
  const mirror = pickOne(MIRRORS);
  const area = n * n;
  let mask;
  do {
    mask = 0;
    for (let i = 0; i < area; i++) {
      const [r, c] = mirror(Math.floor(i / n), i % n, n - 1);
      const twin = r * n + c;
      if (twin >= i && Math.random() < .5) mask |= 1 << i | 1 << twin;
    }
  } while (size(mask) < area * .3 || size(mask) > area * .6);
  return mask;
}

function independent(masks) {
  const basis = [];
  for (let v of masks) {
    for (const b of basis) v = Math.min(v, v ^ b);
    if (!v) return false;
    basis.push(v);
  }
  return true;
}

function build([n, total, need]) {
  const area = n * n;
  for (;;) {
    const masks = Array.from({ length: total }, () => drawLayer(n));
    if (!independent(masks)) continue;
    const answer = shuffle([...masks.keys()]).slice(0, need);
    const target = answer.reduce((m, i) => m ^ masks[i], 0);
    const left = size(target);
    const gone = answer.reduce((s, i) => s + size(masks[i]), 0) - left;
    if (left >= area * .3 && left <= area * .7 && gone >= 2 * (need - 1)) return { n, need, masks, answer, target };
  }
}

export function overlayDemo() {
  const plane = (mask, look) => h('div', { class: `plane ${look}`, style: '--n:3' }, cells(3, mask));
  return h('div', { class: 'demo', role: 'img', 'aria-label': 'A plus laid over a cross leaves a ring. The centre tile, lit in both, goes out.' },
    plane(186, 'mine'), h('span', { text: '+' }), plane(341, 'mine'), h('span', { text: '=' }), plane(495, 'goal'));
}

export function overlay(stage, sc, done) {
  let level = 0;
  let lives = 3;
  let task = null;
  let picked = new Set();
  let busy = false;
  let tiles = [];
  let layers = [];
  const goal = h('div', { class: 'plane goal', role: 'img' });
  const mine = h('div', { class: 'plane mine', role: 'img' });
  const boards = h('div', { class: 'planes' },
    h('div', null, goal, h('div', { class: 'label', text: 'Target' })),
    h('div', null, mine, h('div', { class: 'label', text: 'Your overlay' })));
  const tray = h('div', { class: 'layers', role: 'group', 'aria-label': 'Layers' });
  const status = h('div', { class: 'label', role: 'status' });
  const go = h('button', { class: 'btn', type: 'button', text: 'Overlay', onclick: play });
  const count = corner();
  stage.replaceChildren(h('div', { class: 'field plain col overlay' }, boards, tray, status, go, count));

  const show = mask => {
    tiles.forEach((c, i) => { c.className = mask >> i & 1 ? 'on' : c.classList.contains('on') ? 'out' : ''; });
    mine.setAttribute('aria-label', mask ? `Your overlay, lit tiles ${places(mask)}` : 'Your overlay, empty');
  };
  const refresh = note => {
    layers.forEach((b, i) => b.setAttribute('aria-pressed', String(picked.has(i))));
    go.disabled = busy || picked.size !== task.need;
    status.textContent = note || `Pick ${task.need} layers · ${picked.size} picked`;
    count.textContent = `Puzzle ${level + 1} / ${LEVELS.length} · ${'●'.repeat(lives)}${'○'.repeat(3 - lives)}`;
  };
  const toggle = i => {
    if (busy || i >= layers.length) return;
    if (picked.has(i)) picked.delete(i); else picked.add(i);
    refresh();
  };
  const round = () => {
    task = build(LEVELS[level]);
    picked = new Set();
    busy = false;
    boards.classList.remove('solved');
    boards.style.setProperty('--n', task.n);
    goal.replaceChildren(...cells(task.n, task.target));
    goal.setAttribute('aria-label', `Target, ${task.n} by ${task.n}, lit tiles ${places(task.target)}`);
    tiles = cells(task.n, 0);
    mine.replaceChildren(...tiles);
    show(0);
    layers = task.masks.map((mask, i) => h('button', {
      class: 'layer', type: 'button', 'aria-label': `Layer ${i + 1}, lit tiles ${places(mask)}`, onclick: () => toggle(i)
    }, h('span', { class: 'plane mine' }, cells(task.n, mask))));
    tray.style.setProperty('--n', task.n);
    tray.style.setProperty('--cols', layers.length > 5 ? Math.ceil(layers.length / 2) : layers.length);
    tray.replaceChildren(...layers);
    refresh();
  };

  async function play() {
    if (busy || picked.size !== task.need) return;
    busy = true;
    let mask = 0;
    show(0);
    refresh('Overlaying');
    await sc.wait(200);
    for (const i of [...picked].sort((a, b) => a - b)) {
      layers[i].classList.add('now');
      mask ^= task.masks[i];
      show(mask);
      await sc.wait(560);
      layers[i].classList.remove('now');
    }
    const off = mask ^ task.target;
    if (!off) {
      boards.classList.add('solved');
      refresh('Match');
      await sc.wait(950);
      if (++level === LEVELS.length) return done(level, `All puzzles solved with ${plural(lives, 'chance')} left`);
      return round();
    }
    lives--;
    lit(off).forEach(i => tiles[i].classList.add('off'));
    const note = `Off by ${plural(size(off), 'tile')}`;
    if (lives) {
      busy = false;
      return refresh(`${note} · change a layer and try again`);
    }
    picked = new Set(task.answer);
    refresh(`${note} · these layers make the target`);
    await sc.wait(3000);
    done(level, `Reached puzzle ${level + 1} of ${LEVELS.length}`);
  }

  sc.on(document, 'keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-8]$/.test(e.key)) toggle(+e.key - 1);
    else if (e.key === 'Enter' && !e.target.closest('button')) {
      e.preventDefault();
      play();
    }
  });
  round();
}
