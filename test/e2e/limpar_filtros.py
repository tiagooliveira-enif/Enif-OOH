"""«Limpar filtros» na lista de ecrãs quando a pesquisa não encontra nada.
Corre: python3 test/e2e/limpar_filtros.py"""
import subprocess, os, json, time, urllib.request, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8796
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
    base = {'venue': 'Fórum do Minho', 'city': 'Braga', 'spot': 'Restauração', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 4, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': '', 'pop': None}}
    urllib.request.urlopen(urllib.request.Request(B + '/api/sync', data=json.dumps({'ops': [{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': dict(base, id='ECR-001')}]}).encode(), headers=h, method='POST'))
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
        pg.click('[data-a=nav][data-v=ecras]'); time.sleep(.6)
        ok('sem pesquisa não há botão', pg.locator('[data-a=clear-filters]').count() == 0)
        pg.evaluate("(()=>{const i=document.querySelector('[data-id=q]')||document.querySelector('input[type=search]'); i.value='zzzz'; i.dispatchEvent(new Event('input',{bubbles:true}));})()"); time.sleep(.5)
        ok('pesquisa sem resultados mostra «Limpar filtros»', pg.locator('[data-a=clear-filters]').count() == 1 and 'Nenhum ecrã corresponde' in pg.inner_text('body'))
        pg.click('[data-a=clear-filters]'); time.sleep(.5)
        ok('depois de limpar volta a mostrar o ecrã', pg.locator('[data-a=clear-filters]').count() == 0 and 'Fórum do Minho' in pg.inner_text('body'))
        ok('a caixa de pesquisa fica vazia', pg.evaluate("(document.querySelector('[data-id=q]')||document.querySelector('input[type=search]')).value") == '')
        ok('sem erros na página', not errs)
        br.close()
finally:
    srv.terminate()
print('FALHAS: %d' % len(fails)); raise SystemExit(1 if fails else 0)
