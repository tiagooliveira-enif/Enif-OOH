import subprocess, os, json, time, urllib.request, tempfile, sys
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); IMG=ROOT+'/test/e2e/img/'
NS=int(os.environ.get('NS',100)); NC=int(os.environ.get('NC',300)); NF=int(os.environ.get('NF',20))
data=tempfile.mkdtemp(); port=8799
env=dict(os.environ,DATA_DIR=data,ADMIN_NAME='T',ADMIN_EMAIL='t@x.pt',ADMIN_PASS='segredo12',PORT=str(port),CONFIG_FILE=data+'/none.json')
srv=subprocess.Popen(['node','--disable-warning=ExperimentalWarning','server.js'],cwd=ROOT,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT)
time.sleep(1.5); B='http://127.0.0.1:%d'%port
def call(m,p,body=None,tok=None):
    h={'Content-Type':'application/json'}
    if tok: h['Authorization']='Bearer '+tok
    return json.loads(urllib.request.urlopen(urllib.request.Request(B+p,data=json.dumps(body).encode() if body is not None else None,headers=h,method=m)).read() or b'null')
def T(label,f):
    t=time.time(); r=f(); print('%-34s %6.0f ms'%(label,(time.time()-t)*1000)); return r
try:
    tok=call('POST','/api/login',{'email':'t@x.pt','pass':'segredo12'})['token']
    ids=['ECR-%03d'%(i+1) for i in range(NS)]
    def scr(i,id): return {'id':id,'venue':'Local %d'%(i+1),'city':['Lisboa','Porto','Braga','Faro'][i%4],'spot':'Átrio','type':'Painel horizontal','res':'1920×1080','limit':12,'order':[],'draft':None,'loc':{'addr':'','lat':None,'lng':None,'env':'','pop':None,'poi':None},'on':0,'off':24,'onT':'00:00','offT':'23:59'}
    T('criar %d ecrãs'%NS,lambda:call('POST','/api/sync',{'ops':[{'op':'put','coll':'screens','id':id,'doc':scr(i,id)} for i,id in enumerate(ids)]},tok))
    img=open(IMG+'i1.png','rb').read(); fids=[]
    for k in range(NF):
        req=urllib.request.Request(B+'/api/upload?name=conteudo%d.png&mime=image/png&screens=%s&secs=10'%(k,','.join(ids)),data=img+bytes([k]),headers={'Authorization':'Bearer '+tok,'Content-Type':'application/octet-stream'},method='PUT')
        fids.append(json.loads(urllib.request.urlopen(req).read())['id'])
    import datetime; today=datetime.date.today()
    ops=[]
    for c in range(NC):
        ven=['Local %d'%(((c*7+j*13)%NS)+1) for j in range(4)]
        st=today+datetime.timedelta(days=(c%40)-20); en=st+datetime.timedelta(days=30+(c%50))
        ops.append({'op':'put','coll':'campaigns','id':'C%d'%c,'doc':{'id':'C%d'%c,'name':'Campanha %d'%c,'client':'Cliente %d'%(c%40),'venues':list(dict.fromkeys(ven)),'start':str(st),'end':str(en),'noEnd':False,'h0':0,'h1':24,'ivs':None,'ppm':1,'dur':10,'priority':'Normal','manual':False,'color':1+c%6,'items':[{'f':fids[c%NF],'h0':None,'h1':None,'d0':None,'d1':None,'ppm':1},{'f':fids[(c+1)%NF],'h0':None,'h1':None,'d0':None,'d1':None,'ppm':1}],'sector':'','sales':'','pauses':[]}})
    for i in range(0,NC,50):
        try: call('POST','/api/sync',{'ops':ops[i:i+50]},tok)
        except urllib.error.HTTPError as e: print('sync recusado',i,e.read()[:300])
    st=T('GET /api/state',lambda:call('GET','/api/state',None,tok))
    print('tamanho estado: %d KB; ecrãs %d campanhas %d'%(len(json.dumps(st))//1024,len(st['screens']),len(st['campaigns'])))
    key={s['id']:s['playerKey'] for s in st['screens']}
    now=int(time.time()*1000)
    for id in ids[:NS]:
        plays=[{'pid':id+'-%d-%d'%(i,now),'c':'C%d'%(i%NC),'f':fids[i%NF],'ts':now-(i*60000%(25*86400000)),'dur':10,'ok':1} for i in range(1500)]
        call('POST','/api/player/plays',{'code':id,'key':key[id],'plays':plays})
    print('passagens inseridas')
    T('playlist 1 ecrã',lambda:call('GET','/api/player/playlist?code=%s&key=%s'%(ids[0],key[ids[0]])))
    T('heartbeat',lambda:call('POST','/api/player/heartbeat',{'code':ids[0],'key':key[ids[0]],'c':'C1','f':fids[0],'queue':0,'ver':'24','w':1920,'h':1080}))
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.add_init_script("window.__lt=[];try{new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({entryTypes:['longtask']})}catch(e){}")
        reqs=[]
        pg.on('requestfinished',lambda r:reqs.append((r.url.replace(B,''),r.timing['responseEnd'] if r.timing else -1)))
        t=time.time(); pg.goto(B+'/app/'); pg.fill('input[name=email]','t@x.pt'); pg.fill('input[name=pass]','segredo12'); pg.keyboard.press('Enter'); pg.wait_for_selector('#nav [data-a=nav]',timeout=60000); print('login+1º ecrã %.0f ms'%((time.time()-t)*1000))
        time.sleep(3)
        for u,d in reqs: print('  pedido %-50s %6.0f ms'%(u[:50],d))
        navs=pg.eval_on_selector_all('#nav [data-a="nav"]','els=>els.map(e=>[e.dataset.v,e.getAttribute("aria-label")])')
        print('navegação:',[n[1] for n in navs])
        for i,n in enumerate(navs):
            pg.evaluate("window.__lt=[]")
            t=time.time(); pg.locator('#nav [data-a="nav"]').nth(i).click(); pg.wait_for_timeout(50)
            lt=pg.evaluate("window.__lt"); dt=(time.time()-t)*1000
            tot=sum(x[1] for x in lt)
            print('%-22s clique→pronto %5.0f ms  tarefas longas %d (soma %d ms, máx %d)'%(n[1][:22],dt,len(lt),tot,max([x[1] for x in lt] or [0])))
        def step(lbl,view,sel,idx=0):
            if view: pg.locator('#nav [data-v=%s]'%view).click(); pg.wait_for_timeout(300)
            pg.evaluate("window.__lt=[]"); t=time.time(); pg.locator(sel).nth(idx).click(); pg.wait_for_timeout(80)
            lt=pg.evaluate("window.__lt"); print('%-28s %5.0f ms  longas %d soma %d máx %d'%(lbl,(time.time()-t)*1000,len(lt),sum(x[1] for x in lt),max([x[1] for x in lt] or [0])))
        step('abrir ecrã (playlist)','ecras','[data-a=open-screen]')
        pg.wait_for_timeout(1500)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        step('nova campanha (formulário)','campanhas','[data-a=new-camp]')
        pg.wait_for_timeout(500)
        for k,sel in (('mudar data','input[name=start]'),):
            pg.evaluate("window.__lt=[]"); t=time.time(); pg.fill(sel,str(today+datetime.timedelta(days=3))); pg.dispatch_event(sel,'change'); pg.wait_for_timeout(150)
            lt=pg.evaluate("window.__lt"); print('formulário: %s %5.0f ms longas %d soma %d'%(k,(time.time()-t)*1000,len(lt),sum(x[1] for x in lt)))
        # polling: tempo parado
        pg.evaluate("window.__lt=[]"); time.sleep(30); lt=pg.evaluate("window.__lt")
        print('30 s parado: tarefas longas',len(lt),'soma',sum(x[1] for x in lt),'ms')
        print('erros',errs); b.close()
finally:
    srv.terminate()
