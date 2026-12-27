import { confirmButton, h, pickOne, plural } from '../../core.js';
import { isText, makeDeck } from '../../store.js';
import { norm, review, typed } from './review.js';
import { THINGS, TRAITS } from './words.js';

export const pairs = makeDeck('deck', c => (isText(c.cue) && isText(c.ans) ? { cue: c.cue, ans: c.ans, own: c.own === true } : null));

function invent(count, all) {
  const cues = new Set(all.map(c => norm(c.cue)));
  const out = [];
  for (let k = 0; out.length < count && k < 500; k++) {
    const thing = pickOne(THINGS);
    const cue = `${pickOne(TRAITS)} ${thing}`;
    const ans = pickOne(THINGS);
    if (ans === thing || cues.has(cue) || out.some(c => c.ans === ans)) continue;
    cues.add(cue);
    out.push(pairs.make({ cue, ans, own: false }));
  }
  return out;
}

const words = (c, ...rest) => h('div', { class: 'pair' }, h('div', { class: 'cueword', text: c.cue }), ...rest);

export function recall(stage, sc, done) {
  review(stage, sc, done, {
    deck: pairs,
    noun: 'pair',
    invent,
    face: c => words(c, h('div', { class: 'answer', text: c.ans })),
    ask: (c, answer) => typed({ label: `Answer for ${c.cue}`, prompt: words(c), right: v => v === norm(c.ans) }, answer)
  });
}

export function recallSide(changed) {
  const root = h('section', { class: 'own', 'aria-label': 'Your own pairs' });
  const paint = (msg, focus) => {
    const mine = pairs.list().filter(c => c.own);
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
          if (pairs.list().some(c => norm(c.cue) === norm(a))) return paint('That prompt already exists', true);
          update(pairs.put(pairs.make({ cue: a, ans: b, own: true })) ? 'Added to the next run' : 'Could not save in this browser', true);
        }
      }, cue, ans, h('button', { class: 'link label', type: 'submit', text: 'Add pair' })),
      h('p', { class: 'detail', role: 'status', text: msg || 'Names, vocabulary, facts: anything worth keeping.' }));
    if (mine.length) {
      root.append(h('details', null, h('summary', { class: 'label', text: plural(mine.length, 'pair') }),
        h('ul', null, mine.map(c => h('li', null,
          h('span', { text: `${c.cue} · ${c.ans}` }),
          confirmButton('Remove', 'Confirm', () => { pairs.remove(c.id); update('Removed'); }, `Remove ${c.cue}`))))));
    }
    if (focus) root.querySelector('input').focus();
  };
  paint();
  return root;
}
