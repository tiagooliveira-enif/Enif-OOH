"""«Ver agora»: o botão na ficha do ecrã pede uma imagem ao player real (num browser), que a envia; a app mostra-a.
Corre: NO_PROXY=127.0.0.1 python3 test/e2e/ver_agora.py"""
import subprocess, os, json, time, urllib.request, tempfile, base64, datetime
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8792
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='T', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json')
B = 'http://127.0.0.1:%d' % port
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT); time.sleep(1.5)
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
vid = os.path.join(data, 'v.mp4')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=640x360:rate=25', '-t', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', vid], check=True)
try:
    h = {'Content-Type': 'application/json'}
    tok = json.loads(urllib.request.urlopen(urllib.request.Request(B + '/api/login', data=json.dumps({'email': 't@x.pt', 'pass': 'segredo12'}).encode(), headers=h)).read())['token']
    h['Authorization'] = 'Bearer ' + tok
    def call(m, path, o=None):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request(B + path, data=json.dumps(o).encode() if o is not None else None, headers=h, method=m)).read())
        except urllib.error.HTTPError as e: return {'_s': e.code, **json.loads(e.read() or b'{}')}
    base = {'venue': 'Fórum', 'city': 'Braga', 'spot': 'Painel', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 4, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': None, 'lng': None, 'maps': ''}}
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': dict(base, id='ECR-001')}]})
    d = json.loads(urllib.request.urlopen(urllib.request.Request(B + '/api/upload?name=teste.mp4&mime=video/mp4&screens=ECR-001', data=open(vid, 'rb').read(), headers={'Authorization': 'Bearer ' + tok}, method='PUT')).read())
    t = (datetime.date.today() - datetime.timedelta(days=1)).isoformat()
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'campaigns', 'id': 'C1', 'doc': {'id': 'C1', 'name': 'Campanha Teste', 'client': 'Cli', 'venues': ['Fórum'], 'start': t, 'end': '2099-12-30', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 30, 'priority': 'Normal', 'manual': False, 'color': 1, 'items': [{'f': d['id'], 'h0': None, 'h1': None, 'd0': None, 'd1': None, 'ppm': 1}]}}]})
    key = call('GET', '/api/state')['screens'][0]['playerKey']
    with sync_playwright() as p:
        br = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); errs = []
        pl = br.new_context(viewport={'width': 960, 'height': 540}).new_page(); pl.on('pageerror', lambda e: errs.append(str(e)))
        pl.goto('%s/player/?code=ECR-001&key=%s&hb=1' % (B, key)); time.sleep(8)
        ok('o player está a passar o vídeo', pl.evaluate("!!document.querySelector('video') && document.querySelector('video').videoWidth > 0"))
        r = call('POST', '/api/screens/ECR-001/snap', {}); ok('o pedido é aceite', r.get('req'))
        v = {}
        for _ in range(15):
            time.sleep(1); v = call('GET', '/api/screens/ECR-001/snap?req=%s' % r['req'])
            if v.get('state') != 'wait': break
        ok('o player respondeu com imagem (%s)' % v.get('state'), v.get('state') == 'ok')
        raw = base64.b64decode(v.get('jpg', '')) if v.get('state') == 'ok' else b''
        ok('é um JPEG de verdade', raw[:3] == b'\xff\xd8\xff' and len(raw) > 2000)
        ok('a imagem não veio preta e sabe a campanha e o ficheiro', v.get('black') is False and v.get('cid') == 'C1' and v.get('name') == 'teste.mp4')
        ok('tamanho razoável (menos de 200 KB)', len(raw) < 200000)
        # a app: botão na ficha + janela
        pg = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
        pg.click('[data-a=nav][data-v=ecras]'); time.sleep(.6); pg.locator('[data-a=open-screen]').first.click(); time.sleep(.8)
        ok('o ícone «Ver agora» aparece na linha de «A reproduzir»', pg.locator('dt:has-text("A reproduzir") [data-a=live-shot]').count() == 1)
        ok('o ícone usa o desenho do «Tipo» do ecrã', pg.locator('dt.dt-live [data-a=live-shot] svg.ts').count() == 1)
        dif = pg.evaluate("(()=>{const dt=document.querySelector('dt.dt-live'); const r=document.createRange(); r.selectNodeContents([...dt.childNodes].find(n=>n.nodeType===3)); const a=r.getBoundingClientRect(), b=dt.querySelector('svg.ts').getBoundingClientRect(); return Math.abs((a.top+a.bottom)/2-(b.top+b.bottom)/2)})()")
        ok('o ícone está centrado com o texto (diferença %.1f px)' % dif, dif <= 2)
        pg.click('[data-a=live-shot]'); time.sleep(.5)
        ok('a janela mostra «A pedir uma imagem»', 'A pedir' in pg.inner_text('.modal'))
        pg.wait_for_selector('.modal img[alt="Imagem do ecrã"]', timeout=25000)
        ok('a janela mostra a imagem e o nome da campanha', 'Campanha Teste' in pg.inner_text('.modal') and pg.evaluate("document.querySelector('.modal img').naturalWidth") > 100)
        ok('há «Guardar imagem» e «Tirar outra»', pg.locator('.modal a[download]').count() == 1 and pg.locator('.modal [data-a=live-shot]').count() == 1)
        pg.click('.modal [data-a=close]'); time.sleep(.4)
        ok('o vídeo continuou a passar sem interrupção', pl.evaluate("(function(){const v=document.querySelector('video'); return !!v && !v.paused && !v.ended;})()"))
        # sem conteúdo a passar / ecrã sem resposta
        pl.close(); time.sleep(.5)
        r2 = call('POST', '/api/screens/ECR-001/snap', {})
        ok('com o player fechado o pedido fica a aguardar (sem erro no servidor)', r2.get('req') and call('GET', '/api/screens/ECR-001/snap?req=%s' % r2['req']).get('state') == 'wait')
        ok('sem erros de script', not errs)
        br.close()
finally:
    srv.terminate()
print('FALHAS:', len(fails)); raise SystemExit(1 if fails else 0)
