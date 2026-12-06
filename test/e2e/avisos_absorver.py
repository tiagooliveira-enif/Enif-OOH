"""Um ecrã sem ligação explica as campanhas «abaixo do contratado» desse ecrã (juntam-se ao aviso do ecrã); falhas de um ecrã explicam os vídeos a falhar só nele.
O servidor é «adulterado» na resposta do estado só para criar a situação. Corre: python3 test/e2e/avisos_absorver.py"""
import subprocess, os, json, time, urllib.request, tempfile, sqlite3
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
data = tempfile.mkdtemp(); port = 8793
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
try:
    tok = call('POST', '/api/login', {'email': 't@x.pt', 'pass': 'segredo12'})['token']
    sc = lambda i: {'id': i, 'venue': 'Local ' + i[-1], 'city': 'Braga', 'spot': 'Átrio', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 5, 'order': [], 'draft': None, 'on': 0, 'off': 24}
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'screens', 'id': i, 'doc': sc(i)} for i in ('ECR-001', 'ECR-002')]}, tok)
    camp = lambda i, n: {'id': i, 'name': n, 'client': 'c', 'venues': ['Local 1'], 'start': '2020-01-01', 'end': '2099-01-01', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 5, 'priority': 'Normal', 'items': []}
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'campaigns', 'id': i, 'doc': camp(i, n)} for i, n in (('CA', 'Alfa'), ('CB', 'Beta'), ('CC', 'Gama'))]}, tok)
    db = sqlite3.connect(data + '/enif-data.db'); now = int(time.time() * 1000)
    db.execute('INSERT OR REPLACE INTO live(screen,first_seen,last_seen,queue) VALUES(?,?,?,0)', ('ECR-001', now - 86400000, now - 40 * 60000))     # ECR-001 sem ligação
    db.execute('INSERT OR REPLACE INTO live(screen,first_seen,last_seen,queue) VALUES(?,?,?,0)', ('ECR-002', now - 86400000, now - 3000)); db.commit()
    syncs = []
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        def state(route):
            r = route.fetch(); j = r.json()
            j['alerts'] += [
                {'id': 'under-CA-x', 'sev': 'warn', 'screen': 'ECR-001', 'camp': 'CA', 'title': '«Alfa» abaixo do contratado', 'detail': 'Passou 40 %. Principal causa: o ecrã ECR-001 esteve sem sinal.', 'time': '10:00'},
                {'id': 'under-CB-x', 'sev': 'warn', 'screen': 'ECR-001', 'camp': 'CB', 'title': '«Beta» abaixo do contratado', 'detail': 'Passou 50 %. Principal causa: o ecrã ECR-001 esteve sem sinal.', 'time': '10:00'},
                {'id': 'fail-ECR-002-x', 'sev': 'warn', 'screen': 'ECR-002', 'title': 'Falhas de reprodução', 'detail': '12 % das reproduções das últimas 2 h falharam neste ecrã.', 'time': '10:00'},
                {'id': 'vf-CC-x', 'sev': 'warn', 'screen': 'ECR-002', 'camp': 'CC', 'nScr': 1, 'title': 'Vídeo a falhar', 'detail': 'Na campanha «Gama», o vídeo «v.mp4» falhou 5 vezes.', 'time': '10:00'}]
            route.fulfill(response=r, json=j)
        pg.route('**/api/state', state)
        pg.on('request', lambda r: syncs.append(r.post_data) if '/api/sync' in r.url and r.method == 'POST' else None)
        pg.goto(B + '/app/'); time.sleep(1.5)
        pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12'); pg.click('form[data-form=login] button[type=submit]'); time.sleep(2)
        txt = pg.inner_text('.card:has-text("Precisa de atenção")')
        ok('o ecrã sem ligação diz quantas campanhas afeta', 'Afeta 2 campanhas' in txt and '«Alfa»' in txt and '«Beta»' in txt)
        ok('as campanhas «abaixo do contratado» desse ecrã não aparecem à parte', 'abaixo do contratado' not in txt)
        ok('as falhas do ecrã dizem as campanhas com vídeos a falhar', 'Campanhas com vídeos a falhar neste ecrã: «Gama»' in txt)
        ok('o vídeo a falhar só nesse ecrã não aparece à parte', txt.count('Vídeo a falhar') == 0)
        ok('«Alertas abertos» conta o que se vê (2)', pg.inner_text('.kpi.alert .val') == '2')
        pg.locator('[data-a=resolve-alert]').first.click(); pg.wait_for_timeout(1500)
        sent = ' '.join(x for x in syncs if x)
        ok('resolver o ecrã sem ligação resolve também as campanhas que ele explicava', 'under-CA-x' in sent and 'under-CB-x' in sent and 'off-ECR-001' in sent)
        ok('zero erros JS', not errs)
        br.close()
finally:
    srv.terminate()
print('\nFALHAS', fails)
raise SystemExit(1 if fails else 0)
