// Dokunulan kelimenin parçası olduğu phrasal verb / deyimleri bulur
import { normalize, suffixStems } from './lemma';

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const PARTICLES = new Set(['up', 'off', 'out', 'on', 'in', 'away', 'back', 'down', 'over']);
const PRONOUNS = new Set(['it', 'them', 'me', 'him', 'her', 'us', 'you', 'this', 'that', 'myself', 'himself', 'herself']);

const bases = (w, forms) => [w, ...(has(forms, w) ? [forms[w]] : []), ...suffixStems(w)];

export function tokenize(sentence) {
  const out = [];
  const re = /[A-Za-zÀ-ÿ]+(?:['’-][A-Za-zÀ-ÿ]+)*/g;
  let m, prevEnd = 0, clause = 0;
  while ((m = re.exec(sentence))) {
    if (/[,.;:!?"“”()—–]/.test(sentence.slice(prevEnd, m.index))) clause++;
    prevEnd = m.index + m[0].length;
    out.push({ w: normalize(m[0]), at: m.index, clause, last: /^\s*([,.;:!?"”)—–]|$)/.test(sentence.slice(prevEnd)) });
  }
  return out;
}

const entry = (dict, key) => (has(dict, key) ? { word: key, tr: dict[key][0], en: dict[key][1], common: dict[key][2] === 1 } : null);

// Verilen kelime dizisini (ilk kelime çekimli olabilir) kalıp sözlüğünde arar
export function matchPhrase(words, dict, forms) {
  for (const first of bases(words[0], forms)) {
    const found = entry(dict, [first, ...words.slice(1)].join(' '));
    if (found) return found;
  }
  return null;
}

export function findPhrases(sentence, offset, dict, forms) {
  const t = tokenize(sentence);
  const i = t.findIndex((x, n) => offset >= x.at && (n === t.length - 1 || offset < t[n + 1].at));
  if (i < 0) return [];
  const found = [];
  const add = (p) => { if (p && found.length < 2 && !found.some((f) => f.word === p.word)) found.push(p); };
  // Bitişik kalıplar, uzundan kısaya
  for (let n = 4; n >= 2; n--) {
    for (let s = Math.max(0, i - n + 1); s <= i && s + n <= t.length; s++) {
      if (t[s].clause !== t[s + n - 1].clause) continue;
      add(matchPhrase(t.slice(s, s + n).map((x) => x.w), dict, forms));
    }
  }
  // Ayrılabilen fiiller: "took it off", "turn the light on."
  for (let v = Math.max(0, i - 4); v <= i; v++) {
    for (let p = v + 2; p <= v + 4 && p < t.length; p++) {
      if ((i !== v && i !== p) || !PARTICLES.has(t[p].w) || t[v].clause !== t[p].clause) continue;
      const gap = t.slice(v + 1, p);
      if (!((gap.length === 1 && PRONOUNS.has(gap[0].w)) || t[p].last)) continue;
      const m = matchPhrase([t[v].w, t[p].w], dict, forms);
      if (m?.common) add(m);
    }
  }
  return found;
}
