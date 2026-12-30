// Kısa kelime testi (veriden bağımsız). Seviyeler kolaydan zora sorulur; bir basamak geçilemezse biter.
export const TEST_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const PER_LEVEL = 5;
export const PASS = 4;

const mix = (list, random) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// pool: { A1: [{ word, meaning }], ... }
export function makeTest(pool, random = Math.random) {
  const out = [];
  for (const level of TEST_LEVELS) {
    const words = mix(pool[level] || [], random);
    const meanings = [...new Set(words.map((x) => x.meaning))];
    if (words.length < PER_LEVEL || meanings.length < 4) break;
    for (const x of words.slice(0, PER_LEVEL)) {
      const others = mix(meanings.filter((m) => m !== x.meaning), random).slice(0, 3);
      out.push({ level, word: x.word, meaning: x.meaning, options: mix([x.meaning, ...others], random) });
    }
  }
  return out;
}

// right: sırayla verilen cevapların doğruluğu. Test bittiyse seviye, sürüyorsa null döner.
export function testResult(questions, right) {
  let passed = 'A1';
  for (let start = 0; start < questions.length; start += PER_LEVEL) {
    const block = right.slice(start, start + PER_LEVEL);
    const ok = block.filter(Boolean).length;
    // Kalan sorular sonucu değiştiremiyorsa beklenmez
    if (block.length - ok > PER_LEVEL - PASS) return passed;
    if (block.length < PER_LEVEL) return null;
    passed = questions[start].level;
  }
  return passed;
}
