import subprocess, os, json, time, urllib.request, tempfile, sqlite3, random, datetime
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); data=tempfile.mkdtemp(); port=8796
env=dict(os.environ,DATA_DIR=data,ADMIN_NAME='T',ADMIN_EMAIL='t@x.pt',ADMIN_PASS='segredo12',PORT=str(port),CONFIG_FILE=data+'/none.json')
srv=subprocess.Popen(['node','--disable-warning=ExperimentalWarning','server.js'],cwd=ROOT,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT)
time.sleep(1.5); B='http://127.0.0.1:%d'%port
def call(m,p,body=None,tok=None):
    h={'Content-Type':'application/json'}
    if tok: h['Authorization']='Bearer '+tok
    return json.loads(urllib.request.urlopen(urllib.request.Request(B+p,data=json.dumps(body).encode() if body is not None else None,headers=h,method=m)).read() or b'null')
def timeit(l):
    t=time.time(); call('GET','/api/state',None,tok); print('%-32s %6.0f ms'%(l,(time.time()-t)*1000))
try:
    tok=call('POST','/api/login',{'email':'t@x.pt','pass':'segredo12'})['token']
    NS=int(os.environ.get('NS',15)); NP=int(os.environ.get('NP',3000000))
    ids=['ECR-%03d'%(i+1) for i in range(NS)]
    sc=lambda i,id:{'id':id,'venue':'Local %d'%(i+1),'city':'Braga','spot':'Átrio','type':'Painel horizontal','res':'1920×1080','limit':14,'order':[],'draft':None,'loc':{'addr':'','lat':None,'lng':None,'env':'','pop':None,'poi':None},'on':7,'off':24,'onT':'07:00','offT':'23:59'}
    call('POST','/api/sync',{'ops':[{'op':'put','coll':'screens','id':id,'doc':sc(i,id)} for i,id in enumerate(ids)]},tok)
    img=open(ROOT+'/test/e2e/img/i1.png','rb').read(); fids=[]
    for k in range(12):
        req=urllib.request.Request(B+'/api/upload?name=conteudo%d.png&mime=image/png&screens=%s&secs=10'%(k,','.join(ids)),data=img+bytes([k]),headers={'Authorization':'Bearer '+tok,'Content-Type':'application/octet-stream'},method='PUT'); fids.append(json.loads(urllib.request.urlopen(req).read())['id'])
    t=datetime.date.today()
    for c in range(16):
        call('POST','/api/sync',{'ops':[{'op':'put','coll':'campaigns','id':'C%d'%c,'doc':{'id':'C%d'%c,'name':'Camp %d'%c,'client':'Cli','venues':['Local %d'%(j+1) for j in range(NS)],'start':str(t-datetime.timedelta(days=5)),'end':str(t+datetime.timedelta(days=30)),'noEnd':False,'h0':0,'h1':24,'ivs':None,'ppm':1,'dur':10,'priority':'Normal','manual':False,'color':1+c%6,'items':[{'f':fids[c%12],'h0':None,'h1':None,'d0':None,'d1':None,'ppm':1}],'sector':'','sales':'','pauses':[]}}]},tok)
    st=call('GET','/api/state',None,tok); key={s['id']:s['playerKey'] for s in st['screens']}
    for id in ids: call('POST','/api/player/heartbeat',{'code':id,'key':key[id],'c':'C1','f':fids[0],'queue':0,'ver':'24','w':1920,'h':1080})
    db=sqlite3.connect(data+'/enif-data.db'); 
    print([r[0] for r in db.execute("select name from sqlite_master where type='table'")][:30])
    cols=[r[1] for r in db.execute('pragma table_info(plays)')]; print(cols)
    now=int(time.time()*1000); rows=[]
    per=NP//NS
    for si,id in enumerate(ids):
        for i in range(per):
            ts=now-int(i*(35*86400000/per)); d=datetime.datetime.fromtimestamp(ts/1000,datetime.UTC)
            rows.append(('%s-%d'%(id,i),id,'C%d'%(i%16),fids[i%12],ts,d.strftime('%Y-%m-%d'),d.hour,10.0,0 if i%97==0 else 1))
        db.executemany('INSERT OR IGNORE INTO plays(pid,screen,camp,file,ts,day,hour,dur,ok) VALUES(?,?,?,?,?,?,?,?,?)',rows); rows=[]
    db.commit(); print('plays',db.execute('select count(*) from plays').fetchone())
    timeit('estado (1ª, cache fria)'); timeit('estado (2ª, cache 60 s)')
    time.sleep(61); timeit('estado (cache expirada)')
    for lbl,pth in (('plays 30 dias (relatórios)','/api/plays?from=%s&to=%s'%(str(t-datetime.timedelta(days=30)),str(t))),('saúde ecrã 24 h','/api/screens/ECR-001/saude'),('falhas ecrã','/api/screens/ECR-001/falhas')):
        t0=time.time()
        try: call('GET',pth,None,tok)
        except Exception as e: print('erro',lbl,e)
        print('%-32s %6.0f ms'%(lbl,(time.time()-t0)*1000))
    if os.environ.get('IDX'):
        t0=time.time(); db.execute('CREATE INDEX IF NOT EXISTS plays_ts ON plays(ts)'); db.execute('CREATE INDEX IF NOT EXISTS plays_scr_ts ON plays(screen,ts)'); db.commit(); print('índices criados em %.1f s'%(time.time()-t0))
        time.sleep(61); timeit('estado (com índices)')
finally: srv.terminate()
