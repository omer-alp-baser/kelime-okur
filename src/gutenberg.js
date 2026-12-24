// Project Gutenberg araması: önce resmi OPDS beslemesi, olmazsa Gutendex
const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => {
  if (e[0] !== '#') return named[e] ?? m;
  return String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
}).trim();

export const textUrl = (id) => `https://www.gutenberg.org/ebooks/${id}.txt.utf-8`;

export function parseOpds(xml) {
  const out = [];
  for (const entry of xml.match(/<entry[\s>][\s\S]*?<\/entry>/g) || []) {
    const id = entry.match(/<id>[^<]*\/ebooks\/(\d+)\.opds<\/id>/)?.[1];
    const title = entry.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1];
    if (!id || !title) continue;
    const author = entry.match(/<content[^>]*>([\s\S]*?)<\/content>/)?.[1] || '';
    out.push({ id: Number(id), title: decode(title), author: decode(author), url: textUrl(id) });
  }
  return out;
}

// Yanıt gelmezse sonsuza kadar beklemesin
export async function fetchWithTimeout(url, ms = 20000, read = 'text') {
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), ms);
  try {
    const res = await fetch(url, { signal: control.signal });
    if (!res.ok) throw new Error(`Sunucu hatası (${res.status})`);
    return await res[read]();
  } finally {
    clearTimeout(timer);
  }
}

export async function searchBooks(query, lang = 'en') {
  const q = encodeURIComponent(query.trim());
  // "l.de" gibi ek, resmi aramada dili süzer
  const filter = lang === 'en' ? '' : encodeURIComponent(` l.${lang}`);
  try {
    const found = parseOpds(await fetchWithTimeout(`https://www.gutenberg.org/ebooks/search.opds/?query=${q}${filter}`, 15000));
    if (found.length) return found.slice(0, 20);
  } catch { /* yedek kaynağa geç */ }
  const json = await fetchWithTimeout(`https://gutendex.com/books/?languages=${lang}&search=${q}`, 25000, 'json');
  return json.results.slice(0, 20).map((b) => ({ id: b.id, title: b.title, author: b.authors.map((a) => a.name).join('; '), url: textUrl(b.id) }));
}
