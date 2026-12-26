// userLevel: 'A1'…'C1' (Japonca'da sırasıyla N5…N1)
const ORDER = ['A1', 'A2', 'B1', 'B2', 'C1'];
export function difficultyLabel(d, userLevel) {
  if (!d?.share) return '';
  const unknown = d.share.slice(ORDER.indexOf(userLevel) + 1).reduce((a, b) => a + b, 0);
  return `${d.level} · bilmediğin kelime ~%${Math.round(unknown)}`;
}
