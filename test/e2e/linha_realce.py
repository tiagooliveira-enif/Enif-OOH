"""Realce da linha das tabelas ao passar o rato (computador). Corre: python3 test/e2e/linha_realce.py"""
import subprocess, os, time, tempfile, json, urllib.request
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8813
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='Tiago Oliveira', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json')
B = 'http://127.0.0.1:%d' % port
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT); time.sleep(1.5)
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
try:
    h = {'Content-Type': 'application/json'}
    tok = json.loads(urllib.request.urlopen(urllib.request.Request(B + '/api/login', data=json.dumps({'email': 't@x.pt', 'pass': 'segredo12'}).encode(), headers=h)).read())['token']
    h['Authorization'] = 'Bearer ' + tok
    base = {'venue': 'Fórum do Minho', 'city': 'Braga', 'spot': 'Restauração', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 4, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': '', 'pop': None}}
    ops = [{'op': 'put', 'coll': 'screens', 'id': 'ECR-%03d' % i, 'doc': dict(base, id='ECR-%03d' % i)} for i in range(1, 6)]
    ops += [{'op': 'put', 'coll': 'campaigns', 'id': 'C%d' % i, 'doc': {'id': 'C%d' % i, 'name': 'Campanha %d' % i, 'client': 'Cliente', 'venues': ['Fórum do Minho'], 'start': '2020-01-01', 'end': '2099-01-01', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': 1 + i % 5, 'items': [], 'sector': '', 'sales': '', 'pauses': []}} for i in range(3)]
    urllib.request.urlopen(urllib.request.Request(B + '/api/sync', data=json.dumps({'ops': ops}).encode(), headers=h, method='POST'))
    with sync_playwright() as p:
        br = p.chromium.launch()
        for theme in ('dark', 'light'):
            ctx = br.new_context(viewport={'width': 1280, 'height': 760}, color_scheme=theme); errs = []
            pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
            pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=painel]', state='attached'); time.sleep(1)
            pg.evaluate("document.querySelector('#view').insertAdjacentHTML('beforeend','<div class=\"card\" id=\"tt\"><table class=\"tbl\"><tbody><tr><td id=\"tc\">linha de teste</td></tr></tbody></table></div>')")
            n = pg.evaluate("document.querySelectorAll('#tt .tbl tbody tr').length")
            ok(theme + ' há linha de tabela de teste (%d)' % n, n == 1)
            antes = pg.evaluate("getComputedStyle(document.querySelector('#tc')).backgroundColor")
            pg.hover('#tc'); time.sleep(0.3)
            depois = pg.evaluate("getComputedStyle(document.querySelector('#tc')).backgroundColor")
            ok(theme + ' a linha fica realçada ao passar o rato (%s → %s)' % (antes, depois), antes != depois)
            ok(theme + ' sem erros', not errs)
            ctx.close()
        br.close()
finally:
    srv.terminate()
print('FALHAS: %d' % len(fails)); raise SystemExit(1 if fails else 0)
