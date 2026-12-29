"""Painel: o cartão «Sugestões da IA» só tem o destaque dourado quando há sugestões; o fio de luz dos cartões desvanece nas pontas."""
import subprocess, os, time, tempfile, urllib.request
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8792
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='Tiago', ADMIN_EMAIL='t@enif.pt', ADMIN_PASS='palavra-passe-longa', PORT=str(port))
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
B = 'http://127.0.0.1:%d' % port
for _ in range(60):
    try: urllib.request.urlopen(B + '/app/'); break
    except Exception: time.sleep(.25)
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
try:
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        for th in ('dark', 'light'):
            ctx = br.new_context(viewport={'width': 1280, 'height': 820}, color_scheme=th); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@enif.pt'); pg.fill('#lg-pass', 'palavra-passe-longa')
            pg.click('form[data-form=login] button[type=submit]')
            pg.wait_for_selector('.pn-ai', timeout=15000); time.sleep(.8)
            ok(th + ': sem sugestões o cartão da IA é normal', pg.evaluate("!document.querySelector('.pn-ai').classList.contains('has')"))
            ok(th + ': sem sugestões não há borda dourada', pg.evaluate("getComputedStyle(document.querySelector('.pn-ai')).borderTopColor") == pg.evaluate("getComputedStyle(document.querySelector('.pn-play')).borderTopColor"))
            pg.evaluate("document.querySelector('.pn-ai').classList.add('has')")
            ok(th + ': com sugestões a borda fica dourada', pg.evaluate("getComputedStyle(document.querySelector('.pn-ai')).borderTopColor").startswith('rgba(255, 200, 40'))
            ok(th + ': os cartões têm o fio de luz (sem sombra interior)', 'inset' not in pg.evaluate("getComputedStyle(document.querySelector('.pn-play')).boxShadow") and 'linear-gradient' in pg.evaluate("getComputedStyle(document.querySelector('.pn-play')).backgroundImage"))
            ctx.close()
        ok('sem erros na página', not errs)
        br.close()
finally:
    srv.terminate()
print('FALHAS:', len(fails))
