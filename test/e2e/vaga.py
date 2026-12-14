"""«Sem vaga» ao criar a campanha e «aumentar uma vaga automaticamente»: aviso no formulário, caixa por marcar,
aumento do limite no servidor no dia de entrada e uma só notificação geral.
Corre: python3 test/e2e/vaga.py"""
import re, subprocess, os, json, time, urllib.request, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); IMG = HERE + '/img/'
data = tempfile.mkdtemp(); port = 8794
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
    return json.loads(urllib.request.urlopen(urllib.request.Request(B + p, data=json.dumps(body).encode() if body is not None else None, headers=h, method=m)).read() or b'null')
def scr(id, venue, limit):
    return {'id': id, 'venue': venue, 'city': 'Braga', 'spot': 'Átrio', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': limit, 'order': [], 'draft': None,
            'loc': {'addr': '', 'lat': None, 'lng': None, 'env': '', 'pop': None, 'poi': None}, 'on': 0, 'off': 24, 'onT': '00:00', 'offT': '23:59'}
try:
    tok = call('POST', '/api/login', {'email': 't@x.pt', 'pass': 'segredo12'})['token']
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': scr('ECR-001', 'Fórum', 1)}, {'op': 'put', 'coll': 'screens', 'id': 'ECR-002', 'doc': scr('ECR-002', 'Estação', 5)}]}, tok)
    req = urllib.request.Request(B + '/api/upload?name=a.png&mime=image/png&screens=ECR-001,ECR-002&secs=3', data=open(IMG + 'i1.png', 'rb').read(), headers={'Authorization': 'Bearer ' + tok}, method='PUT')
    f = json.loads(urllib.request.urlopen(req).read())
    today = time.strftime('%Y-%m-%d')
    camp = {'id': 'C1', 'name': 'Já aqui', 'client': 'Cli', 'venues': ['Fórum'], 'start': '2020-01-01', 'end': '2099-01-01', 'noEnd': False, 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': 1,
            'items': [{'f': f['id'], 'h0': None, 'h1': None, 'd0': None, 'd1': None, 'ppm': 1}], 'sector': '', 'sales': '', 'pauses': []}
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'campaigns', 'id': 'C1', 'doc': camp}]}, tok)
    for sid in ('ECR-001', 'ECR-002'):
        key = [s for s in call('GET', '/api/state', tok=tok)['screens'] if s['id'] == sid][0]['playerKey']
        call('POST', '/api/player/heartbeat', {'code': sid, 'key': key, 'ver': '4', 'w': 1920, 'h': 1080})
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1280, 'height': 2000}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=campanhas]'); time.sleep(1.2)
        pg.click('[data-a=nav][data-v=campanhas]'); time.sleep(.6); pg.click('[data-a=new-camp]'); pg.wait_for_selector('form[data-form=campaign]'); time.sleep(.5)
        box = pg.locator('#auto-box'); hint = lambda: pg.inner_text('#asp-hint')
        pg.locator('input[name=venue][value="Estação"]').check(); time.sleep(.3)
        ok('ecrã com espaço: nenhum aviso e a caixa não aparece', 'Sem vaga' not in hint() and not box.is_visible())
        pg.locator('input[name=venue][value="Estação"]').uncheck(); pg.locator('input[name=venue][value="Fórum"]').check(); time.sleep(.3)
        ok('ecrã cheio (1/1): aparece «Sem vaga» com o ecrã e o limite', 'Sem vaga em 1 ecrã' in hint() and 'ECR-001' in hint() and 'limite de 1 posição' in hint())
        ok('aparece a caixa por marcar (desligada)', box.is_visible() and not pg.locator('#auto-box input').is_checked())
        ok('a nota explica que o loop fica mais comprido', 'passam menos vezes por minuto' in pg.inner_text('#auto-note') and re.search(r'\d s → ', pg.inner_text('#auto-note').replace('\u00a0', ' ')) is not None)
        pg.locator('input[name=venue][value="Estação"]').check(); time.sleep(.3)
        ok('com dois locais, o aviso é só do ecrã cheio', 'Sem vaga em 1 ecrã' in hint() and 'ECR-002' not in hint())
        pg.locator('input[name=venue][value="Estação"]').uncheck(); time.sleep(.2)
        pg.fill('input[name=name]', 'Nova campanha'); pg.fill('input[name=client]', 'Cli2')
        pg.fill('#c-start', today); pg.fill('#c-end', time.strftime('%Y-%m-%d', time.localtime(time.time() + 7 * 86400))); pg.dispatch_event('#c-start', 'change'); time.sleep(.3)
        pg.locator('#modal-root input[name=ci]').first.check(); time.sleep(.2)
        pg.locator('#auto-box input').check(); time.sleep(.2)
        pg.click('#modal-root button[type=submit]'); time.sleep(1.5)
        c = [x for x in call('GET', '/api/state', tok=tok)['campaigns'] if x['name'] == 'Nova campanha']
        ok('a campanha ficou guardada com a opção ligada', len(c) == 1 and c[0].get('autoVaga') is True)
        ok('sem erros de script', not errs)
        time.sleep(66)   # o servidor verifica ao minuto
        st = call('GET', '/api/state', tok=tok)
        ok('no dia de entrada o limite do ecrã cheio sobe 1 → 2', [s for s in st['screens'] if s['id'] == 'ECR-001'][0]['limit'] == 2)
        ok('o outro ecrã não foi mexido', [s for s in st['screens'] if s['id'] == 'ECR-002'][0]['limit'] == 5)
        av = [a for a in st['alerts'] if a['id'].startswith('av-')]
        ok('chegou uma só notificação geral', len(av) == 1 and av[0]['screen'] is None)
        pg.reload(); pg.wait_for_selector('[data-a=nav][data-v=campanhas]'); time.sleep(1.2)
        pg.click('[data-a=nav][data-v=alertas]') if pg.locator('[data-a=nav][data-v=alertas]').count() else None; time.sleep(.6)
        ok('a notificação aparece na app', 'Vagas aumentadas automaticamente' in pg.inner_text('body'))
        pg.evaluate("(()=>{const b=document.createElement('button');b.setAttribute('data-a','open-screen');b.dataset.id='ECR-001';document.body.appendChild(b);b.click();b.remove();})()"); time.sleep(.8)
        ok('na playlist do ecrã aparece «Limite aumentado automaticamente» (1 → 2)', 'Limite aumentado automaticamente' in pg.inner_text('#modal-root') and '(1 → 2)' in pg.inner_text('#modal-root'))
        ok('sem erros de script (depois do aumento)', not errs)
        br.close()
finally:
    srv.terminate(); print(srv.stdout.read().decode()[-200:])
print('\nFALHAS', fails)
