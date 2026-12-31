# İngilizce sözlüğe kısa ve sık-anlam-önce karşılıklar ekler, FreeDict listesindeki karışıklıkları ayıklar.
# Kullanım: python3 -I scripts/build-sade.py <açılmış @langle/en-tr klasörü> (CC BY-SA 4.0)
import sys, json, glob, re

src = sys.argv[1]
langle = {}
for f in sorted(glob.glob(f'{src}/dict-*.json')): langle.update(json.load(open(f, encoding='utf-8')))
common = json.load(open('scripts/common.json', encoding='utf-8'))
POS = {'noun': 'isim', 'verb': 'fiil', 'adjective': 'sıfat', 'adverb': 'zarf', 'preposition': 'edat', 'conjunction': 'bağlaç', 'pronoun': 'zamir', 'interjection': 'ünlem'}

def short(word):
    if word in common or word not in langle: return None
    out = []
    for sense in langle[word][0]:
        pos, tr = sense[0], sense[1].strip()
        if pos not in POS or not tr or len(tr) > 60: continue
        # Çekim açıklamaları anlam değildir
        if re.search(r'fiilinin|kipi|çoğul|sözcüğünün|kelimesinin', tr): continue
        if all(tr != x[1] for x in out): out.append([POS[pos], tr])
    # "go → go" gibi kelimeyi tekrar eden ikinci anlamlar atılır
    out = [x for i, x in enumerate(out) if i == 0 or x[1].lower() != word]
    return out[:4] or None

def clean(items):
    out = []
    plural = False
    for item in items:
        # "(çoğ.) don" ve ardından gelen devamı yalnızca çoğul biçimin anlamıdır
        if item.startswith('(çoğ'): plural = True; continue
        # "sertlik. fiercely şiddetle": noktadan sonrası başka bir maddedir
        head = re.split(r'\. (?=[a-z])', item)[0].strip(' .:;')
        if plural and '. ' in item: plural = False; continue
        plural = False
        if not head or re.search(r'\((argo|kaba)\)', head) or head.count('(') != head.count(')'): continue
        if head not in out: out.append(head)
    return out

count = 0
for path in sorted(glob.glob('assets/dict/?.json')):
    data = json.load(open(path, encoding='utf-8'))
    for word, entry in data.items():
        entry[0] = clean(entry[0])
        del entry[2:]
        s = short(word)
        if s: entry.append(s); count += 1
    json.dump(data, open(path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(count, 'kelimeye kısa anlam eklendi')
