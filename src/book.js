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

const LATIN = /^(chapter|part|book|letter|stave|kapitel|teil|chapitre|partie|livre|cap[ií]tulo|parte|libro)\b[\s.:—-]*(?:the\s+(?=[a-z]))?([ivxlc]+|\d+|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third|fourth|fifth|last|premier|première|deuxième|primero|primera|segundo|segunda)\b/i;
// Almancada sıra sayısı önce gelir: "Erstes Kapitel", "2. Kapitel"
const GERMAN = /^(erste[rs]?|zweite[rs]?|dritte[rs]?|vierte[rs]?|fünfte[rs]?|sechste[rs]?|siebente[rs]?|siebte[rs]?|achte[rs]?|neunte[rs]?|zehnte[rs]?|\d+\.|[ivxlc]+\.)\s+(kapitel|teil|buch)\b/i;
const JAPANESE = /^第([一二三四五六七八九十百0-9０-９]+)([章話節部回])/;
const NUMERAL = /^[一二三四五六七八九十]{1,3}$/;

export function heading(text) {
  if (text.length >= 90) return null;
  let m = text.match(LATIN);
  if (m) return { kind: m[1].toLowerCase(), no: m[2].toLowerCase() };
  m = text.match(GERMAN);
  if (m) return { kind: m[2].toLowerCase(), no: m[1].toLowerCase().replace(/\.$/, '') };
  m = text.match(JAPANESE);
  if (m) return { kind: m[2], no: m[1] };
  return NUMERAL.test(text) ? { kind: '数', no: text } : null;
}

// İki başlık arasında bundan az metin varsa arada gerçek bir bölüm yoktur
const MIN_BODY = 300;
const FIRST = ['i', '1', 'one', 'first', '一', '１', 'erste', 'erster', 'erstes', 'premier', 'première', 'primero', 'primera'];

// Kitabın baş tarafındaki içindekiler sayfası da "Chapter 1, Chapter 2…" satırları içerir.
// Metinsiz art arda gelen başlıklar gruplanır; grupta aynı tür başlık tekrar ediyorsa
// (Chapter 1'den hemen sonra Chapter 2) o grup içindekiler sayfasıdır ve listeye alınmaz.
export function chapters(paragraphs) {
  const groups = [];
  const count = new Map();
  let body = Infinity;
  paragraphs.forEach((text, i) => {
    const h = heading(text);
    if (!h) { body += text.length; return; }
    const key = h.kind + ' ' + h.no;
    count.set(key, (count.get(key) || 0) + 1);
    if (body >= MIN_BODY) groups.push([]);
    groups[groups.length - 1].push({ i, text, key, ...h });
    body = 0;
  });
  return groups.flatMap((group) => {
    const kinds = new Set(group.map((h) => h.kind));
    if (kinds.size === group.length) return group; // "Part I" + "Chapter I" gibi
    // İçindekiler hemen asıl başlığa bitişikse sondaki gerçek başlıkları kurtar
    const real = [];
    const used = new Set();
    for (let n = group.length - 1; n >= 0; n--) {
      const h = group[n];
      if (used.has(h.kind) || !(FIRST.includes(h.no) || count.get(h.key) === 1)) break;
      used.add(h.kind);
      real.unshift(h);
    }
    // Tek başına kalan, başka yerde geçmeyen bir satır içindekilerin son maddesidir
    return real.some((h) => FIRST.includes(h.no)) ? real : [];
  }).map(({ i, text }) => ({ i, text }));
}

// "Kaldığın yer": konumdan önceki son iki cümle (kitaptan, olduğu gibi)
export function recap(paragraphs, position, limit = 320) {
  const p = Math.floor(position);
  const char = Math.round((position - p) * 10000);
  const found = [];
  for (let i = p; i >= 0 && found.length < 2; i--) {
    const text = i === p ? (paragraphs[i] || '').slice(0, char) : paragraphs[i] || '';
    if (!text.trim()) continue;
    // Bölüm başlıkları cümle sayılmaz
    if (heading(text)) { if (found.length) break; continue; }
    found.unshift(...sentences(text).map((s) => s.trim()).filter(Boolean).slice(found.length - 2));
  }
  const out = found.join(' ');
  return out.length > limit ? '…' + out.slice(-limit) : out;
}
