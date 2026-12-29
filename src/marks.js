// Altı çizili yerlerin metindeki konumu

// Bir çizginin sayfadaki parçada kapladığı aralık [ilk, son); parçada yoksa null.
// Serbest çizimlerde "at" paragraftaki başlangıçtır; cümle çizimlerinde metin aranır.
export function markRange(mark, { text, from = 0 }) {
  if (mark.at != null) {
    const a = mark.at - from;
    const b = a + mark.sentence.length;
    const start = Math.max(0, a);
    const end = Math.min(text.length, b);
    if (start < end && text.slice(start, end) === mark.sentence.slice(start - a, end - a)) return [start, end];
  }
  const a = text.indexOf(mark.sentence);
  return a < 0 ? null : [a, a + mark.sentence.length];
}

const LETTER = /[\p{L}\p{M}\p{N}'’]/u;
// Konumu kapsayan kelimenin sınırları; boşluktaysa önceki kelimeye uzanır
export function wordBounds(text, at) {
  let i = Math.max(0, Math.min(text.length - 1, at));
  while (i > 0 && !LETTER.test(text[i])) i--;
  let a = i;
  let b = i + 1;
  while (a > 0 && LETTER.test(text[a - 1])) a--;
  while (b < text.length && LETTER.test(text[b])) b++;
  return [a, b];
}
