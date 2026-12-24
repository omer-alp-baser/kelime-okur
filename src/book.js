// Sayfalama, arama, bölüm listesi. Konumlar paragraf numarasıyla tutulur;
// böylece yazı boyutu değişse de yer imleri ve notlar kaymaz.
export const sentences = (text) => text.match(/[^.!?。！？]+[.!?。！？]*["”’'」』）]?\s*|[.!?。！？]+[」』）]?\s*/g) || [text];

// Her sayfa {i: paragraf numarası, text} parçalarından oluşur; uzun paragraflar cümle sınırından bölünür
export function layoutPages(paragraphs, capacity) {
  const pages = [];
  let page = [], used = 0;
  const flush = () => { if (page.length) pages.push(page); page = []; used = 0; };
  paragraphs.forEach((p, i) => {
    let piece = '', from = 0;
    const push = () => { if (piece.trim()) { page.push({ i, from, text: piece.trim() }); used += piece.length + 40; } from += piece.length; piece = ''; };
    for (const s of sentences(p)) {
      if (used + piece.length + s.length > capacity && (piece || page.length)) { push(); flush(); }
      piece += s;
    }
    push();
  });
  flush();
  return pages.length ? pages : [[{ i: 0, text: '' }]];
}

// Konum = paragraf numarası + paragraf içindeki karakter / 10000
export const positionOf = (paragraph, char = 0) => paragraph + Math.max(0, char) / 10000;

export function pageOf(pages, position) {
  const paragraph = Math.floor(position);
  const char = Math.round((position - paragraph) * 10000);
  let found = -1;
  pages.forEach((page, n) => { if (page.some((x) => x.i === paragraph && x.from <= char)) found = n; });
  return found < 0 ? 0 : found;
}

// Japonca karakterler Latin harflerinin yaklaşık iki katı genişliktedir
export const capacityFor = (width, height, { size, line, margin }, japanese) =>
  Math.max(japanese ? 120 : 250, Math.floor(((width - margin * 2) / (size * (japanese ? 1.05 : 0.52))) * ((height - 170) / (size * line)) * 0.82));

export function searchBook(paragraphs, query, limit = 100) {
  const q = query.trim().toLowerCase();
  const out = [];
  if (q.length < 2) return out;
  for (let i = 0; i < paragraphs.length && out.length < limit; i++) {
    const at = paragraphs[i].toLowerCase().indexOf(q);
    if (at < 0) continue;
    const from = Math.max(0, at - 40);
    out.push({ i, at, snippet: (from ? '…' : '') + paragraphs[i].slice(from, at + q.length + 60).trim() + '…' });
  }
  return out;
}

export const chapters = (paragraphs) =>
  paragraphs.map((text, i) => ({ i, text })).filter((x) => x.text.length < 90 && (/^(chapter|part|book|letter|stave)\b[\s.:—-]*([ivxlc]+|\d+|one|two|three|four|five|six|seven|eight|nine|ten|the)\b/i.test(x.text)
    || /^(第[一二三四五六七八九十百0-9０-９]+[章話節部回]|[一二三四五六七八九十]{1,3}$)/.test(x.text)));
