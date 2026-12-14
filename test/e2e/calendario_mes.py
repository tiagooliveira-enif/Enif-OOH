"""Calendário de campanhas: por defeito o mês (inícios e fins por dia), a semana é a segunda opção.
Corre: python3 test/e2e/calendario_mes.py"""
import subprocess, os, json, time, urllib.request, tempfile, datetime, calendar
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8791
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
    t = datetime.date.today(); a = t.replace(day=1); z = t.replace(day=calendar.monthrange(t.year, t.month)[1])
    def camp(i, nome, s, e, cor):
        return {'op': 'put', 'coll': 'campaigns', 'id': i, 'doc': {'id': i, 'name': nome, 'client': 'Cliente ' + i, 'venues': ['Fórum do Minho'], 'start': s.isoformat(), 'end': e.isoformat(), 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': cor, 'items': [], 'sector': '', 'sales': '', 'pauses': []}}
    sync([camp('C1', 'Mensal Alfa', a, z, 1), camp('C2', 'Outra Beta', a, a, 2)])
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1440, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
        pg.click('[data-a=nav][data-v=campanhas]'); time.sleep(.8)
        ok('abre no mês por defeito', pg.locator('#mgrid').count() == 1 and pg.locator('.cal').count() == 0)
        ordem = pg.evaluate("[...document.querySelectorAll('.cspan button')].map(b=>b.textContent)")
        ok('ordem do seletor: Mês, Semana (%s)' % ordem, ordem == ['Mês', 'Semana'])
        ok('Mês vem selecionado', pg.evaluate("document.querySelector('.cspan button[data-s=mes]').getAttribute('aria-pressed')") == 'true')
        ini = pg.locator('.mw2 .mev.ini'); fim = pg.locator('.mw2 .mev.fim')
        ok('Mensal Alfa começa no dia 1', ini.filter(has_text='Mensal Alfa').count() == 1)
        ok('Mensal Alfa acaba no último dia do mês', fim.filter(has_text='Mensal Alfa').count() == 1)
        ok('Outra Beta aparece a começar e a acabar', ini.filter(has_text='Outra Beta').count() == 1 and fim.filter(has_text='Outra Beta').count() == 1)
        ok('dias do meio não têm barras', pg.locator('.mw2 .mev').count() == 4)
        pg.locator('.mw2 .mev.ini').filter(has_text='Mensal Alfa').click(); time.sleep(.6)
        ok('clicar numa campanha abre a edição', pg.locator('form[data-form=campaign]').count() == 1)
        pg.keyboard.press('Escape'); time.sleep(.4)
        l0 = pg.inner_text('.week-nav .lbl')
        pg.click('[data-a=month][data-d="1"]'); time.sleep(.5)
        ok('seta seguinte muda o mês', pg.inner_text('.week-nav .lbl') != l0 and pg.locator('.mw2 .mev.ini').count() == 0)
        ok('aparece «Este mês»', pg.locator('[data-a=month][data-d="0"]').count() == 1)
        pg.click('[data-a=month][data-d="0"]'); time.sleep(.5)
        ok('«Este mês» volta ao mês atual', pg.inner_text('.week-nav .lbl') == l0 and pg.locator('.mw2 .mev').count() == 4)
        pg.fill('#cq', 'beta'); time.sleep(.5)
        ok('a pesquisa filtra o calendário', pg.locator('.mw2 .mev').filter(has_text='Mensal Alfa').count() == 0 and pg.locator('.mw2 .mev').filter(has_text='Outra Beta').count() == 2)
        ok('a pesquisa lista a campanha encontrada', pg.locator('.cq-res .cprow').count() == 1 and 'Outra Beta' in pg.inner_text('.cq-res'))
        pg.click('[data-a=month][data-d="1"]'); time.sleep(.5)
        ok('noutro mês a lista continua a mostrá-la', pg.locator('.mw2 .mev').count() == 0 and pg.locator('.cq-res .cprow').count() == 1)
        pg.click('.cq-res .cprow'); time.sleep(.6)
        ok('clicar no resultado abre a edição', pg.locator('form[data-form=campaign]').count() == 1)
        pg.keyboard.press('Escape'); time.sleep(.3)
        pg.click('[data-a=month][data-d="0"]'); time.sleep(.4)
        pg.fill('#cq', 'zzzz'); time.sleep(.4)
        ok('sem resultados diz que não encontrou', 'Nenhuma campanha encontrada' in pg.inner_text('.cq-res'))
        pg.fill('#cq', ''); time.sleep(.4)
        pg.click('[data-a=cspan][data-s=sem]'); time.sleep(.6)
        ok('Semana mostra a vista semanal', pg.locator('.cal').count() == 1 and pg.locator('#mgrid').count() == 0 and pg.locator('.crow:not(.chead)').count() == 2)
        pg.click('[data-a=week][data-d="1"]'); pg.click('[data-a=week][data-d="1"]'); pg.click('[data-a=week][data-d="1"]'); pg.click('[data-a=week][data-d="1"]'); pg.click('[data-a=week][data-d="1"]'); time.sleep(.5)
        ok('Semana: campanha fora da semana mostra «Fora desta semana» com as datas', 'Fora desta semana:' in pg.inner_text('.cal') and '/' in pg.locator('.crow:not(.chead) small').first.inner_text())
        pg.click('[data-a=week][data-d="0"]'); time.sleep(.4)
        ok('Semana: a campanha que decorre esta semana não mostra «Fora desta semana»', 'Fora desta semana' not in pg.locator('.crow').filter(has_text='Mensal Alfa').first.inner_text())   # (a outra, do dia 1, só está nesta semana se hoje for na 1.ª semana do mês)
        pg.click('[data-a=cspan][data-s=mes]'); time.sleep(.6)
        ok('voltar a Mês', pg.locator('#mgrid').count() == 1)
        ok('sem erros de script', not errs)
        m = br.new_context(viewport={'width': 390, 'height': 800}, is_mobile=True, has_touch=True).new_page()
        m.goto(B + '/app/'); m.wait_for_selector('#lg-email'); m.fill('#lg-email', 't@x.pt'); m.fill('#lg-pass', 'segredo12')
        m.click('form[data-form=login] button[type=submit]'); time.sleep(1.5)
        m.evaluate("document.querySelector('[data-a=nav][data-v=campanhas]').click()"); time.sleep(.8)
        ok('no telemóvel também abre no mês', m.locator('#mgrid').count() == 1 and m.locator('.cal').count() == 0)
        ok('no telemóvel o seletor Mês | Semana aparece', m.locator('.cspan').is_visible())
        ok('no telemóvel não há nomes nos dias, só pontos', not m.locator('.mw2 .mev').first.is_visible() and m.locator('.mdots i').count() >= 4)
        ok('no telemóvel há a lista do dia', m.locator('.mdet').is_visible())
        m.tap('.dc[data-d="%s"]' % a.isoformat()); time.sleep(.4)
        ok('tocar no dia 1 mostra Mensal Alfa e Outra Beta', 'Mensal Alfa' in m.inner_text('.mdet') and 'Outra Beta' in m.inner_text('.mdet'))
        m.locator('.mdet .mev').first.tap(); time.sleep(.6)
        ok('tocar numa campanha da lista abre a edição', m.locator('form[data-form=campaign]').count() == 1)
        m.keyboard.press('Escape'); time.sleep(.4)
        ok('no telemóvel não há scroll horizontal', m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
        m.click('[data-a=cspan][data-s=sem]'); time.sleep(.5)
        ok('no telemóvel a Semana continua a funcionar', m.locator('.cal').count() == 1 and m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
        br.close()
finally:
    srv.terminate()
print('FALHAS:', len(fails)); raise SystemExit(1 if fails else 0)
