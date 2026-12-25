const THEME_KEY = 'reaction-time.theme';
const SKIN_KEY = 'reaction-time.skin';
const MODES = ['auto', 'light', 'dark'];

const root = document.documentElement;
const themeButton = document.getElementById('theme');
const skinButton = document.getElementById('skin');
const icon = document.querySelector('link[rel=icon]');

const icons = {
  bold: icon.getAttribute('href'),
  calm: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='%230d1211'/%3E%3Ccircle cx='16' cy='16' r='8.5' fill='none' stroke='%237be0b0' stroke-width='3' stroke-linecap='round' stroke-dasharray='40 53.4' transform='rotate(-90 16 16)'/%3E%3Ccircle cx='16' cy='16' r='3' fill='%237be0b0'/%3E%3C/svg%3E"
};
const faces = {
  bold: ['400 1em "Instrument Serif"', 'italic 400 1em "Instrument Serif"', '400 1em "JetBrains Mono"', '500 1em "JetBrains Mono"'],
  calm: ['400 1em Geist', '500 1em "Geist Mono"']
};

let mode = root.dataset.theme || 'auto';
let skin = root.dataset.skin === 'calm' ? 'calm' : 'bold';

const save = (key, value) => {
  try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch (e) {}
};
const tintBar = () => {
  const colour = getComputedStyle(document.body).backgroundColor;
  document.querySelectorAll('meta[name=theme-color]').forEach(m => { m.content = colour; });
};
const apply = () => {
  if (mode === 'auto') delete root.dataset.theme; else root.dataset.theme = mode;
  root.dataset.skin = skin;
  themeButton.dataset.mode = mode;
  themeButton.setAttribute('aria-label', 'Theme: ' + mode);
  skinButton.dataset.mode = skin;
  skinButton.setAttribute('aria-label', 'Style: ' + skin);
  icon.href = icons[skin];
  tintBar();
};
const warm = name => (document.fonts
  ? Promise.race([Promise.all(faces[name].map(f => document.fonts.load(f))), new Promise(d => setTimeout(d, 600))]).catch(() => {})
  : Promise.resolve());
const swap = () => {
  if (!document.startViewTransition || document.querySelector('.running') || matchMedia('(prefers-reduced-motion: reduce)').matches) apply();
  else document.startViewTransition(apply);
};

apply();
themeButton.addEventListener('click', () => {
  mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
  swap();
  save(THEME_KEY, mode === 'auto' ? '' : mode);
  themeButton.blur();
});
skinButton.addEventListener('click', () => {
  const next = skin === 'bold' ? 'calm' : 'bold';
  skinButton.blur();
  warm(next).then(() => {
    skin = next;
    swap();
    save(SKIN_KEY, skin);
  });
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tintBar);
setTimeout(() => warm(skin === 'bold' ? 'calm' : 'bold'), 900);
