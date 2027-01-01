// Almanca, Fransızca, İspanyolca, İtalyanca, Portekizce: kelime ayırma, kök bulma, kalıplar, seviye. Veriden bağımsız, testte de çalışır.
export const SHARDS = 24;
export const shard = (w) => {
  let h = 0;
  for (let i = 0; i < w.length; i++) h = (h * 31 + w.charCodeAt(i)) % SHARDS;
  return h;
};

const LETTER = 'A-Za-zÀ-ÖØ-öø-ÿŒœẞ';
const WORD = new RegExp(`([${LETTER}]+(?:['’-][${LETTER}]+)*)`);
// Fransızcada l'homme, j'ai, qu'il: kesme işaretinden önceki kısım ayrı kelimedir
const ELISION = /^((?:l|d|j|m|t|s|c|n|qu|jusqu|lorsqu|puisqu|quoiqu)['’])(.+)$/i;

// İtalyancada l'uomo, dell'anno, nell'aria, un'amica
const ELISION_IT = /^((?:l|d|c|m|t|s|v|n|un|all|dall|dell|nell|sull|coll|quest|quell|bell|sant|tutt|dov|com)['’])(.+)$/i;
const ELIDED = { fr: ELISION, it: ELISION_IT };

export const clean = (word) => word.toLowerCase().replace(/’/g, "'").replace(new RegExp(`^[^${LETTER}]+|[^${LETTER}]+$`, 'g'), '');

export function splitWords(text, lang) {
  const out = [];
  let at = 0;
  const push = (part, word) => { out.push({ text: part, at, word }); at += part.length; };
  text.split(WORD).forEach((part, i) => {
    const elided = i % 2 === 1 && ELIDED[lang] && part.match(ELIDED[lang]);
    if (elided) { push(elided[1], false); push(elided[2], true); }
    else push(part, i % 2 === 1);
  });
  return out;
}

export const tokens = (text, lang) => splitWords(text, lang).filter((x) => x.word);

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// part('h' | 'f', n) -> o parçanın nesnesi
export function makeEu(part, lang) {
  const read = (kind, w) => {
    const data = part(kind, shard(w));
    return has(data, w) ? data[w] : undefined;
  };
  const head = (w) => read('h', w);
  const bases = (w) => [].concat(read('f', w) || []);

  const entry = (w) => {
    const e = head(w);
    if (!e) return null;
    const [meanings, english, rank, gender, common] = e;
    return {
      word: w, rank, gender, common: common === 1,
      meanings: meanings.map(([pos, tr, def]) => ({ pos, tr, def })),
      english: english.map(([pos, def]) => ({ pos, def })),
      tr: meanings.slice(0, 3).map(([, tr]) => tr).filter((x, i, all) => all.indexOf(x) === i).join('; '),
    };
  };

  // Kelimenin kendisi ve kök biçimleri; Türkçesi olanlar öne
  function lookup(raw) {
    const w = clean(raw);
    const found = [];
    const add = (x) => {
      const e = found.length < 3 && !found.some((f) => f.word === x) && entry(x);
      if (e) found.push(e);
    };
    add(w);
    bases(w).forEach(add);
    // Kelime yalnızca bir çekim olarak da geçiyorsa (allons, fuimos) kök öne gelsin
    const root = bases(w)[0];
    // Kelime kökünden daha sık kullanılıyorsa (casa / casar, libro / librar) kendisi önde kalır
    const own = head(w)?.[2];
    if (root && !(own && own < (head(root)?.[2] || Infinity))) found.sort((a, b) => (b.word === root) - (a.word === root));
    if (!found.length && w.includes('-')) w.split('-').forEach(add);
    if (!found.length && lang === 'de') compound(w).forEach(add);
    return found.sort((a, b) => (b.tr !== '') - (a.tr !== ''));
  }

  // Almanca bileşik kelime: Haustür -> Haus + Tür
  function compound(w) {
    for (let cut = w.length - 3; cut >= 3; cut--) {
      const tail = w.slice(cut);
      if (!head(tail)) continue;
      const first = w.slice(0, cut);
      const stem = [first, first.replace(/(es|en|er|s|n|e)$/, '')].find((x) => x.length >= 3 && head(x));
      if (stem) return [stem, tail];
    }
    return [];
  }

  const rankOf = (raw) => {
    const w = clean(raw);
    const ranks = [...bases(w), w].map((x) => head(x)?.[2]).filter(Boolean);
    return ranks.length ? Math.min(...ranks) : 0;
  };

  const phrase = (words) => {
    for (const first of [words[0], ...bases(words[0])]) {
      const e = entry([first, ...words.slice(1)].join(' '));
      if (e && e.tr) return e;
    }
    return null;
  };

  // Dokunulan kelimeyi içeren kalıplar. offset: kelimenin cümle içindeki konumu
  function phrases(sentence, offset) {
    const t = tokens(sentence, lang);
    const i = t.findIndex((x, n) => offset >= x.at && (n === t.length - 1 || offset < t[n + 1].at));
    if (i < 0) return [];
    const words = t.map((x) => clean(x.text));
    const clauseEnd = (n) => /^\s*([,.;:!?"«»”)—–]|$)/.test(sentence.slice(t[n].at + t[n].text.length));
    const sameClause = (a, b) => { for (let n = a; n < b; n++) if (clauseEnd(n)) return false; return true; };
    const found = [];
    const add = (p) => { if (p && found.length < 2 && !found.some((f) => f.word === p.word)) found.push(p); };
    for (let n = 4; n >= 2; n--) {
      for (let s = Math.max(0, i - n + 1); s <= i && s + n <= t.length; s++) {
        if (sameClause(s, s + n - 1)) add(phrase(words.slice(s, s + n)));
      }
    }
    // Almancada ayrılabilen fiil: "ich stehe um sieben auf" -> aufstehen
    if (lang === 'de') {
      for (let p = i; p < t.length; p++) {
        if (!clauseEnd(p) || !PARTICLES.has(words[p])) continue;
        for (let v = 0; v < p; v++) {
          if ((i !== v && i !== p) || !sameClause(v, p)) continue;
          for (const base of bases(words[v])) {
            const joined = base.startsWith(words[p]) ? base : words[p] + base;
            const e = entry(joined);
            if (e && e.meanings.some((m) => m.pos.includes('fiil'))) { add(e); break; }
          }
        }
        break;
      }
    }
    return found;
  }

  // Kelimenin kendisi ya da bir kökü listede mi
  const among = (set, w) => set.has(w) || bases(w).some((x) => set.has(x));

  return { lookup, rankOf, phrases, entry, among };
}

const PARTICLES = new Set(['ab', 'an', 'auf', 'aus', 'bei', 'ein', 'fort', 'her', 'hin', 'los', 'mit', 'nach', 'vor', 'weg', 'zu', 'zurück', 'zusammen', 'um']);

// Seviyeler resmî bir listeden değil, kelimenin günlük dildeki sıklığından tahmin edilir
const BANDS = [['A1', 600], ['A2', 1500], ['B1', 3000], ['B2', 6000], ['C1', 12000]];
export const levelOfRank = (rank) => (rank ? (BANDS.find(([, max]) => rank <= max)?.[0] || 'C2') : null);

// isKnown: bildiğin kelimeler; yalnızca sana göre dağılımda (mine) en kolay basamağa sayılır
export function analyzeEu(paragraphs, rankOf, lang, isKnown = () => false) {
  const counts = new Map();
  const lower = new Set();
  for (const p of paragraphs) {
    for (const { text } of tokens(p, lang)) {
      const w = clean(text);
      if (!w) continue;
      if (text === text.toLowerCase()) lower.add(w);
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  }
  const byLevel = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0, '?': 0 };
  const own = { ...byLevel };
  let total = 0, unique = 0;
  for (const [w, n] of counts) {
    const level = levelOfRank(rankOf(w));
    // Listede olmayan ve hep büyük harfle yazılanlar özel isim sayılır
    if (!level && !lower.has(w)) continue;
    byLevel[level || '?'] += n;
    own[isKnown(w) ? 'A1' : level || '?'] += n;
    total += n;
    unique++;
  }
  let sum = 0;
  const level = Object.keys(byLevel).slice(0, 6).find((l) => { sum += byLevel[l]; return total > 0 && sum / total >= 0.95; }) || 'C2';
  const percent = Object.fromEntries(Object.entries(byLevel).map(([l, n]) => [l, total ? Math.round((n / total) * 100) : 0]));
  const mine = Object.fromEntries(Object.entries(own).map(([l, n]) => [l, total ? (n / total) * 100 : 0]));
  return { level, percent, mine, total, unique };
}

// Sık işlev kelimelerine bakarak kitabın dilini tahmin eder
const STOP = {
  en: 'the and of to was he she that with his her you for had not but is it they were this have from said',
  de: 'der die das und ist nicht ein eine er sie ich zu den mit sich auf dem war auch es von aber wie noch',
  fr: 'le la les et est un une il elle je que qui des du pas dans ne ce pour sur avec au mais était',
  es: 'el la los las y que de en un una no se por con su para es lo como más pero era del',
  it: 'il di che è e la non per una sono gli della nel con anche ma più lo suo questo era',
  pt: 'o que de e do da não uma um em os com para se na por mais as dos ao foi ele ela seu',
};
export function detectLanguage(paragraphs) {
  const sets = Object.entries(STOP).map(([l, s]) => [l, new Set(s.split(' '))]);
  const score = Object.fromEntries(sets.map(([l]) => [l, 0]));
  // Baştaki başlık ve önsözler yanıltmasın diye kitabın farklı yerlerinden örnek alınır
  const step = Math.max(1, Math.floor(paragraphs.length / 300));
  for (let i = 0; i < paragraphs.length; i += step) {
    for (const w of paragraphs[i].toLowerCase().split(/[^a-zà-ÿœß]+/)) for (const [l, set] of sets) if (set.has(w)) score[l]++;
  }
  const [best] = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  return score[best] > score.en ? best : 'en';
}
