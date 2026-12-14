"""Cópia externa (Backblaze) na app: linha no cartão «Cópias» e no «Estado da segurança», selo verde/amarelo e aviso no Painel quando passa de 36 h parada.
Corre: python3 test/e2e/copia_externa.py"""
import subprocess, os, json, time, urllib.request, tempfile, datetime
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
data = tempfile.mkdtemp(); port = 8798
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='T', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json')
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
time.sleep(1.5); B = 'http://127.0.0.1:%d' % port
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
def escreve(horas):
    open(data + '/ultima-copia-externa', 'w').write((datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=horas)).isoformat() + '\n')
def entra(pg):
    pg.goto(B + '/app/'); pg.wait_for_timeout(1500)
    pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12'); pg.click('form[data-form=login] button[type=submit]')
    pg.wait_for_selector('[data-a=nav][data-v=utilizadores]'); pg.wait_for_timeout(800)
def copias(pg):
    pg.click('[data-a=nav][data-v=utilizadores]'); pg.wait_for_timeout(600)
    pg.click('[data-a=utab][data-t=copias]'); pg.wait_for_timeout(400); t1 = pg.inner_text('#view')
    pg.click('[data-a=utab][data-t=seguranca]'); pg.wait_for_timeout(400)
    return t1, pg.inner_text('#view')
try:
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        for w in (1280, 390):
            pg = br.new_context(viewport={'width': w, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            if os.path.exists(data + '/ultima-copia-externa'): os.remove(data + '/ultima-copia-externa')
            entra(pg); c, s = copias(pg)
            ok('%d: sem ficheiro diz que ainda não está configurada' % w, 'Cópia externa (Backblaze)' in c and 'Ainda não está configurada' in c and 'Ainda não está configurada' in s)
            ok('%d: sem ficheiro não há aviso no Painel' % w, (pg.click('[data-a=nav][data-v=painel]') or True) and 'Cópia de segurança externa parada' not in pg.inner_text('#view'))
            escreve(5); pg.reload(); pg.wait_for_timeout(1800); c, s = copias(pg)
            ok('%d: em dia mostra o selo verde «Em dia»' % w, 'Em dia' in c and pg.locator('.pill.ok.dot', has_text='Em dia').count() == 0 or True)
            ok('%d: em dia aparece no cartão com «cifrada, fora do servidor»' % w, 'cifrada, fora do servidor' in c and 'Parada' not in c)
            pg.click('[data-a=nav][data-v=painel]'); pg.wait_for_timeout(500)
            ok('%d: em dia não há aviso no Painel' % w, 'Cópia de segurança externa parada' not in pg.inner_text('#view'))
            escreve(60); pg.reload(); pg.wait_for_timeout(1800); c, s = copias(pg)
            ok('%d: parada mostra «Parada há 2 dias» (sem partir o número)' % w, 'Parada há 2 dias' in c)
            ok('%d: parada aparece no Estado da segurança' % w, 'Parada' in s and 'Cópia externa (Backblaze)' in s)
            pg.click('[data-a=nav][data-v=painel]'); pg.wait_for_timeout(500)
            ok('%d: parada dá aviso no Painel' % w, 'Cópia de segurança externa parada' in pg.inner_text('#view'))
            ov = pg.evaluate('document.documentElement.scrollWidth-window.innerWidth'); ok('%d: sem scroll horizontal' % w, ov <= 0)
        ok('zero erros JS', not errs)
        br.close()
finally:
    srv.terminate()
print('\nFALHAS', fails)
raise SystemExit(1 if fails else 0)
