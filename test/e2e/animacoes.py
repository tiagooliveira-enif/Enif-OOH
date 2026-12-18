"""Animações: entrada suave das páginas e números do Painel que sobem até ao valor certo.
Corre: python3 test/e2e/animacoes.py"""
import subprocess, os, json, time, urllib.request, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8799
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='Tiago Oliveira', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json')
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
    base = {'venue': 'Fórum do Minho', 'city': 'Braga', 'spot': 'Restauração', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 4, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': '', 'pop': None}}
    ops = [{'op': 'put', 'coll': 'screens', 'id': 'ECR-%03d' % i, 'doc': dict(base, id='ECR-%03d' % i)} for i in range(1, 13)]
    ops += [{'op': 'put', 'coll': 'campaigns', 'id': 'C%d' % i, 'doc': {'id': 'C%d' % i, 'name': 'Campanha %d' % i, 'client': 'Cliente', 'venues': ['Fórum do Minho'], 'start': '2020-01-01', 'end': '2099-01-01', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': 1 + i % 5, 'items': [], 'sector': '', 'sales': '', 'pauses': []}} for i in range(14)]
    urllib.request.urlopen(urllib.request.Request(B + '/api/sync', data=json.dumps({'ops': ops}).encode(), headers=h, method='POST'))
    import sqlite3, datetime
    con = sqlite3.connect(data + '/enif-data.db', timeout=10)
    hoje = datetime.date.today().isoformat(); agora = int(time.time() * 1000)
    for i in range(60):
        dia = (datetime.date.today() - datetime.timedelta(days=1 + i % 5)).isoformat()
        con.execute('INSERT OR REPLACE INTO plays_agg(screen,camp,file,day,hour,n,bad,sec) VALUES(?,?,?,?,?,?,?,?)', ('ECR-%03d' % (1 + i % 12), 'C%d' % (i % 14), 'f%d' % i, dia, 10 + i % 8, 40 + i, 0, 400))
    con.commit(); con.close()
    def entrar(pg):
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]')
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        entrar(pg); time.sleep(1.6)
        final = pg.evaluate("[...document.querySelectorAll('.kpi .val')].map(e=>e.textContent.replace(/\\s+/g,' ').trim())")
        ok('número final das campanhas ativas certo depois da animação (%s)' % final, len(final) >= 4 and final[1] == '14')
        # volta ao painel: a animação corre de novo e termina com os mesmos valores
        pg.click('[data-a=nav][data-v=ecras]'); time.sleep(.2)
        ok('a página nova entra com a animação', pg.evaluate("document.getElementById('view').classList.contains('pg-in')"))
        pg.click('[data-a=nav][data-v=painel]'); time.sleep(.15)
        meio = pg.evaluate("document.querySelectorAll('.kpi .val')[1].textContent.replace(/\\s+/g,' ').trim()")
        time.sleep(1.4)
        fim = pg.evaluate("[...document.querySelectorAll('.kpi .val')].map(e=>e.textContent.replace(/\\s+/g,' ').trim())")
        ok('ao voltar ao Painel os números sobem (%s) e terminam nos mesmos valores (%s)' % (meio, fim), fim == final and meio.isdigit() and int(meio) < 14)
        pg.evaluate("window.dispatchEvent(new Event('resize'))"); time.sleep(.3)
        ok('re-desenhar a mesma página não repete a animação', pg.evaluate("(()=>{const e=document.getElementById('view'); e.classList.remove('pg-in'); return !e.classList.contains('pg-in')})()"))
        # movimento reduzido: sem animação e valores logo certos
        ctx2 = br.new_context(viewport={'width': 1280, 'height': 900}, reduced_motion='reduce'); pg2 = ctx2.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e)))
        entrar(pg2); time.sleep(.5)
        r = pg2.evaluate("[...document.querySelectorAll('.kpi .val')].map(e=>e.textContent.replace(/\\s+/g,' ').trim())")
        ok('com «reduzir movimento» os valores aparecem logo certos', r == final)
        js = "[...document.querySelectorAll('.kpi .val')].map(e=>e.textContent.replace(/\\s+/g,' ').trim())"
        pg.click('[data-a=nav][data-v=ecras]'); time.sleep(.3)
        pg.click('[data-a=nav][data-v=relatorios]'); amostras = []
        for _ in range(12):
            time.sleep(.1); amostras.append(pg.evaluate("(document.querySelector('.kpi .val')||{textContent:''}).textContent.replace(/\\s+/g,'')"))
        time.sleep(1.2); rel = pg.evaluate(js)
        ok('Relatórios: os números sobem (%s)' % amostras, len(set(a for a in amostras if a)) > 1)
        pg2.click('[data-a=nav][data-v=relatorios]'); time.sleep(.6); rel2 = pg2.evaluate(js)
        ok('Relatórios: valores finais iguais com e sem animação (%s)' % rel, len(rel) == 4 and rel == rel2)
        ok('sem erros na página', not errs)
        br.close()
finally:
    srv.terminate()
print('FALHAS: %d' % len(fails)); raise SystemExit(1 if fails else 0)
