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

// Bir ses bölümünün kitapta kapladığı paragraflar [ilk, son)
export function sectionRange(sections, contents, paragraphs, index) {
  if (sections.length < 2) return [0, paragraphs.length];
  let starts = contents.length === sections.length ? contents.map((c) => c.i) : null;
  if (!starts) {
    const lines = paragraphs.map((p) => (p.length < 90 ? norm(p) : ''));
    const found = sections.map((s) => lines.lastIndexOf(norm(s.title)));
    if (found.every((i, n) => i >= 0 && norm(sections[n].title).length >= 8 && (!n || i > found[n - 1]))) starts = found;
  }
  if (starts) return [starts[index], starts[index + 1] ?? paragraphs.length];
  // Başlık bulunamazsa süreyle orantılı bölünür
  const total = sections.reduce((n, s) => n + s.seconds, 0) || 1;
  const chars = paragraphs.reduce((n, p) => n + p.length, 0);
  const at = (seconds) => {
    let left = (seconds / total) * chars;
    let i = 0;
    while (i < paragraphs.length && left >= paragraphs[i].length) left -= paragraphs[i++].length;
    return i;
  };
  const before = sections.slice(0, index).reduce((n, s) => n + s.seconds, 0);
  return [at(before), index === sections.length - 1 ? paragraphs.length : Math.max(at(before) + 1, at(before + sections[index].seconds))];
}

// Kaydın saniyesine karşılık gelen yaklaşık yer. LibriVox girişleri için baştaki birkaç saniye sayılmaz.
export function followPosition([from, to], paragraphs, time, seconds) {
  const intro = Math.min(20, seconds * 0.05);
  const ratio = Math.min(1, Math.max(0, (time - intro) / (seconds - intro || 1)));
  let chars = 0;
  for (let i = from; i < to; i++) chars += paragraphs[i].length;
  let left = ratio * chars;
  let p = from;
  while (p < to - 1 && left >= paragraphs[p].length) left -= paragraphs[p++].length;
  return { p, char: Math.min(Math.floor(left), (paragraphs[p]?.length || 1) - 1) };
}

// Eşitleme noktaları ("kaydın şu saniyesi = kitabın şu yeri") varsa yer onlardan hesaplanır.
// Noktaların arası doğrusal doldurulur; sonrasında okuyuşun hızıyla (harf/saniye) ilerlenir.
export function anchorPosition(anchors, paragraphs, time, rate) {
  const before = [0];
  for (const p of paragraphs) before.push(before[before.length - 1] + p.length);
  const points = anchors.map((a) => ({ time: a.time, at: before[a.p] + a.char })).sort((a, b) => a.time - b.time);
  const first = points[0];
  const last = points[points.length - 1];
  // Ölçülen hız ancak yeterince uzun aralıkta ve makulse kullanılır
  const measured = last.time - first.time >= 45 ? (last.at - first.at) / (last.time - first.time) : 0;
  const speed = measured > rate / 2 && measured < rate * 2 ? measured : rate;
  let at;
  // Bölümün başındaki nokta okumanın başladığı yerdir; öncesi giriş konuşmasıdır
  if (time <= first.time) at = first.time > 90 ? first.at - (first.time - time) * speed : first.at;
  else if (time >= last.time) at = last.at + (time - last.time) * speed;
  else {
    const n = points.findIndex((x) => x.time > time);
    const a = points[n - 1];
    const b = points[n];
    at = a.at + ((time - a.time) / (b.time - a.time)) * (b.at - a.at);
  }
  at = Math.max(0, Math.min(before[paragraphs.length] - 1, Math.floor(at)));
  let p = 0;
  while (p < paragraphs.length - 1 && at >= before[p + 1]) p++;
  return { p, char: at - before[p] };
}

// Yeni nokta eskileriyle çelişiyorsa (sonra dinlenen yer kitapta daha geride olamaz) eskiler atılır
const ahead = (a, b) => a.p > b.p || (a.p === b.p && a.char > b.char);
export function addAnchor(anchors = [], anchor) {
  return [...anchors.filter((a) => Math.abs(a.time - anchor.time) > 20 && (a.time < anchor.time ? !ahead(a, anchor) : !ahead(anchor, a))), anchor]
    .sort((a, b) => a.time - b.time);
}

// Otomatik bulunan nokta, kullanıcının kendi eşitlemesini ezmez
export function addAuto(anchors = [], anchor) {
  const clash = (a) => !a.auto && (Math.abs(a.time - anchor.time) <= 60 || (a.time < anchor.time ? ahead(a, anchor) : ahead(anchor, a)));
  return anchors.some(clash) ? anchors : addAnchor(anchors, { ...anchor, auto: true });
}

// Otomatik eşitlemede dinlenecek aralık [başlangıç, süre]; yakında bir nokta varsa gerek yoktur.
// Dosya telefonda olduğu için biraz ileriden dinlenebilir.
export function syncWindow(anchors, time) {
  if (anchors?.some((a) => a.time > time - 150 && a.time < time + 60)) return null;
  return time < 45 ? [0, 60] : [Math.round(time + 8), 30];
}
