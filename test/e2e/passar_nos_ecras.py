"""Ficha da campanha, «A passar nos ecrãs»: por ecrã diz se a campanha está a passar, a chegar ou não está a passar (e há quanto tempo passou pela última vez)."""
import datetime, subprocess, os, time, tempfile, urllib.request, urllib.error, json, io, sqlite3
from playwright.sync_api import sync_playwright
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8830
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
def code(m, p, tok=None):
    h = {'Authorization': 'Bearer ' + tok} if tok else {}
    try: return urllib.request.urlopen(urllib.request.Request(B + p, headers=h, method=m)).status
    except urllib.error.HTTPError as e: return e.code
try:
    M1 = datetime.date.today().replace(day=1).isoformat()   # a campanha aparece no calendário do mês
    tok = call('POST', '/api/login', {'email': 't@enif.pt', 'pass': 'palavra-passe-longa'})['token']
    V = [('Fórum', 'Braga', 'Restauração', 24), ('Praça', 'Lisboa', 'Totem', 24), ('Bessa', 'Porto', 'Entrada', 24), ('Rotunda', 'VNF', 'Painel', 6), ('Cinemas', 'Braga', 'Sala', 24), ('Dolce', 'Porto', 'Átrio', 24)]
    ops = [{'op': 'put', 'coll': 'screens', 'id': 'ECR-%03d' % i, 'doc': {'id': 'ECR-%03d' % i, 'venue': v, 'city': c, 'spot': sp, 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 6, 'order': [], 'draft': None, 'on': 0, 'off': off, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': '', 'pop': None}}} for i, (v, c, sp, off) in enumerate(V, 1)]
    call('POST', '/api/sync', {'ops': ops}, tok)
    buf = io.BytesIO(); Image.new('RGB', (64, 36), (200, 160, 40)).save(buf, 'PNG')
    ids = ','.join('ECR-%03d' % i for i in range(1, 7))
    f = json.loads(urllib.request.urlopen(urllib.request.Request(B + '/api/upload?name=a.png&mime=image/png&screens=%s&secs=10' % ids, data=buf.getvalue(), headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/octet-stream'}, method='PUT')).read())['id']
    camp = lambda i, n, venues: {'id': i, 'name': n, 'client': 'Cli', 'venues': venues, 'start': M1, 'end': '2099-01-01', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': 1, 'items': [{'f': f}], 'sector': '', 'sales': '', 'pauses': []}
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'campaigns', 'id': 'C1', 'doc': camp('C1', 'Natal', [v[0] for v in V])}, {'op': 'put', 'coll': 'campaigns', 'id': 'C2', 'doc': camp('C2', 'Outra', ['Fórum'])}]}, tok)
    keys = {s['id']: s['playerKey'] for s in call('GET', '/api/state', tok=tok)['screens']}
    for e in ('ECR-001', 'ECR-002', 'ECR-003', 'ECR-004', 'ECR-005'):
        call('POST', '/api/player/heartbeat', {'code': e, 'key': keys[e], 'c': 'C1', 'ver': '30', 'w': 1920, 'h': 1080, 'queue': 0})
    now = int(time.time() * 1000)
    con = sqlite3.connect(data + '/enif-data.db', timeout=10)
    con.execute("UPDATE live SET last_seen=? WHERE screen='ECR-003'", (now - 3 * 3600000,))      # ECR-003 ficou sem sinal
    def play(pid, scr, camp_, ago, okv=1):
        con.execute('INSERT INTO plays(pid,screen,camp,file,ts,day,hour,dur,ok) VALUES(?,?,?,?,?,?,?,?,?)', (pid, scr, camp_, f, now - ago * 1000, '2026-12-23', 12, 10, okv))
    play('p1', 'ECR-001', 'C1', 120)                 # há 2 min: a passar
    play('p1b', 'ECR-001', 'C1', 400)
    play('p5', 'ECR-005', 'C1', 45 * 60)             # há 45 min: já não conta
    play('p2', 'ECR-002', 'C1', 60, 0)               # falhou: não conta como passagem
    play('p6', 'ECR-006', 'C1', 8 * 3600)            # há 8 h: fora da janela de 6 h
    play('px', 'ECR-001', 'C2', 30)                  # outra campanha
    con.commit(); con.close()
    # --- servidor
    ok('sem sessão o pedido é recusado (401)', code('GET', '/api/campaigns/C1/last-plays') == 401)
    ok('campanha que não existe dá 404', code('GET', '/api/campaigns/NAO/last-plays', tok) == 404)
    r = call('GET', '/api/campaigns/C1/last-plays', tok=tok)['last']
    ok('devolve a última passagem do ecrã que passou (cerca de 2 min)', 'ECR-001' in r and 115 <= r['ECR-001'] <= 130)
    ok('só conta passagens da própria campanha', 'ECR-001' in r and r['ECR-001'] > 100)
    ok('passagens falhadas não contam', 'ECR-002' not in r)
    ok('passagens com mais de 6 h não aparecem', 'ECR-006' not in r)
    ok('passagem há 45 min aparece (a app é que decide que já não conta)', 'ECR-005' in r and 2600 <= r['ECR-005'] <= 2800)
    with sync_playwright() as p:
        br = p.chromium.launch()
        def abrir(vp, mob=False):
            ctx = br.new_context(viewport=vp, is_mobile=mob, has_touch=mob); pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@enif.pt'); pg.fill('#lg-pass', 'palavra-passe-longa')
            pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]', state='attached'); time.sleep(1.5)
            pg.evaluate("[...document.querySelectorAll('[data-a=nav]')].find(e=>e.dataset.v==='campanhas').click()"); time.sleep(1.2)
            pg.evaluate("document.querySelector('[data-a=edit-camp][data-id=C1]').click()"); time.sleep(1.5)
            return ctx, pg, errs
        ctx, pg, errs = abrir({'width': 1280, 'height': 900})
        det = pg.locator('.cs-det')
        ok('a secção existe, fechada, com o título «A passar nos ecrãs»', det.count() == 1 and det.get_attribute('open') is None and 'A passar nos ecrãs' in det.locator('summary').inner_text())
        ok('fica depois do campo de IA e antes do histórico', pg.evaluate("(()=>{const f=document.querySelector('.cs-det'),h=document.querySelector('.camp-hist'),a=document.querySelector('.ai-box');return !!(f&&a&&(a.compareDocumentPosition(f)&4)&&(!h||(f.compareDocumentPosition(h)&4)))})()"))
        sm = det.locator('summary').inner_text()
        ok('resumo: «1 de 6 a passar · 4 a chegar»', '1 de 6 a passar' in sm and '4 a chegar' in sm)
        det.locator('summary').click(); time.sleep(.4)
        rows = {r.locator('.muted').first.inner_text().split(' · ')[0]: r.locator('.pill').inner_text().replace('\u00a0', ' ') for r in det.locator('.cs-row').all()}
        print(rows)
        ok('ECR-001 verde com a última passagem', 'A passar' in rows['ECR-001'] and 'há 2 min' in rows['ECR-001'] and 'ok' in det.locator('.cs-row').nth(0).locator('.pill').get_attribute('class'))
        ok('ECR-002 (online, sem passagem) a chegar', rows['ECR-002'].startswith('A chegar ao ecrã'))
        ok('ECR-003 (sem ligação) a chegar', rows['ECR-003'].startswith('A chegar ao ecrã'))
        ok('ECR-004 (desligado a esta hora) não está a passar', rows['ECR-004'] == 'Não está a passar · ecrã desligado a esta hora')
        ok('ECR-005 (última passagem há 45 min) a chegar', rows['ECR-005'].startswith('A chegar ao ecrã'))
        ok('ECR-006 (por emparelhar) a chegar', rows['ECR-006'].startswith('A chegar ao ecrã'))
        ok('sem vermelho: nenhuma etiqueta «bad»', not det.locator('.pill.bad').count())
        ok('a lista de ecrãs não tem a palavra «problema»', 'problema' not in det.inner_text())
        ok('sem erros na página', not errs)
        ctx.close()
        ctx, pg, errs = abrir({'width': 390, 'height': 844}, True)
        pg.locator('.cs-det summary').click(); time.sleep(.4)
        ok('telemóvel: sem barra horizontal na ficha', pg.evaluate("(()=>{const m=document.querySelector('#modal-root .modal, #modal-root form');return !m||m.scrollWidth<=m.clientWidth+1})()"))
        ok('telemóvel: sem erros', not errs)
        ctx.close()
        # campanha agendada (começa amanhã; só se amanhã ainda for neste mês, para aparecer no calendário)
        amanha = datetime.date.today() + datetime.timedelta(days=1)
        if amanha.month == datetime.date.today().month:
            call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'campaigns', 'id': 'C3', 'doc': dict(camp('C3', 'Futura', ['Fórum']), start=amanha.isoformat(), end='2099-03-01')}]}, tok)
            ctx = br.new_context(viewport={'width': 1280, 'height': 900}); pg = ctx.new_page()
            pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@enif.pt'); pg.fill('#lg-pass', 'palavra-passe-longa')
            pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]', state='attached'); time.sleep(1.5)
            pg.evaluate("[...document.querySelectorAll('[data-a=nav]')].find(e=>e.dataset.v==='campanhas').click()"); time.sleep(1)
            pg.evaluate("document.querySelector('[data-a=edit-camp][data-id=C3]').click()"); time.sleep(1.3)
            pg.locator('.cs-det summary').click(); time.sleep(.3)
            ok('campanha agendada: «Ainda não começou»', 'Ainda não começou' in pg.locator('.cs-det').inner_text())
            pg.evaluate("document.querySelector('[data-a=close]').click()"); time.sleep(.5)
            ctx.close()
        ctx.close(); br.close()
finally:
    srv.terminate()
print('FALHAS:', fails)
