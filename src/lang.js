// Desteklenen diller
export const LANGS = {
  en: { name: 'İngilizce', speech: 'en-US' },
  ja: { name: 'Japonca', speech: 'ja-JP' },
  de: { name: 'Almanca', speech: 'de-DE' },
  fr: { name: 'Fransızca', speech: 'fr-FR' },
  es: { name: 'İspanyolca', speech: 'es-ES' },
};
export const EU = ['de', 'fr', 'es'];
export const speechOf = (lang) => (LANGS[lang] || LANGS.en).speech;
// Aynı yazılış farklı dillerde ayrı kelimedir ("die", "son")
export const wordKey = (x) => `${x.lang || 'en'} ${x.word}`;
export const sameWord = (a, b) => wordKey(a) === wordKey(b);
