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


def log(): print('LOG:', adb('logcat', '-d', '-s', 'ReactNativeJS:*')[-1500:]); adb('logcat', '-c')
def state(name): print('DURUM', name, [n.get('text')[:40] for n in nodes() if n.get('text') and len(n.get('text')) > 1][:16]); log()
def finger(action, x, y): adb('shell', 'input', 'motionevent', action, str(int(x)), str(int(y)))
def drag(name):
    box = next(n.get('bounds') for n in nodes() if 'A note on this' in n.get('text', ''))
    x1, y1, x2, y2 = map(int, re.findall(r'\d+', box))
    print('KUTU', name, box)
    adb('logcat', '-c')
    finger('DOWN', x1 + 60, y1 + 20); time.sleep(1.2)
    for k in range(1, 6): finger('MOVE', x1 + 60 + (x2 - x1 - 160) * k / 5, y1 + 20 + 60 * k / 5); time.sleep(0.2)
    time.sleep(1); finger('UP', x2 - 100, y1 + 80); time.sleep(3); state(name)
    if find('Not ekle'): back()
if 'Success' not in adb('install', '-r', sys.argv[1]): fail('kurulamadi')
adb('shell', 'monkey', '-p', P, '-c', 'android.intent.category.LAUNCHER', '1'); time.sleep(12)
wait('Kitabını ekle', 90); tap('Atla'); wait('Kitap Ekle', 90)
adb('root'); time.sleep(5); adb('wait-for-device')
seed_speech()
tap('Eslesme', 60); wait('1 / '); time.sleep(2)
drag('once')
tap('Sesli oku'); time.sleep(3); adb('shell', 'input', 'keyevent', '127'); time.sleep(2)
tap('Otomatik eşitle'); wait('Modeli indir'); back(); state('modal-kapandi')
tap('Durdur'); time.sleep(2)
drag('sesten-sonra')
time.sleep(20)
drag('bekledikten-sonra')
print('BITTI')
