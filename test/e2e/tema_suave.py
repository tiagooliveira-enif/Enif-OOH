"""Mudança de tema suave (0,14 s) que desliga sozinha. Corre: python3 test/e2e/tema_suave.py"""
import subprocess, os, time, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8814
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
            pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
            pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=painel]', state='attached'); time.sleep(1)
            pg.evaluate("document.querySelector('[data-a=theme][data-m=light]').click()")
            ok(nome + ' durante a troca a classe está ligada', pg.evaluate("document.documentElement.classList.contains('th-fade')"))
            ok(nome + ' tema claro aplicado', pg.evaluate("document.documentElement.getAttribute('data-theme')") == 'light')
            time.sleep(0.5)
            ok(nome + ' a classe desliga sozinha', not pg.evaluate("document.documentElement.classList.contains('th-fade')"))
            pg.evaluate("document.querySelector('[data-a=theme][data-m=dark]').click()"); time.sleep(0.5)
            ok(nome + ' volta ao escuro', pg.evaluate("document.documentElement.getAttribute('data-theme')") == 'dark')
            tc = lambda: pg.evaluate("[...document.querySelectorAll('meta[name=theme-color]')].map(m => m.content)")
            ok(nome + ' cor da barra: escuro com o tema escuro', set(tc()) == {'#0a0b0e'})
            pg.evaluate("document.querySelector('[data-a=theme][data-m=light]').click()"); time.sleep(0.4)
            ok(nome + ' cor da barra: cinza claro com o tema claro', set(tc()) == {'#eef0f3'})
            pg.evaluate("document.querySelector('[data-a=theme][data-m=auto]').click()"); time.sleep(0.4)
            ok(nome + ' cor da barra: em automático acompanha o sistema (claro)', set(tc()) == {'#eef0f3'})
            ok(nome + ' sem erros', not errs)
            ctx.close()
        br.close()
finally:
    srv.terminate()
print('FALHAS: %d' % len(fails)); raise SystemExit(1 if fails else 0)
