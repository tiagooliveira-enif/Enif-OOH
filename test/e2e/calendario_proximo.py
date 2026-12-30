"""Cartão do Calendário: sem eventos nas próximas 48 h mostra o próximo evento (para nunca ficar vazio).
Corre: python3 test/e2e/calendario_proximo.py"""
import subprocess, os, json, time, urllib.request, tempfile, threading, http.server, datetime
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8853; cport = 8854
def fmt(h): return (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=h)).strftime('%Y%m%dT%H%M%SZ')
def ev(uid, t, h): return 'BEGIN:VEVENT\r\nUID:%s\r\nSUMMARY:%s\r\nDESCRIPTION:Detalhe %s\r\nDTSTART:%s\r\nEND:VEVENT\r\n' % (uid, t, uid, fmt(h))
state = {'ics': 'BEGIN:VCALENDAR\r\n' + ev('c', 'SPOTS DIGITAIS - Instalacao', 120) + ev('d', 'SPOTS DIGITAIS - Mais tarde', 300) + 'END:VCALENDAR\r\n'}
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self): self.send_response(200); self.send_header('Content-Type', 'text/calendar'); self.end_headers(); self.wfile.write(state['ics'].encode())
    def log_message(self, *a): pass
cs = http.server.ThreadingHTTPServer(('127.0.0.1', cport), H); threading.Thread(target=cs.serve_forever, daemon=True).start()
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='Tiago', ADMIN_EMAIL='t@enif.pt', ADMIN_PASS='palavra-passe-longa', PORT=str(port), CAL_ICS_URL='http://127.0.0.1:%d/segredo.ics' % cport, CAL_ALLOW_HTTP='1')
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
time.sleep(1.5); B = 'http://127.0.0.1:%d' % port
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
try:
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        for w in (1300, 390):
            ctx = br.new_context(viewport={'width': w, 'height': 900}); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@enif.pt'); pg.fill('#lg-pass', 'palavra-passe-longa')
            pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('.cal-card'); time.sleep(1.5)
            t = pg.inner_text('.cal-card').replace('\xa0', ' ')
            ok('(%d) sem nada nas 48 h mostra «Próximo evento» com o título' % w, 'Próximo evento' in t and 'SPOTS DIGITAIS - Instalacao' in t)
            ok('(%d) diz daqui a 5 dias' % w, 'daqui a 5 dias' in t)
            ok('(%d) já não diz «Sem eventos a verificar»' % w, 'Sem eventos a verificar' not in t)
            ok('(%d) o outro evento conta em «mais 1 à frente»' % w, 'mais 1 à frente' in pg.locator('.cal-card').text_content().replace('\xa0', ' '))
            ok('(%d) sem botão «Lida» (ainda não é para verificar)' % w, pg.locator('.cal-card [data-a=cal-read]').count() == 0)
            if w == 1300: pg.screenshot(path='/tmp/cal_proximo.png', clip={'x': 0, 'y': 0, 'width': 1300, 'height': 700})
            ctx.close()
        ok('sem erros na página', not errs)
        br.close()
    print('FALHAS', fails)
finally:
    srv.terminate()
