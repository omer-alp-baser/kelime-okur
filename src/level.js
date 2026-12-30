// CEFR seviyesi ve kitap zorluk analizi
import { normalize, stripContraction, suffixStems } from './lemma';

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

export function levelOf(word, cefr, forms) {
  const w = stripContraction(normalize(word));
  if (has(cefr, w)) return cefr[w];
  if (has(forms, w) && has(cefr, forms[w])) return cefr[forms[w]];
  const stem = suffixStems(w).find((s) => has(cefr, s));
  return stem ? cefr[stem] : null;
}

export function analyzeBook(paragraphs, cefr, forms) {
  const counts = new Map();
  const lower = new Set();
  for (const p of paragraphs) {
    for (const raw of p.match(/[A-Za-z]+(?:['’][A-Za-z]+)*/g) || []) {
      const w = raw.toLowerCase();
      if (raw === w) lower.add(w);
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  }
  const byLevel = Object.fromEntries([...LEVELS, '?'].map((l) => [l, 0]));
  let total = 0, unique = 0;
  for (const [w, n] of counts) {
    const level = levelOf(w, cefr, forms);
    // Listede olmayan ve hep büyük harfle yazılanlar özel isim sayılır
    if (!level && !lower.has(w)) continue;
    byLevel[level || '?'] += n;
    total += n;
    unique++;
  }
  // Kelimelerin en az %95'ini kapsayan ilk seviye
  let sum = 0;
  const level = LEVELS.find((l) => { sum += byLevel[l]; return total > 0 && sum / total >= 0.95; }) || 'C2';
  const percent = Object.fromEntries(Object.entries(byLevel).map(([l, n]) => [l, total ? Math.round((n / total) * 100) : 0]));
  return { level, percent, total, unique };
}

// Her dilin seviyesi ayrı tutulur; seçilmemiş dilde eski tek ayar geçerlidir
export const userLevel = (prefs, lang) => prefs.levels?.[lang || 'en'] || prefs.level;
