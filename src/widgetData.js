// Widget'a gönderilecek veri
import { day } from './srs';
import { streak } from './stats';

export function widgetData(saved, stats, now) {
  const today = day(0, now);
  const d = stats[today];
  const active = d && (d.seconds >= 60 || d.added > 0 || d.reviews > 0);
  return {
    streak: streak(stats, now),
    date: active ? today : day(-1, now),
    words: saved.slice(0, 60).map((s) => ({ word: s.word, meaning: s.meaning || '' })),
  };
}
