"""Pesquisa global (lupa e Cmd+K) e histórico de alterações no fundo da janela da campanha.
Corre: python3 test/e2e/pesquisa.py"""
import subprocess, os, json, time, urllib.request, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8783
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
    camp = {'id': 'C1', 'name': 'Verão Algarve', 'client': 'Sol Tours', 'venues': ['Fórum do Minho'], 'start': '2020-01-01', 'end': '2099-01-01', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': 1, 'items': [], 'sector': '', 'sales': '', 'pauses': []}
    sync([{'op': 'put', 'coll': 'campaigns', 'id': 'C1', 'doc': camp}])
    sync([{'op': 'put', 'coll': 'users', 'id': 'u2', 'doc': {'id': 'u2', 'name': 'Comercial', 'email': 'c@x.pt', 'admin': False, 'perms': ['ecras.ver'], 'until': None, 'active': True, 'pass': 'abcdef'}}, {'op': 'put', 'coll': 'users', 'id': 'u3', 'doc': {'id': 'u3', 'name': 'Operador', 'email': 'o@x.pt', 'admin': False, 'perms': ['ecras.ver', 'campanhas.ver'], 'until': None, 'active': True, 'pass': 'abcdef'}}])
    def entrar(pg, mail, pw):
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', mail); pg.fill('#lg-pass', pw)
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        entrar(pg, 't@x.pt', 'segredo12')
        ordem = pg.evaluate("[...document.querySelectorAll('.head-actions > [data-a]')].map(e=>e.dataset.a)")
        ok('ordem no topo: notificações, pesquisa, ajuda (%s)' % ordem, ordem[:3] == ['notifs', 'gsearch', 'help'])
        pg.click('[data-a=gsearch]'); time.sleep(.4)
        ok('a lupa abre a pesquisa', pg.locator('#gq').count() == 1)
        pg.keyboard.type('verao'); time.sleep(.4)
        t = pg.inner_text('#gres')
        ok('acha a campanha sem acentos e maiúsculas', 'Verão Algarve' in t and 'Sol Tours' in t)
        pg.fill('#gq', 'FORUM'); time.sleep(.3)
        ok('acha o ecrã pelo local', 'Fórum do Minho' in pg.inner_text('#gres') and 'ECR-001' in pg.inner_text('#gres'))
        ok('o ecrã da pesquisa usa o ícone do «Tipo»', pg.locator('#gres .gr svg.ts').count() >= 1 and pg.evaluate("document.querySelector('#gres .gr svg.ts').getBoundingClientRect().width") == 18)
        pg.fill('#gq', 'zzzz'); time.sleep(.3)
        ok('sem resultados diz «Nada encontrado»', 'Nada encontrado' in pg.inner_text('#gres'))
        pg.fill('#gq', 'ecr-001'); time.sleep(.3); pg.keyboard.press('Enter'); time.sleep(.7)
        ok('Enter abre a ficha do ecrã', pg.locator('#gq').count() == 0 and 'ECR-001' in pg.inner_text('#modal-root'))
        pg.keyboard.press('Escape'); time.sleep(.3)
        pg.keyboard.press('Control+k'); time.sleep(.4)
        ok('Ctrl+K / Cmd+K abre a pesquisa', pg.locator('#gq').count() == 1)
        pg.fill('#gq', 'verao'); time.sleep(.3); pg.keyboard.press('Enter'); time.sleep(.8)
        ok('Enter abre a campanha', pg.locator('form[data-form=campaign]').count() == 1)
        hist = pg.locator('.camp-hist'); pg.evaluate("document.querySelector('.camp-hist').open = true")
        ok('administrador vê o histórico da campanha (com a criação)', hist.count() == 1 and 'Criou a campanha' in hist.inner_text() and 'Histórico de alterações' in hist.inner_text())
        pg.keyboard.press('Escape'); time.sleep(.3)
        pv = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pv.on('pageerror', lambda e: errs.append(str(e)))
        entrar(pv, 'c@x.pt', 'abcdef')
        pv.click('[data-a=gsearch]'); time.sleep(.3); pv.fill('#gq', 'verao'); time.sleep(.3)
        ok('quem só vê ecrãs não encontra campanhas', 'Nada encontrado' in pv.inner_text('#gres'))
        pv.fill('#gq', 'forum'); time.sleep(.3)
        ok('mas encontra os ecrãs', 'Fórum do Minho' in pv.inner_text('#gres'))
        po = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); po.on('pageerror', lambda e: errs.append(str(e)))
        entrar(po, 'o@x.pt', 'abcdef'); po.click('[data-a=gsearch]'); time.sleep(.3); po.fill('#gq', 'verao'); time.sleep(.3); po.keyboard.press('Enter'); time.sleep(.8)
        ok('quem não é administrador abre a campanha sem histórico', po.locator('form[data-form=campaign]').count() == 1 and po.locator('.camp-hist').count() == 0)
        ok('sem erros na página', not errs)
        if errs: print(errs)
finally:
    srv.terminate()
print('FALHAS', fails)
raise SystemExit(1 if fails else 0)
