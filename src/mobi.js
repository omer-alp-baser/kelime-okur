// MOBI / AZW3 (DRM'siz, PalmDoc sıkıştırmalı) kitaplardan metin çıkarır
import { htmlToParagraphs } from './parse';

const u16 = (b, o) => (b[o] << 8) | b[o + 1];
const u32 = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const ascii = (b, o, n) => String.fromCharCode(...b.subarray(o, o + n));

export function palmDocDecompress(data) {
  const out = [];
  for (let i = 0; i < data.length;) {
    const c = data[i++];
    if (c >= 1 && c <= 8) for (let k = 0; k < c; k++) out.push(data[i++]);
    else if (c < 0x80) out.push(c);
    else if (c >= 0xc0) out.push(32, c ^ 0x80);
    else {
      const v = ((c << 8) | data[i++]) & 0x3fff;
      const dist = v >> 3;
      for (let k = 0; k < (v & 7) + 3; k++) out.push(out[out.length - dist]);
    }
  }
  return out;
}

// Her kaydın sonuna eklenen ek verileri kırpar
function trim(rec, flags) {
  let end = rec.length;
  for (let f = flags >> 1; f; f >>= 1) {
    if (!(f & 1)) continue;
    let size = 0, shift = 0;
    for (let p = end - 1; p >= 0 && shift < 28; p--, shift += 7) {
      size |= (rec[p] & 0x7f) << shift;
      if (rec[p] & 0x80) break;
    }
    end -= size;
  }
  if (flags & 1) end -= (rec[end - 1] & 3) + 1;
  return rec.subarray(0, Math.max(0, end));
}

const cp1252 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
function decodeBytes(bytes, encoding) {
  if (encoding === 65001) return new TextDecoder('utf-8').decode(new Uint8Array(bytes));
  let s = '';
  for (const c of bytes) s += c >= 0x80 && c < 0xa0 ? cp1252[c - 0x80] : String.fromCharCode(c);
  return s;
}

// EXTH 201: kapağın, ilk resim kaydına göre sırası
function mobiCover(head, record, count) {
  if (head.length < 132 || ascii(head, 16, 4) !== 'MOBI' || !(u32(head, 128) & 0x40)) return null;
  let at = 16 + u32(head, 20);
  if (at + 12 > head.length || ascii(head, at, 4) !== 'EXTH') return null;
  const first = u32(head, 108);
  let n = u32(head, at + 8);
  at += 12;
  for (; n > 0 && at + 8 <= head.length; n--) {
    const type = u32(head, at), length = u32(head, at + 4);
    if (length < 8) break;
    if (type === 201) {
      const i = first + u32(head, at + 8);
      if (i >= count) return null;
      const data = record(i);
      const ext = data[0] === 0xff && data[1] === 0xd8 ? 'jpg' : data[0] === 0x89 && data[1] === 0x50 ? 'png' : null;
      return ext ? { bytes: data.slice(), ext } : null;
    }
    at += length;
  }
  return null;
}

export function parseMobi(buffer) {
  const b = new Uint8Array(buffer);
  if (b.length < 100 || ascii(b, 60, 8) !== 'BOOKMOBI') throw new Error('Geçerli bir MOBI dosyası değil');
  const count = u16(b, 76);
  const offsets = Array.from({ length: count }, (_, i) => u32(b, 78 + i * 8));
  const record = (i) => b.subarray(offsets[i], i + 1 < count ? offsets[i + 1] : b.length);
  const head = record(0);
  const compression = u16(head, 0);
  if (u16(head, 12) !== 0) throw new Error('Bu kitap DRM korumalı, açılamaz');
  if (compression !== 1 && compression !== 2) throw new Error('Bu MOBI sıkıştırma türü (HUFF/CDIC) desteklenmiyor. Kitabın EPUB sürümünü dene.');
  const headerLength = u32(head, 20);
  const encoding = u32(head, 28);
  const flags = headerLength >= 0xe4 && head.length >= 244 ? u16(head, 242) : 0;
  const bytes = [];
  const records = Math.min(u16(head, 8), count - 1);
  for (let i = 1; i <= records; i++) {
    const data = trim(record(i), flags);
    for (const c of compression === 2 ? palmDocDecompress(data) : data) bytes.push(c);
  }
  const paragraphs = htmlToParagraphs(decodeBytes(bytes, encoding)).filter((p) => !/\{[^}]*:[^}]*\}/.test(p));
  const nameAt = u32(head, 84), nameLength = u32(head, 88);
  const title = nameAt && nameAt + nameLength <= head.length ? decodeBytes(head.subarray(nameAt, nameAt + nameLength), encoding) : '';
  return { title: title.trim(), paragraphs, cover: mobiCover(head, record, count) };
}
