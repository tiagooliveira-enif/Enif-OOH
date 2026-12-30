"""Campanha › «E-mail do comercial»: a explicação e o estado do envio ficam ocultos atrás do (i) e abrem ao carregar.
Corre: python3 test/e2e/campanha_email_info.py"""

import subprocess, os, json, time, urllib.request, tempfile, datetime, socketserver, threading, re, base64
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8842

# servidor SMTP falso (guarda as mensagens; recusa «recusa@»)
inbox = []
class H(socketserver.StreamRequestHandler):
    def handle(self):
        w = lambda s: self.wfile.write((s + '\r\n').encode('latin1'))
        w('220 fake'); tos = []
        while True:
            l = self.rfile.readline()
            if not l: return
            l = l.decode('latin1').rstrip('\r\n'); u = l.upper()
            if u.startswith('EHLO'): w('250-fake'); w('250-AUTH PLAIN LOGIN'); w('250 8BITMIME')
            elif u.startswith('AUTH'): w('235 ok')
            elif u.startswith('MAIL FROM'): tos = []; w('250 ok')
            elif u.startswith('RCPT TO'):
                t = re.search(r'<([^>]+)>', l).group(1); tos.append(t)
                w('550 5.1.1 destinatario inexistente' if t.startswith('recusa@') else '250 ok')
            elif u.startswith('DATA'):
                w('354 go'); buf = b''
                while True:
                    x = self.rfile.readline()
                    if x == b'.\r\n': break
                    buf += x
                inbox.append({'tos': tos, 'raw': buf.decode('latin1')}); w('250 2.0.0 ok queued')
            elif u.startswith('QUIT'): w('221 bye'); return
            else: w('500 ?')
socketserver.ThreadingTCPServer.allow_reuse_address = True
smtp = socketserver.ThreadingTCPServer(('127.0.0.1', 0), H); threading.Thread(target=smtp.serve_forever, daemon=True).start()
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='T', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json',
           SMTP_HOST='127.0.0.1', SMTP_PORT=str(smtp.server_address[1]), SMTP_PLAIN='1', SMTP_USER='u', SMTP_PASS='p', SMTP_FROM='Enif DOOH <rel@enif.pt>')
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
    td = datetime.date.today(); first = td.replace(day=1); prev_first = (first - datetime.timedelta(days=1)).replace(day=1)
    iso = lambda d: d.isoformat()
    def camp(i, nome, cli, vens, sales='', start=prev_first, end=None):
        end = end or td + datetime.timedelta(days=10)
        return {'op': 'put', 'coll': 'campaigns', 'id': i, 'doc': {'id': i, 'name': nome, 'client': cli, 'venues': vens, 'start': iso(start), 'end': iso(end), 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': 1, 'items': [], 'sector': '', 'sales': sales, 'pauses': []}}
    V = ['Fórum do Minho', 'Aeroporto Sul', 'Centro Atlântico', 'Estação']
    sync([{'op': 'put', 'coll': 'screens', 'id': 'ECR-%03d' % (n + 1), 'doc': dict(base, id='ECR-%03d' % (n + 1), venue=V[n % 4], spot='Ecrã %d' % (n + 1))} for n in range(6)])
    sync([camp('C1', 'Alfa A', 'Alfa', V[:1], 'v@x.pt'), camp('C2', 'Alfa B', 'ALFA', V[:1], 'v@x.pt'),
          camp('C3', 'Beta', 'Beta', V[:3]), camp('C4', 'Gama', 'Gama', V[:2]), camp('C5', 'Delta', 'Delta', V[:1]),
          camp('C6', 'Epsilon', 'Épsilon', V[:1]), camp('C7', 'Zeta', 'Zeta', V[:4]), camp('C8', 'Oferta Natal', 'Ofertas', V[:1]), camp('C11', 'Oferta Boavista', 'Ofertas Marquês/Boavista', V[:2]),
          camp('C9', 'Sem cliente', '', V[:1]), camp('C10', 'Só este mês', 'Eta', V[:1], 'v@x.pt', start=td, end=td + datetime.timedelta(days=3))])
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        ctx = br.new_context(viewport={'width': 1280, 'height': 1000}); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
        pg.click('[data-a=nav][data-v=campanhas]'); time.sleep(1.5)
        pg.locator('[data-a=edit-camp][data-id=C10]').first.click(); time.sleep(.6)
        ok('o texto do envio ao comercial começa oculto', pg.locator('#c-mail-st').count() == 1 and not pg.locator('#c-mail-st').is_visible())
        ok('há um só (i) no campo do e-mail do comercial', pg.locator('.field:has(#c-sales) [data-a=hint-one]').count() == 1)
        pg.click('.field:has(#c-sales) [data-a=hint-one]'); time.sleep(.3)
        t = pg.inner_text('.field:has(#c-sales) .hint-x').replace('\u00a0', ' ')
        ok('ao carregar aparece a explicação e, por baixo, quando segue o relatório final e o aviso', 'Relatório final: será enviado a v@x.pt' in t and 'Aviso de fim de campanha' in t and 'envio-lhe automaticamente' in t)
        pg.click('.field:has(#c-sales) [data-a=hint-one]'); time.sleep(.3)
        ok('carregar outra vez volta a ocultar', not pg.locator('#c-mail-st').is_visible())
        ok('sem erros na página', errs == [])
        br.close()
finally:
    srv.terminate(); smtp.shutdown()
print('%d falhas' % len(fails)); raise SystemExit(1 if fails else 0)
