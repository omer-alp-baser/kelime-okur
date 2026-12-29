// Konuşma tanımanın duyduğu kelimeleri kitabın metninde arar; bulursa eşitleme noktaları döner.
// Tanıma hataları olacağı için tek tek kelimeler değil, art arda üçlüler oylanır.
const words = (text) => [...text.matchAll(/[\p{L}\p{M}\p{N}]+/gu)]
  .map((m) => ({ w: m[0].normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), char: m.index }));
const trigram = (list, i) => `${list[i].w} ${list[i + 1].w} ${list[i + 2].w}`;

export function bookIndex(paragraphs) {
  const all = paragraphs.flatMap((text, p) => words(text).map((x) => ({ ...x, p })));
  const map = new Map();
  for (let i = 0; i + 2 < all.length; i++) {
    const key = trigram(all, i);
    map.has(key) ? map.get(key).push(i) : map.set(key, [i]);
  }
  return { words: all, map };
}

// Parça zamanları (t0, t1: saniyenin yüzde biri) kelimelere harf sayısıyla dağıtılır
export const heardWords = (segments, start) => segments.flatMap(({ text, t0, t1 }) =>
  words(text).map((x) => ({ w: x.w, time: start + (t0 + ((t1 - t0) * x.char) / (text.length || 1)) / 100 })));

export function align(index, heard) {
  const hits = [];
  for (let i = 0; i + 2 < heard.length; i++) {
    const found = index.map.get(trigram(heard, i));
    // Kitapta çok geçen kalıplar yer belirtmez
    if (found && found.length <= 4) for (const j of found) hits.push({ i, j, d: j - i });
  }
  hits.sort((a, b) => a.d - b.d);
  // Aynı yeri gösteren eşleşmeler: kayma farkı en çok 8 kelime
  const groups = hits.map((h, n) => {
    const same = [];
    for (let m = n; m < hits.length && hits[m].d - h.d <= 8; m++) same.push(hits[m]);
    return { d: h.d, same, score: new Set(same.map((x) => x.i)).size };
  }).sort((a, b) => b.score - a.score);
  const best = groups[0];
  const other = best && groups.find((g) => Math.abs(g.d - best.d) > 50);
  if (!best || best.score < 4 || (other && best.score < other.score * 1.5)) return [];
  const same = best.same.sort((a, b) => a.i - b.i);
  const anchor = ({ i, j }) => ({ time: heard[i].time, p: index.words[j].p, char: index.words[j].char });
  const first = anchor(same[0]);
  const last = anchor(same[same.length - 1]);
  return last.time - first.time > 20 ? [first, last] : [first];
}
