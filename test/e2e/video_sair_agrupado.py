"""Painel, «Sugestões da IA»: vídeos da mesma campanha que saem no mesmo dia aparecem num só aviso."""
import subprocess, os, time, tempfile, urllib.request, json, datetime, io
from playwright.sync_api import sync_playwright
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8793
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='Tiago', ADMIN_EMAIL='t@enif.pt', ADMIN_PASS='palavra-passe-longa', PORT=str(port))
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
B = 'http://127.0.0.1:%d' % port
for _ in range(60):
    try: urllib.request.urlopen(B + '/app/'); break
    except Exception: time.sleep(.25)
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
def call(m, p, body=None, tok=None):
    h = {'Content-Type': 'application/json'}
    if tok: h['Authorization'] = 'Bearer ' + tok
    return json.loads(urllib.request.urlopen(urllib.request.Request(B + p, data=json.dumps(body).encode() if body is not None else None, headers=h, method=m)).read() or b'null')
try:
    tok = call('POST', '/api/login', {'email': 't@enif.pt', 'pass': 'palavra-passe-longa'})['token']
    today = datetime.date.today(); iso = lambda n: (today + datetime.timedelta(days=n)).isoformat()
    scr = {'id': 'ECR-001', 'venue': 'Praça Teste', 'city': 'Braga', 'spot': 'Centro', 'type': 'Painel quadrado', 'res': '385×385', 'limit': 14, 'order': [], 'draft': None, 'on': 0, 'off': 24, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': 'rua', 'pop': None}}
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': scr}]}, tok)
    ids = []
    for nome, cor in (('Video_A_V1.png', (200, 30, 30)), ('Video_A_V2.png', (30, 200, 30)), ('Video_B.png', (30, 30, 200)), ('Video_C.png', (200, 200, 30))):
        buf = io.BytesIO(); Image.new('RGB', (384, 384), cor).save(buf, 'PNG')
        req = urllib.request.Request(B + '/api/upload?name=%s&mime=image/png&screens=ECR-001&secs=3' % nome, data=buf.getvalue(), headers={'Authorization': 'Bearer ' + tok}, method='PUT')
        ids.append(json.loads(urllib.request.urlopen(req).read())['id'])
    it = lambda f, d1: {'f': f, 'h0': None, 'h1': None, 'd0': None, 'd1': d1, 'ppm': 1}
    camp = {'id': 'C1', 'name': 'CN HPs DEZEMBRO', 'client': 'c', 'venues': ['Praça Teste'], 'start': iso(-3), 'end': iso(10), 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': 1,
            'items': [it(ids[0], iso(2)), it(ids[1], iso(2)), it(ids[2], iso(1)), it(ids[3], None)], 'pauses': []}
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'campaigns', 'id': 'C1', 'doc': camp}]}, tok)
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1280, 'height': 900}, color_scheme='dark').new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@enif.pt'); pg.fill('#lg-pass', 'palavra-passe-longa')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('.pn-ai', timeout=15000); time.sleep(1)
        items = pg.locator('.pn-ai .item').all_inner_texts()
        sai = [t for t in items if 'sair' in t]
        ok('dois vídeos que saem no mesmo dia dão um só aviso', len([t for t in sai if '2 vídeos a sair' in t]) == 1)
        g = [t for t in sai if '2 vídeos a sair' in t][0]
        ok('o aviso agrupado lista os dois ficheiros', 'Video_A_V1' in g and 'Video_A_V2' in g)
        ok('o aviso agrupado diz quantos continuam (não conta os que saem no mesmo dia)', 'Continua 1 vídeo.' in g)
        ok('o vídeo de outro dia continua com o seu aviso', len([t for t in sai if 'Vídeo a sair' in t and 'Video_B' in t]) == 1)
        ok('o aviso do vídeo único mantém o texto de sempre', any('Vídeo a sair' in t and 'Sai da campanha' in t and 'Continuam 3 vídeos.' in t for t in sai))
        ok('no total são dois avisos (não três)', len(sai) == 2)
        pg.locator('.pn-ai').screenshot(path='/tmp/wk/vsair.png')
        pg.locator('.pn-ai .item', has_text='2 vídeos a sair').locator('[data-a=dismiss]').click(); time.sleep(.6)
        ok('ignorar o aviso agrupado tira-o da lista', not [t for t in pg.locator('.pn-ai .item').all_inner_texts() if '2 vídeos a sair' in t])
        ok('sem erros na página', not errs)
        br.close()
finally:
    srv.terminate()
print('FALHAS:', len(fails))
