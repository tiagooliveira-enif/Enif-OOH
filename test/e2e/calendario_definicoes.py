"""Painel › Calendário: com o calendário ligado, o texto «Lê só eventos…» e o campo «Palavra» ficam numa linha recolhida («Definições»), fechada por defeito.
Corre: python3 test/e2e/calendario_definicoes.py"""
import subprocess, os, json, time, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8835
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
        for configured in (True, False):
            pg = br.new_context(viewport={'width': 1440, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.route('**/api/calendar', lambda r: r.fulfill(json={'configured': configured, 'kw': 'SPOTS DIGITAIS', 'warnHours': 48, 'events': []}) if r.request.method == 'GET' else r.continue_())
            pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
            pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('.cal-card'); time.sleep(1)
            if configured:
                ok('calendário ligado: existe só a setinha (com a dica «Definições do calendário»), fechada', pg.locator('.cal-set').count() == 1 and pg.get_attribute('.cal-set > summary', 'aria-label') == 'Definições do calendário' and pg.inner_text('.cal-set > summary').strip() == '' and pg.get_attribute('.cal-set', 'open') is None)
                ok('fechada, o texto «Lê só eventos…» e o campo «Palavra» não se veem', not pg.locator('.cal-info').is_visible() and not pg.locator('#cal-kw').is_visible())
                pg.click('.cal-set > summary'); time.sleep(.3)
                ok('aberta, mostra o texto e o campo da palavra', pg.locator('.cal-info').is_visible() and pg.locator('#cal-kw').is_visible() and 'SPOTS DIGITAIS' in pg.input_value('#cal-kw'))
            else:
                ok('calendário por ligar: não há «Definições» e a explicação continua visível', pg.locator('.cal-set').count() == 0 and pg.locator('.cal-info').is_visible())
        ok('sem erros na página', not errs)
        br.close()
finally:
    srv.terminate()
print('\n%d falhas' % len(fails) if fails else '\nTUDO OK')
raise SystemExit(1 if fails else 0)
