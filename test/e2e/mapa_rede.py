"""Painel de 28/12: cartão «Rede ao vivo» (mapa de Portugal com os ecrãs por cidade) e colunas do Painel com a mesma altura.
Corre: python3 test/e2e/mapa_rede.py"""
import subprocess, os, json, time, urllib.request, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8834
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
    # (local, cidade como escrita pelo utilizador, latitude, longitude)
    L = [('BESSA', 'PORTO', 41.17, -8.65), ('PRAÇA MARQUÊS', 'PORTO', 41.15, -8.61), ('ROT. D.SANCHO', 'VNF', None, None), ('BERNARDINO', 'VNF', None, None),
         ('BRAGA', 'Braga', None, None), ('PORTALEGRE', 'ALENTEJO', None, None), ('QUIOSQUE', 'Lisboa', None, None), ('LOJA X', 'Terra do Nunca', None, None),
         ('GARE', 'Évora', None, None), ('PRAÇA', 'Faro', None, None), ('AVENIDA', 'AVEIRO', None, None), ('FÓRUM', 'Coimbra', None, None), ('CAIS', 'Setúbal', None, None)]
    ops = []
    for i, (v, c, la, ln) in enumerate(L):
        sid = 'ECR-%03d' % (i + 1)
        ops.append({'op': 'put', 'coll': 'screens', 'id': sid, 'doc': {'id': sid, 'venue': v, 'city': c, 'spot': 'Entrada', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 4, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': la, 'lng': ln, 'env': '', 'pop': None}}})
    sync(ops)
    vs = sorted(set(x[0] for x in L))
    sync([{'op': 'put', 'coll': 'campaigns', 'id': 'C%d' % k, 'doc': {'id': 'C%d' % k, 'name': 'Campanha %d' % k, 'client': 'Cliente %d' % k, 'venues': vs, 'start': '2020-01-01', 'end': '2099-12-31', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': k, 'items': [], 'sector': '', 'sales': '', 'pauses': []}} for k in (1, 2, 3, 4)])
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        for w, hh, com in ((1697, 967, False), (1697, 967, True), (1280, 800, False), (1280, 800, True), (390, 800, False), (390, 800, True), (320, 700, False)):
            ctx = br.new_context(viewport={'width': w, 'height': hh}); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            def fix(route):
                r = route.fetch(); j = r.json()
                for i, x in enumerate(j.get('screens', [])): x['status'] = 'offline' if i == 0 else 'online'
                if com: j['alerts'] = [{'id': 'fail-ECR-002-x', 'sev': 'warn', 'screen': 'ECR-002', 'title': 'Falhas de reprodução', 'detail': '12 % das reproduções falharam.', 'time': '10:00'}]
                route.fulfill(response=r, json=j)
            pg.route('**/api/state', fix)
            pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
            pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=utilizadores]', state='attached'); time.sleep(1.8)
            # uma só sugestão da IA, como na prática (a oficina de teste não tem campanhas com vídeos e gera muitas)
            pg.evaluate("document.querySelectorAll('.pn-ai .item').forEach((e,i)=>{if(i>0)e.remove();}); document.querySelectorAll('.pn-ai .hint').forEach(e=>e.remove()); window.dispatchEvent(new Event('resize'))"); time.sleep(.5)
            ok('%d px (%s alertas): o cartão «Precisa de atenção» só existe quando há alertas' % (w, 'com' if com else 'sem'), (pg.locator('.pn-att').count() == 1) == com)
            if w >= 1000:
                top = pg.evaluate("[...document.querySelectorAll('#view .cols.pn > .stack')].map(s=>[...s.children].map(e=>(e.className.match(/pn-(att|play|map|ai|cal|net|disk)/)||['?'])[0]).slice(0,2).join(' '))")
                ok('%d px (%s alertas): a primeira linha é %s' % (w, 'com' if com else 'sem', 'atenção | calendário e mapa' if com else 'calendário | mapa'), top[0] == ('pn-att pn-play' if com else 'pn-cal pn-play') and top[1].startswith('pn-cal pn-map' if com else 'pn-map'))
            ok('%d px: sem deslocação para o lado' % w, pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'))
            if w == 1697 and not com:
                ok('o Painel tem o cartão «Rede ao vivo»', pg.locator('.pn-map').count() == 1)
                names = pg.evaluate("[...document.querySelectorAll('.pn-map .mp-n')].map(e=>e.textContent)")
                ok('«VNF» é reconhecido como Vila Nova de Famalicão e «PORTO», «ALENTEJO» e «AVEIRO» sem depender de maiúsculas', 'Vila Nova de Famalicão' in names and 'Porto' in names and 'Alentejo' in names and 'Aveiro' in names)
                ok('cada cidade aparece uma só vez (Porto agrupa os 2 ecrãs)', len(names) == len(set(names)) and pg.locator('.pn-map .mp-row[data-c=Porto] .mp-c').inner_text().startswith('2'))
                ok('a cidade desconhecida fica na lista, sem ponto no mapa, a dizer «Sem posição no mapa»', pg.locator('.pn-map .mp-row', has_text='Terra Do Nunca').count() == 1 and 'Sem posição no mapa' in pg.locator('.pn-map .mp-row', has_text='Terra Do Nunca').inner_text() and pg.locator('.pn-map .mk[data-c="Terra Do Nunca"]').count() == 0)
                ok('há um ponto no mapa por cada cidade com posição', pg.locator('.pn-map .mk').count() == len(names) - 1)
                ok('o ponto de Porto está vermelho (um ecrã sem ligação) e o de Lisboa verde', 'bad' in pg.get_attribute('.pn-map .mk[data-c=Porto]', 'class') and 'ok' in pg.get_attribute('.pn-map .mk[data-c=Lisboa]', 'class'))
                ok('as etiquetas dos pontos só aparecem ao passar o rato ou ao escolher', not pg.locator('.pn-map .mk[data-c=Faro] .mk-l').is_visible())
                pg.click('.pn-map .mp-row[data-c=Faro]'); time.sleep(.3)
                ok('escolher uma cidade marca o ponto e mostra os seus ecrãs', pg.get_attribute('.pn-map .mk[data-c=Faro]', 'aria-pressed') == 'true' and pg.locator('.pn-map .mp-scr').count() == 1 and pg.locator('.pn-map .mk[data-c=Faro] .mk-l').is_visible())
                pg.click('.pn-map .mk[data-c=Faro]'); time.sleep(.3)
                ok('voltar a tocar fecha-a', pg.locator('.pn-map .mp-scr').count() == 0)
                pg.click('.pn-map .mp-row[data-c=Faro]'); time.sleep(.3); pg.click('.pn-map .mp-scr'); time.sleep(.6)
                ok('tocar num ecrã abre a ficha dele', pg.locator('.modal').count() > 0 and 'PRAÇA' in pg.locator('.modal').first.inner_text().upper())
                pg.keyboard.press('Escape'); time.sleep(.3)
            pg.evaluate("document.querySelectorAll('.pn-ai .item').forEach((e,i)=>{if(i>0)e.remove();}); document.querySelectorAll('.pn-ai .hint').forEach(e=>e.remove()); window.dispatchEvent(new Event('resize'))"); time.sleep(.5)   # (os cliques acima voltaram a desenhar o Painel)
            if w >= 1000:
                m = pg.evaluate("""()=>{const pn=document.querySelector('#view .cols.pn'), st=[...pn.querySelectorAll(':scope > .stack')];
                  const bot=st.map(s=>Math.round(s.getBoundingClientRect().bottom));
                  const last=st.map(s=>Math.round(s.lastElementChild.getBoundingClientRect().bottom));
                  const act=st.map(s=>[...s.children].map(c=>c.offsetHeight)); pn.classList.add('pn-measure');
                  const nat=st.map(s=>[...s.children].map(c=>c.offsetHeight)); pn.classList.remove('pn-measure');
                  let grow=0; act.forEach((a,i)=>a.forEach((x,j)=>{grow=Math.max(grow,x-nat[i][j]);}));
                  return {bot:bot,last:last,grow:grow,n:st.map(s=>s.children.length)}}""")
                ok('%d px: as duas colunas do Painel acabam à mesma altura (sem buraco por baixo da mais curta)' % w, abs(m['last'][0] - m['last'][1]) <= 2)
                ok('%d px: nenhum cartão estica mais de 100 px para o conseguir (%d px)' % (w, m['grow']), m['grow'] <= 100)
                ok('%d px: nenhuma coluna ficou vazia' % w, min(m['n']) >= 2)
            else:
                order = pg.evaluate("[...document.querySelectorAll('#view .cols.pn > .stack > *')].map(e=>(e.className.match(/pn-(att|play|map|ai|cal|net|disk)/)||['?'])[0]).join(' ')")
                got = pg.evaluate("[...document.querySelectorAll('#view .cols.pn > .stack > *')].sort((a,b)=>(+getComputedStyle(a).order)-(+getComputedStyle(b).order)||0).map(e=>(e.className.match(/pn-(att|play|map|ai|cal|net|disk)/)||['?'])[0]).join(' ')")
                ok('%d px: no telemóvel a ordem dos cartões é a combinada (com e sem alertas)' % w, got.split()[:5] == ['pn-att', 'pn-play', 'pn-map', 'pn-cal', 'pn-ai'] if com else got.split()[:4] == ['pn-map', 'pn-play', 'pn-cal', 'pn-ai'])
        ok('sem erros na consola da página', not errs)
        if errs: print(errs)
        br.close()
finally:
    srv.terminate()
print('\n%d falhas' % len(fails) if fails else '\nTUDO OK')
raise SystemExit(1 if fails else 0)
