export const fmt = (t, v) => (v == null ? '—' : t.unit === 'ms' ? String(Math.round(v)) : Number.isInteger(v) ? String(v) : v.toFixed(1));
export const unitOf = (t, v) => (t.unit === 'ms' || v !== 1 ? t.unit : t.unit.slice(0, -1));
