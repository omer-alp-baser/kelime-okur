# Tanıtım sayfası (site/) ve uygulamanın web sürümünü (app/) tek klasörde toplar.
# Kullanım: python3 scripts/build-site.py <çıktı klasörü>
import json, pathlib, shutil, subprocess, sys

BASE = '/kelime-okur/app'
out = pathlib.Path(sys.argv[1]).resolve()
shutil.rmtree(out, ignore_errors=True)
shutil.copytree('site', out)

# Alt klasörde yayınlandığı için dosya yolları baseUrl ile üretilir (APK'yı etkilemez)
config = pathlib.Path('app.json')
original = config.read_text(encoding='utf-8')
app = json.loads(original)
app['expo'].setdefault('experiments', {})['baseUrl'] = BASE
config.write_text(json.dumps(app, ensure_ascii=False, indent=2), encoding='utf-8')
try:
    subprocess.run(['npx', 'expo', 'export', '--platform', 'web', '--output-dir', str(out / 'app')], check=True)
finally:
    config.write_text(original, encoding='utf-8')

shutil.copy('web/sw.js', out / 'app' / 'sw.js')
shutil.copy('assets/icon.png', out / 'app' / 'icon.png')
shutil.copy('assets/icon.png', out / 'icon.png')
(out / 'app' / 'manifest.json').write_text(json.dumps({
    'name': 'Kelime Okur', 'short_name': 'Kelime Okur', 'lang': 'tr', 'start_url': BASE + '/', 'scope': BASE + '/',
    'display': 'standalone', 'background_color': '#F4F3EE', 'theme_color': '#175B46',
    'icons': [{'src': 'icon.png', 'sizes': '1024x1024', 'type': 'image/png'}],
}, ensure_ascii=False), encoding='utf-8')

page = out / 'app' / 'index.html'
html = page.read_text(encoding='utf-8')
head = f'''<link rel="manifest" href="{BASE}/manifest.json">
<link rel="apple-touch-icon" href="{BASE}/icon.png">
<meta name="theme-color" content="#175B46">
<style>body{{background:#F4F3EE}}#root{{max-width:640px;margin:0 auto}}
#bekle{{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font-family:sans-serif;color:#175B46}}
#root:not(:empty)~#bekle{{display:none}}</style>
</head>'''
tail = f'''<div id="bekle">Kelime Okur yükleniyor…<br>İlk açılışta sözlükler indiği için biraz sürebilir.</div>
<script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('{BASE}/sw.js');</script>
</body>'''
assert '</head>' in html and '</body>' in html
page.write_text(html.replace('</head>', head).replace('</body>', tail).replace('lang="en"', 'lang="tr"'), encoding='utf-8')
