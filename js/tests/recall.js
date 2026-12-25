import { confirmButton, h, midnight, pickOne, plural, shuffle } from '../core.js';
import { deck } from '../store.js';
import { corner, entry } from './shared.js';

const DAYS = [1, 3, 7, 14, 30, 60, 120];
const FRESH = 5;
const REVIEWS = 15;
const STUDY = 5000;

const TRAITS = 'rusty quiet golden frozen hollow crooked velvet bitter ancient floating broken silver tiny burning wooden striped sleepy heavy glass muddy scarlet sharp empty painted'.split(' ');
const THINGS = 'anchor apple arrow basket beetle bell blanket bottle bridge bucket button cactus camera candle canoe carpet castle cherry clock cloud compass coral crown curtain desert diamond dragon drum eagle engine feather fence flute forest fossil garden giraffe glove guitar hammer harbour helmet honey island jacket jungle kettle ladder lantern lemon lighthouse lizard magnet marble meadow mirror monkey mountain mushroom needle ocean olive orchard oyster paddle parrot pebble pencil pepper piano pillow pirate planet pocket pumpkin puzzle rabbit raven ribbon river rocket saddle sailor sandal scarf shadow shovel spider spoon statue temple thunder ticket tiger torch tractor trumpet tunnel turtle umbrella valley violin volcano wagon walnut whistle window winter wizard zebra'.split(' ');

const norm = s => s.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');

function queue() {
  const all = deck.list();
  const ready = all.filter(c => c.box >= 0 && c.due <= Date.now());
  const own = all.filter(c => c.box < 0).slice(0, FRESH);
  const today = all.filter(c => !c.own && c.born >= midnight()).length;
  const room = ready.length > REVIEWS ? 0 : Math.max(0, FRESH - own.length - today);
  return { all, ready, own, room };
}

function invent(count, all) {
  const cues = new Set(all.map(c => norm(c.cue)));
  const out = [];
  for (let k = 0; out.length < count && k < 500; k++) {
    const thing = pickOne(THINGS);
    const cue = `${pickOne(TRAITS)} ${thing}`;
    const ans = pickOne(THINGS);
    if (ans === thing || cues.has(cue) || out.some(c => c.ans === ans)) continue;
    cues.add(cue);
    out.push(deck.make(cue, ans, false));
  }
  return out;
}

export function recallStatus() {
  const { all, ready, own, room } = queue();
  const fresh = own.length + room;
  if (ready.length || fresh) return `${Math.min(ready.length, REVIEWS)} due · ${fresh} new`;
  const next = Math.min(...all.map(c => c.due));
  return `Nothing due · next ${new Date(next).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' })}`;
}

export function recall(stage, sc, done) {
  const { all, ready, own, room } = queue();
  const due = shuffle(ready).sort((a, b) => a.due - b.due).slice(0, REVIEWS);
  const fresh = own.concat(invent(room, all));
  if (!due.length && !fresh.length) return done(null, recallStatus());
  let hits = 0;
  let unsaved = false;
  const field = h('div', { class: 'field plain' });
  stage.replaceChildren(field);

  const face = (c, ans) => h('div', { class: 'pair' },
    h('div', { class: 'cueword', text: c.cue }),
    ans && h('div', { class: 'answer', text: c.ans }));

  const grade = (c, ok) => {
    const now = Date.now();
    if (c.box < 0) {
      c.box = 0;
      c.born = now;
    } else {
      c.box = ok ? Math.min(c.box + 1, DAYS.length - 1) : 0;
      if (ok) hits++;
    }
    c.last = now;
    c.due = midnight(DAYS[c.box]);
    if (!deck.put(c)) unsaved = true;
  };

  const quiz = (list, title) => new Promise(res => {
    const line = [...list];
    const graded = new Set();
    const ask = () => {
      const c = line.shift();
      if (!c) return res();
      const t0 = performance.now();
      const { form, input } = entry({
        label: `Answer for ${c.cue}`,
        max: 80,
        submit: raw => {
          const v = norm(raw);
          if (!v && performance.now() - t0 < 600) return;
          const ok = v === norm(c.ans);
          if (!graded.has(c.id)) grade(c, ok);
          graded.add(c.id);
          if (ok) return ask();
          line.push(c);
          const go = h('button', { class: 'btn', type: 'button', text: 'Continue', onclick: ask });
          field.replaceChildren(h('div', { class: 'entryform' }, face(c, true), go), corner('Look again'));
          sc.after(400, () => go.focus({ preventScroll: true }));
        }
      });
      form.prepend(face(c));
      form.append(h('p', { class: 'detail', text: 'Leave it empty if it is gone.' }));
      field.replaceChildren(form, corner(`${title} · ${plural(line.length + 1, 'pair')} left`));
      input.focus();
    };
    ask();
  });

  const run = async () => {
    if (due.length) await quiz(due, 'Review');
    for (let i = 0; i < fresh.length; i++) {
      field.replaceChildren(face(fresh[i], true),
        h('div', { class: 'bar', style: `animation-duration:${STUDY}ms` }),
        corner(`New pair ${i + 1} / ${fresh.length}`));
      await sc.wait(STUDY);
    }
    if (fresh.length) await quiz(shuffle([...fresh]), 'New');
    if (unsaved) return done(null, 'Could not save in this browser');
    const kept = deck.list().filter(c => c.box > 0).length;
    done(kept, `${due.length ? `Recalled ${hits} of ${due.length}` : 'First reviews tomorrow'} · ${fresh.length} new`);
  };
  run();
}

export function recallSide(changed) {
  const root = h('section', { class: 'own', 'aria-label': 'Your own pairs' });
  const paint = (msg, focus) => {
    const mine = deck.list().filter(c => c.own);
    const box = (name, text) => h('input', { class: 'line', name, placeholder: text, 'aria-label': text, maxlength: '60', autocomplete: 'off', required: true });
    const cue = box('cue', 'Prompt');
    const ans = box('ans', 'Answer');
    const update = (m, f) => { changed(); paint(m, f); };
    root.replaceChildren(
      h('div', { class: 'label', text: 'Your own pairs' }),
      h('form', {
        class: 'ownform',
        onsubmit: e => {
          e.preventDefault();
          const a = cue.value.trim();
          const b = ans.value.trim();
          if (!a || !b) return;
          if (deck.list().some(c => norm(c.cue) === norm(a))) return paint('That prompt already exists', true);
          update(deck.put(deck.make(a, b, true)) ? 'Added to the next run' : 'Could not save in this browser', true);
        }
      }, cue, ans, h('button', { class: 'link label', type: 'submit', text: 'Add pair' })),
      h('p', { class: 'detail', role: 'status', text: msg || 'Names, vocabulary, facts: anything worth keeping.' }));
    if (mine.length) {
      root.append(h('details', null, h('summary', { class: 'label', text: plural(mine.length, 'pair') }),
        h('ul', null, mine.map(c => h('li', null,
          h('span', { text: `${c.cue} · ${c.ans}` }),
          confirmButton('Remove', 'Confirm', () => { deck.remove(c.id); update('Removed'); }, `Remove ${c.cue}`))))));
    }
    if (focus) root.querySelector('input').focus();
  };
  paint();
  return root;
}
