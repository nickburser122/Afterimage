export const pad = n => String(n).padStart(2, '0');
export const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pickOne = a => a[Math.floor(Math.random() * a.length)];
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : w.endsWith('s') ? 'es' : 's'}`;
export const isPress = e => (e.code === 'Space' || e.code === 'Enter') && !e.repeat;

export const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const midnight = (days = 0) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.getTime();
};

export function h(tag, props, ...kids) {
  const n = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid);
  return n;
}

export function confirmButton(text, confirmText, action, label) {
  let armed = false;
  const b = h('button', { class: 'link label', type: 'button', text, 'aria-label': label });
  b.addEventListener('click', () => {
    if (armed) return action();
    armed = true;
    b.textContent = confirmText;
    b.classList.add('warn');
    if (label) b.setAttribute('aria-label', `${confirmText}: ${label}`);
  });
  b.addEventListener('blur', () => {
    armed = false;
    b.textContent = text;
    b.classList.remove('warn');
    if (label) b.setAttribute('aria-label', label);
  });
  return b;
}

export function scope() {
  const timers = new Set();
  const offs = [];
  let dead = false;
  return {
    after(ms, fn) {
      const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms);
      timers.add(id);
      return id;
    },
    cancel(id) { clearTimeout(id); timers.delete(id); },
    frame(fn) { requestAnimationFrame(ts => { if (!dead) fn(ts); }); },
    wait(ms) { return new Promise(res => this.after(ms, res)); },
    on(target, type, fn, opts) {
      if (dead) return;
      target.addEventListener(type, fn, opts);
      offs.push(() => target.removeEventListener(type, fn, opts));
    },
    tidy(fn) { offs.push(fn); },
    end() {
      dead = true;
      timers.forEach(clearTimeout);
      timers.clear();
      offs.splice(0).forEach(f => f());
    }
  };
}
