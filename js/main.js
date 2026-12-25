import { h } from './core.js';
import { GROUPS, TESTS } from './registry.js';
import { homeView } from './views/home.js';
import { halt, testView } from './views/test.js';
import './theme.js';

const NAME = 'Afterimage';
const view = document.getElementById('view');
const nav = document.getElementById('nav');
const path = () => location.hash.replace(/^#\/?/, '');

function route(keepScroll) {
  halt();
  const id = path();
  const test = TESTS.find(t => t.id === id);
  const group = GROUPS.find(g => g.id === (test ? test.group : id));
  nav.querySelectorAll('a').forEach(a => {
    if (group && a.hash === `#/${group.id}`) a.setAttribute('aria-current', test ? 'true' : 'page');
    else a.removeAttribute('aria-current');
  });
  const title = test || group;
  document.title = title ? `${title.name} · ${NAME}` : NAME;
  view.replaceChildren(test ? testView(test, () => route()) : homeView(group, () => route(true)));
  if (keepScroll !== true) window.scrollTo(0, 0);
}

nav.append(...GROUPS.map(g => h('a', { href: `#/${g.id}`, text: g.name })));

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (document.body.classList.contains('running')) route();
  else if (path()) location.hash = '#/';
});
window.addEventListener('hashchange', () => route());
route();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
