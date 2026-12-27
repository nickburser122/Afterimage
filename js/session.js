import { midnight } from './core.js';
import { TESTS, allIds } from './registry.js';
import { store } from './store.js';

const SLOTS = [
  ['reaction', 'choice', 'timing'],
  ['window', 'link', 'route', 'hold', 'frame', 'double'],
  ['glance'],
  ['flanker', 'inhibit', 'match', 'stroop', 'track'],
  ['nback', 'reverse', 'dual', 'grid'],
  ['times', 'chain', 'divide', 'next', 'sums', 'make', 'larger', 'missing', 'column', 'prime', 'remainder', 'equal'],
  ['recall'],
  ['crest', 'places']
];

export function session() {
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  const from = midnight();
  const records = store.all();
  const steps = SLOTS.map(ids => {
    const test = TESTS.find(t => t.id === ids[day % ids.length]);
    const done = allIds(test).some(id => Array.isArray(records[id]) && records[id].some(r => r && r.t >= from));
    return { test, done };
  });
  return { steps, done: steps.filter(s => s.done).length, next: steps.find(s => !s.done) };
}
