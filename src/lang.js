// Desteklenen diller
export const LANGS = {
  en: { name: 'İngilizce' },
  ja: { name: 'Japonca' },
  de: { name: 'Almanca' },
  fr: { name: 'Fransızca' },
  es: { name: 'İspanyolca' },
  it: { name: 'İtalyanca' },
  pt: { name: 'Portekizce' },
};
export const EU = ['de', 'fr', 'es', 'it', 'pt'];
// Ses motoruna yalnızca dil kodu verilir: expo-speech "en-US" gibi kodu tanımayıp telefonun diline döner
export const speechOf = (lang) => (LANGS[lang] ? lang : 'en');
// Aynı yazılış farklı dillerde ayrı kelimedir ("die", "son")
export const wordKey = (x) => `${x.lang || 'en'} ${x.word}`;
export const sameWord = (a, b) => wordKey(a) === wordKey(b);
