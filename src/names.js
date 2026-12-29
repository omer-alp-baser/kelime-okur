// Kitaptaki karakter ve yer adlarını büyük harfli sözcüklerden tahmin eder (Latin alfabeli diller)
const SKIP = new Set(('i the a an and but or he she it we they you his her its their my your our this that these those there here then when where what who why how not no yes oh ah well now so if as at by for from in into of on to with is was are be been am do did does have has had will would shall should can could may might must ' +
  'mr mrs miss ms dr sir lady lord monsieur madame mademoiselle herr frau señor señora don doña god chapter part book letter monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december ' +
  'english french german spanish american british italian le la les il elle un une des du de et mais der die das und aber ein eine er sie es el los las y pero una lo').split(' '));
const TITLES = new Set(['mr', 'mrs', 'miss', 'ms', 'dr', 'sir', 'lady', 'lord', 'monsieur', 'madame', 'mademoiselle', 'herr', 'frau', 'señor', 'señora', 'don', 'doña']);
const PLACE_BEFORE = new Set(['in', 'at', 'to', 'from', 'near', 'towards', 'toward', 'à', 'vers', 'chez', 'en', 'nach', 'aus', 'bei', 'hacia', 'desde']);
const WORD = /\p{L}+(?:['’-]\p{L}+)*\.?/gu;

export function findNames(paragraphs, isWord = () => false) {
  const lower = new Map();
  const found = new Map();
  for (const text of paragraphs) {
    const words = [...text.matchAll(WORD)].map((m) => {
      const dot = m[0].endsWith('.');
      const raw = m[0].replace(/\.$/, '').replace(/['’]s$/, '');
      return { raw, key: raw.toLowerCase(), at: m.index, end: m.index + m[0].length, dot };
    });
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (w.raw[0] === w.raw[0].toLowerCase()) { lower.set(w.key, (lower.get(w.key) || 0) + 1); continue; }
      if (SKIP.has(w.key) || w.raw.length < 2 || w.raw === w.raw.toUpperCase()) continue;
      const before = text.slice(0, w.at).trimEnd();
      const prev = words[i - 1];
      // Cümle başındaki büyük harf tek başına ad sayılmaz
      const start = !before || (/[.!?:"“”«»„—]$/.test(before) && !(prev && TITLES.has(prev.key)));
      // Art arda gelen büyük harfliler tek addır: "Dorian Gray"
      let name = w.raw;
      let j = i;
      while (!(words[j].dot && !TITLES.has(words[j].key)) && words[j + 1] && /^ +$/.test(text.slice(words[j].end, words[j + 1].at))) {
        const n = words[j + 1];
        if (n.raw[0] === n.raw[0].toLowerCase() || SKIP.has(n.key) || n.raw === n.raw.toUpperCase()) break;
        name += ` ${n.raw}`;
        j++;
      }
      const e = found.get(name) || { name, count: 0, inside: 0, place: 0, person: 0 };
      e.count++;
      if (!start) e.inside++;
      if (prev && PLACE_BEFORE.has(prev.key)) e.place++;
      if (prev && TITLES.has(prev.key)) e.person++;
      found.set(name, e);
      i = j;
    }
  }
  const names = [...found.values()].filter((e) => {
    const key = e.name.toLowerCase();
    if (e.count < 2 || !e.inside) return false;
    return e.name.includes(' ') || ((lower.get(key) || 0) < e.count / 4 && !isWord(key));
  }).sort((a, b) => b.count - a.count);
  const isPlace = (e) => !e.person && e.place / e.count >= 0.3;
  return { people: names.filter((e) => !isPlace(e)).slice(0, 40), places: names.filter(isPlace).slice(0, 30) };
}
