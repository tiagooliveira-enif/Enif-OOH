"""Calendário do mês: «+N mais» abre a semana e «Mostrar menos» aparece dentro do próprio dia (não numa barra a toda a largura).
Corre: python3 test/e2e/calendario_mais.py"""
import subprocess, os, json, time, urllib.request, tempfile, datetime, calendar
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8797
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='T', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json')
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
    def sync(ops): urllib.request.urlopen(urllib.request.Request(B + '/api/sync', data=json.dumps({'ops': ops}).encode(), headers=h, method='POST'))
    base = {'venue': 'Fórum do Minho', 'city': 'Braga', 'spot': 'Restauração', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 4, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': '', 'pop': None}}
    sync([{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': dict(base, id='ECR-001')}])
    d = datetime.date.today().replace(day=1).isoformat()
    ops = []
    for i in range(5):
        ops.append({'op': 'put', 'coll': 'campaigns', 'id': 'C%d' % i, 'doc': {'id': 'C%d' % i, 'name': 'Campanha %d' % i, 'client': 'Cliente', 'venues': ['Fórum do Minho'], 'start': d, 'end': '2099-01-01', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': 1 + i % 5, 'items': [], 'sector': '', 'sales': '', 'pauses': []}})
    sync(ops)
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1440, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
        pg.click('[data-a=nav][data-v=campanhas]'); time.sleep(.8)
        ok('dia com 5 inícios mostra 3 e «+2 mais»', pg.locator('.mw2 .mmore').count() == 1 and pg.inner_text('.mw2 .mmore').strip() == '+2 mais')
        ok('sem «Mostrar menos» enquanto fechado', pg.locator('.mmore.less').count() == 0 and 'Mostrar menos' not in pg.inner_text('#mgrid'))
        pg.click('.mw2 .mmore'); time.sleep(.5)
        ok('abre: aparecem os 5 inícios', pg.locator('.mw2 .mev.ini').count() == 5)
        btn = pg.locator('.mw2 .mmore')
        ok('«Mostrar menos» aparece uma vez, dentro do dia', btn.count() == 1 and btn.inner_text().strip() == 'Mostrar menos' and pg.evaluate("!!document.querySelector('.mw2 .md .mmore')"))
        larg = pg.evaluate("(()=>{const b=document.querySelector('.mw2 .mmore').getBoundingClientRect(), g=document.querySelector('.mw2').getBoundingClientRect(); return b.width/g.width})()")
        ok('não ocupa a linha toda (%.2f da largura)' % larg, larg < 0.3)
        btn.click(); time.sleep(.5)
        ok('fecha: volta a 3 e «+2 mais»', pg.locator('.mw2 .mev.ini').count() == 3 and pg.inner_text('.mw2 .mmore').strip() == '+2 mais')
        ok('sem erros na página', not errs)
        br.close()
finally:
    srv.terminate()
print('FALHAS: %d' % len(fails)); raise SystemExit(1 if fails else 0)
