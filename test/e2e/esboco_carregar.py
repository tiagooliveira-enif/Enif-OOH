"""Esboço cinzento nos Relatórios enquanto os dados chegam, e algarismos de largura igual.
Corre: python3 test/e2e/esboco_carregar.py"""
import subprocess, os, time, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8812
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='Tiago Oliveira', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json')
B = 'http://127.0.0.1:%d' % port
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT); time.sleep(1.5)
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
try:
    with sync_playwright() as p:
        br = p.chromium.launch()
        for nome, vp, mob in (('1280', {'width': 1280, 'height': 760}, False), ('390', {'width': 390, 'height': 844}, True)):
            ctx = br.new_context(viewport=vp, is_mobile=mob, has_touch=mob); errs = []
            pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            def lento(route):
                pg.wait_for_timeout(1500); route.continue_()
            pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
            pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=relatorios]', state='attached'); time.sleep(1)
            pg.route('**/api/plays*', lento)
            pg.evaluate("[...document.querySelectorAll('[data-a=nav]')].find(e=>e.dataset.v==='relatorios').click()"); pg.wait_for_timeout(400)
            ok(nome + ' esboço visível enquanto carrega', pg.evaluate("document.querySelectorAll('.sk').length") >= 5)
            ok(nome + ' esboço sem scroll horizontal', pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
            pg.wait_for_timeout(2500)
            ok(nome + ' esboço sai quando os dados chegam', pg.evaluate("document.querySelectorAll('.sk').length") == 0)
            ok(nome + ' algarismos de largura igual', pg.evaluate("getComputedStyle(document.querySelector('#view')).fontVariantNumeric") == 'tabular-nums')
            ok(nome + ' sem erros na página', not errs)
            ctx.close()
        br.close()
finally:
    srv.terminate()
print('FALHAS: %d' % len(fails)); raise SystemExit(1 if fails else 0)
