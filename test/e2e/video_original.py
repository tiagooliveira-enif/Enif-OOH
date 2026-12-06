"""Ficha de um vídeo convertido automaticamente: frase + «Voltar ao original» (só quem gere conteúdos); aviso geral sem «·» solto.
O estado é «adulterado» na resposta só para criar a situação; o pedido de voltar ao original é interceptado. Corre: python3 test/e2e/video_original.py"""
import subprocess, os, json, time, urllib.request, tempfile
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
def call(m, p, body=None, tok=None, raw=None):
    h = {'Content-Type': 'application/octet-stream' if raw is not None else 'application/json'}
    if tok: h['Authorization'] = 'Bearer ' + tok
    d = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    return json.loads(urllib.request.urlopen(urllib.request.Request(B + p, data=d, headers=h, method=m)).read())
try:
    tok = call('POST', '/api/login', {'email': 't@x.pt', 'pass': 'segredo12'})['token']
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': {'id': 'ECR-001', 'venue': 'Local 1', 'city': 'Braga', 'spot': 'Átrio', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 5, 'order': [], 'draft': None, 'on': 0, 'off': 24}}]}, tok)
    vf = os.path.join(data, 'v.mp4')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=1920x1080:rate=25', '-t', '2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', vf], check=True)
    up = call('PUT', '/api/upload?name=conv.mp4&mime=video%2Fmp4&screens=ECR-001', tok=tok, raw=open(vf, 'rb').read())
    cid = up['id']; reqs = []; mark = {'on': True}
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        def state(route):
            r = route.fetch(); j = r.json()
            if mark['on']:
                for c in j['contents']:
                    if c['id'] == cid: c['safe'] = 1765000000000; c['origSize'] = '31,0 MB'
            j['alerts'].append({'id': 'srvdisk-x', 'sev': 'warn', 'screen': None, 'title': 'Disco do servidor quase cheio', 'detail': 'Só restam 7 GB livres no servidor.', 'time': '08:30'})
            route.fulfill(response=r, json=j)
        pg.route('**/api/state', state)
        def orig(route):
            reqs.append(route.request.post_data); route.fulfill(status=200, json={'ok': True})
        pg.route('**/api/contents/original', orig)
        pg.goto(B + '/app/'); pg.wait_for_timeout(1500)
        pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12'); pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_timeout(2000)
        card = pg.inner_text('.card:has-text("Precisa de atenção")')
        ok('o aviso do servidor aparece no Painel, sem «·» solto', 'Disco do servidor quase cheio' in card and 'quase cheio ·' not in card and 'quase cheio\n·' not in card)
        pg.click('[data-nav=contents], nav >> text=Conteúdos'); pg.wait_for_timeout(1000)
        pg.locator('[data-a=content-view][data-id="%s"]' % cid).first.click(); pg.wait_for_timeout(800)
        t = pg.inner_text('.modal')
        ok('a ficha diz que foi convertido e que o original está guardado (31,0 MB)', 'Convertido automaticamente' in t and 'O original (31,0 MB) está guardado' in t)
        ok('aparece «Voltar ao original»', pg.locator('[data-a=content-orig]').count() == 1)
        pg.click('[data-a=content-orig]'); pg.wait_for_timeout(1000)
        ok('carregar pede ao servidor o original deste vídeo', len(reqs) == 1 and json.loads(reqs[0])['id'] == cid)
        ok('a janela fecha depois de voltar ao original', pg.locator('.modal').count() == 0)
        mark['on'] = False; pg.reload(); pg.wait_for_timeout(2000)
        pg.click('[data-nav=contents], nav >> text=Conteúdos'); pg.wait_for_timeout(1000)
        pg.locator('[data-a=content-view][data-id="%s"]' % cid).first.click(); pg.wait_for_timeout(800)
        ok('num vídeo não convertido não aparece o link', pg.locator('[data-a=content-orig]').count() == 0 and 'Convertido automaticamente' not in pg.inner_text('.modal'))
        ok('zero erros JS', not errs)
        br.close()
finally:
    srv.terminate()
print('\nFALHAS', fails)
raise SystemExit(1 if fails else 0)
