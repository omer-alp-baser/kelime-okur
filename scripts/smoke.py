# Sanal Android cihazda APK'yı açıp temel ekranlara dokunur. Kullanım: python3 scripts/smoke.py uygulama.apk [--online]
import os, re, subprocess, sys, time
import xml.etree.ElementTree as E

P = 'com.kelimeokur.app'
def adb(*a): return subprocess.run(['adb', *a], capture_output=True, text=True, errors='replace').stdout

def nodes():
    for _ in range(5):
        adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml')
        try: return list(E.fromstring(adb('exec-out', 'cat', '/sdcard/ui.xml')).iter('node'))
        except E.ParseError: time.sleep(2)
    return []

def find(text):
    for n in nodes():
        if text in n.get('text', '') or text == n.get('content-desc'):
            x1, y1, x2, y2 = map(int, re.findall(r'\d+', n.get('bounds')))
            return (x1 + x2) // 2, (y1 + y2) // 2

def clear(text):
    # Alt menünün arkasında kalan kart dokunulamaz; biraz daha kaydırılmalı
    at = find(text)
    h = int(re.findall(r'(\d+)x(\d+)', adb('shell', 'wm', 'size'))[-1][1])
    return at and at[1] < h * 0.75

def shot(name):
    os.makedirs('shots', exist_ok=True)
    with open(f'shots/{name}.png', 'wb') as f: subprocess.run(['adb', 'exec-out', 'screencap', '-p'], stdout=f)

def fail(why):
    shot('hata')
    print('BASARISIZ:', why)
    print(adb('logcat', '-d', '-b', 'crash')[-6000:])
    print(adb('logcat', '-d', '-s', 'AndroidRuntime:E', 'ReactNativeJS:*')[-3000:])
    print('EKRAN:', [n.get('text') for n in nodes() if n.get('text')][:20])
    sys.exit(1)

def wait(text, seconds=30):
    end = time.time() + seconds
    while time.time() < end:
        if not adb('shell', 'pidof', P).strip(): fail(f'uygulama kapandı ("{text}" beklenirken)')
        at = find(text)
        if at: return at
        time.sleep(1)
    fail(f'"{text}" görünmedi')

def tap(text, seconds=30):
    x, y = wait(text, seconds)
    adb('shell', 'input', 'tap', str(x), str(y)); time.sleep(2)

def swipe_up():
    # Koordinatlar ekran boyutuna göre
    w, h = map(int, re.findall(r'(\d+)x(\d+)', adb('shell', 'wm', 'size'))[-1])
    adb('shell', 'input', 'swipe', str(w // 2), str(int(h * 0.7)), str(w // 2), str(int(h * 0.35)), '400'); time.sleep(1)

def back(): adb('shell', 'input', 'keyevent', '4'); time.sleep(2)

if 'Success' not in adb('install', '-r', sys.argv[1]): fail('kurulamadı')
adb('logcat', '-c')
adb('shell', 'monkey', '-p', P, '-c', 'android.intent.category.LAUNCHER', '1')
# Sürecin başlaması için bekle
for _ in range(60):
    if adb('shell', 'pidof', P).strip(): break
    time.sleep(1)
time.sleep(8)
# İlk açılış tanıtımı
wait('Kitabını ekle', 90); shot('0-tanitim'); tap('Atla')
wait('Kitap Ekle', 90); shot('1-kitaplar')
tap('Tekrar'); tap('Kelimeler'); tap('Notlar'); wait('Henüz not yok')
tap('Kitaplar'); tap('Lighthouse'); wait('1 / '); shot('2-okuyucu')
tap('fond'); wait('Biliyorum'); shot('3-sozluk')
tap('Kaydet'); swipe_up(); swipe_up(); tap('sari renk'); back()
tap('Sonraki'); tap('Aa'); wait('Görünüm'); shot('4-ayarlar'); tap('Sepya'); back()
# Sanal cihazda ses motoru olmayabilir: ya okuma başlamalı ya da uyarı çıkmalı
tap('Sesli oku'); time.sleep(4); shot('10-sesli')
if find('Seslendirme yapılamadı'):
    tap('Tamam')
else:
    wait('Yavaş'); tap('Tekrar: Kapalı'); wait('Tekrar: Cümle'); tap('Durdur')
tap('İçindekiler'); tap('Okumadan önce'); wait('Karta ekle', 60); shot('11-hazirlik'); tap('Karta ekle'); back()
tap('İçindekiler'); wait('Tahmini bitirme'); tap('Karakterler ve yerler'); wait('Büyük harfli', 60); shot('30-adlar'); back()
back(); wait('Kitap Ekle')
# Tekrar oyunu ve istatistik ekranı; bildirim modülü de denenir
tap('Tekrar'); tap('Çoktan seçmeli'); wait('Alıştırma'); shot('12-oyun'); tap('Kitaplar')
adb('shell', 'pm', 'grant', P, 'android.permission.POST_NOTIFICATIONS')
tap('İstatistik'); wait('Aylık ve yıllık karne'); shot('13-istatistik')
def reveal_up(text):
    for _ in range(9):
        if find(text): return
        swipe_up()
# Seviye testi: yanlış cevaplarla biter ve seviye uygulanır
reveal_up('Almanca'); tap('Almanca'); reveal_up('Seviyemi ölç'); tap('Seviyemi ölç'); wait('seviye testi'); shot('13-test')
for _ in range(2): reveal_up('Bilmiyorum'); tap('Bilmiyorum')
wait('Tahmini kelime'); tap('Bu seviyeyi kullan'); wait('Seviyemi ölç')
reveal_up('Günlük hatırlatma'); swipe_up()
# Kaydırmalı seçiciler: hedef ve hatırlatma saati
tap('+'); wait('Tamam'); shot('14-hedef'); tap('Tamam')
reveal_up('Açık'); tap('Açık'); reveal_up('Her gün'); wait('Her gün')
reveal_up('Kendin seç'); tap('Kendin seç'); wait('Tamam'); shot('15-saat'); tap('Tamam'); back(); wait('Kitap Ekle')
# Alıntı kartı: biçimler ve galeriye PNG kaydı
tap('Notlar'); tap('Kart'); wait('Alıntı kartı'); shot('16-kart')
# Defter çizgileri cihazın yazı ölçüleriyle hizalı mı: her boyutta görüntü alınır
def top():
    w, h = map(int, re.findall(r'(\d+)x(\d+)', adb('shell', 'wm', 'size'))[-1])
    for _ in range(4): adb('shell', 'input', 'swipe', str(w // 2), str(int(h * 0.3)), str(w // 2), str(int(h * 0.9)), '200')
    time.sleep(2)
reveal_up('Defter'); tap('Defter')
for shape in ['Kare', 'Dikey', 'Hikâye']:
    reveal_up(shape); tap(shape); top(); shot('16-defter-' + shape)
reveal_up('Dikey'); tap('Dikey'); top()
for style in ['Cam', 'Post-it', 'Defter', 'Manzara']:
    reveal_up(style); tap(style); shot('17-' + style)
for shape in ['Kare', 'Hikâye']:
    reveal_up(shape); tap(shape); shot('18-' + shape)
reveal_up('PNG olarak kaydet'); tap('PNG olarak kaydet'); wait('Galeriye kaydedildi', 60); shot('19-kaydedildi'); tap('Tamam'); back(); tap('Kitaplar'); wait('Kitap Ekle')

# Japonca: örnek hikâyede bir kelimeye dokun, JLPT analizini aç
def reveal_down(text):
    for _ in range(6):
        if clear(text): return
        swipe_up()
reveal_down('Japonca örnek'); tap('Japonca örnek'); wait('1 / ')
# Paragraf içinde birkaç noktaya dokun (nokta ve virgüle denk gelebilir)
box = next(n.get('bounds') for n in nodes() if '建物' in n.get('text', ''))
x1, y1, x2, y2 = map(int, re.findall(r'\d+', box))
for fx, fy in [(0.5, 0.5), (0.03, 0.15), (0.3, 0.5), (0.7, 0.5), (0.3, 0.2), (0.6, 0.8), (0.15, 0.8)]:
    adb('shell', 'input', 'tap', str(int(x1 + (x2 - x1) * fx)), str(int(y1 + (y2 - y1) * fy))); time.sleep(5)
    print('dokunma', fx, fy, box, bool(find('Biliyorum')))
    if find('Biliyorum'): break
wait('Biliyorum'); back()
# Baştaki 私 kanjili bir kelime
adb('shell', 'input', 'tap', str(x1 + 8), str(y1 + 12)); time.sleep(3)
wait('Biliyorum'); shot('7-japonca-sozluk'); wait('Kanji'); back()
tap('İçindekiler'); tap('zorluk analizi'); wait('Tahmini seviye: N'); shot('8-japonca-analiz'); back()
back(); wait('Kitaplar')

# Almanca, Fransızca, İspanyolca, İtalyanca, Portekizce örnekleri: bir kelimeye dokun, sözlük açılsın
def show(text):
    for _ in range(8):
        if clear(text): return
        swipe_up()
for name, starts in [('Almanca örnek', 'Anna steht'), ('Fransızca örnek', 'Claire se'), ('İspanyolca örnek', 'Lucía se'), ('İtalyanca örnek', 'Giulia si'), ('Portekizce örnek', 'Beatriz levanta')]:
    show(name); tap(name); wait('1 / ')
    box = next(n.get('bounds') for n in nodes() if starts in n.get('text', ''))
    x1, y1, x2, y2 = map(int, re.findall(r'\d+', box))
    for fx, fy in [(0.5, 0.5), (0.3, 0.3), (0.7, 0.3), (0.15, 0.8), (0.6, 0.6)]:
        adb('shell', 'input', 'tap', str(int(x1 + (x2 - x1) * fx)), str(int(y1 + (y2 - y1) * fy))); time.sleep(5)
        if find('Biliyorum'): break
    wait('Biliyorum'); shot('9-' + starts.split()[0]); back()
    tap('İçindekiler'); tap('zorluk analizi'); wait('Tahmini seviye:'); back()
    back(); wait('Kitaplar')

if '--online' in sys.argv:
    for _ in range(8):
        w, h = map(int, re.findall(r'(\d+)x(\d+)', adb('shell', 'wm', 'size'))[-1])
        adb('shell', 'input', 'swipe', str(w // 2), str(int(h * 0.3)), str(w // 2), str(int(h * 0.8)), '200')
    tap('Kitap bul')
    def reveal(text):
        for _ in range(8):
            if find(text): return
            swipe_up()
    reveal('Örn. Sherlock'); tap('Örn. Sherlock')
    adb('shell', 'input', 'text', 'Robinson'); adb('shell', 'input', 'keyevent', '66'); time.sleep(3)
    for _ in range(45):
        swipe_up()
        if find('İndir ve ekle'): break
        if find('Arama yapılamadı'): fail('arama sunucudan yanıt alamadı')
        time.sleep(1)
    shot('5-arama'); tap('İndir ve ekle'); wait('Eklendi', 90); shot('6-indirildi')

# Sesli kitap indirme: küçük dosyalı deneme kitabı doğrudan uygulama deposuna yazılır
def seed():
    import json, shlex
    url = 'https://raw.githubusercontent.com/omer-alp-baser/kelime-okur/main/scripts/deneme-ses.wav'
    book = {'id': '1', 'title': 'Deneme', 'status': 'todo', 'lang': 'en',
            'audio': {'id': '1', 'seconds': 80, 'sections': [{'title': str(i), 'url': url, 'seconds': 40} for i in (1, 2)]}}
    sql = ''.join("insert or replace into catalystLocalStorage(key,value) values('%s','%s');" % (k, json.dumps(v))
                  for k, v in [('books', [book])])
    adb('shell', 'am', 'force-stop', P); adb('root'); time.sleep(5); adb('wait-for-device')
    out = subprocess.run(['adb', 'shell', f'sqlite3 /data/data/{P}/databases/RKStorage {shlex.quote(sql)} && echo TAMAM'], capture_output=True, text=True)
    if 'TAMAM' not in out.stdout: fail('deneme kitabı yazılamadı: ' + out.stdout + out.stderr)
    # Kitap metni ayrı dosyada durur; sahibi uygulama olmalı
    files = f'/data/data/{P}/files'
    text = shlex.quote(json.dumps(['A short story.']))
    out = subprocess.run(['adb', 'shell', f'echo {text} > {files}/book-1.json && chown $(stat -c %u:%g {files}) {files}/book-1.json && restorecon {files}/book-1.json && echo TAMAM'], capture_output=True, text=True)
    if 'TAMAM' not in out.stdout: fail('deneme metni yazılamadı: ' + out.stdout + out.stderr)
    adb('shell', 'monkey', '-p', P, '-c', 'android.intent.category.LAUNCHER', '1'); time.sleep(8)

seed()
tap('Deneme sesli kitap', 60); shot('20-sesli-kitap'); 
# "Yükle" açıklama metninde de geçtiği için düğme birebir aranır
button = next((n for n in nodes() if n.get('text') == 'Yükle'), None)
if button is None: fail('Yükle düğmesi yok')
x1, y1, x2, y2 = map(int, re.findall(r'\d+', button.get('bounds')))
adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2)); time.sleep(2); shot('21-iniyor')
wait('Sesli kitap indirildi', 90); shot('22-indi'); back()
# Arka planda dinleme: ana ekrandayken çalmalı ve sonraki bölüme kendiliğinden geçmeli
tap('Deneme'); tap('Sesli oku')
# Çalarken ekran sürekli değiştiği için arayüz okunmaz; tuşlar ve sistem kayıtlarıyla denetlenir
time.sleep(3); shot('24-dinleme')
adb('shell', 'input', 'keyevent', '3'); time.sleep(48)
sessions = adb('shell', 'dumpsys', 'media_session')
print('\n'.join(l for l in sessions.splitlines() if P in l or 'state=PlaybackState' in l))
if P not in sessions: fail('kilit ekranı oturumu yok')
for dugme in ['Hız', 'Sonraki bölüm']:
    if f"mName='{dugme}" not in sessions: fail(f'kilit ekraninda {dugme} dugmesi yok')
shot('25-arka-plan'); adb('shell', 'cmd', 'statusbar', 'expand-notifications'); time.sleep(3); shot('26-bildirim'); adb('shell', 'cmd', 'statusbar', 'collapse')
adb('shell', 'input', 'keyevent', '127'); time.sleep(2)  # sistemden duraklat
adb('shell', 'monkey', '-p', P, '-c', 'android.intent.category.LAUNCHER', '1'); time.sleep(3)
wait('2/2', 20); wait('Sesi sürdür', 10); shot('27-ikinci-bolum'); back()
if 'WordWidget' not in adb('shell', 'dumpsys', 'appwidget'): fail('widget kayıtlı değil')
tap('İstatistik'); wait('ana ekrana ekle'); tap('ana ekrana ekle')
def pin_button():
    for n in nodes():
        label = (n.get('text') or n.get('content-desc') or '').lower()
        if label in ('add to home screen', 'add automatically', 'add'):
            x1, y1, x2, y2 = map(int, re.findall(r'\d+', n.get('bounds')))
            return (x1 + x2) // 2, (y1 + y2) // 2
time.sleep(3); pin = pin_button(); shot('28-widget-onizleme')
# Pencerede önizleme çizilemezse hata yazısı çıkar
if find("Couldn't add widget") or find("Problem loading widget") or find("load widget"): fail('widget onizlemesi bos')
if not pin:
    print('EKRAN pin:', [(n.get('package'), n.get('text') or n.get('content-desc')) for n in nodes() if n.get('text') or n.get('content-desc')])
    fail('widget ekleme penceresi bulunamadi')
adb('shell', 'input', 'tap', str(pin[0]), str(pin[1])); time.sleep(3)
adb('shell', 'input', 'keyevent', '3'); time.sleep(3); shot('29-widget')
for metin in ['Kelime Okur', 'Bugün 0 / 10 dk']:
    if not find(metin) and not (metin.startswith('Bugün') and find('/ 10 dk')):
        print('EKRAN ana:', [n.get('text') or n.get('content-desc') for n in nodes() if n.get('text') or n.get('content-desc')])
        fail(f'widget icinde "{metin}" yok')
print('EKRAN widget:', [n.get('text') for n in nodes() if n.get('text')])
adb('shell', 'monkey', '-p', P, '-c', 'android.intent.category.LAUNCHER', '1'); time.sleep(3)
shot('31-istatistik')
tap('Aylık ve yıllık karne'); wait('Okuma karnesi'); shot('28-karne'); back(); back()
tap('Deneme sesli kitap'); tap('Kaydı sil'); wait('Yüklemek istiyor'); back()
# Arama kutusu kartları aşağı ittiği için düğme alt menünün arkasında kalabilir
reveal_down('Deneme seçenekleri'); tap('Deneme seçenekleri'); tap('Kapak tasarımları'); shot('23-tasarimlar'); tap('Tasarım: Alpler'); wait('Gün batımı'); tap('Tasarım: Alpler'); wait('Gece'); shot('23-gece'); back()
# Başka uygulamadan paylaşılan metin kitap olarak eklenmeli (uygulama açıkken)
adb('shell', "am start -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'PaylasimDenemesi' -n " + P + "/.MainActivity")
wait('Kitaplığa eklendi', 40); shot('32-paylasim'); tap('Tamam'); wait('PaylasimDenemesi')

# Otomatik eşitleme: giriş konuşmalı bir kayıt, önsözlü bir kitapta doğru yeri bulmalı (model internetten iner)
def seed_speech():
    import json, shlex
    story = open('scripts/deneme-konusma.txt').read().split('\n\n')
    book = {'id': '2', 'title': 'Eslesme', 'status': 'todo', 'lang': 'en', 'audioReady': True, 'voice': 'book',
            'audio': {'id': '2', 'seconds': 50, 'sections': [{'title': '1', 'url': '', 'seconds': 50}]}}
    adb('shell', 'am', 'force-stop', P)
    files = f'/data/data/{P}/files'
    sql = "insert or replace into catalystLocalStorage(key,value) values('books','%s');" % json.dumps([book])
    with open('/tmp/book-2.json', 'w') as f: json.dump(story[1:], f)
    adb('push', '/tmp/book-2.json', '/data/local/tmp/book-2.json')
    adb('push', 'scripts/deneme-konusma.mp3', '/data/local/tmp/konusma.mp3')
    cmd = (f'sqlite3 /data/data/{P}/databases/RKStorage {shlex.quote(sql)} && mkdir -p {files}/audio-2 && '
           f'cp /data/local/tmp/book-2.json {files}/book-2.json && cp /data/local/tmp/konusma.mp3 {files}/audio-2/0.mp3 && '
           f'chown -R $(stat -c %u:%g {files}) {files}/book-2.json {files}/audio-2 && restorecon -R {files} && echo TAMAM')
    out = subprocess.run(['adb', 'shell', cmd], capture_output=True, text=True)
    if 'TAMAM' not in out.stdout: fail('konusma kitabi yazilamadi: ' + out.stdout + out.stderr)
    adb('shell', 'monkey', '-p', P, '-c', 'android.intent.category.LAUNCHER', '1'); time.sleep(8)

seed_speech()
tap('Eslesme', 60); wait('1 / '); tap('Sesli oku'); time.sleep(3)
adb('shell', 'input', 'keyevent', '127'); time.sleep(2)
# Oynatıcı bildirimi uygulamanın kendi durum çubuğu simgesini kullanmalı
def check_icon():
    import glob
    aapt = sorted(glob.glob(os.environ.get('ANDROID_HOME', '') + '/build-tools/*/aapt2'))
    res = aapt and subprocess.run([aapt[-1], 'dump', 'resources', sys.argv[1]], capture_output=True, text=True, errors='replace').stdout
    want = re.search(r'resource (0x[0-9a-f]+) drawable/ic_kelime\b', res or '')
    got = re.findall(r'pkg=com\.kelimeokur\.app id=(0x[0-9a-f]+)', adb('shell', 'dumpsys', 'notification', '--noredact'))
    print('EKRAN: bildirim simgesi beklenen', want and want.group(1), 'gorulen', got)
    if want and got and int(want.group(1), 16) not in [int(g, 16) for g in got]: fail('bildirim simgesi yanlis')

check_icon()
# Oynatıcı küçülüp büyüyebilmeli
tap('Oynatıcıyı küçült'); wait('Oynatıcıyı büyüt'); shot('33-kucuk')
if find('Uyku'): fail('oynatici kuculmedi')
tap('Oynatıcıyı büyüt'); wait('Uyku')
tap('Otomatik eşitle'); shot('33-model-onayi')
tap('Modeli indir')
started = time.time(); wait('Eşitlendi', 420); shot('34-esitlendi')
print('EKRAN: otomatik esitleme', round(time.time() - started), 'saniye')

# Basılı tutup sürükleyerek çizme ve not ekleme
back(); tap('Durdur'); time.sleep(2)
box = next((n.get('bounds') for n in nodes() if 'A note on this' in n.get('text', '')), None)
if box is None: fail('paragraf bulunamadi')
x1, y1, x2, y2 = map(int, re.findall(r'\d+', box))
def finger(action, x, y): adb('shell', 'input', 'motionevent', action, str(int(x)), str(int(y)))
finger('DOWN', x1 + 35, y1 + 20); time.sleep(1.2)
for k in range(1, 6): finger('MOVE', x1 + 35 + (x2 - x1 - 160) * k / 5, y1 + 20 + 60 * k / 5); time.sleep(0.2)
time.sleep(1); finger('UP', x2 - 100, y1 + 80); time.sleep(2); shot('35-secim')
tap('Not ekle'); time.sleep(2); adb('shell', 'input', 'text', 'denemenotu'); time.sleep(2); shot('36-not')
back()  # klavyeyi kapat; klavye yoksa geri tuşu notu kaydedip pencereyi kapatır
if find('Kaydet'): tap('Kaydet')
wait('✎'); shot('37-cizili')

# Alıştırmalar: cümle kurma açılır, gölgelemede mikrofon kaydı modele kadar gider (sanal mikrofon sessizdir)
back(); wait('Kitap Ekle'); adb('shell', 'pm', 'grant', P, 'android.permission.RECORD_AUDIO')
tap('Tekrar'); tap('Alıştırmalar')
def reach(text):
    for _ in range(9):
        if clear(text): return
        swipe_up()
reach('Cümle kurma'); tap('Cümle kurma'); wait('Kelimelere sırayla', 60); shot('38-kurma'); back()
wait('Alıştırmalar'); tap('Kart tekrarı'); tap('Alıştırmalar')
reach('Gölgeleme'); tap('Gölgeleme'); wait('Dinle, sonra', 60)
reach('Konuş'); tap('Konuş'); time.sleep(4); reach('Bitirdim'); shot('39-kayit'); tap('Bitirdim')
wait('Bir daha söyle', 180); shot('40-golge')
print('BASARILI')
