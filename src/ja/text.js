// Japonca metin dosyaları: karakter kodlaması, furigana temizliği
import Encoding from 'encoding-japanese';

export function isUtf8(b) {
  for (let i = 0; i < b.length;) {
    const c = b[i];
    const n = c < 0x80 ? 1 : c >= 0xc2 && c < 0xe0 ? 2 : c >= 0xe0 && c < 0xf0 ? 3 : c >= 0xf0 && c < 0xf5 ? 4 : 0;
    if (!n) return false;
    for (let k = 1; k < n; k++) if (i + k < b.length && (b[i + k] & 0xc0) !== 0x80) return false;
    i += n;
  }
  return true;
}

// Shift_JIS / EUC-JP ise metne çevirir, değilse null döner
export function decodeJapanese(bytes) {
  if (isUtf8(bytes)) return null;
  const from = Encoding.detect(bytes.subarray(0, 20000), ['SJIS', 'EUCJP']);
  if (!from) return null;
  const text = Encoding.codeToString(Encoding.convert(bytes, { to: 'UNICODE', from }));
  return /[぀-ヿ]/.test(text) ? text : null;
}

// Aozora Bunko işaretleri: 《okunuş》, ｜, ［＃not］, baştaki açıklama ve sondaki künye
export function cleanAozora(text) {
  if (!/《[^》]*》|［＃/.test(text)) return text;
  return text
    .replace(/^-{10,}[\s\S]*?^-{10,}[^\n]*$/m, '')
    .replace(/\n底本：[\s\S]*$/, '')
    .replace(/《[^》\n]*》|［＃[^］\n]*］|｜/g, '')
    .replace(/\n/g, '\n\n');
}

const CJK = '[\\u3000-\\u30ff\\u3400-\\u9fff\\uff00-\\uffef]';
const gap = new RegExp(`(${CJK})[ \\t\\u3000]+(?=${CJK})`, 'g');
// Japoncada kelimeler arasında boşluk olmaz (satır birleştirmeden kalanları siler)
export const tidy = (paragraph) => paragraph.replace(gap, '$1').trim();
