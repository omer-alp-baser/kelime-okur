// Rozetler: eldeki kayıtlardan hesaplanır, ayrıca saklanmaz
import { history, totals } from './stats';

export function badges(stats, books, learned, now) {
  const all = totals(stats);
  const done = books.filter((b) => b.status === 'done').length;
  const best = history(stats, now).best;
  const hours = all.seconds / 3600;
  const make = (id, icon, name, value, goal, unit) => ({ id, icon, name, earned: value >= goal, progress: `${Math.min(Math.floor(value), goal)} / ${goal} ${unit}` });
  return [
    make('book1', 'book', 'İlk kitap', done, 1, 'kitap'),
    make('book5', 'book-open', 'Kitap kurdu', done, 5, 'kitap'),
    make('word10', 'star', 'İlk 10 kelime', learned, 10, 'kelime'),
    make('word100', 'award', '100 kelime', learned, 100, 'kelime'),
    make('word500', 'globe', '500 kelime', learned, 500, 'kelime'),
    make('streak3', 'zap', '3 gün üst üste', best, 3, 'gün'),
    make('streak7', 'sun', 'Tam bir hafta', best, 7, 'gün'),
    make('streak30', 'calendar', '30 gün seri', best, 30, 'gün'),
    make('hour1', 'clock', 'İlk saat', hours, 1, 'saat'),
    make('hour10', 'coffee', '10 saat okuma', hours, 10, 'saat'),
    make('review100', 'rotate-ccw', '100 tekrar', all.reviews, 100, 'tekrar'),
    make('review500', 'repeat', '500 tekrar', all.reviews, 500, 'tekrar'),
  ];
}
