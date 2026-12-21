"""Conteúdos com muitos vídeos: só os que estão perto do ecrã são carregados (no telemóvel, carregar todos de uma vez fazia a página recarregar).
Corre: python3 test/e2e/conteudos_muitos.py"""
import subprocess, os, json, time, urllib.request, urllib.error, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
SP = os.environ.get('ENIF_SP', '/tmp/claude-0/-home-claude/cfcdaaf6-aa04-5c4d-97c2-d50a40180670/scratchpad/pl')
data = tempfile.mkdtemp(); port = 8802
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
    hh = dict(h, Authorization='Bearer ' + tok)
    scr = {'id': 'ECR-001', 'venue': 'Fórum', 'city': 'Braga', 'spot': 'Átrio', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 1, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': 'centro-comercial', 'pop': None}, 'on': 0, 'off': 24, 'onT': '00:00', 'offT': '23:59'}
    urllib.request.urlopen(urllib.request.Request(B + '/api/sync', data=json.dumps({'ops': [{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': scr}]}).encode(), headers=hh, method='POST')).read()
    vid = open(SP + '/v1.webm', 'rb').read(); N = 80
    for i in range(N):
        urllib.request.urlopen(urllib.request.Request(B + '/api/upload?name=video%03d.webm&mime=video/webm&screens=ECR-001' % i, data=vid, headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/octet-stream'}, method='PUT')).read()
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        for touch in (True, False):
            ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=touch, has_touch=touch)
            pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('crash', lambda: errs.append('CRASH'))
            pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
            pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=conteudos]', state='attached'); time.sleep(1)
            pg.evaluate("[...document.querySelectorAll('[data-a=nav]')].find(e=>e.dataset.v==='conteudos').click()"); time.sleep(2)
            tot = pg.evaluate("document.querySelectorAll('.thumb video').length"); com = pg.evaluate("document.querySelectorAll('.thumb video[src]').length")
            ok(('touch ' if touch else 'rato ') + 'há %d vídeos na biblioteca' % tot, tot == N)
            ok(('touch ' if touch else 'rato ') + 'à entrada só carregam os que estão perto (%d de %d)' % (com, tot), (com == 0) if touch else (0 < com <= 20))
            pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); time.sleep(1.5)
            fim = pg.evaluate("document.querySelectorAll('.thumb video[src]').length")
            ult = pg.evaluate("(()=>{const v=[...document.querySelectorAll('.thumb video')].pop(); return v.hasAttribute('src')})()")
            pri = pg.evaluate("(()=>{const v=document.querySelector('.thumb video'); return v.hasAttribute('src')})()")
            ok(('touch ' if touch else 'rato ') + 'no fim da lista (%d com vídeo)' % fim, (fim == 0) if touch else (ult and not pri and fim <= 20))
            pg.evaluate("window.scrollTo(0, 0)"); time.sleep(1.5)
            ok(('touch ' if touch else 'rato ') + 'ao voltar ao topo', pg.evaluate("document.querySelector('.thumb video').hasAttribute('src')") != touch)
            bf = pg.evaluate("getComputedStyle(document.querySelector('.gallery .card.tile')).backdropFilter")
            ok(('touch ' if touch else 'rato ') + 'cartões sem desfocagem em ecrã estreito (%s)' % bf, bf == 'none')
            ok(('touch ' if touch else 'rato ') + 'as miniaturas mantêm o ícone até o vídeo carregar', pg.evaluate("document.querySelectorAll('.thumb svg').length >= 1"))
            ok(('touch ' if touch else 'rato ') + 'sem erros nem falhas da página', not errs)

        br.close()
finally:
    srv.terminate()
print('FALHAS: %d' % len(fails)); raise SystemExit(1 if fails else 0)
