import { midnight } from './core.js';

const DAYS = [1, 3, 7, 14, 30, 60, 120];
const FRESH = 5;
const REVIEWS = 15;

export function queue(deck) {
  const all = deck.list();
  const ready = all.filter(c => c.box >= 0 && c.due <= Date.now()).sort((a, b) => a.due - b.due);
  const waiting = all.filter(c => c.box < 0).slice(0, FRESH);
  const today = all.filter(c => !c.own && c.born >= midnight()).length;
  const room = ready.length > REVIEWS ? 0 : Math.max(0, FRESH - waiting.length - today);
  return { all, due: ready.slice(0, REVIEWS), waiting, room };
}

export function grade(card, ok) {
  const now = Date.now();
  const learnt = card.box >= 0;
  if (!learnt) card.born = now;
  card.box = learnt && ok ? Math.min(card.box + 1, DAYS.length - 1) : 0;
  card.last = now;
  card.due = midnight(DAYS[card.box]);
}

export const dueCount = deck => queue(deck).due.length;

export function deckStatus(deck) {
  const { all, due, waiting, room } = queue(deck);
  const fresh = waiting.length + room;
  if (due.length || fresh) return `${due.length} due · ${fresh} new`;
  const next = Math.min(...all.map(c => c.due));
  return `Nothing due · next ${new Date(next).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' })}`;
}
