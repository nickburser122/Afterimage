import { h, pickOne, plural, shuffle } from '../core.js';
import { flicker, storm } from '../noise.js';
import { corner, entry, onPick, onPress } from './shared.js';

const LETTERS = [...'BCDFGHJKLMNPQRSTVZ'];
const tiles = (n, name) => Array.from({ length: n }, (_, i) =>
  h('button', { class: 'cell', type: 'button', 'data-i': i, 'aria-label': `${name} ${i + 1}` }));

export function sequence(stage, sc, done, noise) {
  const seq = [];
  let pos = 0;
  let open = false;
  const cells = tiles(9, 'Cell');
  const count = corner();
  const board = h('div', { class: 'board locked', style: '--n:3' }, cells);
  stage.replaceChildren(h('div', { class: 'field plain' }, board, count));

  const round = async () => {
    open = false;
    board.classList.add('locked');
    let n;
    do { n = Math.floor(Math.random() * 9); } while (n === seq[seq.length - 1]);
    seq.push(n);
    pos = 0;
    count.textContent = `Length ${seq.length}`;
    await sc.wait(650);
    if (noise) flicker(cells, sc, 1, seq.length * 570 - 200, noise);
    for (const i of seq) {
      cells[i].classList.add('lit');
      await sc.wait(400);
      cells[i].classList.remove('lit');
      await sc.wait(170);
    }
    open = true;
    board.classList.remove('locked');
  };
  onPick(sc, board, '.cell', c => {
    if (!open) return;
    if (+c.dataset.i !== seq[pos]) {
      open = false;
      board.classList.add('locked');
      c.classList.add('wrong');
      cells[seq[pos]].classList.add('lit');
      const step = pos + 1;
      sc.after(1000, () => done(seq.length - 1, `Missed step ${step} of ${seq.length}`));
      return;
    }
    const on = c.classList.contains('tap');
    c.classList.toggle('tap', !on);
    c.classList.toggle('tap2', on);
    if (++pos === seq.length) round();
  });
  round();
}

const span = backwards => (stage, sc, done, noise) => {
  let n = 3;
  const field = h('div', { class: 'field plain' });
  stage.replaceChildren(field);

  const gen = len => {
    let s = String(1 + Math.floor(Math.random() * 9));
    while (s.length < len) s += Math.floor(Math.random() * 10);
    return s;
  };
  const round = () => {
    const shown = gen(n);
    const want = backwards ? [...shown].reverse().join('') : shown;
    const ms = 1200 + n * 550;
    const title = `${n} digits${backwards ? ' · backwards' : ''}`;
    field.replaceChildren(
      h('div', { class: 'digits', style: `--len:${n}`, text: shown }),
      h('div', { class: 'bar', style: `animation-duration:${ms}ms` }),
      corner(title)
    );
    const stop = noise && storm(field, sc, noise);
    sc.after(ms, async () => {
      if (stop) {
        field.firstChild.textContent = '';
        field.classList.add('loud');
        await sc.wait(2600);
        stop();
        field.classList.remove('loud');
      }
      const { form, input } = entry({
        label: backwards ? 'Number, last digit first' : 'Number',
        max: n + 6,
        numeric: true,
        submit: raw => {
          const v = raw.replace(/\D/g, '');
          if (!v) return;
          if (v === want) { n++; round(); }
          else done(n > 3 ? n - 1 : 0, `Wanted ${want} · entered ${v}`);
        }
      });
      field.replaceChildren(form, corner(title));
      input.focus();
    });
  };
  round();
};

export const reverse = span(true);

export function digits(stage, sc, done, noise) {
  span(false)(stage, sc, (score, detail) => done(score || 2, detail), noise);
}

export function grid(stage, sc, done, noise) {
  let level = 1;
  let lives = 3;
  let cleared = 0;
  let targets = new Set();
  let found = 0;
  let wrong = 0;
  let open = false;
  const count = corner();
  const board = h('div', { class: 'board locked' });
  stage.replaceChildren(h('div', { class: 'field plain' }, board, count));

  const status = () => { count.textContent = `Level ${level} · ${'●'.repeat(lives)}${'○'.repeat(3 - lives)}`; };
  const unlock = () => {
    open = true;
    board.classList.remove('locked');
  };
  const round = () => {
    const lit = Math.min(level + 2, 24);
    const n = lit <= 4 ? 3 : lit <= 7 ? 4 : lit <= 11 ? 5 : lit <= 17 ? 6 : 7;
    targets = new Set(shuffle([...Array(n * n).keys()]).slice(0, lit));
    found = 0;
    wrong = 0;
    open = false;
    status();
    board.style.setProperty('--n', n);
    board.classList.add('locked');
    const cells = tiles(n * n, 'Tile');
    board.replaceChildren(...cells);
    sc.after(500, () => {
      cells.forEach((c, i) => { if (targets.has(i)) c.classList.add('lit'); });
      if (noise) flicker(cells, sc, Math.ceil(lit / 3), 1900 + lit * 60, noise);
      sc.after(1100 + lit * 60, () => {
        cells.forEach(c => c.classList.remove('lit'));
        if (noise) sc.after(900, unlock);
        else unlock();
      });
    });
  };
  onPick(sc, board, '.cell', c => {
    if (!open || c.classList.contains('hit') || c.classList.contains('wrong')) return;
    if (targets.has(+c.dataset.i)) {
      c.classList.add('hit');
      if (++found === targets.size) {
        open = false;
        board.classList.add('locked');
        cleared = level;
        level++;
        sc.after(550, round);
      }
      return;
    }
    c.classList.add('wrong');
    if (++wrong === 3) {
      open = false;
      board.classList.add('locked');
      lives--;
      status();
      board.querySelectorAll('.cell').forEach((x, j) => { if (targets.has(j)) x.classList.add('lit'); });
      sc.after(1100, () => (lives ? round() : done(cleared, `Stopped at level ${level}`)));
    }
  });
  round();
}

export function order(stage, sc, done) {
  const SIDE = 5;
  const MAX = SIDE * SIDE;
  let n = 4;
  let pos = 0;
  let open = false;
  const count = corner();
  const board = h('div', { class: 'board order', style: `--n:${SIDE}` });
  stage.replaceChildren(h('div', { class: 'field plain' }, board, count));

  const round = () => {
    pos = 0;
    count.textContent = `${n} numbers`;
    const at = shuffle([...Array(MAX).keys()]).slice(0, n);
    board.classList.remove('masked');
    board.replaceChildren(...Array.from({ length: MAX }, (_, i) => {
      const k = at.indexOf(i);
      return k < 0 ? h('span') : h('button', { class: 'cell', type: 'button', 'data-k': k, text: String(k + 1) });
    }));
    open = true;
  };
  onPick(sc, board, '.cell', c => {
    if (!open || c.classList.contains('hit')) return;
    if (+c.dataset.k !== pos) {
      open = false;
      board.classList.remove('masked');
      c.classList.add('wrong');
      sc.after(1300, () => done(n > 4 ? n - 1 : 0, `Missed number ${pos + 1} of ${n}`));
      return;
    }
    c.classList.add('hit');
    board.classList.add('masked');
    if (++pos < n) return;
    open = false;
    if (n === MAX) return done(MAX, 'Board cleared');
    n++;
    sc.after(500, round);
  });
  round();
}

const planOf = (n, scored, matches) =>
  Array(n).fill(false).concat(shuffle(Array.from({ length: scored }, (_, i) => i < matches)));

const draw = (set, seq, i, n, match) => {
  if (match) return seq[i - n];
  let v;
  do { v = pickOne(set); } while (v === seq[i - n] || v === seq[i - 1]);
  return v;
};

export function nback(stage, sc, done) {
  let n = 1;
  let live = false;
  let hot = false;
  let pressed = false;
  let errors = 0;
  const glyph = h('div', { class: 'word glyph' });
  const count = corner();
  const field = h('div', { class: 'field' }, glyph, count);
  stage.replaceChildren(field);

  const block = async () => {
    const len = 14 + n;
    const plan = planOf(n, 14, 5);
    const seq = [];
    errors = 0;
    glyph.dataset.kind = '';
    glyph.textContent = `${n}-back`;
    count.textContent = 'Get ready';
    await sc.wait(1600);
    for (let i = 0; i < len; i++) {
      seq.push(draw(LETTERS, seq, i, n, plan[i]));
      hot = plan[i];
      pressed = false;
      glyph.dataset.kind = '';
      glyph.textContent = seq[i];
      count.textContent = `${n}-back · ${i + 1} / ${len}`;
      live = true;
      await sc.wait(1400);
      live = false;
      if (hot && !pressed) errors++;
      glyph.textContent = '';
      await sc.wait(300);
    }
    if (errors > 2) return done(n - 1, `Stopped at ${n}-back · ${plural(errors, 'error')}`);
    n++;
    block();
  };
  onPress(sc, field, () => {
    if (!live || pressed) return;
    pressed = true;
    if (!hot) errors++;
    glyph.dataset.kind = hot ? 'ok' : 'bad';
  });
  block();
}

export function dual(stage, sc, done) {
  const PLACES = [...Array(9).keys()];
  let n = 1;
  let live = false;
  let hot = [false, false];
  let pressed = [false, false];
  let errors = 0;
  const cells = PLACES.map(() => h('div', { class: 'cell' }));
  const count = corner();
  const keys = ['← Place', 'Letter →'].map((text, i) => h('button', { class: 'key', type: 'button', 'data-i': i, text }));
  const pad = h('div', { class: 'keys two' }, keys);
  stage.replaceChildren(h('div', { class: 'field plain col' },
    h('div', { class: 'cue' }, h('div', { class: 'board dual locked', style: '--n:3' }, cells)), pad, count));

  const block = async () => {
    const len = 16 + n;
    const plans = [planOf(n, 16, 5), planOf(n, 16, 5)];
    const places = [];
    const letters = [];
    errors = 0;
    count.textContent = `${n}-back · get ready`;
    await sc.wait(1800);
    for (let i = 0; i < len; i++) {
      places.push(draw(PLACES, places, i, n, plans[0][i]));
      letters.push(draw(LETTERS, letters, i, n, plans[1][i]));
      const cell = cells[places[i]];
      hot = plans.map(p => p[i]);
      pressed = [false, false];
      keys.forEach(k => { k.dataset.kind = ''; });
      cell.textContent = letters[i];
      cell.classList.add('lit');
      count.textContent = `${n}-back · ${i + 1} / ${len}`;
      live = true;
      await sc.wait(700);
      cell.textContent = '';
      cell.classList.remove('lit');
      await sc.wait(1500);
      live = false;
      hot.forEach((v, j) => { if (v && !pressed[j]) errors++; });
      await sc.wait(200);
    }
    keys.forEach(k => { k.dataset.kind = ''; });
    if (errors > 4) return done(n - 1, `Stopped at ${n}-back · ${plural(errors, 'error')}`);
    n++;
    block();
  };
  const press = j => {
    if (!live || pressed[j]) return;
    pressed[j] = true;
    if (!hot[j]) errors++;
    keys[j].dataset.kind = hot[j] ? 'ok' : 'bad';
  };
  onPick(sc, pad, '.key', k => press(+k.dataset.i));
  sc.on(document, 'keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    if (!e.repeat) press(e.key === 'ArrowRight' ? 1 : 0);
  });
  block();
}
