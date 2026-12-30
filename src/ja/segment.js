// Boşluksuz Japonca metni sözlüğe bakarak kelimelere ayırır (en düşük maliyetli bölme)
import { deinflect } from './deinflect';

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const isJapaneseChar = (c) => /[぀-ヿ㐀-鿿々〆ｦ-ﾝ]/.test(c);
const isKatakana = (s) => /^[ァ-ヿ]+$/.test(s);
const isHiragana = (s) => /^[ぁ-ゟ]+$/.test(s);
const hasKanji = (s) => /[㐀-鿿々]/.test(s);
export const PARTICLES = new Set('は が を に で と も の へ や か ね よ な わ ぞ さ から まで より ので のに けど けれど だけ しか など って という ばかり ほど くらい ながら には では とは への でも です だ だった でした だろう でしょう じゃ ます ました ん'.split(' '));
// Yardımcı biçimlerin kendisi de kelime sayılır
const FUNCTION = new Set(['です', 'だ', 'だった', 'でした', 'だろう', 'でしょう', 'ます', 'ました', 'ません', 'ない', 'なかった', 'ん', 'た', 'て']);

// find(w) -> {h: başlık girdisi?, a: [başlıklar]?}
export function makeSegmenter(head, alias) {
  const headsOf = (w) => {
    const list = [];
    if (head(w)) list.push(w);
    for (const k of alias(w) || []) if (k !== w) list.push(k);
    return list;
  };
  const accepts = (base, type) => headsOf(base).some((k) => head(k)[1].some((p) => p.startsWith(type)));

  // Bir parçanın hangi sözlük kelimelerine karşılık geldiği
  function forms(surface) {
    const exact = headsOf(surface);
    const inflected = isHiragana(surface[surface.length - 1]) ? deinflect(surface, accepts).flatMap(headsOf) : [];
    return { exact, inflected: [...new Set(inflected)].filter((k) => !exact.includes(k)) };
  }

  function cost(surface) {
    if (PARTICLES.has(surface) || FUNCTION.has(surface)) return { cost: 7 + (surface.length === 1 ? 1 : 0), base: head(surface) ? surface : (alias(surface) || [surface])[0], particle: true };
    const { exact, inflected } = forms(surface);
    let best = null;
    for (const [list, extra] of [[exact, 0], [inflected, 1.5]]) {
      for (const k of list) {
        const e = head(k);
        let c = 10 + Math.min(e[3], 50000) / 10000 + extra;
        // İçinde ek bulunan hazır ifadeler yerine kelimeler tek tek gösterilsin
        if (e[1].includes('exp') && /[をがはに]/.test(surface.slice(1, -1))) c += 9;
        // Normalde kanjiyle yazılan kelimenin yalnız okunuşuyla eşleşmesi daha az olası
        if (k !== surface && extra === 0 && !hasKanji(surface) && e[5] < 2) c += 3;
        if (surface.length === 1 && isHiragana(surface)) c += 12;
        if (!best || c < best.cost) best = { cost: c, base: k };
      }
    }
    return best;
  }

  return function segment(text) {
    const n = text.length;
    const best = new Array(n + 1).fill(Infinity);
    const step = new Array(n + 1);
    best[0] = 0;
    const cache = new Map();
    const relax = (i, j, c, token) => { if (best[i] + c < best[j]) { best[j] = best[i] + c; step[j] = { from: i, ...token }; } };
    for (let i = 0; i < n; i++) {
      if (best[i] === Infinity) continue;
      if (!isJapaneseChar(text[i])) { relax(i, i + 1, 0, { word: false }); continue; }
      relax(i, i + 1, 30, { word: true, base: text[i], unknown: true });
      for (let j = i + 1; j <= Math.min(n, i + 12) && isJapaneseChar(text[j - 1]); j++) {
        const s = text.slice(i, j);
        let found = cache.get(s);
        if (found === undefined) { found = cost(s); cache.set(s, found); }
        if (found) relax(i, j, found.cost, { word: true, base: found.base, particle: found.particle });
        // Sözlükte olmayan katakana dizisi (yabancı ad vb.) tek kelimedir
        else if (j - i > 1 && isKatakana(s)) relax(i, j, 22, { word: true, base: s, unknown: true });
      }
    }
    const tokens = [];
    for (let j = n; j > 0; j = step[j].from) {
      const { from, ...t } = step[j];
      tokens.push({ ...t, at: from, text: text.slice(from, j) });
    }
    tokens.reverse();
    // Kelime olmayan komşu karakterleri birleştir
    return tokens.reduce((out, t) => {
      const last = out[out.length - 1];
      if (!t.word && last && !last.word) last.text += t.text;
      else out.push(t);
      return out;
    }, []);
  };
}

export const isJapanese = (paragraphs) => {
  const sample = paragraphs.slice(0, 80).join('').slice(0, 5000);
  const kana = (sample.match(/[぀-ヿ]/g) || []).length;
  return sample.length > 0 && kana / sample.length > 0.1;
};

export const JLPT = ['N5', 'N4', 'N3', 'N2', 'N1'];

// Kitabın baş kısmındaki içerik kelimelerine göre tahmini JLPT seviyesi
export function analyzeJapanese(paragraphs, segment, head, limit = 20000, known = new Set()) {
  const byLevel = Object.fromEntries([...JLPT, '?'].map((l) => [l, 0]));
  const own = { ...byLevel };
  let total = 0, read = 0;
  const unique = new Set();
  for (const p of paragraphs) {
    if (read >= limit) break;
    read += p.length;
    for (const t of segment(p)) {
      if (!t.word || t.particle) continue;
      const level = head(t.base)?.[4];
      byLevel[level ? `N${level}` : '?']++;
      own[known.has(t.base) ? 'N5' : level ? `N${level}` : '?']++;
      total++;
      unique.add(t.base);
    }
  }
  let sum = 0;
  // Listede olmayanlar (ad, sayaç vb.) orana katılmaz; çok fazlaysa metin zordur
  const listed = total - byLevel['?'];
  const level = (listed && byLevel['?'] / total <= 0.35 && JLPT.find((l) => { sum += byLevel[l]; return sum / listed >= 0.9; })) || 'N1';
  const percent = Object.fromEntries(Object.entries(byLevel).map(([l, c]) => [l, total ? Math.round((c / total) * 100) : 0]));
  const mine = Object.fromEntries(Object.entries(own).map(([l, c]) => [l, total ? (c / total) * 100 : 0]));
  return { level, percent, mine, total, unique: unique.size, sampled: read >= limit };
}

export const kanjiIn = (word, table) => [...new Set(word)].filter((c) => has(table, c)).map((c) => ({ c, meanings: table[c][0], on: table[c][1], kun: table[c][2], level: table[c][3] }));
