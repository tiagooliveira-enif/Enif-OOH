"""Só o administrador: criar e eliminar ecrãs, «Ajustar imagem» e a secção «Player» (chave).
O operador continua a gerir o resto (nome, horário, reiniciar...), mas não vê a chave nem estes botões.
Corre: python3 test/e2e/so_admin.py"""
import subprocess, os, time, tempfile, json, urllib.request
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
data = tempfile.mkdtemp(); port = 8797
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='T', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json')
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
time.sleep(1.5); B = 'http://127.0.0.1:%d' % port
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
OPER = ['ecras.ver', 'ecras.gerir', 'playlist.gerir', 'campanhas.ver', 'campanhas.gerir', 'conteudos.ver', 'conteudos.gerir', 'relatorios.ver', 'alertas.resolver']
try:
    h = {'Content-Type': 'application/json'}
    tok = json.loads(urllib.request.urlopen(urllib.request.Request(B + '/api/login', data=json.dumps({'email': 't@x.pt', 'pass': 'segredo12'}).encode(), headers=h)).read())['token']
    h['Authorization'] = 'Bearer ' + tok
    def sync(ops): urllib.request.urlopen(urllib.request.Request(B + '/api/sync', data=json.dumps({'ops': ops}).encode(), headers=h, method='POST'))
    base = {'venue': 'Rotunda', 'city': 'Braga', 'spot': 'Painel', 'type': 'Painel horizontal', 'res': '864×264', 'limit': 4, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': '', 'pop': None}}
    sync([{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': dict(base, id='ECR-001')}])
    import datetime
    hoje = datetime.date.today()
    sync([{'op': 'put', 'coll': 'campaigns', 'id': 'C1', 'doc': {'id': 'C1', 'name': 'Camp teste', 'client': 'c', 'venues': ['Rotunda'], 'start': (hoje - datetime.timedelta(days=1)).isoformat(), 'end': (hoje + datetime.timedelta(days=5)).isoformat(), 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': 1, 'items': [], 'pauses': []}}])
    sync([{'op': 'put', 'coll': 'users', 'id': 'u2', 'doc': {'id': 'u2', 'name': 'Operador', 'email': 'o@x.pt', 'admin': False, 'perms': OPER, 'until': None, 'active': True, 'pass': 'abcdef12'}}])
    def entrar(pg, mail, pw):
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', mail); pg.fill('#lg-pass', pw)
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
    def abrir(pg):
        pg.keyboard.press('Escape'); time.sleep(.3); pg.click('[data-a=nav][data-v=ecras]'); time.sleep(.5); pg.click('[data-a=open-screen][data-id=ECR-001]'); time.sleep(.7)
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        for w in (1280, 390):
            # ---- administrador
            pg = br.new_context(viewport={'width': w, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            entrar(pg, 't@x.pt', 'segredo12')
            pg.click('[data-a=nav][data-v=ecras]'); time.sleep(.5)
            ok('%d: administrador vê «Novo ecrã»' % w, pg.locator('[data-a=new-screen]').count() == 1)
            abrir(pg)
            d = pg.locator('#modal-root details.proof-log', has_text='Player')
            ok('%d: administrador vê a secção «Player»' % w, d.count() == 1)
            ok('%d: a secção «Player» está fechada por defeito' % w, d.count() == 1 and d.first.get_attribute('open') is None)
            ok('%d: fechada, a chave não aparece no ecrã' % w, d.count() == 1 and not d.first.locator('dd.mono').first.is_visible())
            d.first.locator('summary').click(); time.sleep(.3)
            t = pg.inner_text('#modal-root')
            ok('%d: aberta, mostra o código, a chave e a ligação' % w, 'Chave' in t and 'Ligação para abrir no ecrã' in t and 'Copiar comando de instalação' in t)
            ok('%d: administrador vê «Eliminar ecrã»' % w, pg.locator('[data-a=del-screen]').count() == 1)
            ok('%d: administrador vê o botão para alterar a resolução' % w, pg.locator('[data-a=edit-res]').count() == 1)
            pg.click('[data-a=adv-toggle]'); time.sleep(.4)
            ok('%d: administrador pode ajustar a imagem' % w, pg.locator('#modal-root [data-a=set-opt]').count() > 0)
            ov = pg.evaluate('document.documentElement.scrollWidth-window.innerWidth'); ok('%d: administrador sem scroll horizontal' % w, ov <= 0)
            # ---- operador
            pg2 = br.new_context(viewport={'width': w, 'height': 900}).new_page(); pg2.on('pageerror', lambda e: errs.append(str(e)))
            entrar(pg2, 'o@x.pt', 'abcdef12')
            pg2.click('[data-a=nav][data-v=ecras]'); time.sleep(.5)
            ok('%d: operador vê «Novo ecrã», mas bloqueado' % w, pg2.locator('[data-a=new-screen][data-locked]').count() == 1)
            pg2.locator('[data-a=new-screen]').click(force=True); time.sleep(.3)
            ok('%d: ao carregar em «Novo ecrã» só aparece o aviso (não abre a janela)' % w, 'Só o administrador pode fazer isto' in pg2.inner_text('body') and pg2.locator('form[data-form=screen]').count() == 0)
            abrir(pg2)
            t2 = pg2.inner_text('#modal-root')
            d2 = pg2.locator('#modal-root details.proof-log', has_text='Player')
            ok('%d: operador vê a secção «Player», sem código, chave nem ligação' % w, d2.count() == 1 and 'Só o administrador vê o código' in d2.first.inner_text().replace('\n', ' ') + ' ' + d2.first.evaluate('e=>e.textContent') and 'Ligação para abrir no ecrã' not in t2 and 'Copiar comando' not in t2 and pg2.locator('#modal-root dd.mono').count() == 0)
            ok('%d: operador vê «Eliminar ecrã», bloqueado' % w, pg2.locator('[data-a=del-screen][data-locked]').count() == 1)
            ok('%d: operador vê o botão da resolução, bloqueado' % w, pg2.locator('[data-a=edit-res][data-locked]').count() == 1)
            ok('%d: operador continua a poder alterar o nome e o horário' % w, pg2.locator('[data-a=edit-name]').count() == 1 and pg2.locator('[data-a=edit-place]').count() >= 1 and pg2.locator('[data-a=edit-name][data-locked]').count() == 0)
            pg2.locator('[data-a=edit-res]').click(force=True); time.sleep(.3)
            ok('%d: carregar na resolução não abre a janela' % w, pg2.locator('form[data-form=res]').count() == 0 and 'Só o administrador pode fazer isto' in pg2.inner_text('body'))
            pg2.click('[data-a=adv-toggle]'); time.sleep(.4)
            ok('%d: operador vê o ajuste da imagem igual, mas bloqueado' % w, pg2.locator('#modal-root [data-locked] [data-a=set-opt]').count() > 0 and pg2.locator('#modal-root [data-a=set-opt]:not([data-locked] *)').count() == 0)
            antes = pg2.evaluate('document.querySelector("#modal-root [data-a=set-opt]").getAttribute("aria-pressed")')
            pg2.locator('#modal-root [data-locked] [data-a=set-opt]').last.click(force=True); time.sleep(.3)
            ok('%d: carregar numa opção do ajuste não a altera' % w, pg2.evaluate('document.querySelector("#modal-root [data-a=set-opt]").getAttribute("aria-pressed")') == antes and 'Só o administrador pode fazer isto' in pg2.inner_text('body'))
            ok('%d: operador vê o ajuste atual (texto)' % w, 'Ajuste do vídeo' in pg2.inner_text('#modal-root'))
            # a chave nem vai nos dados que o servidor envia ao operador
            pg2.keyboard.press('Escape'); time.sleep(.3); pg2.click('[data-a=nav][data-v=campanhas]'); time.sleep(.6)
            pg2.evaluate("document.querySelector('[data-a=edit-camp][data-id=C1]').click()"); time.sleep(.6)
            ok('%d: operador vê «Eliminar» na campanha, bloqueado' % w, pg2.locator('[data-a=del-camp][data-locked]').count() == 1)
            pg2.locator('[data-a=del-camp]').click(force=True); time.sleep(.3)
            ok('%d: carregar em «Eliminar» não pede confirmação' % w, pg2.locator('[data-a=del-camp-ok]').count() == 0 and 'Só o administrador pode fazer isto' in pg2.inner_text('body'))
            pg2.keyboard.press('Escape'); time.sleep(.3)
            ov = pg2.evaluate('document.documentElement.scrollWidth-window.innerWidth'); ok('%d: operador sem scroll horizontal' % w, ov <= 0)
        # ---- manual: o operador não vê «Juntar um ecrã novo», o administrador vê
        pg3 = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pg3.on('pageerror', lambda e: errs.append(str(e)))
        entrar(pg3, 'o@x.pt', 'abcdef12'); pg3.click('[data-a=nav][data-v=ecras]'); time.sleep(.5); pg3.click('[data-a=help]'); time.sleep(.5)
        tabs = ' | '.join(pg3.locator('[data-a=help-tab]').all_inner_texts()).lower()
        ok('manual do operador: sem «Juntar um ecrã novo»', 'juntar um ecrã novo' not in tabs)
        pg4 = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pg4.on('pageerror', lambda e: errs.append(str(e)))
        entrar(pg4, 't@x.pt', 'segredo12'); pg4.click('[data-a=nav][data-v=ecras]'); time.sleep(.5); pg4.click('[data-a=help]'); time.sleep(.5)
        tabs = ' | '.join(pg4.locator('[data-a=help-tab]').all_inner_texts()).lower()
        ok('manual do administrador: tem «Juntar um ecrã novo»', 'juntar um ecrã novo' in tabs)
        ok('zero erros JS', not errs)
        br.close()
finally:
    srv.terminate()
print('\nFALHAS', fails)
raise SystemExit(1 if fails else 0)
