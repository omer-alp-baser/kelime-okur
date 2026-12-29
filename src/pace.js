// Kitabın tahmini bitirme süresi. Dil öğrenen biri için dakikada 150 kelime (Japoncada 350 harf) varsayılır.
export function minutesLeft(paragraphs, position, japanese) {
  const from = Math.floor(position);
  let chars = 0;
  for (let i = from; i < paragraphs.length; i++) chars += paragraphs[i].length;
  chars = Math.max(0, chars - Math.round((position - from) * 10000));
  return Math.ceil(chars / (japanese ? 350 : 150 * 5.5));
}
export const duration = (m) => (m < 60 ? `${m} dk` : `${Math.floor(m / 60)} sa ${m % 60} dk`);
// Son 7 günün ortalamasıyla (yoksa günlük hedefle) kaç gün sürer
export function daysLeft(minutes, week, goal) {
  const read = week.reduce((n, d) => n + d.seconds, 0) / 60 / 7;
  return Math.ceil(minutes / Math.max(1, read >= 3 ? read : goal));
}
