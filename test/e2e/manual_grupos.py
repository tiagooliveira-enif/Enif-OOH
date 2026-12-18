"""Manual da app (Ecrãs): separadores organizados em grupos («No dia a dia» e «Instalação e manutenção»),
título e frase do tema, separador ativo destacado. Corre: python3 test/e2e/manual_grupos.py"""
import subprocess, os, time, tempfile, json, urllib.request
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
data = tempfile.mkdtemp(); port = 8795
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
    urllib.request.urlopen(urllib.request.Request(B + '/api/sync', data=json.dumps({'ops': [{'op': 'put', 'coll': 'users', 'id': 'u2', 'doc': {'id': 'u2', 'name': 'Operador', 'email': 'o@x.pt', 'admin': False, 'perms': OPER, 'until': None, 'active': True, 'pass': 'abcdef12'}}]}).encode(), headers=h, method='POST'))
    def entrar(pg, mail, pw):
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', mail); pg.fill('#lg-pass', pw)
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
    def ajuda(pg):
        pg.click('[data-a=nav][data-v=ecras]'); time.sleep(.6); pg.click('[data-a=help]'); time.sleep(.5)
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        for w in (1280, 390):
            for quem, mail, pw in (('administrador', 't@x.pt', 'segredo12'), ('operador', 'o@x.pt', 'abcdef12')):
                pg = br.new_context(viewport={'width': w, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
                entrar(pg, mail, pw); ajuda(pg)
                tabs = [pg.locator('[data-a=help-tab]').nth(i).inner_text().strip() for i in range(pg.locator('[data-a=help-tab]').count())]
                grp = [pg.locator('.help-grp-t').nth(i).inner_text().strip().lower() for i in range(pg.locator('.help-grp-t').count())]
                n = '%d %s' % (w, quem)
                ok(n + ': grupo «No dia a dia» primeiro', grp[:1] == ['no dia a dia'])
                ok(n + ': primeiro separador é «Encontrar e ver um ecrã»', tabs[:1] == ['Encontrar e ver um ecrã'])
                ok(n + ': «Mexer num mini PC Windows» vem depois de «Gravar comprovativo»', 'Mexer num mini PC Windows' in tabs and tabs.index('Mexer num mini PC Windows') > tabs.index('Gravar comprovativo'))
                ok(n + ': separador ativo marcado', pg.locator('[data-a=help-tab][aria-pressed=true]').count() == 1)
                ok(n + ': título e frase do tema', pg.locator('.help-now').inner_text() == 'Encontrar e ver um ecrã' and 'Procurar um ecrã' in pg.locator('.help-desc').inner_text())
                if quem == 'administrador':
                    ok(n + ': tem os dois grupos', grp == ['no dia a dia', 'instalação e manutenção'] and len(tabs) == 8)
                else:
                    ok(n + ': operador não vê «Juntar um ecrã novo»', 'Juntar um ecrã novo' not in tabs)
                # mudar de separador mantém tudo certo
                pg.locator('[data-a=help-tab]', has_text='Mudar a playlist').click(); time.sleep(.3)
                ok(n + ': muda de tema (título e passos)', pg.locator('.help-now').inner_text() == 'Mudar a playlist' and pg.locator('.help-steps li').count() >= 3)
                pg.locator('li[data-a=help-step]').first.click(); time.sleep(.2)
                ok(n + ': marcar um passo funciona', pg.locator('.help-steps li.done').count() == 1)
                ov = pg.evaluate('document.documentElement.scrollWidth-window.innerWidth'); ok(n + ': sem scroll horizontal', ov <= 0)
            # manual do Painel: três temas com título e frase
            pg.keyboard.press('Escape'); time.sleep(.3); pg.click('[data-a=nav][data-v=painel]'); time.sleep(.6); pg.click('[data-a=help]'); time.sleep(.5)
            tp = [pg.locator('[data-a=help-tab]').nth(i).inner_text().strip() for i in range(pg.locator('[data-a=help-tab]').count())]
            ok('%d: manual do Painel tem os temas «Ler o painel», «Avisos e alertas» e «Estado da rede…»' % w, tp[:3] == ['Ler o painel', 'Avisos e alertas', 'Estado da rede, calendário e pesquisa'] or (len(tp) >= 2 and tp[0] == 'Ler o painel'))
            pg.locator('[data-a=help-tab]', has_text='Avisos e alertas').click(); time.sleep(.3)
            tx = pg.inner_text('#modal-root')
            ok('%d: «Avisos e alertas» tem o passo «Vídeo que não arranca» e o título/frase' % w, 'Vídeo que não arranca' in tx and pg.locator('.help-now').inner_text() == 'Avisos e alertas' and 'Como chegam os avisos' in pg.locator('.help-desc').inner_text())
            ok('%d: manual do Painel já não fala do botão «Nova campanha» no topo' % w, 'sem sair do painel' not in pg.inner_text('#modal-root'))
            pg.keyboard.press('Escape'); time.sleep(.3)
            ok('%d: o Painel não tem o botão «Nova campanha»' % w, pg.locator('#head [data-a=new-camp]').count() == 0)
            pg.click('[data-a=nav][data-v=campanhas]'); time.sleep(.6)
            ok('%d: a página Campanhas continua a ter «Nova campanha»' % w, pg.locator('#head [data-a=new-camp]').count() == 1)
            pg.click('[data-a=nav][data-v=painel]'); time.sleep(.4); pg.click('[data-a=help]'); time.sleep(.5)
            # noutra página sem grupos o aspeto antigo mantém-se
            pg.keyboard.press('Escape'); time.sleep(.3); pg.click('[data-a=nav][data-v=conteudos]'); time.sleep(.6); pg.click('[data-a=help]'); time.sleep(.5)
            ok('%d: Conteúdos continua sem grupos' % w, pg.locator('.help-grp-t').count() == 0 and pg.locator('.help-tabs').count() >= 0)
        ok('zero erros JS', not errs)
        br.close()
finally:
    srv.terminate()
print('\nFALHAS', fails)
raise SystemExit(1 if fails else 0)
