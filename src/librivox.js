// LibriVox: gönüllülerin seslendirdiği, kamu malı sesli kitaplar
const LANGUAGE = { en: 'English', de: 'German', fr: 'French', es: 'Spanish', it: 'Italian', pt: 'Portuguese', ja: 'Japanese' };

// Alt başlık ve parantez olmadan ad
export const baseTitle = (title) => title.split(/[:;(\[]| - /)[0].trim();
const norm = (title) => baseTitle(title).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/^(the|a|an) /, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export const apiUrl = (title) =>
  `https://librivox.org/api/feed/audiobooks/?title=${encodeURIComponent(`^${baseTitle(title).replace(/^(the|a|an) /i, '')}`)}&format=json&extended=1&limit=20`;

// Gutenberg numarası tutan kayıt önceliklidir; yoksa adı birebir aynı olan
export function pickRecording(json, { title, gid, lang = 'en' }) {
  const usable = (json?.books || []).filter((b) => b.language === LANGUAGE[lang] && b.sections?.some((s) => s.listen_url));
  const source = gid && new RegExp(`gutenberg\\.org/(?:ebooks|etext|files|cache/epub)/${gid}(?!\\d)`);
  const found = (source && usable.find((b) => source.test(b.url_text_source || ''))) || usable.find((b) => norm(b.title) === norm(title));
  if (!found) return null;
  const sections = found.sections.filter((s) => s.listen_url).map((s, i) => ({
    title: s.title || `${i + 1}. bölüm`, url: s.listen_url.replace(/^http:/, 'https:'), seconds: Number(s.playtime) || 0,
  }));
  return { id: String(found.id), sections, seconds: sections.reduce((n, s) => n + s.seconds, 0) };
}

// Kayıt yoksa null; bağlantı sorununda hata atar (sonra yeniden denenir)
export async function findRecording(book) {
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), 20000);
  try {
    const res = await fetch(apiUrl(book.title), { signal: control.signal });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Sunucu hatası (${res.status})`);
    return pickRecording(await res.json(), book);
  } finally {
    clearTimeout(timer);
  }
}

// 64 kbps MP3 için yaklaşık boyut
export const megabytes = (seconds) => Math.max(1, Math.round((seconds * 8000) / 1e6));
export const clock = (s) => {
  const t = Math.max(0, Math.floor(s || 0));
  const two = (n) => String(n).padStart(2, '0');
  return t >= 3600 ? `${Math.floor(t / 3600)}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}` : `${Math.floor(t / 60)}:${two(t % 60)}`;
};
