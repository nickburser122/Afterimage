import { avg } from './core.js';

const KEY = 'reaction-time.v1';
const DECK = 'afterimage.deck';
const LIMIT = 200;

const read = key => {
  try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
};
const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);

export const clean = a => (Array.isArray(a) ? a : [])
  .filter(r => r && typeof r.s === 'number' && isFinite(r.s) && r.s >= 0)
  .map(r => ({ s: r.s, t: num(r.t, 0) }));

export const store = {
  all() {
    const d = read(KEY);
    return d && typeof d === 'object' ? d : {};
  },
  runs(id) {
    const a = this.all()[id];
    return Array.isArray(a) ? a : [];
  },
  add(id, score) {
    const d = this.all();
    const a = Array.isArray(d[id]) ? d[id] : [];
    a.push({ s: score, t: Date.now() });
    d[id] = a.slice(-LIMIT);
    write(KEY, d);
  },
  any() {
    return Object.values(this.all()).some(a => Array.isArray(a) && a.length);
  },
  merge(src, ids) {
    const d = this.all();
    let added = 0;
    for (const id of ids) {
      const cur = clean(d[id]);
      const seen = new Set(cur.map(r => r.t + ':' + r.s));
      const fresh = clean(src[id]).filter(r => {
        const k = r.t + ':' + r.s;
        return !seen.has(k) && seen.add(k);
      });
      if (!fresh.length) continue;
      const next = cur.concat(fresh).sort((a, b) => a.t - b.t).slice(-LIMIT);
      const kept = next.filter(r => fresh.includes(r)).length;
      if (!kept) continue;
      d[id] = next;
      added += kept;
    }
    if (!added) return 0;
    return write(KEY, d) ? added : -1;
  },
  clear() {
    try { localStorage.removeItem(KEY); } catch (e) {}
  }
};

const isText = v => typeof v === 'string' && v.trim().length > 0 && v.length <= 80;
const cards = a => (Array.isArray(a) ? a : [])
  .filter(c => c && isText(c.id) && isText(c.cue) && isText(c.ans))
  .map(c => ({
    id: c.id,
    cue: c.cue,
    ans: c.ans,
    own: c.own === true,
    box: Math.max(-1, Math.floor(num(c.box, -1))),
    due: num(c.due, 0),
    born: num(c.born, 0),
    last: num(c.last, 0)
  }));

export const deck = {
  list() { return cards(read(DECK)); },
  put(card) {
    const all = this.list();
    const i = all.findIndex(c => c.id === card.id);
    if (i < 0) all.push(card); else all[i] = card;
    return write(DECK, all);
  },
  make(cue, ans, own) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    return { id, cue, ans, own, box: -1, due: 0, born: 0, last: 0 };
  },
  remove(id) { return write(DECK, this.list().filter(c => c.id !== id)); },
  merge(src) {
    const all = this.list();
    let changed = 0;
    for (const c of cards(src)) {
      const i = all.findIndex(x => x.id === c.id);
      if (i < 0) all.push(c);
      else if (c.last > all[i].last) all[i] = c;
      else continue;
      changed++;
    }
    if (!changed) return 0;
    return write(DECK, all) ? changed : -1;
  },
  clear() {
    try { localStorage.removeItem(DECK); } catch (e) {}
  }
};

export function stats(ids, lower) {
  const list = ids.flatMap(id => clean(store.runs(id))).map(r => r.s);
  if (!list.length) return { n: 0, list };
  return { n: list.length, list, best: lower ? Math.min(...list) : Math.max(...list), mean: avg(list) };
}
