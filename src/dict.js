import { buckets, forms, phrases, cefr } from '../assets/dict';
import { findEntries, normalize } from './lemma';
export { meaningText } from './lemma';
import { findPhrases, matchPhrase, tokenize } from './phrases';
import { levelOf, analyzeBook } from './level';

// Her harfin dosyası ilk kullanımda yüklenir
const get = (w) => {
  const b = w[0] >= 'a' && w[0] <= 'z' ? w[0] : '_';
  const data = buckets[b]?.();
  return data && Object.prototype.hasOwnProperty.call(data, w) ? data[w] : undefined;
};

export const lookup = (word) => findEntries(word, get, forms());
export const phrasesAt = (sentence, offset) => findPhrases(sentence, offset, phrases(), forms());
export const lookupPhrase = (text) => matchPhrase(tokenize(text).map((x) => normalize(x.w)), phrases(), forms());
export const baseOf = (word) => forms()[word];
export const levelFor = (word) => levelOf(word, cefr(), forms());
export const analyze = (paragraphs) => analyzeBook(paragraphs, cefr(), forms());

export async function translateOnline(text, from = 'en') {
  const url = `https://api.mymemory.translated.net/get?langpair=${from}|tr&q=` + encodeURIComponent(text.slice(0, 480));
  const res = await fetch(url);
  const json = await res.json();
  if (!res.ok || Number(json.responseStatus) !== 200) throw new Error('Çeviri alınamadı');
  return json.responseData.translatedText;
}
