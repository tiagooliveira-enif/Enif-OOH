"""Animações do mapa «Rede ao vivo»: entrada suave dos pontos só ao abrir o Painel, e transição de cor quando um ecrã muda de estado.
Corre: python3 test/e2e/mapa_animacao.py"""
import subprocess, os, json, time, urllib.request, tempfile
from playwright.sync_api import sync_playwright
ROOT='/home/claude/enif-ooh'; data=tempfile.mkdtemp(); port=8852
env=dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='Tiago', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data+'/none.json')
B='http://127.0.0.1:%d'%port
srv=subprocess.Popen(['node','--disable-warning=ExperimentalWarning','server.js'],cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT); time.sleep(1.5)
try:
    h={'Content-Type':'application/json'}
    tok=json.loads(urllib.request.urlopen(urllib.request.Request(B+'/api/login',data=json.dumps({'email':'t@x.pt','pass':'segredo12'}).encode(),headers=h)).read())['token']
    h['Authorization']='Bearer '+tok
    def sync(ops): urllib.request.urlopen(urllib.request.Request(B+'/api/sync',data=json.dumps({'ops':ops}).encode(),headers=h,method='POST'))
    # (venue, city, spot, lat, lng or None)
    L=[('BESSA','PORTO','PORTO',41.17,-8.65),('PRAÇA MARQUÊS','PORTO','PORTO',41.15,-8.61),('ROT. D.SANCHO','VNF','VNF',None,None),('BERNARDINO','VNF','VNF',None,None),
       ('BRAGA','AV. IMACULADA CONCEIÇÃO','BRAGA',41.55,-8.42),('CONSTITUIÇÃO','PORTO','PORTO',None,None),('PORTALEGRE','ALENTEJO','ALENTEJO',None,None),('ROT. BOAVISTA','PORTO','PORTO',41.16,-8.63),
       ('QUIOSQUE ESTAÇÃO','LISBOA','LISBOA',None,None),('QUIOSQUE MINIPREÇO','FARO','FARO',None,None),('GARE','COIMBRA','COIMBRA',None,None),('AVENIDA','AVEIRO','AVEIRO',None,None),('PRAÇA','SETÚBAL','SETÚBAL',None,None)]
    ops=[]
    for i,(v,sp,c,la,ln) in enumerate(L):
        sid='ECR-%03d'%(i+1)
        ops.append({'op':'put','coll':'screens','id':sid,'doc':{'id':sid,'venue':v,'city':c,'spot':sp,'type':'Painel horizontal','res':'1920×1080','limit':4,'order':[],'draft':None,'loc':{'addr':'','lat':la,'lng':ln,'env':'','pop':None}}})
    sync(ops)
    fails = []
    def ok(n, c):
        print(('PASS ' if c else 'FAIL ') + n)
        if not c: fails.append(n)
    off = set()
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        def novo(reduce=False):
            ctx = br.new_context(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce' if reduce else 'no-preference'); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            def fix(route, _rq=None):
                r = route.fetch(); j = r.json()
                for i, x in enumerate(j.get('screens', [])): x['status'] = 'offline' if i in off else 'online'
                route.fulfill(response=r, json=j)
            pg.route('**/api/state', fix)
            pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
            pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('.pn-map .mk', state='attached'); return ctx, pg
        info = "[...document.querySelectorAll('.pn-map .mk')].map(e=>({i:e.classList.contains('mk-in'),c:e.classList.contains('mk-ch'),an:getComputedStyle(e).animationName,d:e.style.animationDelay}))"
        ctx, pg = novo()
        m = pg.evaluate(info)
        ok('ao abrir o Painel todos os pontos entram com animação (%d pontos)' % len(m), len(m) > 3 and all(x['i'] and x['an'] == 'mkin' for x in m))
        ok('a entrada é escalonada (cada ponto com o seu atraso)', len(set(x['d'] for x in m)) == len(m))
        time.sleep(1.3)
        pg.click('.mp-row'); time.sleep(.5)
        m = pg.evaluate(info)
        ok('ao carregar numa cidade (atualização do cartão) os pontos não voltam a entrar', not any(x['i'] or x['c'] for x in m))
        off.add(4)
        t = time.time(); ch = []
        while time.time() - t < 22 and len(ch) != 1:
            time.sleep(1); ch = [x for x in pg.evaluate(info) if x['c']]
        ok('quando um ecrã passa a offline só esse ponto faz a transição de cor', len(ch) == 1 and ch[0]['an'] == 'mkchg')
        ok('a transição parte da cor antiga (verde)', pg.evaluate("document.querySelector('.pn-map .mk.mk-ch').style.getPropertyValue('--mk-from')") == 'var(--ok)')
        pg.click('[data-a=nav][data-v=ecras]'); time.sleep(.6)
        pg.click('[data-a=nav][data-v=painel]'); pg.wait_for_selector('.pn-map .mk', state='attached'); time.sleep(.2)
        m = pg.evaluate(info)
        ok('ao voltar ao Painel os pontos entram outra vez (e sem transição de cor)', len(m) > 3 and all(x['i'] and not x['c'] for x in m))
        ctx.close()
        off.clear(); ctx, pg = novo(True)
        ok('com «reduzir movimento» não há animação', all(x['an'] == 'none' for x in pg.evaluate(info)))
        ctx.close()
        ok('sem erros na página', not errs)
        br.close()
    print('FALHAS:', len(fails), fails)
finally:
    srv.terminate()
