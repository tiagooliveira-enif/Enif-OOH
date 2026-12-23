"""Painel, «Precisa de atenção»: aviso «ainda não passou» quando uma campanha que devia estar a passar num ecrã online não passou em 15 minutos. Sai sozinho quando passa."""
import datetime, subprocess, os, time, tempfile, urllib.request, json, io, sqlite3
from playwright.sync_api import sync_playwright
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8831
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', ENIF_NOPASS_CACHE_MS='0', DATA_DIR=data, ADMIN_NAME='Tiago', ADMIN_EMAIL='t@enif.pt', ADMIN_PASS='palavra-passe-longa', PORT=str(port))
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
try:
    tok = call('POST', '/api/login', {'email': 't@enif.pt', 'pass': 'palavra-passe-longa'})['token']
    V = [('Fórum', 'Braga', 'Restauração'), ('Praça', 'Lisboa', 'Totem'), ('Bessa', 'Porto', 'Entrada'), ('Rotunda', 'VNF', 'Painel')]
    ops = [{'op': 'put', 'coll': 'screens', 'id': 'ECR-%03d' % i, 'doc': {'id': 'ECR-%03d' % i, 'venue': v, 'city': c, 'spot': sp, 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 6, 'order': [], 'draft': None, 'on': 0, 'off': 24, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': '', 'pop': None}}} for i, (v, c, sp) in enumerate(V, 1)]
    call('POST', '/api/sync', {'ops': ops}, tok)
    buf = io.BytesIO(); Image.new('RGB', (64, 36), (200, 160, 40)).save(buf, 'PNG')
    f = json.loads(urllib.request.urlopen(urllib.request.Request(B + '/api/upload?name=a.png&mime=image/png&screens=ECR-001,ECR-002,ECR-003,ECR-004&secs=10', data=buf.getvalue(), headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/octet-stream'}, method='PUT')).read())['id']
    camp = lambda i, n, venues: {'id': i, 'name': n, 'client': 'Cli', 'venues': venues, 'start': '2020-01-01', 'end': '2099-01-01', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': 1, 'items': [{'f': f}], 'sector': '', 'sales': '', 'pauses': []}
    call('POST', '/api/sync', {'ops': [{'op': 'put', 'coll': 'campaigns', 'id': 'C1', 'doc': camp('C1', 'Natal', ['Fórum'])}, {'op': 'put', 'coll': 'campaigns', 'id': 'C2', 'doc': camp('C2', 'Janeiro', ['Praça', 'Rotunda'])}, {'op': 'put', 'coll': 'campaigns', 'id': 'C4', 'doc': camp('C4', 'No Bessa', ['Bessa'])}, {'op': 'put', 'coll': 'campaigns', 'id': 'C3', 'doc': camp('C3', 'Acabada de gravar', ['Rotunda'])}]}, tok)
    keys = {s['id']: s['playerKey'] for s in call('GET', '/api/state', tok=tok)['screens']}
    hb = lambda e, queue=0: call('POST', '/api/player/heartbeat', {'code': e, 'key': keys[e], 'c': None, 'ver': '30', 'w': 1920, 'h': 1080, 'queue': queue})
    for e in ('ECR-001', 'ECR-002', 'ECR-003', 'ECR-004'): hb(e)
    hb('ECR-003', queue=5)                                                      # ECR-003 tem passagens por enviar: não se avalia
    now = int(time.time() * 1000); minute = now // 60000
    con = sqlite3.connect(data + '/enif-data.db', timeout=10)
    con.execute('UPDATE live SET first_seen=?', (now - 3 * 3600000,))           # os ecrãs já existem há 3 h
    con.execute('DELETE FROM camp_saved')
    for c in ('C1', 'C2', 'C4'): con.execute('INSERT INTO camp_saved(camp,ts) VALUES(?,?)', (c, now - 2 * 3600000))
    con.execute('INSERT INTO camp_saved(camp,ts) VALUES(?,?)', ('C3', now - 5 * 60000))   # C3 foi gravada há 5 min
    for e in ('ECR-001', 'ECR-002', 'ECR-003', 'ECR-004'):
        for m in range(minute - 30, minute + 1): con.execute('INSERT OR IGNORE INTO beats(screen,minute) VALUES(?,?)', (e, m))
    con.commit()
    def np():
        return {a['id'].split('-')[1]: a for a in call('GET', '/api/state', tok=tok)['alerts'] if a['id'].startswith('np-')}
    r = np()
    ok('C1 no ecrã online sem passagens: aparece o aviso', 'C1' in r)
    a = r.get('C1') or {}
    ok('o aviso é «ainda não passou», do ecrã ECR-001 e da campanha C1', 'ainda não passou' in a.get('title', '') and a.get('screen') == 'ECR-001' and a.get('camp') == 'C1')
    ok('o texto fala em 15 minutos e diz que sai sozinho', '15 minutos' in a.get('detail', '') and 'sai sozinho' in a.get('detail', ''))
    ok('C2 em dois ecrãs: um só aviso, em 2 ecrãs, sem ecrã único', 'C2' in r and '2 ecrãs' in r['C2']['title'] and r['C2'].get('screen') is None)
    ok('C3 gravada há 5 min: ainda não há aviso', 'C3' not in r)
    ok('só um aviso por campanha (C1 e C2)', len(r) == 2)
    ok('C2 junta os dois ecrãs no texto', 'ECR-002' in r['C2']['detail'] and 'ECR-004' in r['C2']['detail'])
    ok('ecrã com passagens por enviar (Bessa) não se avalia: sem aviso para C4', 'C4' not in r)
    # passa a campanha C1 no ecrã -> o aviso sai
    con.execute("INSERT INTO plays(pid,screen,camp,file,ts,day,hour,dur,ok) VALUES('x1','ECR-001','C1',?,?,?,?,10,1)", (f, now - 3 * 60000, datetime.date.today().isoformat(), 12)); con.commit()
    r = np()
    ok('C1 passou há 3 min: o aviso sai sozinho', 'C1' not in r and 'C2' in r)
    # uma passagem falhada não conta como passar
    con.execute("DELETE FROM plays"); con.execute("INSERT INTO plays(pid,screen,camp,file,ts,day,hour,dur,ok) VALUES('x2','ECR-001','C1',?,?,?,?,10,0)", (f, now - 3 * 60000, datetime.date.today().isoformat(), 12)); con.commit()
    ok('passagem falhada não conta: o aviso mantém-se', 'C1' in np())
    # C3 passa a ser antiga -> aparece
    con.execute('UPDATE camp_saved SET ts=? WHERE camp=?', (now - 40 * 60000, 'C3')); con.commit()
    ok('passados mais de 15 min desde que foi gravada, C3 já avisa', 'C3' in np())
    # ecrã sem ligação (sem sinal há mais de 2,5 min): sem aviso
    con.execute("UPDATE live SET last_seen=? WHERE screen='ECR-001'", (now - 10 * 60000,)); con.commit()
    ok('ecrã sem ligação: não há aviso «ainda não passou» (já há «Ecrã sem ligação»)', 'C1' not in np())
    con.execute("UPDATE live SET last_seen=? WHERE screen='ECR-001'", (now,)); con.commit()
    # o ecrã só esteve ligado há 5 min (poucas batidas): sem aviso
    con.execute("DELETE FROM beats WHERE screen='ECR-001' AND minute<?", (minute - 4,)); con.commit()
    ok('ecrã que esteve ligado só os últimos minutos: sem aviso', 'C1' not in np())
    # fora das notificações por e-mail e aviso no computador
    src = open(os.path.join(ROOT, 'server.js'), encoding='utf-8').read()
    ok('não entra nos avisos por e-mail nem no computador (só no Painel)', "/^np-/" not in src.split('function importantAlerts0')[1].split('resumo semanal')[0])
    con.close()
    # --- app: aparece no Painel
    with sync_playwright() as p:
        br = p.chromium.launch(); pg = br.new_context(viewport={'width': 1280, 'height': 900}).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@enif.pt'); pg.fill('#lg-pass', 'palavra-passe-longa')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]', state='attached'); time.sleep(2)
        txt = pg.inner_text('.pn-att')
        ok('Painel › Precisa de atenção mostra «Acabada de gravar ainda não passou»', 'Acabada de gravar' in txt and 'ainda não passou' in txt)
        ok('e o texto da explicação', 'se continuar assim, veja o ecrã' in txt)
        ok('sem erros na página', not errs)
        br.close()
finally:
    srv.terminate()
print('FALHAS:', fails)
