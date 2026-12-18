"""Painel: «Bom dia/Boa tarde/Boa noite, <primeiro nome>» com o nome em tom mais suave.
Corre: python3 test/e2e/saudacao.py"""
import subprocess, os, json, time, urllib.request, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8798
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
    urllib.request.urlopen(urllib.request.Request(B + '/api/sync', data=json.dumps({'ops': [{'op': 'put', 'coll': 'users', 'id': 'u2', 'doc': {'id': 'u2', 'name': '<b>Ana</b> Silva', 'email': 'a@x.pt', 'admin': False, 'perms': ['ecras.ver'], 'until': None, 'active': True, 'pass': 'abcdef'}}]}).encode(), headers=h, method='POST'))
    def entrar(pg, mail, pw):
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', mail); pg.fill('#lg-pass', pw)
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        entrar(pg, 't@x.pt', 'segredo12')
        t = pg.inner_text('#head h1')
        ok('saudação com o primeiro nome (%s)' % t, t.endswith(', Tiago') and t.split(',')[0] in ('Bom dia', 'Boa tarde', 'Boa noite'))
        ok('o nome está num tom diferente da saudação', pg.evaluate("(()=>{const n=document.querySelector('#head h1 .hello-n'); return !!n && getComputedStyle(n).color !== getComputedStyle(n.parentElement).color && n.textContent==='Tiago'})()"))
        pg2 = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pg2.on('pageerror', lambda e: errs.append(str(e)))
        entrar(pg2, 'a@x.pt', 'abcdef')
        ok('o nome é mostrado como texto, não como código', pg2.locator('#head h1 b').count() == 0 and '<b>Ana</b>' in pg2.inner_text('#head h1'))
        ok('sem erros na página', not errs)
        br.close()
finally:
    srv.terminate()
print('FALHAS: %d' % len(fails)); raise SystemExit(1 if fails else 0)
