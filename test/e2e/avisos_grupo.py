"""Avisos do mesmo tipo agrupados: 3 ecrãs sem ligação = 1 aviso; abre uma lista; resolve-se um a um ou tudo.
Corre: python3 test/e2e/avisos_grupo.py"""
import subprocess, os, json, time, urllib.request, tempfile, sqlite3
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
data = tempfile.mkdtemp(); port = 8794
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='T', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json')
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
time.sleep(1.5); B = 'http://127.0.0.1:%d' % port
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
def call(m, p, body=None, tok=None):
    h = {'Content-Type': 'application/json'}
    if tok: h['Authorization'] = 'Bearer ' + tok
    return json.loads(urllib.request.urlopen(urllib.request.Request(B + p, data=json.dumps(body).encode() if body is not None else None, headers=h, method=m)).read())
def scr(i, venue):
    return {'id': i, 'venue': venue, 'city': 'Braga', 'spot': 'Átrio', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 5, 'order': [], 'draft': None, 'on': 0, 'off': 24}
try:
    tok = call('POST', '/api/login', {'email': 't@x.pt', 'pass': 'segredo12'})['token']
    ids = ['ECR-001', 'ECR-002', 'ECR-003', 'ECR-004']
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'screens', 'id': i, 'doc': scr(i, 'Local ' + i[-1])} for i in ids]}, tok)
    db = sqlite3.connect(data + '/enif-data.db'); now = int(time.time() * 1000)
    for i in ids[:3]: db.execute('INSERT OR REPLACE INTO live(screen,first_seen,last_seen,queue) VALUES(?,?,?,0)', (i, now - 86400000, now - 40 * 60000))   # 3 sem ligação há 40 min
    db.execute('INSERT OR REPLACE INTO live(screen,first_seen,last_seen,queue) VALUES(?,?,?,0)', ('ECR-004', now - 86400000, now - 5000)); db.commit()
    alerts = lambda: [a for a in call('GET', '/api/state', None, tok)['alerts'] if a['id'].startswith('off-')]
    ok('o servidor continua a ter um aviso por ecrã (e-mail e ficha do ecrã usam-nos)', len(alerts()) == 3)
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); time.sleep(1.5)
        pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12'); pg.click('form[data-form=login] button[type=submit]'); time.sleep(2)
        grp = pg.locator('.item[data-a=alert-grp]')
        ok('no painel os 3 ecrãs sem ligação aparecem num só aviso', grp.count() == 1 and '3 ecrãs sem ligação' in grp.first.inner_text())
        ok('o aviso individual deixou de aparecer', pg.locator('.item:has-text("Ecrã sem ligação")').count() == 0)
        grp.first.click(); time.sleep(.6)
        ok('abre a lista com os 3 ecrãs', pg.locator('.modal .item').count() == 3 and 'Escolha o ecrã' in pg.inner_text('.modal'))
        ok('cada ecrã tem «Ver ecrã» e «Resolvido»', pg.locator('.modal [data-a=open-screen]').count() == 3 and pg.locator('.modal [data-a=grp-resolve-one]').count() == 3)
        pg.locator('.modal [data-a=grp-resolve-one]').first.click(); time.sleep(1.2)
        ok('resolver um deixa 2 na lista', pg.locator('.modal .item').count() == 2)
        time.sleep(1.5)
        ok('o servidor guardou só esse como resolvido', len(alerts()) == 2)
        pg.locator('.modal [data-a=open-screen]').first.click(); time.sleep(.8)
        ok('«Ver ecrã» abre a ficha do ecrã', 'Átrio' in pg.inner_text('.modal'))
        pg.keyboard.press('Escape'); time.sleep(.4)
        pg.click('[data-a=grp-resolve]'); time.sleep(1.5)
        ok('«Marcar tudo como resolvido» limpa o grupo', pg.locator('.item[data-a=alert-grp]').count() == 0 and len(alerts()) == 0)
        ok('zero erros JS', not errs)
        br.close()
finally:
    srv.terminate()
print('\nFALHAS', fails)
raise SystemExit(1 if fails else 0)
