"""Sugestões da IA: campanha sem conteúdos avisa 24 h antes (começa amanhã) e no dia em que começa; com 2 dias de folga ainda não avisa.
Corre: python3 test/e2e/sugestao_sem_conteudos.py"""

import subprocess, os, json, time, urllib.request, tempfile, datetime, socketserver, threading, re, base64
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8843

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
    d = lambda n: td + datetime.timedelta(days=n)
    sync([camp('S1', 'Começa amanhã', 'Cliente Um', V[:1], start=d(1), end=d(20)), camp('S2', 'Começa hoje', 'Cliente Dois', V[:1], start=d(0), end=d(20)), camp('S3', 'Começa em dois dias', 'Cliente Tres', V[:1], start=d(2), end=d(20))])
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1280, 'height': 1000}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1.5)
        pg.click('[data-a=nav][data-v=painel]'); time.sleep(1.2)
        t = pg.inner_text('#view').replace('\u00a0', ' ')
        ok('começa amanhã e não tem conteúdos: avisa, a pedir os conteúdos ao cliente', '«Começa amanhã» começa amanhã' in t and 'faltam os conteúdos desta campanha. Peça-os a Cliente Um.' in t)
        ok('começa hoje e não tem conteúdos: continua a avisar', '«Começa hoje» começa hoje' in t)
        ok('só faltam 2 dias: ainda não avisa', 'Começa em dois dias' not in t)
        ok('sem erros na página', errs == [])
        br.close()
finally:
    srv.terminate(); smtp.shutdown()
print('%d falhas' % len(fails)); raise SystemExit(1 if fails else 0)
