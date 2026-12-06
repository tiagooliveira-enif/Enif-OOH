"""Relatórios: escolher a campanha numa lista com pesquisa, grupos por estado e período automático.
Corre: python3 test/e2e/escolher_campanha.py"""
import subprocess, os, json, time, urllib.request, tempfile, datetime, calendar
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
try:
    h = {'Content-Type': 'application/json'}
    tok = json.loads(urllib.request.urlopen(urllib.request.Request(B + '/api/login', data=json.dumps({'email': 't@x.pt', 'pass': 'segredo12'}).encode(), headers=h)).read())['token']
    h['Authorization'] = 'Bearer ' + tok
    def sync(ops): urllib.request.urlopen(urllib.request.Request(B + '/api/sync', data=json.dumps({'ops': ops}).encode(), headers=h, method='POST'))
    base = {'venue': 'Fórum do Minho', 'city': 'Braga', 'spot': 'Restauração', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 4, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': '', 'pop': None}}
    sync([{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': dict(base, id='ECR-001')}])
    t = datetime.date.today()
    def camp(i, nome, cli, s, e, cor, ven='Fórum do Minho'):
        return {'op': 'put', 'coll': 'campaigns', 'id': i, 'doc': {'id': i, 'name': nome, 'client': cli, 'venues': [ven], 'start': s.isoformat(), 'end': e.isoformat(), 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': cor, 'items': [], 'sector': '', 'sales': '', 'pauses': []}}
    d = datetime.timedelta
    sa, ea = t - d(days=10), t + d(days=10)      # a decorrer
    sb, eb = t - d(days=60), t - d(days=30)      # terminada
    sc_, ec = t + d(days=5), t + d(days=20)      # agendada
    sync([{'op': 'put', 'coll': 'screens', 'id': 'ECR-002', 'doc': dict(base, id='ECR-002', venue='Outro Local', city='Porto')}])
    sync([camp('C1', 'Alfa Verão', 'Cliente Norte', sa, ea, 1), camp('C2', 'Beta Inverno', 'Cliente Sul', sb, eb, 2), camp('C3', 'Gama Futura', 'Cliente Norte', sc_, ec, 3, 'Outro Local')])
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1440, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
        pg.click('[data-a=nav][data-v=relatorios]'); time.sleep(.8)
        ok('o seletor de campanha é um botão com «Todas as campanhas»', 'Todas as campanhas' in pg.inner_text('[data-a=pick-camp]'))
        pg.click('[data-a=pick-camp]'); time.sleep(.5)
        grp = [x.strip() for x in pg.locator('#modal-root .vhead b').all_inner_texts()]
        ok('grupos por estado: A decorrer, Agendadas, Terminadas', grp == ['A decorrer', 'Agendadas', 'Terminadas'])
        ok('mostra o cliente em cada campanha', 'Cliente Sul' in pg.inner_text('#modal-root'))
        pg.fill('#cp-q', 'sul'); time.sleep(.3)
        vis = pg.locator('#modal-root .cprow:not([hidden])').all_inner_texts()
        ok('pesquisar pelo cliente filtra (só Beta Inverno)', len(vis) == 1 and 'Beta Inverno' in vis[0])
        pg.fill('#cp-q', ''); time.sleep(.2)
        pg.locator('#modal-root .cprow[data-id=C1]').click(); time.sleep(.8)
        ok('janela fecha e o botão mostra a campanha', pg.locator('#modal-root .modal').count() == 0 and 'Alfa Verão' in pg.inner_text('[data-a=pick-camp]'))
        ok('campanha a decorrer: período do início até hoje', pg.input_value('#rep-from') == sa.isoformat() and pg.input_value('#rep-to') == t.isoformat())
        pg.click('[data-a=pick-camp]'); time.sleep(.4)
        ok('a campanha escolhida fica marcada', pg.locator('#modal-root .cprow[data-id=C1][aria-current=true]').count() == 1)
        pg.locator('#modal-root .cprow[data-id=C2]').click(); time.sleep(.8)
        ok('campanha terminada: período do início ao fim', pg.input_value('#rep-from') == sb.isoformat() and pg.input_value('#rep-to') == eb.isoformat())
        pg.click('[data-a=pick-camp]'); time.sleep(.4)
        pg.locator('#modal-root .cprow[data-id=C3]').click(); time.sleep(.8)
        ok('campanha agendada: o período não muda', pg.input_value('#rep-from') == sb.isoformat() and pg.input_value('#rep-to') == eb.isoformat())
        pg.click('[data-a=pick-camp]'); time.sleep(.4)
        pg.locator('#modal-root .cprow[data-id=all]').click(); time.sleep(.8)
        ok('«Todas as campanhas» volta a 7 dias', pg.locator('#rep-from').count() == 0 and pg.locator('[data-a=period][data-n="7"][aria-pressed=true]').count() == 1 and 'Todas as campanhas' in pg.inner_text('[data-a=pick-camp]'))
        ok('a ordem é Ecrãs, depois Campanha', pg.evaluate("(function(){const a=document.querySelector('[data-a=pick-screens]'),b=document.querySelector('[data-a=pick-camp]');return !!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);})()"))
        pg.click('[data-a=pick-screens]'); time.sleep(.5)
        pg.click('[data-a=rs-none]'); pg.locator('#modal-root input[name=scr][value=ECR-001]').check()
        pg.click('form[data-form=repscreens] button[type=submit]'); time.sleep(.8)
        pg.click('[data-a=pick-camp]'); time.sleep(.5)
        ids = pg.locator('#modal-root .cprow:not([data-id=all])').evaluate_all('e=>e.map(x=>x.dataset.id).sort()')
        ok('com um ecrã escolhido a lista só tem as campanhas desse ecrã', ids == ['C1', 'C2'])
        ok('a lista diz que só mostra os ecrãs escolhidos', 'ecrã escolhido' in pg.inner_text('#modal-root .modal-h'))
        pg.locator('#modal-root .cprow[data-id=C1]').click(); time.sleep(.8)
        ok('escolher a campanha mantém só o ecrã escolhido (1 ecrã)', '(1)' in pg.inner_text('[data-a=pick-screens]') or 'Fórum' in pg.inner_text('[data-a=pick-screens]'))
        ok('e a campanha escolhida aparece', 'Alfa Verão' in pg.inner_text('[data-a=pick-camp]'))
        ok('sem erros de script', not errs)
        m = br.new_context(viewport={'width': 390, 'height': 800}, is_mobile=True, has_touch=True).new_page()
        m.goto(B + '/app/'); m.wait_for_selector('#lg-email'); m.fill('#lg-email', 't@x.pt'); m.fill('#lg-pass', 'segredo12')
        m.click('form[data-form=login] button[type=submit]'); time.sleep(1.5)
        m.evaluate("document.querySelector('[data-a=nav][data-v=relatorios]').click()"); time.sleep(.8)
        m.tap('[data-a=pick-camp]'); time.sleep(.5)
        ok('no telemóvel a janela cabe sem scroll horizontal', m.locator('#modal-root .modal').is_visible() and m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
        m.locator('#modal-root .cprow[data-id=C1]').tap(); time.sleep(.8)
        ok('no telemóvel escolher uma campanha funciona', 'Alfa Verão' in m.inner_text('[data-a=pick-camp]') and m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
        br.close()
finally:
    srv.terminate()
print('FALHAS:', len(fails)); raise SystemExit(1 if fails else 0)
