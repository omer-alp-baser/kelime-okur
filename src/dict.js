import { buckets, forms } from '../assets/dict';
import { findEntries } from './lemma';

// Her harfin dosyası ilk kullanımda yüklenir
const get = (w) => {
  const b = w[0] >= 'a' && w[0] <= 'z' ? w[0] : '_';
  const data = buckets[b]?.();
  return data && Object.prototype.hasOwnProperty.call(data, w) ? data[w] : undefined;
};

export const lookup = (word) => findEntries(word, get, forms());

export async function translateOnline(text) {
  const url = 'https://api.mymemory.translated.net/get?langpair=en|tr&q=' + encodeURIComponent(text.slice(0, 480));
  const res = await fetch(url);
  const json = await res.json();
  if (!res.ok || Number(json.responseStatus) !== 200) throw new Error('Çeviri alınamadı');
  return json.responseData.translatedText;
}
