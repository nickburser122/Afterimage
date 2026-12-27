import { h } from '../../core.js';

export const range = n => Array.from({ length: n }, (_, i) => i);
export const plane = (n, look, kind, props) => h('div', { class: `plane ${look}`, style: `--n:${n}`, ...props },
  range(n * n).map(i => h('i', { class: kind(i) || null })));
export const demo = (label, ...parts) => h('div', { class: 'demo', role: 'img', 'aria-label': label },
  parts.map(p => (typeof p === 'string' ? h('span', { text: p }) : p)));
