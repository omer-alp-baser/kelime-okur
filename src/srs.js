// Aralıklı tekrar: 1, 3, 7, 14, 30 gün
export const INTERVALS = [1, 3, 7, 14, 30];

export function day(offset = 0, now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  const two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

export const newCard = (entry, now) => ({ ...entry, box: 0, due: day(INTERVALS[0], now) });

// Eski sürümde kaydedilen kelimelerin tarihi yoktur; hemen sorulur
export const isDue = (c, today = day()) => !c.due || c.due <= today;

// null dönerse kelime öğrenilmiş demektir
export function review(card, knew, now) {
  // lapses: kaç kez yanıldığın ("Zor kelimelerim")
  if (!knew) return { ...card, box: 0, due: day(INTERVALS[0], now), lapses: (card.lapses || 0) + 1 };
  const box = (card.box || 0) + 1;
  return box >= INTERVALS.length ? null : { ...card, box, due: day(INTERVALS[box], now) };
}
