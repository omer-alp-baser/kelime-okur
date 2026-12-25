// Kitabın adını üstveri, dosya adı ve ilk sayfalardan tahmin eder
export function cleanName(fileName = '') {
  let n = String(fileName);
  try { n = decodeURIComponent(n); } catch { n = n.replace(/%20/g, ' '); }
  return n.replace(/\.(epub|txt|zip|pdf|mobi|azw3|azw|prc)$/i, '')
    .replace(/[([][^)\]]*(z-?lib|libgen|annas?.archive|epub|pdf)[^)\]]*[)\]]/gi, '')
    .replace(/[_+]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function isJunk(title) {
  const t = String(title || '').trim();
  return !t || !/\p{L}/u.test(t) || /%[0-9a-f]{2}/i.test(t)
    || /^(pg)?[\d\s-]+(-\d)?$/i.test(t)
    || /\d{3,}.*(ruby|txt)|(ruby|txt).*\d{3,}|^pg\d+/i.test(t)
    || /^(untitled|document|microsoft word|scan|download|book|adsız)\b/i.test(t)
    || /^[0-9a-f-]{16,}$/i.test(t);
}

const SMALL = new Set(['a', 'an', 'and', 'of', 'in', 'on', 'the', 'to', 'for', 'at', 'de', 'des', 'du', 'la', 'le', 'der', 'die', 'und', 'del', 'y']);
// TAMAMI BÜYÜK başlıkları normal yazıma çevirir
export function titleCase(line) {
  if (line !== line.toUpperCase() || line === line.toLowerCase()) return line;
  return line.toLowerCase().split(' ').map((w, i) => (i && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
}

const words = (s) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
const BOILER = /project gutenberg|^the project|^contents$|^by |copyright|www\.|https?:|^page |^chapter |^produced |^e-?text|^\[|^table of/i;

export function guessTitle(paragraphs, fileName, meta = '') {
  if (!isJunk(meta)) return meta.trim();
  const name = cleanName(fileName);
  const head = paragraphs.slice(0, 30).map((p) => p.trim()).filter((p) => p.length <= 90 && /\p{L}/u.test(p) && !BOILER.test(p));
  if (!isJunk(name)) {
    const inName = new Set(words(name));
    // Dosya adının içinde geçen başlık satırı: "THE KING IN YELLOW"
    const line = head.find((p) => { const w = words(p); return w.length > 0 && w.every((x) => inName.has(x)) && (w.length > 1 || w.length === inName.size); });
    return titleCase(line || name);
  }
  return head.length ? titleCase(head[0].replace(/[.,:;]+$/, '')) : name || 'Adsız kitap';
}
