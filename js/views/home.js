import { confirmButton, h, pad, plural } from '../core.js';
import { GROUPS, IDS, TESTS, noiseIds } from '../registry.js';
import { session } from '../session.js';
import { clean, deck, stats, store } from '../store.js';
import { fmt, unitOf } from './format.js';

let notice = '';

function exportRecords() {
  const d = store.all();
  const records = {};
  for (const id of IDS) {
    const a = clean(d[id]);
    if (a.length) records[id] = a;
  }
  const now = new Date();
  const body = JSON.stringify({ app: 'afterimage', version: 2, exported: now.toISOString(), records, deck: deck.list() }, null, 2);
  const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
  const a = h('a', { href: url, download: `afterimage-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`, hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function importRecords(f) {
  try {
    const d = f.size > 2e6 ? null : JSON.parse(await f.text());
    if (!d || typeof d !== 'object') return 'Not a records file';
    const src = d.records && typeof d.records === 'object' ? d.records : d;
    if (!IDS.some(id => Array.isArray(src[id])) && !Array.isArray(d.deck)) return 'Not a records file';
    const runs = store.merge(src, IDS);
    const pairs = deck.merge(d.deck);
    if (runs < 0 || pairs < 0) return 'Could not save in this browser';
    const got = [runs && plural(runs, 'run'), pairs && plural(pairs, 'pair')].filter(Boolean);
    return got.length ? `Imported ${got.join(' and ')}` : 'Nothing new to import';
  } catch (e) {
    return 'Not a records file';
  }
}

function row(t) {
  const s = stats([t.id], t.lower);
  const loud = stats(noiseIds(t), t.lower);
  return h('a', { class: 'row', href: `#/${t.id}` },
    h('span', { class: 'name', text: t.name }),
    h('span', { class: 'rule', text: t.rule }),
    h('span', { class: 'bestcol' },
      h('b', { text: fmt(t, s.best) }),
      h('small', { text: (s.n ? unitOf(t, s.best) : 'no runs yet') + (loud.n ? ` · noise ${fmt(t, loud.best)}` : '') })));
}

function today() {
  const s = session();
  return h('section', { class: 'today', 'aria-labelledby': 'today' },
    h('div', { class: 'todayhead' },
      h('h2', { id: 'today', text: 'Today' }),
      h('span', { class: 'label', text: `${s.done} / ${s.steps.length} done` }),
      s.next && h('a', { class: 'btn', href: `#/${s.next.test.id}`, text: s.done ? 'Continue' : 'Begin' })),
    h('ol', { class: 'steps' }, s.steps.map(({ test, done }) =>
      h('li', null, h('a', { class: 'step' + (done ? ' done' : ''), href: `#/${test.id}` },
        h('span', { class: 'label', text: done ? 'Done' : GROUPS.find(g => g.id === test.group).name }),
        h('span', { class: 'name', text: test.name }))))));
}

function stare() {
  const START = 'Stare at the dot for 12 seconds';
  const text = h('span', { class: 'starecap', role: 'status', text: START });
  const b = h('button', { class: 'stare', type: 'button', 'aria-label': 'Start the afterimage' }, h('i'));
  const set = (state, words) => {
    b.dataset.state = state;
    text.textContent = words;
  };
  b.addEventListener('click', () => {
    if (b.dataset.state) return;
    set('on', 'Keep your eyes on the dot');
    setTimeout(() => {
      set('off', 'The colour you see now is made by your eyes');
      setTimeout(() => set('', START), 8000);
    }, 12000);
  });
  return h('div', { class: 'illusion' }, b, text);
}

export function homeView(only, refresh) {
  const shown = only ? [only] : GROUPS;
  const groups = shown.map(g => {
    const list = TESTS.filter(t => t.group === g.id);
    return h('section', { class: 'group', 'aria-labelledby': `group-${g.id}` },
      h('div', { class: 'grouphead' },
        only ? h('h2', { id: `group-${g.id}`, text: plural(list.length, 'test') }) : h('h2', { id: `group-${g.id}`, text: g.name }),
        !only && h('p', { text: g.note })),
      h('div', { class: 'index' }, list.map(row)));
  });

  const note = notice;
  notice = '';
  const has = store.any() || deck.list().length > 0;
  const erase = confirmButton('Erase records', 'Confirm erase', () => {
    store.clear();
    deck.clear();
    refresh();
  });
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, tabindex: '-1', 'aria-hidden': 'true' });
  const load = h('button', { class: 'link label load', type: 'button', text: 'Import', onclick: () => file.click() });
  file.addEventListener('change', async () => {
    const f = file.files[0];
    if (!f) return;
    const msg = await importRecords(f);
    if (!file.isConnected) return;
    notice = msg;
    refresh();
    const b = document.querySelector('.load');
    if (b) b.focus();
  });

  return h('section', { class: 'home' },
    h('div', { class: 'head' },
      only ? h('h1', { text: only.name }) : h('h1', { text: 'Afterimage' }),
      h('p', { text: only ? only.note : `${TESTS.length} tests of speed, frames, focus, math and memory` })),
    !only && h('div', { class: 'hero' }, today(), stare()),
    groups,
    h('div', { class: 'foot' },
      h('span', { class: 'label' + (note ? ' note' : ''), role: 'status', text: note || 'Records stay in this browser' }),
      h('div', { class: 'acts' },
        has && h('button', { class: 'link label', type: 'button', text: 'Export', onclick: exportRecords }),
        load, has && erase, file)));
}
