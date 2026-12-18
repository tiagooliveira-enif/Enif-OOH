"""Janela de entrada: frase «Plataforma interna de gestão de ecrãs digitais».
Corre: python3 test/e2e/entrada_texto.py"""
import subprocess, os, time
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
import tempfile
data = tempfile.mkdtemp(); port = 8801
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='T', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json')
B = 'http://127.0.0.1:%d' % port
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT); time.sleep(1.5)
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
try:
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        for w in (1280, 390):
            pg = br.new_context(viewport={'width': w, 'height': 800}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); time.sleep(.3)
            t = pg.inner_text('.login-card')
            ok('%d px: «Plataforma interna de gestão de ecrãs digitais» (%s)' % (w, t.split('\n')[2] if len(t.split('\n')) > 2 else t), 'Plataforma interna de gestão de ecrãs digitais' in t)
            ok('%d px: sem scroll horizontal' % w, pg.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1"))
        ok('sem erros na página', not errs)
        br.close()
finally:
    srv.terminate()
print('FALHAS: %d' % len(fails)); raise SystemExit(1 if fails else 0)
