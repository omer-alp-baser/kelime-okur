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


def log(): print('LOG:', adb('logcat', '-d', '-s', 'ReactNativeJS:*')[-2500:]); adb('logcat', '-c')
def state(name): print('DURUM', name, [n.get('text') for n in nodes() if n.get('text') and len(n.get('text')) > 1][:14]); log()
if 'Success' not in adb('install', '-r', sys.argv[1]): fail('kurulamadi')
adb('shell', 'monkey', '-p', P, '-c', 'android.intent.category.LAUNCHER', '1'); time.sleep(12)
wait('Kitabını ekle', 90); tap('Atla')
def finger(action, x, y): adb('shell', 'input', 'motionevent', action, str(int(x)), str(int(y)))
for mode in ['tut', 'motionevent', 'draganddrop']:
    wait('Kitap Ekle', 90); tap('Lighthouse'); wait('1 / '); time.sleep(2); adb('logcat', '-c')
    box = next(n.get('bounds') for n in nodes() if 'Clara had never' in n.get('text', ''))
    x1, y1, x2, y2 = map(int, re.findall(r'\d+', box))
    x, y, ex, ey = x1 + 60, y1 + 20, x2 - 120, y1 + 90
    print('KUTU', box)
    if mode == 'tut': adb('shell', 'input', 'swipe', str(x), str(y), str(x), str(y), '1500')
    elif mode == 'draganddrop': adb('shell', 'input', 'draganddrop', str(x), str(y), str(ex), str(ey), '4000')
    else:
        finger('DOWN', x, y); time.sleep(1.2)
        for k in range(1, 6): finger('MOVE', x + (ex - x) * k / 5, y + (ey - y) * k / 5); time.sleep(0.2)
        time.sleep(1); finger('UP', ex, ey)
    time.sleep(3); state(mode)
    back()
    if not find('Kitap Ekle'): back()
print('BITTI')
