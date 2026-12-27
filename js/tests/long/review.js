import { h, plural, shuffle } from '../../core.js';
import { deckStatus, grade, queue } from '../../schedule.js';
import { corner, entry } from '../shared.js';

const STUDY = 5000;

export const norm = s => s.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');

// A typed question. `right(text)` judges the normalised answer.
export function typed({ label, prompt, right }, answer) {
  const t0 = performance.now();
  const { form, input } = entry({
    label,
    max: 80,
    submit: raw => {
      const v = norm(raw);
      if (!v && performance.now() - t0 < 600) return;
      answer(right(v));
    }
  });
  form.prepend(prompt);
  form.append(h('p', { class: 'detail', text: 'Leave it empty if it is gone.' }));
  return { node: form, focus: input };
}

// Runs one spaced session: due reviews, then new cards, then a first quiz on them.
//   deck, noun            what is stored and what to call it
//   invent(count, all)    new cards, given every known card
//   face(card, given)     the card with its answer; `given` is a wrong answer, if any
//   ask(card, answer)     returns { node, focus }; calls answer(ok, given) once
export function review(stage, sc, done, { deck, noun, invent, face, ask }) {
  const { all, due, waiting, room } = queue(deck);
  const fresh = waiting.concat(invent(room, all));
  if (!due.length && !fresh.length) return done(null, deckStatus(deck));
  let hits = 0;
  let unsaved = false;
  const field = h('div', { class: 'field plain' });
  stage.replaceChildren(field);

  const mark = (card, ok) => {
    if (ok && card.box >= 0) hits++;
    grade(card, ok);
    if (!deck.put(card)) unsaved = true;
  };

  const quiz = (list, title) => new Promise(res => {
    const line = [...list];
    const graded = new Set();
    const next = () => {
      const card = line.shift();
      if (!card) return res();
      let open = true;
      const view = ask(card, (ok, given) => {
        if (!open) return;
        open = false;
        if (!graded.has(card.id)) mark(card, ok);
        graded.add(card.id);
        if (ok) return next();
        line.push(card);
        const go = h('button', { class: 'btn', type: 'button', text: 'Continue', onclick: next });
        field.replaceChildren(h('div', { class: 'entryform' }, face(card, given), go), corner('Look again'));
        sc.after(400, () => go.focus({ preventScroll: true }));
      });
      field.replaceChildren(view.node, corner(`${title} · ${plural(line.length + 1, noun)} left`));
      if (view.focus) view.focus.focus();
    };
    next();
  });

  const run = async () => {
    if (due.length) await quiz(shuffle(due), 'Review');
    for (let i = 0; i < fresh.length; i++) {
      field.replaceChildren(face(fresh[i]),
        h('div', { class: 'bar', style: `animation-duration:${STUDY}ms` }),
        corner(`New ${noun} ${i + 1} / ${fresh.length}`));
      await sc.wait(STUDY);
    }
    if (fresh.length) await quiz(shuffle([...fresh]), 'New');
    if (unsaved) return done(null, 'Could not save in this browser');
    const kept = deck.list().filter(c => c.box > 0).length;
    done(kept, `${due.length ? `Recalled ${hits} of ${due.length}` : 'First reviews tomorrow'} · ${fresh.length} new`);
  };
  run();
}
