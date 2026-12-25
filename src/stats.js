// Günlük çalışma kaydı ve seri
import { day } from './srs';

export const EMPTY_DAY = { seconds: 0, added: 0, reviews: 0 };
export function addActivity(stats, change, now) {
  const key = day(0, now);
  const d = { ...EMPTY_DAY, ...stats[key] };
  for (const k in change) d[k] += change[k];
  return { ...stats, [key]: d };
}
const active = (d) => !!d && (d.seconds >= 60 || d.added > 0 || d.reviews > 0);
// Bugün henüz çalışılmadıysa seri dünden sayılır
export function streak(stats, now) {
  let i = active(stats[day(0, now)]) ? 0 : -1;
  let n = 0;
  while (active(stats[day(i, now)])) { n++; i--; }
  return n;
}
export const week = (stats, now) => Array.from({ length: 7 }, (_, i) => ({ date: day(i - 6, now), ...EMPTY_DAY, ...stats[day(i - 6, now)] }));
export const totals = (stats) => Object.values(stats).reduce((a, d) => ({ seconds: a.seconds + d.seconds, added: a.added + d.added, reviews: a.reviews + d.reviews }), EMPTY_DAY);
export function mergeStats(a, b = {}) {
  const out = { ...a };
  for (const [k, d] of Object.entries(b)) out[k] = Object.fromEntries(Object.keys(EMPTY_DAY).map((f) => [f, Math.max(out[k]?.[f] || 0, d[f] || 0)]));
  return out;
}
