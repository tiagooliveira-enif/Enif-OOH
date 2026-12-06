"""Guardar conteúdos de uma campanha enquanto a atualização automática (15 s) tem um pedido de estado em curso:
a resposta antiga não pode apagar o que acabou de ser guardado.
Corre: python3 test/e2e/corrida.py"""
import subprocess, os, json, time, urllib.request, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); IMG = os.path.dirname(os.path.abspath(__file__)) + '/img/'
data = tempfile.mkdtemp(); port = 8795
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
    sc = {'id': 'ECR-001', 'venue': 'Fórum', 'city': 'Braga', 'spot': 'Átrio', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 14, 'order': [], 'draft': None, 'on': 0, 'off': 24}
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': sc}]}, tok)
    fid = []
    for k in range(2):
        req = urllib.request.Request(B + '/api/upload?name=c%d.png&mime=image/png&screens=ECR-001&secs=5' % k, data=open(IMG + 'i1.png', 'rb').read() + bytes([k]), headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/octet-stream'}, method='PUT')
        fid.append(json.loads(urllib.request.urlopen(req).read())['id'])
    camp = {'id': 'C1', 'name': 'C1', 'client': 'c', 'venues': ['Fórum'], 'start': '2020-01-01', 'end': '2099-01-01', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 5, 'priority': 'Normal', 'items': []}
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'campaigns', 'id': 'C1', 'doc': camp}]}, tok)
    itemsOf = lambda: [c for c in call('GET', '/api/state', None, tok)['campaigns'] if c['id'] == 'C1'][0]['items']
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        # servidor «lento»: a resposta do estado chega 4 s depois, mas com os dados do momento do pedido (antigos)
        pg.add_init_script("window.__held=0;const of=window.fetch;window.fetch=async function(u,o){const r=await of(u,o);if(String(u).indexOf('/api/state')>-1&&window.__slow){window.__held++;await new Promise(z=>setTimeout(z,4000));}return r;};")
        pg.goto(B + '/app/'); time.sleep(1.5)
        pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12'); pg.click('form[data-form=login] button[type=submit]')
        pg.wait_for_selector('[data-a=nav][data-v=campanhas]'); pg.click('[data-a=nav][data-v=campanhas]'); time.sleep(.8)
        pg.click('[data-a=cspan][data-s=sem]'); time.sleep(.6)
        pg.evaluate('window.__slow=true')
        t0 = time.time()
        while time.time() - t0 < 25 and not pg.evaluate('window.__held') and True:
            time.sleep(0.05)
            # o pedido ainda não terminou (só conta quando a resposta chega): detetar o início pelo próprio pedido em curso
            if time.time() - t0 > 14.2: break
        # o estado pedido agora fica retido 4 s; entretanto guarda-se a campanha
        time.sleep(0.9)
        pg.click('[data-a=edit-camp]'); time.sleep(.5)
        pg.locator('input[name=ci]').first.check(); time.sleep(.2)
        pg.click('form[data-form=campaign] button[type=submit]'); time.sleep(1.2)
        pg.evaluate('window.__slow=false')
        ok('guardado no servidor', len(itemsOf()) == 1)
        time.sleep(7)
        ok('depois de chegar a resposta antiga do estado, o servidor continua com o conteúdo', len(itemsOf()) == 1)
        pg.click('[data-a=edit-camp]'); time.sleep(.5)
        ok('ao voltar a abrir a campanha, o conteúdo continua marcado', pg.locator('input[name=ci]:checked').count() == 1)
        ok('zero erros JS', not errs)
        br.close()
finally:
    srv.terminate()
print('\nFALHAS', fails)
raise SystemExit(1 if fails else 0)
