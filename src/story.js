// İlerleme hikâyesi: kayıtlardan okunur cümleler üretir
import { history, isActive, totals } from './stats';
import { day } from './srs';
import { MONTHS } from './report';

const sum = (stats, from, to) => {
  let seconds = 0, days = 0;
  for (const [k, d] of Object.entries(stats)) if (k >= from && k <= to) { seconds += d.seconds; if (isActive(d)) days++; }
  return { minutes: Math.floor(seconds / 60), days };
};
const date = (key) => `${Number(key.slice(8))} ${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
const time = (minutes) => (minutes < 120 ? `${minutes} dakika` : `${Math.round(minutes / 60)} saat`);

export function story(stats, books, learned, recall = '', now = new Date()) {
  const first = Object.keys(stats).filter((k) => isActive(stats[k])).sort()[0];
  if (!first) return [];
  const all = totals(stats);
  const run = history(stats, now);
  const active = Object.values(stats).filter(isActive).length;
  const out = [
    ['flag', `Yolculuğun ${date(first)} günü başladı.`],
    ['clock', `${active} gün çalıştın, toplam ${time(Math.floor(all.seconds / 60))} okudun.`],
  ];
  if (learned) out.push(['book-open', `Defterinde ve bildiklerin arasında ${learned} kelime var.`]);
  const done = books.filter((b) => b.status === 'done').length;
  if (done) out.push(['check-circle', `${done} kitabı bitirdin.`]);
  if (all.reviews) out.push(['repeat', `${all.reviews} tekrar yaptın${recall.length >= 15 ? `; son kartların %${Math.round((recall.split('1').length - 1) / recall.length * 100)}'ini hatırladın` : ''}.`]);
  if (run.best > 1) out.push(['zap', `En uzun serin ${run.best} gün.`]);
  // Son 30 gün, ondan önceki 30 günle karşılaştırılır (o dönemde kayıt varsa)
  const recent = sum(stats, day(-29, now), day(0, now));
  const before = sum(stats, day(-59, now), day(-30, now));
  if (before.days) {
    const more = recent.minutes - before.minutes;
    out.push(['trending-up', more > 0 ? `Son 30 günde, önceki 30 güne göre ${time(more)} daha fazla okudun.` : `Son 30 günde ${time(recent.minutes)} okudun; önceki 30 günde ${time(before.minutes)} idi.`]);
  }
  return out;
}
