// Aralıklı tekrar: temel aralar 1, 3, 7, 14, 30 gün; kişiye ve kelimeye göre uzar ya da kısalır
export const INTERVALS = [1, 3, 7, 14, 30];

export function day(offset = 0, now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  const two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

export const newCard = (entry, now) => ({ ...entry, box: 0, due: day(INTERVALS[0], now) });

// Eski sürümde kaydedilen kelimelerin tarihi yoktur; hemen sorulur
export const isDue = (c, today = day()) => !c.due || c.due <= today;

// Son 30 tekrarın sonucu ('1' bildim, '0' bilemedim): çok bilene aralar uzar, zorlanana kısalır
export function pace(history = '') {
  if (history.length < 15) return 1;
  const rate = history.split('1').length / history.length - 1 / history.length;
  return rate >= 0.9 ? 1.3 : rate < 0.7 ? 0.7 : 1;
}

// null dönerse kelime öğrenilmiş demektir
export function review(card, knew, now, factor = 1) {
  // lapses: kaç kez yanıldığın ("Zor kelimelerim")
  if (!knew) return { ...card, box: 0, due: day(INTERVALS[0], now), lapses: (card.lapses || 0) + 1 };
  const box = (card.box || 0) + 1;
  return box >= INTERVALS.length ? null : { ...card, box, due: day(Math.max(1, Math.round(INTERVALS[box] * factor * Math.max(0.6, 1 - 0.15 * (card.lapses || 0)))), now) };
}

// "3 gün önce": kartın ilk kaydedildiği günden bu yana
export function since(added, today = day()) {
  if (!added) return '';
  const n = Math.round((Date.parse(today) - Date.parse(added)) / 86400000);
  return n <= 0 ? 'bugün' : n === 1 ? 'dün' : `${n} gün önce`;
}
