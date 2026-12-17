"""Manual da app: bloco «Mexer num mini PC Windows» na ajuda de Ecrãs (tecla M, voltar ao ecrã, 15 minutos).
Corre: python3 test/e2e/manual_mini_pc.py"""
import subprocess, os, time, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
data = tempfile.mkdtemp(); port = 8799
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='T', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json')
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
time.sleep(1.5); B = 'http://127.0.0.1:%d' % port
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
try:
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        for w in (1280, 390):
            pg = br.new_context(viewport={'width': w, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(B + '/app/'); pg.wait_for_timeout(1500)
            pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12'); pg.click('form[data-form=login] button[type=submit]')
            pg.wait_for_selector('[data-a=nav][data-v=ecras]'); pg.click('[data-a=nav][data-v=ecras]'); pg.wait_for_timeout(600)
            pg.click('[data-a=help]'); pg.wait_for_timeout(500)
            chips = pg.locator('[data-a=help-tab]')
            alvo = None
            for i in range(chips.count()):
                if 'mini pc windows' in chips.nth(i).inner_text().lower(): alvo = i
            ok('%d: a ajuda de Ecrãs tem o separador «Mexer num mini PC Windows»' % w, alvo is not None)
            if alvo is not None:
                chips.nth(alvo).click(); pg.wait_for_timeout(300)
                t = pg.inner_text('#modal-root')
                ok('%d: explica a tecla M, o atalho e os 15 minutos' % w, 'tecla M' in t and 'Voltar ao ecra Enif' in t and '15\u00a0minutos' in t)
                ok('%d: avisa que é só para mini PC Windows' % w, 'Android' in t)
            ov = pg.evaluate('document.documentElement.scrollWidth-window.innerWidth'); ok('%d: sem scroll horizontal' % w, ov <= 0)
        ok('zero erros JS', not errs)
        br.close()
finally:
    srv.terminate()
print('\nFALHAS', fails)
raise SystemExit(1 if fails else 0)
