// Hazırlık kelimeleri ve tekrar oyunları (veriden bağımsız)

// words: kitaptaki kelimeler sırayla. info(kelime) -> { word, meaning, hard } ya da null
export function pickWords(paragraphs, split, info, skip, count = 20) {
  const found = new Map();
  for (const p of paragraphs) {
    for (const { text, base } of split(p)) {
      const lower = text.toLowerCase();
      const x = found.get(lower) || { n: 0, low: false, form: lower, base, sentence: p };
      x.n++;
      if (text === lower) x.low = true;
      found.set(lower, x);
    }
  }
  // Kısa metinde bir kez geçen kelimeler de alınır
  const least = [...found.values()].reduce((n, x) => n + x.n, 0) < 3000 ? 1 : 2;
  const out = [];
  const seen = new Set();
  let looked = 0;
  for (const x of [...found.values()].sort((a, b) => b.n - a.n)) {
    // Hep büyük harfle yazılanlar çoğunlukla özel isimdir
    if (!x.low || x.n < least || skip.has(x.form)) continue;
    if (++looked > 1500) break;
    const i = info(x.form, x.base);
    if (!i || !i.hard || !i.meaning || seen.has(i.word) || skip.has(i.word)) continue;
    seen.add(i.word);
    out.push({ word: i.word, form: x.form, meaning: i.meaning, count: x.n, sentence: x.sentence, ...(i.reading && { reading: i.reading }) });
    if (out.length === count) break;
  }
  return out;
}

// Uzun paragraftan kelimenin geçtiği cümle
export function shorten(text, form, sentences) {
  return (sentences(text).find((s) => s.toLowerCase().includes(form.toLowerCase())) || text).trim().slice(0, 300);
}

export function shuffle(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function choices(card, cards, random) {
  const sameLang = (c) => (c.lang || 'en') === (card.lang || 'en');
  const others = [...shuffle(cards.filter(sameLang), random), ...shuffle(cards.filter((c) => !sameLang(c)), random)]
    .map((c) => c.meaning).filter((m, i, all) => m && m !== card.meaning && all.indexOf(m) === i).slice(0, 3);
  return shuffle([card.meaning, ...others], random);
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Cümlede kelimeyi boşluk yapar; kelime cümlede yoksa null
export function cloze(card) {
  for (const w of [card.form, card.word]) {
    if (!w || !card.sentence) continue;
    const latin = card.lang !== 'ja';
    const re = new RegExp(latin ? `(^|[^\\p{L}])(${esc(w)})(?![\\p{L}])` : `()(${esc(w)})`, 'iu');
    const m = card.sentence.match(re);
    if (m) return { text: card.sentence.slice(0, m.index) + m[1] + '_____' + card.sentence.slice(m.index + m[0].length), answer: m[2] };
  }
  return null;
}

const plain = (s) => (s || '').trim().toLowerCase().replace(/’/g, "'").replace(/[.,!?;:"“”]+$/g, '');
export const isRight = (input, ...answers) => answers.some((a) => a && plain(a) === plain(input));
