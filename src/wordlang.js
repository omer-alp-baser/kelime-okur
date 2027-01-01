// Kitabın değil kelimenin dili: İngilizce kitaptaki "monsieur" Fransızca etiketlenir.
// Tahmin yanılırsa kullanıcı Kelimeler ekranında etikete dokunup düzeltir (card.wordLang).
export const BADGE = { en: 'İng.', fr: 'Fr.', de: 'Alm.', es: 'İsp.', it: 'İt.', pt: 'Por.', ja: 'Jap.' };
const FOREIGN = {
  fr: 'monsieur messieurs madame mesdames mademoiselle merci bonjour bonsoir adieu oui chérie chéri voilà allons boulevard-saint quartier',
  es: 'señor señora señorita señores gracias hola adiós',
  de: 'herr frau fräulein danke wunderbar',
  it: 'signore signora signorina grazie ciao buongiorno arrivederci',
  pt: 'senhor senhora senhorita obrigado obrigada',
};
// İngilizcede de anlamı olan sözcükler ancak yanlarında Fransızca ipucu varsa Fransızca sayılır
const CLUED = new Set(['rue', 'pain', 'chat', 'coin', 'chez', 'mon', 'ma', 'petit', 'place', 'hotel']);
const CLUE = /[àâçéèêëîïôûù]|^(de|du|des|la|le|les)$/;
const MARK = { Fr: 'fr', Alm: 'de', İsp: 'es', İt: 'it', Por: 'pt' };

export function wordLang(card) {
  if (card.wordLang) return card.wordLang;
  const base = card.lang || 'en';
  if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(card.word)) return 'ja';
  if (base !== 'en') return base;
  const marked = (card.meaning || '').slice(0, 40).match(/\((Fr|Alm|İsp|İt|Por)\.\)/);
  if (marked) return MARK[marked[1]];
  const word = card.word.toLowerCase();
  const listed = Object.keys(FOREIGN).find((l) => FOREIGN[l].split(' ').includes(word));
  if (listed) return listed;
  if (/[ñ¿¡]/.test(word)) return 'es';
  if (word.includes('ß')) return 'de';
  if (CLUED.has(word)) {
    const around = (card.sentence || '').toLowerCase().match(/\p{L}+/gu) || [];
    if (around.some((x, i) => x === word && [around[i - 1], around[i + 1]].some((n) => n && CLUE.test(n)))) return 'fr';
  }
  return 'en';
}
