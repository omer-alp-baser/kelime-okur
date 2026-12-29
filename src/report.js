// Aylık ve yıllık okuma karnesi
export const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const monthKey = (offset = 0, now = new Date()) => {
  const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
export function monthReport(stats, books, key) {
  const days = Object.entries(stats).filter(([d]) => d.startsWith(key)).map(([, v]) => v);
  const sum = (f) => days.reduce((n, d) => n + (d[f] || 0), 0);
  return {
    title: key.length === 4 ? `${key} yılı` : `${MONTHS[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}`,
    minutes: Math.floor(sum('seconds') / 60), words: sum('added'), reviews: sum('reviews'),
    days: days.filter((d) => d.seconds >= 60 || d.added > 0 || d.reviews > 0).length,
    books: books.filter((b) => b.status === 'done' && b.doneAt?.startsWith(key)).map((b) => b.title),
  };
}
