# Almanca, Fransızca, İspanyolca, İtalyanca, Portekizce verisini üretir (Langle npm paketleri, CC BY-SA 4.0).
# Kullanım: python3 -I scripts/build-eu.py <açılmış paketler klasörü> <biçim listeleri klasörü> assets/eu [diller]
# <paketler>/{de,de-tr,de-en,...}/package ; <biçimler>/{de,fr,es,it,pt}.txt (wordfreq top 150000, satır başına bir kelime)
import sys, json, glob, os

src, tops, out = sys.argv[1:4]
ALL = ('de', 'fr', 'es', 'it', 'pt')
# Yalnızca adı verilen dillerin verisi yeniden üretilir; dizin dosyası her zaman hepsini içerir
build = sys.argv[4:] or ALL
load = lambda p: json.load(open(p, encoding='utf-8'))
merged = lambda pattern: {k: v for f in sorted(glob.glob(pattern)) for k, v in load(f).items()}
POS = {'noun': 'isim', 'verb': 'fiil', 'reflexive': 'dönüşlü fiil', 'adjective': 'sıfat', 'adverb': 'zarf', 'preposition': 'edat',
       'pronoun': 'zamir', 'conjunction': 'bağlaç', 'interjection': 'ünlem', 'article': 'tanımlık', 'determiner': 'belirteç',
       'numeral': 'sayı', 'auxiliary': 'yardımcı fiil', 'proverb': 'atasözü', 'phrase': 'kalıp', 'abbreviation': 'kısaltma'}
SHARDS = 24

def shard(w):  # src/eu/core.js ile aynı olmalı
    h = 0
    for c in w: h = (h * 31 + ord(c)) % SHARDS
    return h

for lang in build:
    tr = merged(f'{src}/{lang}-tr/package/dict-*.json')
    en = merged(f'{src}/{lang}-en/package/dict-*.json')
    lemmas = merged(f'{src}/{lang}/package/lemmas/dict-*.json')
    freq = load(f'{src}/{lang}/package/freq.json')
    rank = {w: i + 1 for i, w in enumerate(freq)}
    gender = {w: g for g, words in load(f'{src}/{lang}/package/gender.json').items() for w in words}
    common = set(load(f'{src}/{lang}/package/phrases.json')['common'])

    heads = {}
    for w in set(tr) | set(rank):
        meanings = []
        for s in tr.get(w, [[]])[0][:5]:
            # 4. alan doluysa bu bir çekim açıklamasıdır; kök biçim ayrıca bulunur
            if len(s) > 3 and w in lemmas: continue
            note = (s[2] or '')[:90] if len(s) > 2 else ''
            # Kaynaktan yarım gelen tanımlar (açılıp kapanmayan parantez) gösterilmez
            if note.count('(') != note.count(')'): note = ''
            meanings.append([POS.get(s[0], s[0]), s[1], note])
        english = [] if meanings else [[POS.get(p, p), d[:120]] for p, d, *_ in en.get(w, [])[:3]]
        if not meanings and not english: continue
        heads[w] = [meanings, english, rank.get(w, 0), gender.get(w, ''), 1 if w in common else 0]

    # Çekimli biçim -> kök. Boyut için: sık kullanılan biçimler ve en sık 4000 kelimenin tüm çekimleri
    seen = set(open(f'{tops}/{lang}.txt', encoding='utf-8').read().split())
    forms = {}
    for form, base in lemmas.items():
        bases = [base] if isinstance(base, str) else base
        bases = [b for b in bases if b in heads and b != form][:2]
        if bases and (form in seen or 0 < rank.get(bases[0], 0) <= 4000):
            forms[form] = bases[0] if len(bases) == 1 else bases

    # Kaynakta eksik olan sık biçimler
    if lang == 'fr': forms.update({'vieil': 'vieux', 'bel': 'beau', 'nouvel': 'nouveau'})

    os.makedirs(f'{out}/{lang}', exist_ok=True)
    for name, data in (('h', heads), ('f', forms)):
        parts = [{} for _ in range(SHARDS)]
        for k in sorted(data): parts[shard(k)][k] = data[k]
        for i, part in enumerate(parts):
            json.dump(part, open(f'{out}/{lang}/{name}{i}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(lang, 'madde', len(heads), 'Türkçeli', sum(bool(h[0]) for h in heads.values()), 'biçim', len(forms))

lines = ['// scripts/build-eu.py tarafından üretilir. Her dosya ilk kullanımda yüklenir.', 'export default {']
for lang in ALL:
    lines.append(f'  {lang}: {{')
    for name in 'hf':
        lines.append(f'    {name}: [' + ', '.join(f"() => require('./{lang}/{name}{i}.json')" for i in range(SHARDS)) + '],')
    lines.append('  },')
lines.append('};')
open(f'{out}/index.js', 'w').write('\n'.join(lines) + '\n')
