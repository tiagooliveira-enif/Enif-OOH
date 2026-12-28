"""Ajustes de coerência de 28/12: separadores de Utilizadores iguais aos de Campanhas/Relatórios (4 em linha no telemóvel),
aviso de Utilizadores com escudo, texto do Painel quando não há ecrãs ligados, e o campo «Cliente» a sugerir os existentes.
Corre: python3 test/e2e/ajustes_gerais.py"""
import subprocess, os, json, time, urllib.request, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8833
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
    def camp(i, nome, cli):
        return {'op': 'put', 'coll': 'campaigns', 'id': i, 'doc': {'id': i, 'name': nome, 'client': cli, 'venues': ['Fórum do Minho'], 'start': '2020-01-01', 'end': '2099-12-31', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': 1, 'items': [], 'sector': '', 'sales': '', 'pauses': []}}
    sync([{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': dict(base, id='ECR-001')}])
    sync([camp('C1', 'Alfa', 'Cliente Norte'), camp('C2', 'Beta', 'cliente  NORTE '), camp('C3', 'Gama', 'Cliente Sul'), camp('C4', 'Delta', 'Cliente Norte')])   # «Cliente Norte» é o nome mais usado
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        for w in (1280, 390, 320):
            ctx = br.new_context(viewport={'width': w, 'height': 800}); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
            pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=utilizadores]', state='attached'); time.sleep(1.2)
            if w == 1280:
                ok('Painel: «Por ecrã» vem primeiro e «Por campanha» depois', pg.evaluate("[...document.querySelectorAll('[data-a=play-view]')].map(b=>b.dataset.m)") == ['screen', 'camp'])
                ok('Painel: sem ecrãs ligados não diz «Tudo a funcionar»', 'Ainda sem ecrãs ligados' in pg.inner_text('#view') and 'Tudo a funcionar' not in pg.inner_text('#view'))
            pg.evaluate("[...document.querySelectorAll('[data-a=nav]')].find(e=>e.dataset.v==='utilizadores').click()"); time.sleep(.8)
            ok('%d px: Utilizadores tem 4 separadores com o estilo dos outros (chips) e a linha por baixo' % w, pg.locator('.chips.ut-tabs .chip').count() == 4 and 'border-bottom' in (pg.get_attribute('.chips.ut-tabs', 'style') or ''))
            tops = pg.evaluate("[...document.querySelectorAll('.ut-tabs .chip')].map(e=>Math.round(e.getBoundingClientRect().top))")
            ok('%d px: os 4 separadores ficam todos na mesma linha' % w, len(set(tops)) == 1)
            ok('%d px: sem deslocação para o lado' % w, pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'))
            if w == 1280:
                ok('o aviso de Utilizadores usa o escudo e não o triângulo de alerta', pg.locator('.note svg path').first.get_attribute('d') != 'M12 4 2.5 20h19z')
                pg.click('[data-a=utab][data-t=seguranca]'); time.sleep(.4)
                ok('mudar de separador marca-o como ativo', pg.locator('.ut-tabs .chip[data-t=seguranca][aria-pressed=true]').count() == 1)
                pg.evaluate("[...document.querySelectorAll('[data-a=nav]')].find(e=>e.dataset.v==='campanhas').click()"); time.sleep(.8)
                pg.get_by_role('button', name='Nova campanha').first.click(); time.sleep(1)
                ok('o campo Cliente sugere os clientes que já existem, sem repetir variantes', pg.get_attribute('#c-client', 'list') == 'c-client-l' and pg.evaluate("[...document.querySelectorAll('#c-client-l option')].map(o=>o.value)") == ['Cliente Norte', 'Cliente Sul'])
        ok('sem erros na consola da página', not errs)
        if errs: print(errs)
        br.close()
finally:
    srv.terminate()
print('\n%d falhas' % len(fails) if fails else '\nTUDO OK')
raise SystemExit(1 if fails else 0)
