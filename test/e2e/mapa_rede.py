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
                ok('a lista começa pela cidade com ecrãs sem ligação (Porto)', pg.locator('.pn-map .mp-row').first.get_attribute('data-c') == 'Porto')
                ok('cada ponto mostra o número de ecrãs (também 1)', pg.locator('.pn-map .mk[data-c=Faro]').inner_text().strip().startswith('1'))
                pos = pg.evaluate("[...document.querySelectorAll('.pn-map .mk')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.left+r.width/2),Math.round(r.top+r.height/2)]})")
                ok('nenhum ponto do mapa fica em cima de outro', all(((a[0]-b[0])**2+(a[1]-b[1])**2)**.5 >= 12 for i, a in enumerate(pos) for b in pos[i+1:]))
                dentro = pg.evaluate("""(()=>{const p=document.querySelector('.pn-map .mapbox path'),sv=p.ownerSVGElement;const ok=(x,y)=>p.isPointInFill(new DOMPoint(x,y));return [...document.querySelectorAll('.pn-map .mk')].filter(e=>!(e.dataset.c==='Terra Do Nunca')).map(e=>{const x=parseFloat(e.style.left)*2.5,y=parseFloat(e.style.top)*4.8,m=3;return [e.dataset.c,ok(x,y)&&ok(x-m,y)&&ok(x+m,y)&&ok(x,y-m)&&ok(x,y+m)]})})()""")
                ok('todos os pontos ficam dentro do território, nenhum na costa ou no mar (%s)' % ', '.join(n for n, v in dentro if not v), all(v for n, v in dentro))
                ok('nenhum ponto mostra o nome sem o rato (regra geral, vermelho incluído)', not any(pg.locator('.pn-map .mk .mk-l').nth(i).is_visible() for i in range(pg.locator('.pn-map .mk .mk-l').count())))
                pg.hover('.pn-map .mk.bad'); time.sleep(.3)
                ok('ao passar o rato no ponto vermelho (Porto) abre o menu com o nome, os ecrãs e o estado', pg.locator('.pn-map .mk[data-c=Porto] .mk-l').is_visible() and all(x in pg.locator('.pn-map .mk[data-c=Porto] .mk-l').inner_text().replace('\xa0', ' ') for x in ('Porto', 'ecrãs', 'sem ligação')))
                eti = pg.evaluate("""[...document.querySelectorAll('.pn-map .mk.bad .mk-l')].map(e=>{const r=e.getBoundingClientRect(),c=document.querySelector('.pn-map').getBoundingClientRect();return r.left>=c.left&&r.right<=c.right})""")
                ok('o nome do ponto vermelho não sai do cartão', all(eti))
                pg.mouse.move(5, 5); time.sleep(.2)
                ok('ao tirar o rato o nome volta a esconder-se', not pg.locator('.pn-map .mk[data-c=Porto] .mk-l').is_visible())
                pg.hover('.pn-map .mp-row[data-c=Faro]'); time.sleep(.3)
                ok('passar o rato numa cidade da lista acende o ponto (e a linha mantém o desenho)', 'lit' in pg.get_attribute('.pn-map .mk[data-c=Faro]', 'class') and pg.evaluate("getComputedStyle(document.querySelector('.pn-map .mp-row[data-c=Faro]')).display") == 'flex')
                pg.mouse.move(5, 5); time.sleep(.2)
                # abrir uma cidade só mexe no cartão do mapa: os outros não mudam de coluna, de altura nem se redesenham
                snap = "[...document.querySelectorAll('#view .cols.pn > .stack')].map((st,i)=>[...st.children].filter(e=>!e.classList.contains('pn-map')).map(e=>e.className.split(' ')[0]+'@'+i+':'+e.offsetHeight))"
                pg.evaluate("document.querySelector('#view').dataset.marca = '1'; document.querySelector('.pn-play').dataset.marca = 'x'")
                antes = pg.evaluate(snap)
                pg.click('.pn-map .mp-row[data-c=Porto]'); time.sleep(.4)
                depois = pg.evaluate(snap)
                ok('abrir uma cidade não muda os outros cartões (mesma coluna, mesma altura)', antes == depois)
                ok('os outros cartões não foram redesenhados ao abrir a cidade', pg.evaluate("document.querySelector('.pn-play').dataset.marca") == 'x')
                pg.click('.pn-map .mp-row[data-c=Porto]'); time.sleep(.4)
                fim = pg.evaluate(snap)
                ok('fechar a cidade devolve os cartões ao que estavam', all(abs(int(a.split(':')[1]) - int(b.split(':')[1])) <= 2 for sa, sb in zip(antes, fim) for a, b in zip(sa, sb)) and [len(c) for c in antes] == [len(c) for c in fim])
                pg.click('.pn-map .mp-row[data-c=Faro]'); time.sleep(.3)
                ok('escolher uma cidade marca o ponto e mostra os seus ecrãs (o menu só abre com o rato no ponto)', pg.get_attribute('.pn-map .mk[data-c=Faro]', 'aria-pressed') == 'true' and pg.locator('.pn-map .mp-scr').count() == 1 and not pg.locator('.pn-map .mk[data-c=Faro] .mk-l').is_visible())
                pg.click('.pn-map .mk[data-c=Faro]'); time.sleep(.3)
                ok('voltar a tocar fecha-a', pg.locator('.pn-map .mp-scr').count() == 0)
                pg.click('.pn-map .mp-row[data-c=Faro]'); time.sleep(.3); pg.click('.pn-map .mp-scr'); time.sleep(.6)
                ok('tocar num ecrã abre a ficha dele', pg.locator('.modal').count() > 0 and 'PRAÇA' in pg.locator('.modal').first.inner_text().upper())
                pg.keyboard.press('Escape'); time.sleep(.3)
            if pg.locator('.pn-map .mp-row[aria-expanded=true]').count(): pg.click('.pn-map .mp-row[aria-expanded=true]'); time.sleep(.3)   # com uma cidade aberta os outros cartões ficam parados de propósito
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
                ok('%d px: nenhum cartão estica mais de 180 px para o conseguir (%d px)' % (w, m['grow']), m['grow'] <= 180)
                q = pg.evaluate("""()=>{const pn=document.querySelector('#view .cols.pn'), box=pn.querySelector('.pn-play .stiles'), v=[...box.querySelectorAll(':scope > .stile:not(.lim-h)')];
                  const real=Math.max(...v.map(e=>e.offsetHeight)); pn.classList.add('pn-measure'); const nat=Math.max(...v.map(e=>e.offsetHeight)); pn.classList.remove('pn-measure');
                  return {real:real, nat:nat, cap:box.classList.contains('cap'), vis:v.length, ocultos:box.querySelectorAll(':scope > .stile.lim-h').length}}""")
                ok('%d px: os quadrados de «A reproduzir agora» não passam de 130 px (%d px, com %d ecrãs à vista)' % (w, q['real'], q['vis']), (not q['cap']) or q['real'] <= 130)
                ok('%d px: nenhuma coluna ficou vazia' % w, min(m['n']) >= 2)
                if pg.locator('.pn-play .lim-more button').count():
                    pg.click('.pn-play .lim-more button'); time.sleep(.8)
                    g2 = pg.evaluate("""()=>{const pn=document.querySelector('#view .cols.pn'), st=[...pn.querySelectorAll(':scope > .stack')];
                      const act=st.map(s=>[...s.children].map(c=>c.offsetHeight)); pn.classList.add('pn-measure');
                      const nat=st.map(s=>[...s.children].map(c=>c.offsetHeight)); pn.classList.remove('pn-measure');
                      let grow=0; act.forEach((a,i)=>a.forEach((v,j)=>{grow=Math.max(grow,v-nat[i][j]);})); return grow}""")
                    ok('%d px: com «Ver tudo» aberto nenhum cartão fica com buraco dentro (cresce %d px)' % (w, g2), g2 <= 100)
                    pg.click('.pn-play .lim-more button'); time.sleep(.6)
            else:
                order = pg.evaluate("[...document.querySelectorAll('#view .cols.pn > .stack > *')].map(e=>(e.className.match(/pn-(att|play|map|ai|cal|net|disk)/)||['?'])[0]).join(' ')")
                got = pg.evaluate("[...document.querySelectorAll('#view .cols.pn > .stack > *')].sort((a,b)=>(+getComputedStyle(a).order)-(+getComputedStyle(b).order)||0).map(e=>(e.className.match(/pn-(att|play|map|ai|cal|net|disk)/)||['?'])[0]).join(' ')")
                ok('%d px: no telemóvel a ordem dos cartões é a combinada (com e sem alertas)' % w, got.split()[:5] == ['pn-att', 'pn-play', 'pn-cal', 'pn-ai', 'pn-map'] if com else got.split()[:4] == ['pn-play', 'pn-cal', 'pn-ai', 'pn-map'])
                vis = pg.locator('.pn-play .stile:not(.lim-h)').count()
                ok('%d px: no telemóvel «A reproduzir agora» mostra só 8 ecrãs, com «Ver tudo»' % w, vis == 8 and pg.locator('.pn-play .lim-more button').inner_text() == 'Ver tudo')
                pg.click('.pn-play .lim-more button'); time.sleep(.5)
                ok('%d px: no telemóvel «Ver tudo» mostra todos e depois diz «Mostrar só 8»' % w, pg.locator('.pn-play .stile:not(.lim-h)').count() == 13 and pg.locator('.pn-play .lim-more button').inner_text() == 'Mostrar só 8')
                pg.click('.pn-play .lim-more button'); time.sleep(.4)
        ok('sem erros na consola da página', not errs)
        if errs: print(errs)
        br.close()
finally:
    srv.terminate()
print('\n%d falhas' % len(fails) if fails else '\nTUDO OK')
raise SystemExit(1 if fails else 0)
