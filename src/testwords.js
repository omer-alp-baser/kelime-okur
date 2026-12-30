// Seviye testinin kelimeleri: İngilizcede hazır CEFR dosyasından, Avrupa dillerinde sıklık basamağından
import shards from '../assets/eu';
import { levelOfRank } from './eu/core';
import { TEST_LEVELS } from './leveltest';
import { shuffle } from './practice';

const ENOUGH = 40;
const CONTENT = ['isim', 'fiil', 'sıfat', 'zarf'];

export function testPool(lang) {
  const pool = Object.fromEntries(TEST_LEVELS.map((l) => [l, []]));
  if (lang === 'en') {
    const words = require('../assets/testwords-en.json');
    for (const l of TEST_LEVELS) pool[l] = words[l].map(([word, meaning]) => ({ word, meaning }));
    return pool;
  }
  // Japoncada seviyeler A1…C1 adlarıyla tutulur (N5…N1). Türkçe anlamlar yapay zekâ ile hazırlandı.
  if (lang === 'ja') {
    const words = require('../assets/testwords-ja.json');
    TEST_LEVELS.forEach((l, i) => { pool[l] = words[`N${5 - i}`].map(([word, meaning]) => ({ word, meaning })); });
    return pool;
  }
  // Sözlüğün tamamı yerine rastgele birkaç parçası yeter
  for (const n of shuffle(shards[lang].h.map((_, i) => i)).slice(0, 8)) {
    for (const [word, [meanings, , rank, , common]] of shuffle(Object.entries(shards[lang].h[n]()))) {
      const level = levelOfRank(rank);
      const m = meanings.find(([pos, tr]) => CONTENT.includes(pos) && tr);
      if (word.length < 3 || word.includes(' ') || !m || !pool[level] || pool[level].length >= ENOUGH) continue;
      const shown = lang === 'de' && m[0] === 'isim' ? word[0].toUpperCase() + word.slice(1) : word;
      const meaning = m[1].replace(/\([^)]*\)/g, '').split(', ').slice(0, 2).join(', ').trim();
      if (meaning) pool[level].push({ word: shown, meaning });
    }
  }
  return pool;
}
