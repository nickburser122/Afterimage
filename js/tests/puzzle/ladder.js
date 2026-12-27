import { h, plural } from '../../core.js';
import { corner } from '../shared.js';

const TRIES = 3;

// Runs any puzzle that climbs through `levels` with three misses in total.
// `create({ update, busy })` returns the game:
//   body      nodes to show above the status line
//   load(l)   set up one level
//   ready()   true when the answer can be checked
//   hint()    status line while thinking
//   check()   '' when solved, or what is wrong; may be async
//   reveal()  show the answer after the last miss
//   key(e)    optional extra keys
//   words     { action, working, solved, retry, shown }
export function ladder(stage, sc, done, levels, create) {
  let level = 0;
  let lives = TRIES;
  let busy = false;
  const status = h('div', { class: 'label', role: 'status' });
  const count = corner();
  const go = h('button', { class: 'btn', type: 'button', onclick: play });

  const update = note => {
    go.disabled = busy || !game.ready();
    status.textContent = note || game.hint();
    count.textContent = `Puzzle ${level + 1} / ${levels.length} · ${'●'.repeat(lives)}${'○'.repeat(TRIES - lives)}`;
  };
  const game = create({ update, busy: () => busy });
  const { words } = game;
  go.textContent = words.action;

  const load = () => {
    busy = false;
    game.load(levels[level]);
    update();
  };

  async function play() {
    if (busy || !game.ready()) return;
    busy = true;
    update(words.working);
    const miss = await game.check();
    if (!miss) {
      update(words.solved);
      await sc.wait(950);
      if (++level === levels.length) return done(level, `All puzzles solved with ${plural(lives, 'chance')} left`);
      return load();
    }
    lives--;
    if (lives) {
      busy = false;
      return update(`${miss} · ${words.retry}`);
    }
    game.reveal();
    update(`${miss} · ${words.shown}`);
    await sc.wait(3500);
    done(level, `Reached puzzle ${level + 1} of ${levels.length}`);
  }

  stage.replaceChildren(h('div', { class: 'field plain col puzzle' }, game.body, status, go, count));
  sc.on(document, 'keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter' && !e.target.closest('button')) {
      e.preventDefault();
      play();
    } else if (game.key) game.key(e);
  });
  load();
}
