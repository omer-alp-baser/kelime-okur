// Paylaşılan metin ya da web yazısını paragraflara çevirir
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', mdash: '—', ndash: '–', hellip: '…' };
export const decode = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (all, e) => {
  if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? all;
  const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return code <= 0x10ffff ? String.fromCodePoint(code) : all;
});
const plain = (html) => decode(html.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();

// Yalnız bağlantı ya da "Başlık https://…" biçimindeki kısa paylaşım bağlantı sayılır
export function linkIn(shared) {
  const url = shared.match(/https?:\/\/[^\s<>"]+/)?.[0];
  return url && shared.replace(url, '').trim().length <= 200 ? url : null;
}

export function articleOf(html) {
  const clean = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|nav|header|footer|aside|form|figure|button|svg)\b[\s\S]*?<\/\1>/gi, ' ');
  const body = clean.match(/<article\b[\s\S]*<\/article>/i)?.[0] || clean.match(/<main\b[\s\S]*<\/main>/i)?.[0] || clean;
  const paragraphs = [...body.matchAll(/<(p|h2|h3|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map((m) => plain(m[2])).filter((x, i, all) => x.length > 30 && all.indexOf(x) === i);
  const og = html.match(/<meta[^>]+property=["']og:title["'][^>]*?content=(["'])([\s\S]*?)\1/i)?.[2];
  const title = plain(og || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '');
  return { title, paragraphs };
}

export function textOf(shared) {
  const paragraphs = shared.split(/\n+/).map((x) => x.trim()).filter(Boolean);
  const first = paragraphs[0] || 'Paylaşılan metin';
  return { title: first.length > 50 ? `${first.slice(0, 47)}…` : first, paragraphs };
}
