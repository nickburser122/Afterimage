import { h, pickOne } from '../../core.js';
import { isIndex, isText, makeDeck } from '../../store.js';
import { norm, review, typed } from './review.js';
import { NAME_ENDS, NAME_LINKS, NAME_STARTS } from './words.js';

const star = (tips, outer, inner) => 'M' + Array.from({ length: tips * 2 }, (_, i) => {
  const a = Math.PI * i / tips - Math.PI / 2;
  const r = i % 2 ? inner : outer;
  return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
}).join('L') + 'z';

// Saved cards point into these lists by index: add to the end, never reorder.
const SHELLS = [
  ['disc', 'M50 3A47 47 0 1 0 50 97A47 47 0 1 0 50 3z'],
  ['square', 'M6 6H94V94H6z'],
  ['shield', 'M8 5H92V50C92 76 72 90 50 97C28 90 8 76 8 50z'],
  ['hexagon', 'M50 2L92 26V74L50 98L8 74V26z'],
  ['diamond', 'M50 1L99 50L50 99L1 50z']
];
const FIELDS = [
  ['plain', ''],
  ['split down the middle', 'M50 0H100V100H50z'],
  ['split across', 'M0 50H100V100H0z'],
  ['split corner to corner', 'M0 0H100L0 100z'],
  ['quartered', 'M50 0H100V50H50zM0 50H50V100H0z'],
  ['with a peak', 'M0 66L50 26L100 66V100H0z'],
  ['with a band', 'M0 32H100V68H0z']
];
const SIGNS = [
  ['star', star(5, 30, 12)],
  ['sun', star(9, 30, 19)],
  ['cross', 'M-9-27H9V-9H27V9H9V27H-9V9H-27V-9H-9z'],
  ['ring', 'M0-28A28 28 0 1 0 0 28A28 28 0 1 0 0-28zM0-13A13 13 0 1 1 0 13A13 13 0 1 1 0-13z'],
  ['moon', 'M10-26A27 27 0 1 0 10 26A30 30 0 0 1 10-26z'],
  ['triangle', 'M0-27L28 22H-28z'],
  ['bolt', 'M8-31L-20 6H-3L-8 31L20-6H3z'],
  ['hourglass', 'M-22-27H22L5 0L22 27H-22L-5 0z'],
  ['drop', 'M0-31C14-11 22-2 22 9A22 22 0 0 1-22 9C-22-2-14-11 0-31z'],
  ['arrow', 'M0-30L25-3H10V28H-10V-3H-25z'],
  ['eye', 'M-32 0Q0-34 32 0Q0 34-32 0zM0-9A9 9 0 1 1 0 9A9 9 0 1 1 0-9z'],
  ['crown', 'M-28 22V-20L-13 0L0-26L13 0L28-20V22z']
];
const LAYOUTS = [
  ['one', 1, [[50, 50]]],
  ['two', .56, [[32, 50], [68, 50]]],
  ['three', .5, [[50, 32], [33, 64], [67, 64]]]
];
const PARTS = [SHELLS, FIELDS, SIGNS, LAYOUTS, ['ab', 'ba']];

const isArt = a => Array.isArray(a) && a.length === PARTS.length && a.every((v, i) => isIndex(v, PARTS[i].length));
export const crests = makeDeck('crests', c => (isText(c.name) && isArt(c.art) ? { name: c.name, art: c.art } : null));

let clips = 0;
export function drawCrest(art) {
  const [shell, field, sign, layout, tones] = art.map((v, i) => PARTS[i][v]);
  const [, scale, spots] = layout;
  const id = `crest-${++clips}`;
  const box = h('div', { class: 'crest', role: 'img', 'aria-label': `${layout[0]} ${sign[0]}${spots.length > 1 ? 's' : ''} on a ${shell[0]}, ${field[0]}` });
  box.innerHTML = `<svg viewBox="-2 -2 104 104" aria-hidden="true"><clipPath id="${id}"><path d="${shell[1]}"/></clipPath>`
    + `<g clip-path="url(#${id})"><path class="${tones[0]}" d="M0 0H100V100H0z"/><path class="${tones[1]}" d="${field[1]}"/></g>`
    + spots.map(([x, y]) => `<path class="sign" fill-rule="evenodd" transform="translate(${x} ${y}) scale(${scale})" d="${sign[1]}"/>`).join('')
    + `<path class="rim" d="${shell[1]}"/></svg>`;
  return box;
}

export function invent(count, all) {
  const names = new Set(all.map(c => c.name));
  const arts = new Set(all.map(c => String(c.art)));
  const signs = new Set();
  const out = [];
  for (let k = 0; out.length < count && k < 2000; k++) {
    const raw = pickOne(NAME_STARTS) + pickOne(NAME_LINKS) + pickOne(NAME_ENDS);
    const name = raw[0].toUpperCase() + raw.slice(1);
    const art = PARTS.map(p => Math.floor(Math.random() * p.length));
    if (names.has(name) || arts.has(String(art)) || signs.has(art[2])) continue;
    names.add(name);
    signs.add(art[2]);
    out.push(crests.make({ name, art }));
  }
  return out;
}

// Equal, or one letter changed, missing or added.
export function near(a, b) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

export function crest(stage, sc, done) {
  review(stage, sc, done, {
    deck: crests,
    noun: 'crest',
    invent,
    face: c => h('div', { class: 'pair' }, drawCrest(c.art), h('div', { class: 'answer', text: c.name })),
    ask: (c, answer) => typed({
      label: 'Name of this crest',
      prompt: drawCrest(c.art),
      right: v => near(v, norm(c.name)) && !crests.list().some(x => x.id !== c.id && norm(x.name) === v)
    }, answer)
  });
}
