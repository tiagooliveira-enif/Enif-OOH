"""Reinício automático do player: 3 falhas seguidas (conteúdo que não abre) fazem recarregar uma vez; a segunda vez fica retida 30 min.
Corre: python3 test/e2e/player_autorecarga.py"""
import subprocess, os, json, time, urllib.request, tempfile
from playwright.sync_api import sync_playwright
SP = '/tmp/claude-0/-home-claude/cfcdaaf6-aa04-5c4d-97c2-d50a40180670/scratchpad/pl'
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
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
    try: return json.loads(urllib.request.urlopen(urllib.request.Request(B + p, data=json.dumps(body).encode() if body is not None else None, headers=h, method=m)).read() or b'null')
    except urllib.error.HTTPError as e: print(e.read()); raise
try:
    tok = call('POST', '/api/login', {'email': 't@x.pt', 'pass': 'segredo12'})['token']
    scr = {'id': 'ECR-001', 'venue': 'Fórum', 'city': 'Braga', 'spot': 'Átrio', 'type': 'Painel quadrado', 'res': '385×385', 'limit': 14, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': 'rua', 'pop': None}, 'on': 0, 'off': 24}
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': scr}]}, tok)
    req = urllib.request.Request(B + '/api/upload?name=a.png&mime=image/png&screens=ECR-001&secs=5', data=open(SP + '/sq.png', 'rb').read(), headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/octet-stream'}, method='PUT')
    f = json.loads(urllib.request.urlopen(req).read())
    camp = {'id': 'C1', 'name': 'C1', 'client': 'c', 'venues': ['Fórum'], 'start': '2020-01-01', 'end': '2099-01-01', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 5, 'priority': 'Normal', 'manual': False, 'color': 1, 'items': [{'f': f['id'], 'h0': None, 'h1': None, 'd0': None, 'd1': None, 'ppm': 1}], 'pauses': []}
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'campaigns', 'id': 'C1', 'doc': camp}]}, tok)
    st = call('GET', '/api/state', tok=tok); key = st['screens'][0]['playerKey']
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 800, 'height': 600}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/media/**', lambda r: r.abort())               # o ficheiro nunca abre: cada passagem falha
        pg.goto(B + '/player/?code=ECR-001&key=' + key)
        n = 0
        for i in range(60):
            pg.wait_for_timeout(1000)
            n = len([b for b in call('GET', '/api/screens/ECR-001/saude', tok=tok)['boots'] if b['why'] == 'falhas'])
            if n: break
        ok('depois de 3 falhas seguidas o player reiniciou sozinho (motivo «falhas»)', n == 1)
        pg.wait_for_timeout(15000)
        n2 = len([b for b in call('GET', '/api/screens/ECR-001/saude', tok=tok)['boots'] if b['why'] == 'falhas'])
        ok('com as falhas a continuar, não reinicia outra vez dentro de 30 minutos', n2 == 1)
        fl = {'total': 0, 'rows': []}
        for i in range(30):
            fl = call('GET', '/api/screens/ECR-001/falhas', tok=tok)
            if fl['rows']: break
            pg.wait_for_timeout(1000)
        print(fl['total'], [r['why'] for r in fl['rows'][:2]])
        ok('as falhas trazem o pormenor (origem, rede, estado do vídeo/imagem)', fl['total'] >= 3 and any(' · rede ' in r['why'] for r in fl['rows']))
        ok('zero erros JS', not errs)
        br.close()
finally:
    srv.terminate()
print('\nFALHAS', fails)
raise SystemExit(1 if fails else 0)
