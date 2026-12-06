"""Ao carregar conteúdos, cada ficheiro só mostra os ecrãs onde serve (proporção); os outros ficam atrás de «Mostrar também…».
Corre: python3 test/e2e/compativeis.py"""
import subprocess, os, json, time, urllib.request, tempfile
from playwright.sync_api import sync_playwright
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8784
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
    base = {'venue': 'Fórum', 'city': 'Braga', 'spot': 'Átrio', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 4, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': '', 'pop': None}}
    sync([{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': dict(base, id='ECR-001')},
          {'op': 'put', 'coll': 'screens', 'id': 'ECR-002', 'doc': dict(base, id='ECR-002', venue='Rotunda', res='1920×1080')},
          {'op': 'put', 'coll': 'screens', 'id': 'ECR-003', 'doc': dict(base, id='ECR-003', venue='Totem', res='1080×1920', type='Totem vertical')}])
    hor = os.path.join(data, 'horizontal.png'); ver = os.path.join(data, 'vertical.png')
    Image.new('RGB', (1920, 1080), (90, 60, 140)).save(hor); Image.new('RGB', (1080, 1920), (60, 90, 140)).save(ver)
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1280, 'height': 1000}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=conteudos]'); time.sleep(1)
        pg.click('[data-a=nav][data-v=conteudos]'); time.sleep(.8)
        pg.locator('input[type=file]').first.set_input_files([hor, ver]); pg.wait_for_selector('form[data-form=upload]', timeout=15000); time.sleep(.5)
        vis = lambda i: pg.evaluate("i=>[...document.querySelectorAll('fieldset[data-up=\"'+i+'\"] .srow:not(.nofit) input[name^=us]')].map(e=>e.value)", i)
        ocu = lambda i: pg.evaluate("i=>[...document.querySelectorAll('fieldset[data-up=\"'+i+'\"] .srow.nofit input[name^=us]')].map(e=>e.value)", i)
        ok('horizontal: só os 2 ecrãs horizontais (%s)' % vis(0), sorted(vis(0)) == ['ECR-001', 'ECR-002'])
        ok('vertical: só o totem (%s)' % vis(1), vis(1) == ['ECR-003'])
        ok('os incompatíveis ficam escondidos mas existem (%s / %s)' % (ocu(0), ocu(1)), ocu(0) == ['ECR-003'] and sorted(ocu(1)) == ['ECR-001', 'ECR-002'])
        ok('o local sem ecrãs compatíveis não aparece', pg.evaluate("[...document.querySelectorAll('fieldset[data-up=\"0\"] .vgroup')].filter(g=>g.offsetParent!==null).length") == 2)
        txt = pg.locator('fieldset[data-up="0"] .pick-more').inner_text()
        ok('botão «Mostrar também o ecrã que não serve» (%s)' % txt, 'Mostrar também o ecrã que não serve' in txt)
        pg.click('fieldset[data-up="0"] .pick-more'); time.sleep(.2)
        ok('ao abrir mostra o incompatível, bloqueado', pg.evaluate("(()=>{const e=document.querySelector('fieldset[data-up=\"0\"] .srow.nofit input');return e.offsetParent!==null && e.disabled})()"))
        pg.click('fieldset[data-up="0"] .pick-more'); time.sleep(.2)
        ok('ao fechar volta a esconder', pg.evaluate("document.querySelector('fieldset[data-up=\"0\"] .srow.nofit input').offsetParent===null"))
        btn = 'fieldset[data-up="0"] [data-a=up-all]'
        ok('o botão começa em «Marcar todos»', pg.inner_text(btn) == 'Marcar todos')
        pg.click(btn); time.sleep(.2)
        ok('«Marcar todos» marca só os visíveis', pg.evaluate("[...document.querySelectorAll('fieldset[data-up=\"0\"] input[name=us0]:checked')].length") == 2)
        ok('o botão passa a «Desmarcar todos»', pg.inner_text(btn) == 'Desmarcar todos')
        ok('não toca em «É o spot da Enif»', pg.evaluate("document.querySelector('input[name=uh0]').checked") is False)
        pg.click(btn); time.sleep(.2)
        ok('«Desmarcar todos» desmarca tudo e volta a «Marcar todos»', pg.evaluate("[...document.querySelectorAll('fieldset[data-up=\"0\"] input[name=us0]:checked')].length") == 0 and pg.inner_text(btn) == 'Marcar todos')
        pg.check('fieldset[data-up="0"] input[name=us0][value=ECR-001]'); pg.check('fieldset[data-up="0"] input[name=us0][value=ECR-002]'); time.sleep(.2)
        ok('marcar um a um até ao fim também muda o botão', pg.inner_text(btn) == 'Desmarcar todos')
        pg.uncheck('fieldset[data-up="0"] input[name=us0][value=ECR-002]'); time.sleep(.2)
        ok('desmarcar um volta a «Marcar todos»', pg.inner_text(btn) == 'Marcar todos')
        pg.check('fieldset[data-up="0"] .vgroup:has(input[value=ECR-002]) .vhead input'); time.sleep(.2)
        ok('a caixa do local também atualiza o botão', pg.inner_text(btn) == 'Desmarcar todos')
        ok('não existe «Limpar» na janela', pg.locator('fieldset[data-up="0"] [data-a=up-none]').count() == 0 and 'Limpar' not in pg.inner_text('form[data-form=upload] .fs >> nth=0'))
        ok('sem erros na página', not errs)
        if errs: print(errs)
finally:
    srv.terminate()
print('FALHAS', fails)
raise SystemExit(1 if fails else 0)
