// Kitabın zorluğu: seviyesi ve seviyene göre bilmediğin kelimelerin yaklaşık payı
import { analyze, baseOf, levelFor } from './dict';
import { analyzeBookEu } from './eu';
import { analyzeJa } from './ja';
import { LEVELS } from './level';
import { EU } from './lang';

// Büyük kitaplarda eşit aralıklı örnek yeter
function sample(paragraphs, limit = 120000) {
  const length = paragraphs.reduce((n, p) => n + p.length, 0);
  const step = Math.max(1, Math.ceil(length / limit));
  return step === 1 ? paragraphs : paragraphs.filter((_, i) => i % step === 0);
}

// share: A1…C2 ve listede olmayanlar ('?') için kelime yüzdeleri
export function difficulty(paragraphs, lang, known = []) {
  const text = sample(paragraphs);
  const skip = new Set(known.filter((k) => (k.lang || 'en') === lang).flatMap((k) => [k.word, k.form]).filter(Boolean).map((w) => w.toLowerCase()));
  if (lang === 'ja') {
    const { level, mine } = analyzeJa(text, skip);
    return { level, share: [...['N5', 'N4', 'N3', 'N2', 'N1'].map((l) => mine[l] || 0), 0, mine['?'] || 0] };
  }
  if (EU.includes(lang)) {
    const { level, mine } = analyzeBookEu(lang, text, skip);
    return { level, share: [...LEVELS, '?'].map((l) => mine[l] || 0) };
  }
  const { level } = analyze(text);
  const lower = new Set();
  const counts = new Map();
  for (const p of text) {
    for (const raw of p.match(/[A-Za-z]+(?:['’][A-Za-z]+)*/g) || []) {
      const w = raw.toLowerCase();
      if (raw === w) lower.add(w);
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  }
  const share = [0, 0, 0, 0, 0, 0, 0];
  let total = 0;
  for (const [w, n] of counts) {
    const found = skip.has(w) || skip.has(baseOf(w)) ? 'A1' : levelFor(w);
    if (!found && !lower.has(w)) continue; // özel isim
    share[found ? LEVELS.indexOf(found) : 6] += n;
    total += n;
  }
  return { level, share: share.map((n) => (total ? (n / total) * 100 : 0)) };
}
