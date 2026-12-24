# Japonca sözlük verisini üretir.
# Kullanım: python3 scripts/build-ja.py <@langle/ja klasörü> <@langle/ja-en klasörü> <kanji.json> assets/ja
# Kaynaklar: npm @langle/ja ve @langle/ja-en (JMdict vb., CC BY-SA 4.0), davidluzgouveia/kanji-data (KANJIDIC),
# jamsinclair/open-anki-jlpt-decks (JLPT listeleri)
import sys, json, glob, csv, os, collections
words_dir, en_dir, kanji_file, out = sys.argv[1:5]
here = os.path.dirname(os.path.abspath(__file__))
def load(pattern):
    d = {}
    for f in glob.glob(pattern): d.update(json.load(open(f, encoding='utf-8')))
    return d
entries = load(f'{words_dir}/entries/dict-*.json')
meanings = load(f'{en_dir}/dict-*.json')
freq = json.load(open(f'{words_dir}/freq.json', encoding='utf-8'))
rank = {w: i for i, w in enumerate(freq[:40000])}

jlpt, extra = {}, {}
for n in (5, 4, 3, 2, 1):  # kolay seviye önce
    for r in csv.DictReader(open(f'{here}/data/ja/n{n}.csv', encoding='utf-8')):
        for w in r['expression'].split(';'):
            w = w.strip()
            jlpt.setdefault(w, n)
            extra.setdefault(w, (r['reading'].split(';')[0].strip(), r['meaning']))

selected = {k for k, v in entries.items() if len(v) > 5} | (set(rank) & set(entries)) | (set(jlpt) & set(entries))
heads, aliases = {}, collections.defaultdict(list)
for k in selected:
    alts, usually_kana, readings, pos = entries[k][:4]
    m = [[x[0], x[1][:110]] for x in meanings.get(k, [])[:3]]
    if not m: continue
    # sıra: küçük = daha sık
    r = rank.get(k, 40000 + (entries[k][5][0] if len(entries[k]) > 5 else 70))
    heads[k] = [readings[0], pos[:3], m, r, jlpt.get(k, 0), usually_kana]
    for a in alts + readings:
        if a != k: aliases[a].append(k)
for w, (reading, meaning) in extra.items():
    if w not in heads and w not in aliases:
        heads[w] = [reading, [], [['', meaning[:110]]], 45000, jlpt[w], 0]
        if reading != w: aliases[reading].append(w)

def shard(w): return ord(w[0]) % 48
S = [{'h': {}, 'a': {}} for _ in range(48)]
for k, v in heads.items(): S[shard(k)]['h'][k] = v
for a, ks in aliases.items():
    # Çoğunlukla kana ile yazılan kelimeler önce, sonra sıklık
    ks = sorted(set(ks), key=lambda k: (heads[k][5] < 2 and not a.isascii(), heads[k][3]))
    S[shard(a)]['a'][a] = ks[:4]
os.makedirs(out, exist_ok=True)
for i, d in enumerate(S):
    json.dump(d, open(f'{out}/{i}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

kanji = {}
for c, v in json.load(open(kanji_file, encoding='utf-8')).items():
    if v.get('jlpt_new') or v.get('grade'):
        kanji[c] = [v['meanings'][:4], v['readings_on'][:4], v['readings_kun'][:4], v.get('jlpt_new') or 0]
json.dump(kanji, open(f'{out}/kanji.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
open(f'{out}/index.js', 'w').write("// otomatik üretildi\nexport const kanji = () => require('./kanji.json');\nexport const shards = [\n" + ''.join(f"  () => require('./{i}.json'),\n" for i in range(48)) + "];\n")
print(len(heads), 'kelime', len(aliases), 'okunuş/yazım', len(kanji), 'kanji')
