"""Formulário da campanha: as explicações ficam escondidas e abrem com o «i» ao lado do título do campo.
Corre: python3 test/e2e/explicacoes.py"""
import subprocess, os, json, time, urllib.request, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8793
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='T', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json')
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT); time.sleep(1.5)
B = 'http://127.0.0.1:%d' % port
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
try:
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1440, 'height': 1400}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
        pg.click('[data-a=nav][data-v=campanhas]'); time.sleep(.8)
        pg.click('[data-a=new-camp]'); pg.wait_for_selector('form[data-form=campaign]'); time.sleep(.5)
        vis = lambda: pg.evaluate("[...document.querySelectorAll('form[data-form=campaign] .hint-x')].filter(e => e.offsetParent !== null).length")
        n = pg.locator('form[data-form=campaign] .hx-i').count()
        ok('há vários «i» no formulário (um por explicação)', n >= 5)
        ok('as explicações começam escondidas', vis() == 0)
        ok('o «i» está na linha do título do campo', pg.evaluate("[...document.querySelectorAll('form[data-form=campaign] .hx-i')].every(b => b.parentNode.matches('label, .lab'))"))
        pg.locator('form[data-form=campaign] .hx-i').first.click(); time.sleep(.2)
        ok('o «i» abre só a explicação desse campo', vis() == 1 and pg.locator('form[data-form=campaign] .hx-i').first.get_attribute('aria-expanded') == 'true')
        pg.locator('form[data-form=campaign] .hx-i').nth(1).click(); time.sleep(.2)
        ok('podem estar várias abertas', vis() == 2)
        pg.locator('form[data-form=campaign] .hx-i').first.click(); time.sleep(.2)
        ok('carregar outra vez esconde', vis() == 1)
        ok('sem erros de script', not errs)
        pg.keyboard.press('Escape'); time.sleep(.3)
        pg.click('[data-a=nav][data-v=ecras]'); time.sleep(.6); pg.click('[data-a=new-screen]'); time.sleep(.5)
        ok('Novo ecrã: o «i» do máximo de campanhas abre a explicação', pg.locator('#modal-root .hx-i').count() >= 1 and 'Quantas campanhas entram' not in pg.inner_text('#modal-root'))
        pg.locator('#modal-root .hx-i').first.click(); time.sleep(.2)
        ok('Novo ecrã: aparece ao carregar', 'Quantas campanhas entram' in pg.inner_text('#modal-root'))
        pg.keyboard.press('Escape'); time.sleep(.3)
        pg.click('[data-a=nav][data-v=utilizadores]'); time.sleep(.6); pg.click('[data-a=new-user]'); time.sleep(.5)
        ok('Novo utilizador: a explicação da palavra-passe está escondida', pg.locator('#modal-root .hx-i').count() >= 1 and 'Só o administrador pode mudar' not in pg.inner_text('#modal-root'))
        pg.keyboard.press('Escape'); time.sleep(.3)
        ok('sem erros de script (formulários novos)', not errs)
        br.close()
finally:
    srv.terminate()
print('FALHAS:', len(fails)); raise SystemExit(1 if fails else 0)
