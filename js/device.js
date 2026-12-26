export const EFFECTS = {
  screen: ['Screen delay', 'Adds to every time'],
  input: ['Input delay', 'Adds to every time'],
  refresh: ['Screen refresh', 'Looks last whole screen frames'],
  steady: ['Constant delay', 'Cancels out'],
  jitter: ['Uneven input delay', 'Moves single results'],
  drops: ['Dropped frames', 'That attempt runs again'],
  pointer: ['Mouse or touch', 'Gives different times'],
  poll: ['Keyboard scan rate', 'Can split keys pressed together'],
  travel: ['Key travel', 'Changes how fast you can press'],
  size: ['Window size', 'Changes the distances'],
  typing: ['Keyboard', 'Changes typing speed']
};

export function display() {
  return new Promise(res => {
    const gaps = [];
    let last = 0;
    const step = ts => {
      if (last) gaps.push(ts - last);
      last = ts;
      if (gaps.length < 45) return requestAnimationFrame(step);
      const frame = gaps.sort((a, b) => a - b)[22] || 1000 / 60;
      res({ frame, hz: Math.round(1000 / frame) });
    };
    requestAnimationFrame(step);
  });
}

export function clockStep() {
  let last = performance.now();
  const until = last + 60;
  let least = Infinity;
  for (let k = 0; k < 40 && last < until;) {
    const now = performance.now();
    if (now <= last) continue;
    least = Math.min(least, now - last);
    last = now;
    k++;
  }
  return least;
}
