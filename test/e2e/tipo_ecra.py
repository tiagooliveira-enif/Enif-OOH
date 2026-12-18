"""Lista de ecrãs: desenho do ecrã (deitado ou em pé) antes do tipo.
Corre: python3 test/e2e/tipo_ecra.py"""
import subprocess, os, json, time, urllib.request, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8800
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
    base = {'venue': 'Fórum do Minho', 'city': 'Braga', 'spot': 'Restauração', 'res': '1920×1080', 'limit': 4, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': '', 'pop': None}}
    ops = [{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': dict(base, id='ECR-001', type='Painel horizontal')}, {'op': 'put', 'coll': 'screens', 'id': 'ECR-002', 'doc': dict(base, id='ECR-002', type='Totem vertical', res='1080×1920')}]
    urllib.request.urlopen(urllib.request.Request(B + '/api/sync', data=json.dumps({'ops': ops}).encode(), headers=h, method='POST'))
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
        pg.click('[data-a=nav][data-v=ecras]'); time.sleep(.6)
        r = pg.evaluate("[...document.querySelectorAll('.t-row[data-id]')].map(r=>{const rc=r.querySelector('.ty svg.ts rect'); return {id:r.dataset.id, txt:r.querySelector('.ty').innerText.replace(/\\s+/g,' ').trim(), w:+rc.getAttribute('width'), h:+rc.getAttribute('height')}})")
        d = {x['id']: x for x in r}
        ok('cada linha tem o desenho do ecrã (%d)' % len(r), len(r) == 2)
        ok('painel horizontal: desenho deitado e texto do tipo', d['ECR-001']['w'] > d['ECR-001']['h'] and 'Painel horizontal' in d['ECR-001']['txt'] and '1920×1080' in d['ECR-001']['txt'])
        ok('totem vertical: desenho em pé e texto do tipo', d['ECR-002']['h'] > d['ECR-002']['w'] and 'Totem vertical' in d['ECR-002']['txt'])
        ok('o desenho não é lido por leitores de ecrã', pg.evaluate("[...document.querySelectorAll('.ty svg.ts')].every(s=>s.getAttribute('aria-hidden')==='true')"))
        esp = pg.evaluate("(()=>{const r=document.querySelector('.t-row[data-id]'), c=[...r.children].slice(0,5).map(e=>e.getBoundingClientRect()); const cs=getComputedStyle(r); return {gap:parseFloat(cs.columnGap), hm:c[2].left-c[1].right}})()")
        ok('colunas com espaço entre elas (%s px)' % esp['gap'], esp['gap'] >= 24 and esp['hm'] >= 24)
        pg.set_viewport_size({'width': 390, 'height': 800}); time.sleep(.4)
        mg = pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.t-row[data-id]')).columnGap)")
        ok('no telemóvel o espaço volta a ser pequeno (%s px)' % mg, mg <= 14)
        ok('sem scroll horizontal no telemóvel', pg.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1"))
        ok('sem erros na página', not errs)
        br.close()
finally:
    srv.terminate()
print('FALHAS: %d' % len(fails)); raise SystemExit(1 if fails else 0)
