import { h, pickOne, plural, shuffle } from '../../core.js';
import { ladder } from './ladder.js';
import { demo, plane, range } from './tiles.js';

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

const lit = mask => range(25).filter(i => mask >> i & 1);
const size = mask => lit(mask).length;
const places = mask => lit(mask).map(i => i + 1).join(', ');
const show = mask => i => mask >> i & 1 && 'on';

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

export const overlayDemo = () => demo('A plus laid over a cross leaves a ring. The centre tile, lit in both, goes out.',
  plane(3, 'mine', show(186)), '+', plane(3, 'mine', show(341)), '=', plane(3, 'goal', show(495)));

export function overlay(stage, sc, done) {
  ladder(stage, sc, done, LEVELS, ({ update, busy }) => {
    let task = null;
    let picked = new Set();
    let goal = null;
    let mine = null;
    let layers = [];
    const boards = h('div', { class: 'planes' });
    const tray = h('div', { class: 'layers', role: 'group', 'aria-label': 'Layers' });

    const paint = mask => {
      [...mine.children].forEach((c, i) => { c.className = mask >> i & 1 ? 'on' : c.classList.contains('on') ? 'out' : ''; });
      mine.setAttribute('aria-label', mask ? `Your overlay, lit tiles ${places(mask)}` : 'Your overlay, empty');
    };
    const press = () => layers.forEach((b, i) => b.setAttribute('aria-pressed', String(picked.has(i))));
    const toggle = i => {
      if (busy() || i >= layers.length) return;
      if (!picked.delete(i)) picked.add(i);
      press();
      update();
    };
    const framed = (node, text) => h('div', null, node, h('div', { class: 'label', text }));

    return {
      body: [boards, tray],
      words: { action: 'Overlay', working: 'Overlaying', solved: 'Match', retry: 'change a layer and try again', shown: 'these layers make the target' },
      ready: () => picked.size === task.need,
      hint: () => `Pick ${task.need} layers · ${picked.size} picked`,
      load(level) {
        task = build(level);
        picked = new Set();
        goal = plane(task.n, 'goal', show(task.target), { role: 'img', 'aria-label': `Target, ${task.n} by ${task.n}, lit tiles ${places(task.target)}` });
        mine = plane(task.n, 'mine', () => null, { role: 'img' });
        paint(0);
        boards.classList.remove('solved');
        boards.replaceChildren(framed(goal, 'Target'), framed(mine, 'Your overlay'));
        layers = task.masks.map((mask, i) => h('button', {
          class: 'layer', type: 'button', 'aria-label': `Layer ${i + 1}, lit tiles ${places(mask)}`, onclick: () => toggle(i)
        }, plane(task.n, 'mine', show(mask))));
        tray.style.setProperty('--cols', layers.length > 5 ? Math.ceil(layers.length / 2) : layers.length);
        tray.replaceChildren(...layers);
        press();
      },
      async check() {
        let mask = 0;
        paint(0);
        await sc.wait(200);
        for (const i of [...picked].sort((a, b) => a - b)) {
          layers[i].classList.add('now');
          mask ^= task.masks[i];
          paint(mask);
          await sc.wait(560);
          layers[i].classList.remove('now');
        }
        const off = mask ^ task.target;
        boards.classList.toggle('solved', !off);
        lit(off).forEach(i => mine.children[i].classList.add('off'));
        return off ? `Off by ${plural(size(off), 'tile')}` : '';
      },
      reveal() {
        picked = new Set(task.answer);
        press();
      },
      key(e) { if (/^[1-8]$/.test(e.key)) toggle(+e.key - 1); }
    };
  });
}
