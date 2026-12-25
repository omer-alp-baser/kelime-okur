// Kitap dosyalarını paragraflara ayırır (TXT ve EPUB)
import JSZip from 'jszip';

const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => {
  if (e[0] !== '#') return named[e] ?? m;
  const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return n <= 0x10ffff ? String.fromCodePoint(n) : m;
});

function splitLong(p) {
  if (p.length <= 1500) return [p];
  const out = [];
  let cur = '';
  for (const s of p.match(/[^.!?。！？]+[.!?。！？]*["”’'」』）]?\s*|[.!?。！？]+[」』）]?\s*/g) || [p]) {
    if (cur.length + s.length > 1000 && cur) { out.push(cur.trim()); cur = ''; }
    cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export function parseText(text) {
  let t = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  // Project Gutenberg başlık ve lisans kısımlarını ayıkla
  const start = t.match(/\*\*\* ?START OF TH[^\n]*\n/);
  if (start) t = t.slice(start.index + start[0].length);
  const end = t.search(/\*\*\* ?END OF TH/);
  if (end > 0) t = t.slice(0, end);
  let parts = t.split(/\n\s*\n/);
  if (parts.length < 3) parts = t.split('\n');
  return parts.map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean).flatMap(splitLong);
}

export function htmlToParagraphs(html) {
  const body = html.replace(/^[\s\S]*?<body[^>]*>/i, '')
    .replace(/<(script|style|rt|rp)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/\s+/g, ' ')
    .replace(/<\/(p|div|h[1-6]|li|blockquote|tr)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  return decode(body).split('\n').map((p) => p.trim()).filter(Boolean).flatMap(splitLong);
}

const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`))?.[1];

// Kapak: EPUB3 "cover-image", EPUB2 <meta name="cover">, yoksa adında "cover" geçen resim
async function epubCover(zip, opf, dir) {
  const items = (opf.match(/<(?:opf:)?item\s[^>]*>/g) || [])
    .map((tag) => ({ id: attr(tag, 'id'), href: attr(tag, 'href'), type: attr(tag, 'media-type') || '', properties: attr(tag, 'properties') || '' }))
    .filter((x) => x.href && /^image\/(jpe?g|png|gif|webp)/.test(x.type));
  const meta = (opf.match(/<meta\s[^>]*>/g) || []).find((tag) => attr(tag, 'name') === 'cover');
  const item = items.find((x) => x.properties.includes('cover-image')) || items.find((x) => meta && x.id === attr(meta, 'content'))
    || items.find((x) => /cover/i.test(`${x.id} ${x.href}`));
  if (!item) return null;
  const path = new URL(item.href, 'http://x/' + dir).pathname.slice(1);
  const file = zip.file(decodeURIComponent(path)) || zip.file(path);
  return file ? { bytes: await file.async('uint8array'), ext: item.type.split('/')[1].replace('jpeg', 'jpg') } : null;
}

export async function parseEpub(bytes) {
  const zip = await JSZip.loadAsync(bytes);
  const read = async (path) => {
    const f = zip.file(path);
    if (!f) throw new Error('EPUB okunamadı (dosya eksik veya DRM korumalı)');
    return f.async('string');
  };
  if (zip.file('META-INF/rights.xml')) throw new Error('Bu EPUB DRM korumalı, açılamaz');
  const opfPath = attr((await read('META-INF/container.xml')).match(/<rootfile\s[^>]*>/)?.[0] || '', 'full-path');
  if (!opfPath) throw new Error('Geçersiz EPUB');
  const opf = await read(opfPath);
  const dir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
  const manifest = {};
  for (const tag of opf.match(/<(?:opf:)?item\s[^>]*>/g) || []) manifest[attr(tag, 'id')] = attr(tag, 'href');
  const paragraphs = [];
  for (const tag of opf.match(/<(?:opf:)?itemref\s[^>]*>/g) || []) {
    const href = manifest[attr(tag, 'idref')];
    if (!href) continue;
    const path = new URL(href.split('#')[0], 'http://x/' + dir).pathname.slice(1);
    const file = zip.file(decodeURIComponent(path)) || zip.file(path);
    if (file) for (const p of htmlToParagraphs(await file.async('string'))) paragraphs.push(p);
  }
  const title = decode(opf.match(/<dc:title[^>]*>([^<]*)</)?.[1] || '').trim();
  return { title, paragraphs, cover: await epubCover(zip, opf, dir) };
}

export function paginate(paragraphs, size = 1800) {
  const pages = [];
  let page = [], len = 0;
  for (const p of paragraphs) {
    if (len + p.length > size && page.length) { pages.push(page); page = []; len = 0; }
    page.push(p);
    len += p.length;
  }
  if (page.length) pages.push(page);
  return pages;
}
