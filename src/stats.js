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
// Seri geçmişi. Her 7 çalışma günü bir "seri dondurma" hakkı kazandırır (en çok 2);
// kaçırılan gün bu haktan düşer ve seri bozulmaz. Bugün henüz çalışılmadıysa sayılmaz.
export function history(stats, now) {
  const today = day(0, now);
  const first = Object.keys(stats).filter((k) => active(stats[k])).sort()[0];
  const out = { streak: 0, freezes: 0, best: 0, frozen: [] };
  if (!first) return out;
  let earned = 0;
  const [y, m, d] = first.split('-').map(Number);
  for (let i = 0; ; i++) {
    const key = day(i, new Date(y, m - 1, d));
    if (key > today) break;
    if (active(stats[key])) {
      out.streak++;
      if (++earned % 7 === 0) out.freezes = Math.min(2, out.freezes + 1);
      out.best = Math.max(out.best, out.streak);
    } else if (key < today) {
      if (out.streak && out.freezes) { out.freezes--; out.frozen.push(key); }
      else { out.streak = 0; out.freezes = 0; earned = 0; }
    }
  }
  return out;
}
export const streak = (stats, now) => history(stats, now).streak;
// Takvim: ayın günleri, haftanın pazartesiyle başladığı boşluklarla
export function monthDays(offset = 0, now = new Date()) {
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return [...Array((first.getDay() + 6) % 7).fill(null), ...Array.from({ length: count }, (_, i) => day(i, first))];
}
export const isActive = active;
export const week = (stats, now) => Array.from({ length: 7 }, (_, i) => ({ date: day(i - 6, now), ...EMPTY_DAY, ...stats[day(i - 6, now)] }));
export const totals = (stats) => Object.values(stats).reduce((a, d) => ({ seconds: a.seconds + d.seconds, added: a.added + d.added, reviews: a.reviews + d.reviews }), EMPTY_DAY);
export function mergeStats(a, b = {}) {
  const out = { ...a };
  for (const [k, d] of Object.entries(b)) out[k] = Object.fromEntries(Object.keys(EMPTY_DAY).map((f) => [f, Math.max(out[k]?.[f] || 0, d[f] || 0)]));
  return out;
}
