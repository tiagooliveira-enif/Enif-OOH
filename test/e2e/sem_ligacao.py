# Página «Sem ligação»: com o servidor inacessível a app mostra a página própria e volta sozinha quando há rede.
import sys, os, time, subprocess, urllib.request, json, tempfile, shutil
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PORT = 8791
res = []
def ok(n, c): res.append((n, bool(c))); print(('PASS ' if c else 'FAIL ') + n)
d = tempfile.mkdtemp()
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=d, ADMIN_NAME='Tiago', ADMIN_EMAIL='t@enif.pt', ADMIN_PASS='palavra-passe-longa', PORT=str(PORT))
sv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
B = 'http://127.0.0.1:%d' % PORT
for _ in range(60):
    try: urllib.request.urlopen(B + '/app/offline.html'); break
    except Exception: time.sleep(.25)
try:
    r = urllib.request.urlopen(B + '/app/offline.html')
    ok('offline.html é servido', r.status == 200 and b'Sem liga' in r.read())
    with sync_playwright() as p:
        br = p.chromium.launch()
        ctx = br.new_context(viewport={'width': 390, 'height': 800})
        errs = []
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#login:not([hidden]), #app', state='attached'); time.sleep(1)
        pg.evaluate("navigator.serviceWorker.ready")
        ok('o service worker fica registado sem ativar os avisos', pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>!!(r&&r.active))"))
        pg.reload(); time.sleep(1)
        ctx.set_offline(True)
        try: pg.goto(B + '/app/')
        except Exception: pass
        time.sleep(1)
        ok('sem rede aparece «Sem ligação»', 'Sem ligação' in pg.inner_text('body'))
        ok('tem o botão «Tentar de novo»', pg.locator('#b').count() == 1)
        ok('sem scroll lateral', pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        ctx.set_offline(False)
        pg.click('#b'); time.sleep(2.5)
        ok('com rede volta à app', 'Sem ligação' not in pg.inner_text('body') and pg.locator('#login, #app').count() >= 1)
        ok('sem erros na página', not errs)
        br.close()
finally:
    sv.terminate(); shutil.rmtree(d, ignore_errors=True)
print('FALHAS:', sum(1 for _, c in res if not c))
