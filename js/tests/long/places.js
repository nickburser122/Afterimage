import { h, pickOne } from '../../core.js';
import { isIndex, isText, makeDeck } from '../../store.js';
import { tileBoard } from '../shared.js';
import { review } from './review.js';
import { OBJECTS, SITES, TRAITS } from './words.js';

const SIDE = 5;
const WALLS = 6;
const PER_ROOM = 8;
const RECENT = 40;
const ROOMS = TRAITS.length * SITES.length;

export const spots = makeDeck('places', c => (isText(c.cue) && isIndex(c.room, ROOMS) && isIndex(c.tile, SIDE * SIDE)
  ? { cue: c.cue, room: c.room, tile: c.tile } : null));

const roomName = room => `The ${TRAITS[room % TRAITS.length]} ${SITES[Math.floor(room / TRAITS.length)]}`;

// The room number alone decides its walls, so a room always looks the same.
export function wallsOf(room) {
  let seed = room + 1;
  const walls = new Set();
  while (walls.size < WALLS) {
    seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d) + 0x6d2b79f5 | 0;
    walls.add(((seed ^ seed >>> 13) >>> 0) % (SIDE * SIDE));
  }
  return walls;
}

export function invent(count, all) {
  const known = [...all];
  const out = [];
  let room = known.length ? known[known.length - 1].room : -1;
  while (out.length < count) {
    if (room < 0 || known.filter(c => c.room === room).length >= PER_ROOM) {
      const used = new Set(known.map(c => c.room));
      const free = Array.from({ length: ROOMS }, (_, i) => i).filter(i => !used.has(i));
      if (!free.length) break;
      room = pickOne(free);
    }
    const here = known.filter(c => c.room === room);
    const recent = new Set(known.slice(-RECENT).concat(here).map(c => c.cue));
    const taken = new Set([...wallsOf(room), ...here.map(c => c.tile)]);
    const tile = pickOne(Array.from({ length: SIDE * SIDE }, (_, i) => i).filter(i => !taken.has(i)));
    const card = spots.make({ cue: pickOne(OBJECTS.filter(o => !recent.has(o))), room, tile });
    known.push(card);
    out.push(card);
  }
  return out;
}

function drawRoom(card, text, pick) {
  const { root, cells } = tileBoard(SIDE, roomName(card.room), pick || (() => {}));
  wallsOf(card.room).forEach(i => {
    cells[i].classList.add('wall');
    cells[i].disabled = true;
    cells[i].setAttribute('aria-label', 'Wall');
  });
  if (!pick) {
    root.classList.add('locked');
    cells.forEach(b => { b.disabled = true; });
  }
  const node = h('div', { class: 'place' },
    h('div', { class: 'label', text: roomName(card.room) }), h('div', { class: 'thing', text }), root);
  return { node, cells };
}

export function places(stage, sc, done) {
  review(stage, sc, done, {
    deck: spots,
    noun: 'place',
    invent,
    face(c, given) {
      const { node, cells } = drawRoom(c, c.cue);
      cells[c.tile].classList.add('hit');
      cells[c.tile].setAttribute('aria-label', `${c.cue}, row ${Math.floor(c.tile / SIDE) + 1}, column ${c.tile % SIDE + 1}`);
      if (given != null) cells[given].classList.add('wrong');
      return node;
    },
    ask(c, answer) {
      let open = true;
      const { node, cells } = drawRoom(c, `Where is the ${c.cue}?`, i => {
        if (!open) return;
        open = false;
        if (i !== c.tile) return answer(false, i);
        cells[i].classList.add('hit');
        sc.after(380, () => answer(true));
      });
      return { node, focus: cells.find(b => !b.disabled) };
    }
  });
}
