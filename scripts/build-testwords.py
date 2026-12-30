# İngilizce seviye testinin kelimelerini üretir: CEFR listesi + Türkçe anlamlar (@langle/en-tr, CC BY-SA 4.0).
# Kullanım: python3 -I scripts/build-testwords.py <açılmış @langle/en-tr klasörü> assets/testwords-en.json
import sys, json, glob, random, re

src, out = sys.argv[1:3]
tr = {}
for f in sorted(glob.glob(f'{src}/dict-*.json')): tr.update(json.load(open(f, encoding='utf-8')))
cefr = json.load(open('assets/dict/cefr.json', encoding='utf-8'))
pool = {l: [] for l in ('A1', 'A2', 'B1', 'B2', 'C1')}
words = sorted(cefr)
random.Random(47).shuffle(words)
for w in words:
    level = cefr[w]
    if level not in pool or len(pool[level]) >= 60 or not re.fullmatch('[a-z]{3,}', w) or w not in tr: continue
    sense = next((s for s in tr[w][0] if s[0] in ('noun', 'verb', 'adjective', 'adverb') and s[1]), None)
    if not sense: continue
    meaning = ', '.join(re.sub(r'\([^)]*\)', '', sense[1]).split(', ')[:2]).strip()
    # Anlamı kelimenin kendisi olan (hamburger) soruyu ele verir
    if meaning and w not in meaning.lower(): pool[level].append([w, meaning])
json.dump(pool, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print({l: len(v) for l, v in pool.items()})
