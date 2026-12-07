"""Vídeo único (&reuse=1): vários vídeos seguidos com o mesmo elemento, sem falhas e sem instantes vazios; sem a opção, cada vídeo tem o seu elemento.
Corre: python3 test/e2e/player_video_unico.py"""
import io
from PIL import Image
import subprocess, os, json, time, urllib.request, tempfile, sqlite3
from playwright.sync_api import sync_playwright
SP = '/tmp/claude-0/-home-claude/cfcdaaf6-aa04-5c4d-97c2-d50a40180670/scratchpad/pl'
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
data = tempfile.mkdtemp(); port = 8796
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
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': {'id': 'ECR-001', 'venue': 'Fórum', 'city': 'Braga', 'spot': 'Átrio', 'type': 'Painel horizontal', 'res': '640×360', 'limit': 5, 'order': [], 'draft': None, 'on': 0, 'off': 24}}]}, tok)
    ids = []
    for i, cor in enumerate(['red', 'blue']):
        vf = os.path.join(data, 'v%d.mp4' % i)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=%s:size=640x360:rate=25' % cor, '-t', '2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', vf], check=True)
        req = urllib.request.Request(B + '/api/upload?name=v%d.mp4&mime=video/mp4&screens=ECR-001' % i, data=open(vf, 'rb').read(), headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/octet-stream'}, method='PUT')
        try: ids.append(json.loads(urllib.request.urlopen(req).read())['id'])
        except urllib.error.HTTPError as e: print(req.full_url, e.read()); raise
    camp = {'id': 'C1', 'name': 'C1', 'client': 'c', 'venues': ['Fórum'], 'start': '2020-01-01', 'end': '2099-01-01', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 5, 'priority': 'Normal', 'manual': False, 'color': 1, 'items': [{'f': x, 'h0': None, 'h1': None, 'd0': None, 'd1': None, 'ppm': 1} for x in ids], 'pauses': []}
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'campaigns', 'id': 'C1', 'doc': camp}]}, tok)
    key = call('GET', '/api/state', tok=tok)['screens'][0]['playerKey']
    def corre(extra, seg):
        with sync_playwright() as p:
            br = p.chromium.launch(); errs = []
            pg = br.new_context(viewport={'width': 800, 'height': 450}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script("window.__v = 0; const o = document.createElement.bind(document); document.createElement = function(t) {if (String(t).toLowerCase() === 'video') window.__v++; return o(t);};")
            pg.goto(B + '/player/?code=ECR-001&key=' + key + '&flush=2&hb=2' + extra)
            vazios = 0; pretos = 0
            for i in range(seg * 4):
                pg.wait_for_timeout(250)
                if i > 24:      # depois do arranque: tem de haver sempre algo no ecrã
                    vazios += 0 if pg.evaluate("document.querySelectorAll('#stage > *').length") else 1
                if i > 24 and i % 2 == 0:       # o quadro visível nunca é preto (os vídeos de teste são vermelho e azul)
                    px = Image.open(io.BytesIO(pg.screenshot(clip={'x': 380, 'y': 215, 'width': 40, 'height': 20}))).convert('RGB').resize((1, 1)).getpixel((0, 0))
                    if sum(px) < 60:
                        pretos += 1; print('PRETO', i, pg.evaluate("Array.from(document.querySelectorAll('#stage > *')).map(function(n){return n.tagName+(n.tagName==='VIDEO'?':rs'+n.readyState+':t'+n.currentTime.toFixed(2)+':p'+n.paused:'')})"))
            pg.wait_for_timeout(3000)
            d = sqlite3.connect(data + '/enif-data.db'); d.row_factory = None
            n1 = d.execute('SELECT COUNT(*) FROM plays WHERE ok=1').fetchone()[0]; n0 = d.execute('SELECT COUNT(*) FROM plays WHERE ok=0').fetchone()[0]
            d.execute('DELETE FROM plays'); d.commit(); d.close()
            r = {'v': pg.evaluate('window.__v'), 'plays': n1, 'fails': n0}
            br.close()
        r['pretos'] = pretos
        return r, errs, vazios
    r, errs, vz = corre('&reuse=1', 22)
    print(r, 'vazios', vz)
    ok('vídeo único: passou vários vídeos (' + str(r['plays']) + ' passagens)', r['plays'] >= 4)
    ok('vídeo único: nenhuma falha', r['fails'] == 0)
    ok('vídeo único: só foi criado 1 elemento de vídeo', r['v'] == 1)
    ok('vídeo único: o ecrã nunca ficou vazio', vz == 0)
    print('quadros pretos', r['pretos'])
    ok('vídeo único: nenhum quadro preto entre vídeos', r['pretos'] == 0)
    ok('vídeo único: zero erros JS', not errs)
    r, errs, vz = corre('&reuse=0', 22)
    print('quadros pretos sem a opção', r['pretos'])
    ok('sem a opção, cada passagem cria o seu elemento (' + str(r['v']) + ')', r['v'] >= 3 and r['fails'] == 0)
finally:
    srv.terminate()
print('\nFALHAS', fails)
raise SystemExit(1 if fails else 0)
