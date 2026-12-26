// Widget'a gönderilecek veri
import { day } from './srs';
import { streak } from './stats';

const LANG = { en: 'İng.', fr: 'Fr.', de: 'Alm.', es: 'İsp.', ja: 'Jap.' };

export function widgetData(saved, stats, goal = 10, now) {
  const today = day(0, now);
  const d = stats[today];
  const active = d && (d.seconds >= 60 || d.added > 0 || d.reviews > 0);
  return {
    streak: streak(stats, now),
    date: active ? today : day(-1, now),
    today,
    minutes: Math.floor((d?.seconds || 0) / 60),
    goal,
    words: saved.slice(0, 60).map((s) => ({
      word: s.word, meaning: s.meaning || '', sentence: (s.sentence || '').slice(0, 160),
      lang: s.lang || 'en', badge: LANG[s.lang || 'en'] || '', say: s.reading || s.word,
    })),
  };
}
