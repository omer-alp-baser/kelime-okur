// Alıştırmaların ortak mantığı (veriden bağımsız, testte de çalışır)
import { shuffle } from './practice';

export const latinWords = (s) => s.match(/[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu) || [];
const norm = (w) => w.toLowerCase().replace(/’/g, "'");
// Japoncada boşluk olmadığı için harf harf karşılaştırılır
export const units = (s, lang) => (lang === 'ja' ? s.match(/[\p{L}\p{N}ー]/gu) || [] : latinWords(s));

// En uzun ortak dizi: beklenen parçaların hangileri sırayla bulundu
export function compare(expected, got) {
  const a = expected.map(norm), b = got.map(norm);
  const len = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
  const hit = a.map(() => false);
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { hit[i] = true; i++; j++; } else if (len[i + 1][j] >= len[i][j + 1]) i++; else j++;
  }
  const right = hit.filter(Boolean).length;
  return { hit, right, ok: a.length > 0 && right === a.length && b.length === a.length };
}

// Alıştırmaya uygun uzunlukta, tekrarsız cümleler
export function usable(list, lang, max = 14) {
  const seen = new Set();
  return list.map((s) => (s || '').trim().replace(/^["“”«»'‘’\s—–-]+|["“”«»'‘’\s]+$/g, '')).filter((s) => {
    const n = lang === 'ja' ? units(s, lang).length / 3 : latinWords(s).length;
    if (n < 4 || n > max || seen.has(s) || /_{3}|https?:|[[\]{}|]/.test(s)) return false;
    seen.add(s);
    return true;
  });
}

// Parçalar karışık verilir; doğru sırayla aynı çıkmasın
export function scramble(parts, random) {
  for (let k = 0; k < 5; k++) {
    const mixed = shuffle(parts.map((text, id) => ({ id, text })), random);
    if (mixed.some((x, i) => x.text !== parts[i])) return mixed;
  }
  return parts.map((text, id) => ({ id, text })).reverse();
}
export const sameOrder = (chips, parts) => chips.length === parts.length && chips.every((c, i) => norm(c.text) === norm(parts[i]));

export const hardCards = (cards) => cards.filter((c) => c.lapses > 0).sort((a, b) => b.lapses - a.lapses);

// Günlük tur: eldeki soru türlerinden sırayla, toplam 10 soru
export function mix(groups, total = 10) {
  const lists = groups.map((g) => [...g]).filter((g) => g.length);
  const out = [];
  for (let i = 0; out.length < total && lists.some((g) => g.length); i++) {
    const g = lists[i % lists.length];
    if (g.length) out.push(g.shift());
  }
  return out;
}
