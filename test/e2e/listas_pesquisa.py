"""Listas com pesquisa nos filtros de ecrã (Campanhas) e de local (Disponibilidade).
Corre: python3 test/e2e/listas_pesquisa.py"""
import subprocess, os, json, time, urllib.request, tempfile, datetime, calendar
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8793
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
    # agendada, mas a começar ainda neste mês (para aparecer na grelha do calendário em qualquer dia do ano)
    sc_ = next((x for x in (t + d(days=5), t + d(days=1)) if x.month == t.month), t)
    ec = t + d(days=20)
    sync([{'op': 'put', 'coll': 'screens', 'id': 'ECR-002', 'doc': dict(base, id='ECR-002', venue='Outro Local', city='Porto')}])
    sync([camp('C1', 'Alfa Verão', 'Cliente Norte', sa, ea, 1), camp('C2', 'Beta Inverno', 'Cliente Sul', sb, eb, 2), camp('C3', 'Gama Futura', 'Cliente Norte', sc_, ec, 3, 'Outro Local')])
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1440, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
        pg.click('[data-a=nav][data-v=campanhas]'); time.sleep(.8)
        ok('o filtro por ecrã das Campanhas é um botão', pg.locator('[data-a=pick-cscr]').count() == 1 and 'Todos os ecrãs' in pg.inner_text('[data-a=pick-cscr]'))
        pg.click('[data-a=pick-cscr]'); time.sleep(.5)
        grp = [x.strip() for x in pg.locator('#modal-root .vhead b').all_inner_texts()]
        ok('ecrãs agrupados por local', grp == ['Fórum do Minho', 'Outro Local'])
        pg.fill('#cp-q', 'outro'); time.sleep(.3)
        vis = pg.locator('#modal-root .cprow:not([hidden])').all_inner_texts()
        ok('pesquisar pelo local filtra (só ECR-002)', len(vis) == 1 and 'ECR-002' in vis[0])
        pg.locator('#modal-root .cprow:not([hidden])').first.click(); time.sleep(.8)
        ok('janela fecha e o botão mostra o ecrã', pg.locator('#modal-root .modal').count() == 0 and 'ECR-002' in pg.inner_text('[data-a=pick-cscr]'))
        ok('o calendário só mostra as campanhas desse ecrã', 'Gama Futura' in pg.inner_text('#mgrid') and 'Alfa Verão' not in pg.inner_text('#mgrid'))
        pg.click('[data-a=pick-cscr]'); time.sleep(.4)
        ok('o ecrã escolhido fica marcado', pg.locator('#modal-root .cprow[data-id=ECR-002][aria-current=true]').count() == 1)
        pg.locator('#modal-root .cprow[data-id=all]').click(); time.sleep(.6)
        ok('«Todos os ecrãs» repõe tudo', 'Alfa Verão' in pg.inner_text('#mgrid') and 'Todos os ecrãs' in pg.inner_text('[data-a=pick-cscr]'))
        pg.click('[data-a=camp-tab][data-t=disp]'); time.sleep(.6)
        ok('o filtro por local da Disponibilidade é um botão', pg.locator('#av-v').count() == 1 and 'Todos os locais' in pg.inner_text('#av-v'))
        pg.click('#av-v'); time.sleep(.4)
        ok('lista de locais com pesquisa', pg.locator('#modal-root .cprow:not([data-id=all])').count() == 2 and pg.locator('#cp-q').count() == 1)
        pg.locator('#modal-root .cprow[data-id="Outro Local"]').click(); time.sleep(.6)
        ok('escolher o local atualiza o botão', 'Outro Local' in pg.inner_text('#av-v'))
        ok('sem erros de script', not errs)
        m = br.new_context(viewport={'width': 390, 'height': 800}, is_mobile=True, has_touch=True).new_page()
        m.goto(B + '/app/'); m.wait_for_selector('#lg-email'); m.fill('#lg-email', 't@x.pt'); m.fill('#lg-pass', 'segredo12')
        m.click('form[data-form=login] button[type=submit]'); time.sleep(1.5)
        m.evaluate("document.querySelector('[data-a=nav][data-v=campanhas]').click()"); time.sleep(.8)
        m.tap('[data-a=pick-cscr]'); time.sleep(.5)
        ok('no telemóvel a lista cabe sem scroll horizontal', m.locator('#modal-root .modal').is_visible() and m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
        br.close()
finally:
    srv.terminate()
print('FALHAS:', len(fails)); raise SystemExit(1 if fails else 0)
