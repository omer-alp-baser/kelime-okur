# Sözlük verisini üretir. Kullanım: python3 -I scripts/build-dict.py eng-tur.tei node_modules/wordnet-db/dict assets/dict
import sys, json, re, os, collections
import xml.etree.ElementTree as E
tei, wn, out = sys.argv[1:4]
import csv
here = os.path.dirname(os.path.abspath(__file__))
ns = '{http://www.tei-c.org/ns/1.0}'
def key(w): return w.strip().lower()
def bucket(w): return w[0] if 'a' <= w[0] <= 'z' else '_'

tr = collections.defaultdict(list)
for e in E.parse(tei).getroot().iter(ns + 'entry'):
    o = e.findtext(f'{ns}form/{ns}orth')
    if not o or not o.strip(): continue
    for q in e.iter(ns + 'quote'):
        t = ' '.join((q.text or '').split()).rstrip('.')
        if not t or t.startswith(('(bak', '(kıs', '(önek', '(sonek')) or len(t) > 60: continue
        if t.count('(') != t.count(')'): continue
        if t not in tr[key(o)]: tr[key(o)].append(t)

# data.* : offset -> ilk tanım
POS = {'noun': 'isim', 'verb': 'fiil', 'adj': 'sıfat', 'adv': 'zarf'}
en = collections.defaultdict(list)
for p, label in POS.items():
    gloss = {}
    for line in open(f'{wn}/data.{p}', encoding='utf-8'):
        if line.startswith(' '): continue
        head, _, g = line.partition('|')
        gloss[head.split()[0]] = g.strip()
    for line in open(f'{wn}/index.{p}', encoding='utf-8'):
        if line.startswith(' '): continue
        f = line.split()
        w = f[0]
        if '_' in w: continue
        n = int(f[2])
        for off in f[-n:][:2]:
            parts = gloss[off].split('; "')
            en[w].append([label, parts[0], parts[1].rstrip('"; ') if len(parts) > 1 else ''])

# Düzensiz biçimler (went -> go). WordNet'in kurallı morfoloji istisnaları
irregular = {
 'go':'went gone','be':'am is are was were been being','have':'has had','do':'does did done','say':'said','get':'got gotten','make':'made','know':'knew known','think':'thought','take':'took taken','see':'saw seen','come':'came','find':'found','give':'gave given','tell':'told','feel':'felt','become':'became','leave':'left','put':'put','mean':'meant','keep':'kept','begin':'began begun','show':'shown','hear':'heard','run':'ran','bring':'brought','write':'wrote written','sit':'sat','stand':'stood','lose':'lost','pay':'paid','meet':'met','learn':'learnt','lead':'led','understand':'understood','speak':'spoke spoken','read':'read','spend':'spent','grow':'grew grown','fall':'fell fallen','send':'sent','build':'built','draw':'drew drawn','break':'broke broken','wear':'wore worn','choose':'chose chosen','eat':'ate eaten','drink':'drank drunk','drive':'drove driven','fly':'flew flown','forget':'forgot forgotten','hold':'held','sleep':'slept','swim':'swam swum','sing':'sang sung','throw':'threw thrown','wake':'woke woken','buy':'bought','catch':'caught','teach':'taught','fight':'fought','seek':'sought','sell':'sold','sweep':'swept','weep':'wept','creep':'crept','hide':'hid hidden','bite':'bit bitten','ride':'rode ridden','rise':'rose risen','shake':'shook shaken','steal':'stole stolen','swear':'swore sworn','tear':'tore torn','blow':'blew blown','freeze':'froze frozen','lie':'lay lain','lay':'laid','hang':'hung','dig':'dug','win':'won','shine':'shone','shoot':'shot','bend':'bent','lend':'lent','bleed':'bled','feed':'fed','flee':'fled','strike':'struck','stick':'stuck','swing':'swung','wind':'wound','bind':'bound','grind':'ground','kneel':'knelt','leap':'leapt','dream':'dreamt','burn':'burnt','dwell':'dwelt','forgive':'forgave forgiven','beat':'beaten','shrink':'shrank shrunk','sink':'sank sunk','spring':'sprang sprung','ring':'rang rung','cling':'clung','fling':'flung','sting':'stung','slide':'slid','speed':'sped','light':'lit','man':'men','woman':'women','child':'children','foot':'feet','tooth':'teeth','mouse':'mice','goose':'geese','person':'people','life':'lives','wife':'wives','knife':'knives','leaf':'leaves','half':'halves','shelf':'shelves','wolf':'wolves','thief':'thieves','good':'better best','bad':'worse worst','far':'farther further farthest furthest'}
forms = {}
for base, s in irregular.items():
    for f in s.split():
        if f != base: forms[f] = base

# En sık işlev kelimeleri: FreeDict'te karışık olanlar için elle yazılmış karşılıklar
common = json.load(open(os.path.join(os.path.dirname(__file__), 'common.json'), encoding='utf-8'))
for w, v in common.items():
    tr[w] = v + [x for x in tr.get(w, []) if x not in v and w not in ('a','the','be','of','he','she','it','i','to','in','on','at','have','do','will','would')]

B = collections.defaultdict(dict)
for w in set(tr) | set(en):
    B[bucket(w)][w] = [tr.get(w, [])[:10], en.get(w, [])[:5]]
os.makedirs(out, exist_ok=True)
for b, d in B.items():
    json.dump(d, open(f'{out}/{b}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(forms, open(f'{out}/forms.json', 'w'), separators=(',', ':'))
# Kalıplar: WordNet çok kelimeli girişleri + FreeDict + elle yazılmış Türkçe
phrases = {}
for p, label in (('verb', 'fiil'), ('adv', 'zarf'), ('adj', 'sıfat')):
    gloss = {}
    for line in open(f'{wn}/data.{p}', encoding='utf-8'):
        if line.startswith(' '): continue
        head, _, g = line.partition('|')
        gloss[head.split()[0]] = g.strip().split('; "')[0]
    for line in open(f'{wn}/index.{p}', encoding='utf-8'):
        if line.startswith(' '): continue
        f = line.split()
        if '_' not in f[0]: continue
        k = f[0].replace('_', ' ')
        e = phrases.setdefault(k, [[], []])
        e[1] += [[label, gloss[o], ''] for o in f[-int(f[2]):][:2]]
        e[0] = tr.get(k, [])[:8]
for line in open(f'{here}/phrases-tr.txt', encoding='utf-8'):
    k, _, v = line.strip().partition('=')
    if not v: continue
    e = phrases.setdefault(k, [[], []])
    e[0] = v.split('; ')
    e.append(1)  # sık kullanılan: araya nesne girmiş hâli de aranır
json.dump(phrases, open(f'{out}/phrases.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# CEFR seviyeleri (CEFR-J + Octanove C1/C2); birden çok sözcük türünde en düşüğü alınır
levels = {}
for name in ('cefrj-vocabulary-profile-1.5.csv', 'octanove-vocabulary-profile-c1c2-1.0.csv'):
    for row in csv.DictReader(open(f'{here}/data/{name}', encoding='utf-8-sig')):
        for w in row['headword'].split('/'):
            w, l = w.strip().lower(), row['CEFR'].strip()
            if w and (w not in levels or l < levels[w]): levels[w] = l
json.dump(levels, open(f'{out}/cefr.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(phrases), 'kalıp', len(levels), 'seviyeli kelime')

names = sorted(B)
open(f'{out}/index.js', 'w').write("// otomatik üretildi\nexport const forms = () => require('./forms.json');\nexport const phrases = () => require('./phrases.json');\nexport const cefr = () => require('./cefr.json');\nexport const buckets = {\n" + ''.join(f"  '{b}': () => require('./{b}.json'),\n" for b in names) + "};\n")
print(len(tr), 'TR', len(en), 'EN')
print('Şimdi: python3 -I scripts/build-sade.py <@langle/en-tr klasörü>')
