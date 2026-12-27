import { h, scope } from '../core.js';
import { EFFECTS, display } from '../device.js';
import { LEVELS, clutter, din, noise } from '../noise.js';
import { GROUPS, TESTS } from '../registry.js';
import { deckStatus } from '../schedule.js';
import { session } from '../session.js';
import { stats, store } from '../store.js';
import { fmt, unitOf } from './format.js';

let current = null;

export function halt() {
  if (current) current.end();
  current = null;
  document.body.classList.remove('running');
}

function open() {
  halt();
  current = scope();
  return current;
}

function spark(t, list) {
  if (list.length < 2) return h('div', { class: 'spark empty' });
  const w = 240;
  const ht = 56;
  const p = 5;
  const lo = Math.min(...list);
  const hi = Math.max(...list);
  const range = hi - lo || 1;
  const pts = list.map((v, i) => [
    p + i * (w - 2 * p) / (list.length - 1),
    p + (t.lower ? v - lo : hi - v) / range * (ht - 2 * p)
  ]);
  const d = pts.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('');
  const last = pts[pts.length - 1];
  const box = h('div', { class: 'spark', role: 'img', 'aria-label': `Last ${list.length} results` });
  box.innerHTML = `<svg viewBox="0 0 ${w} ${ht}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
  box.append(h('i', { style: `left:${(last[0] / w * 100).toFixed(2)}%;top:${(last[1] / ht * 100).toFixed(2)}%` }));
  return box;
}

function noisePanel(t, changed) {
  const levels = LEVELS.map((text, i) => h('button', { type: 'button', text, onclick: () => { noise.setLevel(i); sync(); changed(); } }));
  const sound = h('button', { class: 'link label knob', type: 'button', onclick: () => { noise.setSound(!noise.sound); sync(); changed(); } });
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Noise level' }, levels);
  const text = h('p', { class: 'detail' });
  const sync = () => {
    levels.forEach((b, i) => b.setAttribute('aria-pressed', String(i === noise.level)));
    seg.classList.toggle('on', noise.level > 0);
    sound.textContent = `Sound ${noise.sound ? 'on' : 'off'}`;
    sound.setAttribute('aria-pressed', String(noise.sound));
    sound.disabled = !noise.level;
    text.textContent = noise.level ? `${t.noise} Contains fast flashing.` : 'Noise adds distractions to ignore.';
  };
  sync();
  return h('div', { class: 'noise' },
    h('div', { class: 'noiserow' }, h('span', { class: 'label', text: 'Noise' }), seg, sound), text);
}

function devicePanel(t) {
  const line = (name, effect) => h('div', null, h('dt', { text: name }), h('dd', { text: effect }));
  const rows = (t.device || []).map(k => line(...EFFECTS[k]));
  if (!rows.length) rows.push(line('Screen and input delay', 'No effect'));
  rows.push(line('Internet speed', 'No effect'));
  const list = h('dl', null, rows);
  if (t.device) {
    display().then(d => list.prepend(line('Your screen now', `About ${d.hz} Hz, ${d.frame.toFixed(1)} ms a frame`)));
  }
  return h('section', { class: 'device', 'aria-label': 'What your device changes' },
    h('h2', { class: 'label', text: 'What your device changes' }), list);
}

export function testView(t, leave) {
  const idx = TESTS.indexOf(t);
  const group = GROUPS.find(g => g.id === t.group);
  const place = group.name;
  const prev = TESTS[(idx + TESTS.length - 1) % TESTS.length];
  const next = TESTS[(idx + 1) % TESTS.length];
  const key = () => t.id + (t.noise ? noise.suffix() : '');
  const loud = () => (t.noise ? noise.label() : '');
  const read = () => stats([key()], t.lower);
  const fig = (k, v) => h('div', null, h('dt', { text: k }), h('dd', { text: String(v) }));

  const stage = h('div', { class: 'stage' });
  const records = h('div', { class: 'records' });
  const info = t.deck && h('p', { class: 'detail', text: deckStatus(t.deck) });
  const recount = () => { if (info) info.textContent = deckStatus(t.deck); };

  const paint = () => {
    const s = read();
    records.replaceChildren(
      h('div', { class: 'label' + (loud() ? ' tag' : ''), text: loud() || 'Records' }),
      h('dl', { class: 'figures' }, fig('Best', fmt(t, s.best)), fig('Mean', fmt(t, s.mean)), fig('Runs', s.n)),
      spark(t, s.list.slice(-24)));
  };
  const controls = () => t.noise && noisePanel(t, paint);

  const finish = (score, detail) => {
    const sc = open();
    const before = read();
    const valid = score != null;
    if (valid) {
      score = t.unit === 'ms' ? Math.round(score) : score;
      store.add(key(), score);
    }
    const record = valid && (!before.n || (t.lower ? score < before.best : score > before.best));
    const note = !valid ? 'No score' : !before.n ? 'First record' : record ? 'New best' : 'Saved';
    const plan = session();
    const step = plan.steps.some(s => s.test === t) && plan.next && plan.next.test !== t ? plan.next.test : null;
    const again = h('button', { class: 'btn' + (step ? ' ghost' : ''), type: 'button', text: 'Again', onclick: start });
    stage.replaceChildren(h('div', { class: 'panel' + (record ? ' record' : '') },
      h('div', { class: 'label', text: (loud() ? loud() + ' · ' : '') + note }),
      h('div', { class: 'score' }, h('b', { text: valid ? fmt(t, score) : '—' }), valid && h('span', { text: unitOf(t, score) })),
      h('p', { class: 'detail', text: detail || '' }),
      h('div', { class: 'choices' }, again, step && h('a', { class: 'btn', href: `#/${step.id}`, text: `Next: ${step.name}` })),
      controls()));
    recount();
    paint();
    sc.after(500, () => again.focus({ preventScroll: true }));
  };

  function start() {
    const sc = open();
    const level = t.noise ? noise.level : 0;
    document.body.classList.add('running');
    t.run(stage, sc, finish, level);
    if (current !== sc || !level) return;
    if (!t.native || level === 3) clutter(stage, sc, level, t.lure, t.clear);
    if (noise.sound) din(sc, level, t.lure);
  }

  const btn = h('button', { class: 'btn start', type: 'button', text: 'Start', onclick: start });
  stage.replaceChildren(h('div', { class: 'panel' },
    h('div', { class: 'intro' },
      h('div', { class: 'label', text: place }),
      h('h2', { text: t.name }),
      h('p', { text: t.rule })),
    t.demo && t.demo(),
    btn,
    h('div', { class: 'label keyhint', text: 'Space' }),
    controls(),
    info));
  setTimeout(() => { if (btn.isConnected) btn.focus({ preventScroll: true }); }, 0);
  paint();

  return h('section', { class: 'test' },
    h('aside', { class: 'meta' },
      h('div', { class: 'no', text: place }),
      h('h1', { text: t.name }),
      h('p', { class: 'rule', text: t.rule }),
      records,
      devicePanel(t),
      t.side && t.side(recount),
      h('nav', { class: 'pager label', 'aria-label': 'Adjacent tests' },
        h('a', { href: `#/${prev.id}`, text: `← ${prev.name}` }),
        h('a', { href: `#/${next.id}`, text: `${next.name} →` }))),
    h('div', { class: 'stagewrap' }, stage,
      h('button', { class: 'stop label', type: 'button', text: 'Stop', onclick: leave })));
}
