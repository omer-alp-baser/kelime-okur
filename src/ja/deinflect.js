// Çekimli Japonca biçimden sözlük biçimi adaylarını üretir: 食べました -> 食べる
// Her kural: [sonek, yerine, sonucun olması gereken türü]
const GODAN = [
  // sözlük sonu, a, i, e, o, te, ta, tür
  ['う', 'わ', 'い', 'え', 'お', 'って', 'った', 'v5u'],
  ['く', 'か', 'き', 'け', 'こ', 'いて', 'いた', 'v5k'],
  ['ぐ', 'が', 'ぎ', 'げ', 'ご', 'いで', 'いだ', 'v5g'],
  ['す', 'さ', 'し', 'せ', 'そ', 'して', 'した', 'v5s'],
  ['つ', 'た', 'ち', 'て', 'と', 'って', 'った', 'v5t'],
  ['ぬ', 'な', 'に', 'ね', 'の', 'んで', 'んだ', 'v5n'],
  ['ぶ', 'ば', 'び', 'べ', 'ぼ', 'んで', 'んだ', 'v5b'],
  ['む', 'ま', 'み', 'め', 'も', 'んで', 'んだ', 'v5m'],
  ['る', 'ら', 'り', 'れ', 'ろ', 'って', 'った', 'v5r'],
];
const POLITE = ['ます', 'ました', 'ません', 'ませんでした', 'ましょう', 'まして'];
const rules = [];
const add = (from, to, type) => rules.push([from, to, type]);

for (const [u, a, i, e, o, te, ta, type] of GODAN) {
  for (const p of [...POLITE, 'たい', 'ながら', 'そう', 'すぎる', 'なさい', 'やすい', 'にくい', '始める', '続ける']) add(i + p, u, type);
  for (const n of ['ない', 'ず', 'ぬ', 'れる', 'せる', 'ざる']) add(a + n, u, type);
  add(e + 'る', u, type); add(e + 'ば', u, type); add(e, u, type);
  add(o + 'う', u, type);
  add(te, u, type); add(ta, u, type); add(ta + 'ら', u, type); add(ta + 'り', u, type);
  add(i, u, type); // 連用形
}
for (const p of [...POLITE, 'ない', 'ず', 'て', 'た', 'たら', 'たり', 'たい', 'られる', 'させる', 'れる', 'よう', 'れば', 'ろ', 'ながら', 'そう', 'すぎる', 'なさい', 'やすい', 'にくい', '始める', '続ける']) add(p, 'る', 'v1');
add('', 'る', 'v1');
// Düzensizler
add('行って', '行く', 'v5k'); add('行った', '行く', 'v5k'); add('いって', 'いく', 'v5k'); add('いった', 'いく', 'v5k');
for (const p of [...POLITE, 'ない', 'て', 'た', 'たら', 'たり', 'たい', 'よう', 'ながら']) add('し' + p, 'する', 'vs');
for (const [f, t] of [['される', 'する'], ['させる', 'する'], ['できる', 'する'], ['せず', 'する'], ['すれば', 'する'], ['しろ', 'する']]) add(f, t, 'vs');
for (const p of [...POLITE, 'た', 'て', 'たら', 'たい']) { add('き' + p, 'くる', 'vk'); add('来' + p, '来る', 'vk'); }
for (const p of ['ない', 'よう', 'られる']) { add('こ' + p, 'くる', 'vk'); add('来' + p, '来る', 'vk'); }
// い sıfatları
for (const s of ['かった', 'くない', 'くて', 'く', 'ければ', 'さ', 'そう', 'すぎる', 'かったら', 'かろう', 'き']) add(s, 'い', 'adj-i');
// Yardımcılar: kalan て/た biçimi yeniden çözülür
for (const t of ['て', 'で']) {
  for (const aux of ['いる', 'いた', 'います', 'いました', 'いて', 'いない', 'いません', 'る', 'た', 'ます', 'ない', 'しまう', 'しまった', 'しまいました', 'おく', 'おいた', 'みる', 'みた', 'ある', 'あった', 'ください', 'くる', 'きた', 'いく', 'いった', 'ほしい', 'は', 'も']) add(t + aux, t, 'aux');
}
add('ちゃう', 'て', 'aux'); add('ちゃった', 'て', 'aux'); add('じゃう', 'で', 'aux'); add('じゃった', 'で', 'aux');
add('なかった', 'ない', 'chain'); add('なくて', 'ない', 'chain'); add('なければ', 'ない', 'chain'); add('なく', 'ない', 'chain');
add('たかった', 'たい', 'chain'); add('たくない', 'たい', 'chain'); add('たくて', 'たい', 'chain'); add('たく', 'たい', 'chain');
add('れた', 'れる', 'chain'); add('れて', 'れる', 'chain'); add('れます', 'れる', 'chain'); add('れない', 'れる', 'chain');
add('せた', 'せる', 'chain'); add('せて', 'せる', 'chain');

const kana = (c) => c >= 'ぁ' && c <= 'ん';

// accept(word, type) sözlükte o türden bir kelime varsa true döner
export function deinflect(surface, accept) {
  const results = [];
  const seen = new Set();
  const walk = (word, depth) => {
    if (depth > 3) return;
    for (const [from, to, type] of rules) {
      if (word.length + to.length <= from.length || !word.endsWith(from)) continue;
      // Boş sonek yalnızca ichidan köküne bakar
      if (from === '' && (depth > 0 || !kana(word[word.length - 1]))) continue;
      const base = word.slice(0, word.length - from.length) + to;
      const key = base + type;
      if (seen.has(key)) continue;
      seen.add(key);
      if (type !== 'aux' && type !== 'chain' && accept(base, type) && !results.includes(base)) results.push(base);
      // Yalnızca yardımcı/ichidan biçimleri bir kez daha çözülür (食べさせられた)
      if (type === 'aux' || type === 'chain' || type === 'v1') walk(base, depth + 1);
    }
  };
  walk(surface, 0);
  return results;
}
