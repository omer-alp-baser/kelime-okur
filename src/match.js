// Okunan bölüme karşılık gelen ses bölümünü bulur
import { heading } from './book';

const norm = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/^\s*(?:(?:part|section|track)\s*)?\d+\s*[-–—:.)]\s*/, '').replace(/^(the|a|an) /, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth'];
const ROMAN = { i: 1, v: 5, x: 10, l: 50, c: 100 };
function number(no) {
  if (/^\d+$/.test(no)) return Number(no);
  if (WORDS.includes(no)) return WORDS.indexOf(no) + 1;
  if (ORDINALS.includes(no)) return ORDINALS.indexOf(no) + 1;
  if (!/^[ivxlc]+$/.test(no)) return null;
  return [...no].reduce((n, c, i, all) => n + (ROMAN[c] < ROMAN[all[i + 1]] ? -ROMAN[c] : ROMAN[c]), 0);
}
const CHAPTER = /(?:chapters?|kapitel|chapitres?|cap[ií]tulos?|letters?)\s*([ivxlc]+|\d+)(?:\s*(?:[-–—]|to|and|&)\s*([ivxlc]+|\d+))?/i;

// exact: false ise yer yalnızca kitaptaki konuma göre tahmin edilmiştir
export function matchSection(sections, contents, paragraphs, p) {
  if (sections.length < 2) return { index: 0, exact: true };
  // 1) Bölümün adı kitapta başlık satırı olarak geçiyorsa (öykü kitapları)
  const names = sections.map((s) => norm(s.title));
  for (let i = Math.min(p, paragraphs.length - 1); i >= 0; i--) {
    if (paragraphs[i].length >= 90) continue;
    const line = norm(paragraphs[i]);
    const index = line.length >= 8 ? names.indexOf(line) : -1;
    if (index >= 0) return { index, exact: true };
  }
  let c = -1;
  contents.forEach((x, n) => { if (x.i <= p) c = n; });
  if (c >= 0) {
    // 2) Bölüm numarası tek bir kayıtta geçiyorsa
    const no = number(heading(contents[c].text)?.no || '');
    const hits = sections.flatMap((s, i) => {
      const m = s.title.match(CHAPTER);
      if (!m || !no) return [];
      const from = number(m[1].toLowerCase());
      return no >= from && no <= (m[2] ? number(m[2].toLowerCase()) : from) ? [i] : [];
    });
    if (hits.length === 1) return { index: hits[0], exact: true };
    // 3) Bölüm sayıları aynıysa sırayla
    if (contents.length === sections.length) return { index: c, exact: true };
  }
  // 4) Kitabın neresindeyse kaydın orası
  const length = (list) => list.reduce((n, x) => n + x.length, 0);
  const ratio = length(paragraphs.slice(0, p)) / (length(paragraphs) || 1);
  let left = ratio * sections.reduce((n, s) => n + s.seconds, 0);
  let index = 0;
  while (index < sections.length - 1 && left >= sections[index].seconds) left -= sections[index++].seconds;
  return { index, exact: false };
}
